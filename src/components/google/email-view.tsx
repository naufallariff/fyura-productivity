"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  Forward,
  Inbox,
  Link2,
  Mail,
  MailOpen,
  Paperclip,
  PenSquare,
  RefreshCw,
  Reply,
  Search,
  Send,
  Star,
  Trash2,
} from "lucide-react";
import { PageHeading } from "@/components/foundation/page-heading";
import { ModuleAmbientBar } from "@/components/foundation/module-ambient-bar";
import { Panel } from "@/components/ui/panel";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import {
  getGmailDetailClient,
  listGmailClient,
  mutateGmailClient,
  sendGmailClient,
} from "@/client/google-workspace";
import type { DecodedGmailMessage, GmailCategory } from "@/shared/google/gmail";
import "@/styles/modules/email.css";

const CATEGORY_TABS: { key: GmailCategory; label: string }[] = [
  { key: "primary", label: "Primary" },
  { key: "promotions", label: "Promotions" },
  { key: "social", label: "Social" },
  { key: "updates", label: "Updates" },
  { key: "forums", label: "Forums" },
];

const FOLDERS: { key: GmailCategory; label: string; Icon: typeof Inbox }[] = [
  { key: "primary", label: "Inbox", Icon: Inbox },
  { key: "starred", label: "Starred", Icon: Star },
  { key: "sent", label: "Sent", Icon: Send },
  { key: "all", label: "All Mail", Icon: Mail },
  { key: "trash", label: "Trash", Icon: Trash2 },
];

export function EmailView({ timezone }: { timezone: string }) {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState<GmailCategory>("primary");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [hasAttachment, setHasAttachment] = useState(false);
  const [searchDraft, setSearchDraft] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const emailRowsRef = useRef<HTMLDivElement | null>(null);
  const emailSentinelRef = useRef<HTMLDivElement | null>(null);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [statusNote, setStatusNote] = useState("");

  const [composeOpen, setComposeOpen] = useState(false);
  const [composeTo, setComposeTo] = useState("");
  const [composeCc, setComposeCc] = useState("");
  const [composeSubject, setComposeSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [sending, setSending] = useState(false);

  const [replyOpen, setReplyOpen] = useState(false);
  const [replyMode, setReplyMode] = useState<"reply" | "forward">("reply");
  const [replyTo, setReplyTo] = useState("");
  const [replyText, setReplyText] = useState("");

  const listQuery = useInfiniteQuery({
    queryKey: ["gmail", "list", category, unreadOnly, hasAttachment, appliedSearch],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      listGmailClient(
        { category, unread: unreadOnly, hasAttachment, q: appliedSearch, pageToken: pageParam },
        signal,
      ),
    getNextPageParam: (lastPage) => lastPage.nextPageToken ?? undefined,
    staleTime: 3 * 60_000,
    gcTime: 15 * 60_000,
    refetchOnWindowFocus: false,
  });

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = listQuery;

  useEffect(() => {
    const root = emailRowsRef.current;
    const target = emailSentinelRef.current;
    if (!root || !target || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { root, rootMargin: "120px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const detailQuery = useQuery({
    queryKey: ["gmail", "detail", activeId],
    queryFn: ({ signal }) => getGmailDetailClient(activeId!, signal),
    enabled: Boolean(activeId),
    staleTime: 10 * 60_000,
    gcTime: 20 * 60_000,
    refetchOnWindowFocus: false,
  });

  const data = listQuery.data?.pages[0];
  const messages = listQuery.data?.pages.flatMap((p) => p.messages) ?? [];
  const activeMsg: DecodedGmailMessage | null =
    detailQuery.data ?? messages.find((m) => m.id === activeId) ?? null;

  async function runAction(
    ids: string[],
    action: "markRead" | "markUnread" | "star" | "unstar" | "archive" | "trash",
  ) {
    if (!ids.length) return;
    setActionError("");
    try {
      await mutateGmailClient({ ids, action });
      if (action === "archive" || action === "trash") {
        setSelectedIds(new Set());
        if (activeId && ids.includes(activeId)) setActiveId(null);
      }
      await queryClient.invalidateQueries({ queryKey: ["gmail"] });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Gmail action failed.");
    }
  }

  async function handleSelectMessage(msg: DecodedGmailMessage) {
    setActiveId(msg.id);
    setReplyOpen(false);
    if (msg.isUnread) {
      // Optimistically mark read in cache so clicking an email never triggers a full list refetch
      queryClient.setQueriesData<{
        pages: { messages: DecodedGmailMessage[] }[];
        pageParams: unknown[];
      }>({ queryKey: ["gmail", "list"] }, (old) =>
        old
          ? {
              ...old,
              pages: old.pages.map((p) => ({
                ...p,
                messages: p.messages.map((m) => (m.id === msg.id ? { ...m, isUnread: false } : m)),
              })),
            }
          : old,
      );
      void mutateGmailClient({ ids: [msg.id], action: "markRead" }).catch(() => {
        // Ignore background mark-read failure
      });
    }
  }

  async function handleSendCompose(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setActionError("");
    try {
      await sendGmailClient({
        to: composeTo,
        ...(composeCc.trim() ? { cc: composeCc } : {}),
        subject: composeSubject,
        body: composeBody,
      });
      setComposeOpen(false);
      setComposeTo("");
      setComposeCc("");
      setComposeSubject("");
      setComposeBody("");
      setStatusNote("Email sent via Gmail.");
      await queryClient.invalidateQueries({ queryKey: ["gmail"] });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Failed to send email.");
    } finally {
      setSending(false);
    }
  }

  async function handleSendReply(event: FormEvent) {
    event.preventDefault();
    if (!activeMsg || sending) return;
    setSending(true);
    setActionError("");
    try {
      const targetTo = replyMode === "reply" ? activeMsg.fromEmail : replyTo;
      const prefix = replyMode === "reply" ? "Re:" : "Fwd:";
      const subject = activeMsg.subject.startsWith(prefix)
        ? activeMsg.subject
        : `${prefix} ${activeMsg.subject}`;
      await sendGmailClient({
        to: targetTo,
        subject,
        body: replyText,
        ...(replyMode === "reply"
          ? { threadId: activeMsg.threadId, inReplyTo: activeMsg.messageIdHeader }
          : {}),
      });
      setReplyOpen(false);
      setReplyText("");
      setStatusNote(replyMode === "reply" ? "Reply sent." : "Email forwarded.");
      await queryClient.invalidateQueries({ queryKey: ["gmail"] });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not send message.");
    } finally {
      setSending(false);
    }
  }

  const formatTime = (ms: number) =>
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(ms));

  const AVATAR_TONES = [
    "var(--lime)",
    "var(--aqua)",
    "var(--violet)",
    "var(--blue)",
    "var(--pink)",
    "var(--orange)",
  ];

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
    return (name.trim().slice(0, 2) || "GM").toUpperCase();
  };

  const getAvatarTone = (name: string) => {
    let hash = 0;
    for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) | 0;
    return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length]!;
  };

  const wrapEmailHtml = (html: string) => `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="referrer" content="no-referrer" />
<base target="_blank" />
<style>
  html, body { margin: 0; padding: 16px; font-family: -apple-system, BlinkMacSystemFont, "Inter", sans-serif; font-size: 14px; line-height: 1.55; color: #111827; background: #ffffff; word-break: break-word; }
  img { max-width: 100% !important; height: auto !important; }
  table { max-width: 100% !important; }
  a { color: #0f766e; }
</style>
</head>
<body>${html}</body>
</html>`;

  return (
    <div className="email-workspace">
      <div className="gws-top-header">
        <div>
          <PageHeading
            eyebrow="Google Workspace"
            title="Email"
            description="Compact split-pane Gmail inbox."
          />
        </div>
        <div className="gws-top-right">
          <div className="gws-hub-switch" role="navigation" aria-label="Google Workspace modules">
            <Link href="/email" className="is-active">
              Email
            </Link>
            <Link href="/calendar">Calendar</Link>
          </div>
          <ModuleAmbientBar
            caption="Live Gmail API sync · Send & Modify enabled."
            timezone={timezone}
          />
        </div>
      </div>

      <div className="email-hero-actions">
        <form
          className="email-search-form"
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedSearch(searchDraft);
          }}
        >
          <div className="email-search-box">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search mail (e.g. from:github, is:unread, vercel)…"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>

        <div className="email-toolbar-right">
          {data?.missingScope ? (
            <Button
              onClick={() => {
                window.location.assign(
                  "/api/v1/google/connect?features=sheets,calendar,gmail&returnTo=/email",
                );
              }}
            >
              <Link2 size={16} aria-hidden="true" />
              Authorize Gmail &amp; Calendar
            </Button>
          ) : (
            <>
              <Button variant="secondary" onClick={() => void listQuery.refetch()}>
                <RefreshCw size={15} aria-hidden="true" />
                Refresh
              </Button>
              <Button onClick={() => setComposeOpen(true)}>
                <PenSquare size={16} aria-hidden="true" />
                Compose
              </Button>
            </>
          )}
        </div>
      </div>

      {actionError && (
        <div role="alert" className="notice">
          {actionError}
        </div>
      )}
      {statusNote && (
        <p role="status" className="field-hint">
          {statusNote}
        </p>
      )}

      {data?.missingScope ? (
        <Panel tone="neutral">
          <h2>Connect Gmail permissions</h2>
          <p className="field-hint">
            Enable <strong>Gmail API</strong> and <strong>Google Calendar API</strong> in Google
            Cloud Console, then click <strong>Authorize Gmail &amp; Calendar</strong> above to grant
            read, organize, and send permissions.
          </p>
        </Panel>
      ) : (
        <div className="email-shell">
          <Panel tone="neutral" className="email-folders">
            {FOLDERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={`email-folder-btn ${category === f.key ? "is-active" : ""}`}
                onClick={() => {
                  setCategory(f.key);
                  setSelectedIds(new Set());
                }}
              >
                <f.Icon size={16} aria-hidden="true" />
                <span>{f.label}</span>
              </button>
            ))}
          </Panel>

          <Panel tone="neutral" className="email-list-panel">
            <div className="email-category-tabs" role="tablist" aria-label="Inbox categories">
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={category === tab.key}
                  className={category === tab.key ? "is-active" : ""}
                  onClick={() => {
                    setCategory(tab.key);
                    setSelectedIds(new Set());
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="email-toolbar">
              <div className="email-toolbar-left">
                <input
                  type="checkbox"
                  aria-label="Select all visible messages"
                  checked={messages.length > 0 && selectedIds.size === messages.length}
                  onChange={(e) => {
                    if (e.target.checked) setSelectedIds(new Set(messages.map((m) => m.id)));
                    else setSelectedIds(new Set());
                  }}
                />
                {selectedIds.size > 0 ? (
                  <>
                    <IconButton
                      label="Archive selected"
                      onClick={() => void runAction([...selectedIds], "archive")}
                    >
                      <Archive size={15} />
                    </IconButton>
                    <IconButton
                      label="Trash selected"
                      onClick={() => void runAction([...selectedIds], "trash")}
                    >
                      <Trash2 size={15} />
                    </IconButton>
                    <IconButton
                      label="Mark selected read"
                      onClick={() => void runAction([...selectedIds], "markRead")}
                    >
                      <MailOpen size={15} />
                    </IconButton>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className={`email-filter-chip ${unreadOnly ? "is-active" : ""}`}
                      onClick={() => setUnreadOnly((v) => !v)}
                    >
                      Unread
                    </button>
                    <button
                      type="button"
                      className={`email-filter-chip ${hasAttachment ? "is-active" : ""}`}
                      onClick={() => setHasAttachment((v) => !v)}
                    >
                      Has attachment
                    </button>
                  </>
                )}
              </div>

              <div className="email-toolbar-right">
                <small className="field-hint">
                  {messages.length} loaded{hasNextPage ? " · scroll for more" : ""}
                </small>
              </div>
            </div>

            <div ref={emailRowsRef} className="email-rows">
              {listQuery.isLoading ? (
                <p className="field-hint" style={{ padding: 20 }}>
                  Loading messages from Gmail…
                </p>
              ) : messages.length === 0 ? (
                <p className="field-hint" style={{ padding: 20 }}>
                  No emails matched in this view.
                </p>
              ) : (
                messages.map((msg) => {
                  const checked = selectedIds.has(msg.id);
                  return (
                    <div
                      key={msg.id}
                      className={`email-row ${msg.isUnread ? "is-unread" : ""} ${
                        activeId === msg.id ? "is-selected" : ""
                      }`}
                      onClick={() => void handleSelectMessage(msg)}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        aria-label={`Select ${msg.subject}`}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          setSelectedIds((curr) => {
                            const next = new Set(curr);
                            if (e.target.checked) next.add(msg.id);
                            else next.delete(msg.id);
                            return next;
                          });
                        }}
                      />
                      <button
                        type="button"
                        className={`email-star-btn ${msg.isStarred ? "is-starred" : ""}`}
                        aria-label={msg.isStarred ? "Unstar email" : "Star email"}
                        onClick={(e) => {
                          e.stopPropagation();
                          void runAction([msg.id], msg.isStarred ? "unstar" : "star");
                        }}
                      >
                        <Star size={14} fill={msg.isStarred ? "currentColor" : "none"} />
                      </button>
                      <span
                        className="email-avatar"
                        style={{ background: getAvatarTone(msg.fromName || msg.fromEmail) }}
                        aria-hidden="true"
                      >
                        {getInitials(msg.fromName || msg.fromEmail)}
                      </span>
                      <div className="email-row-main">
                        <div className="email-row-top">
                          <span className="email-row-sender">
                            {msg.isUnread && <i className="email-unread-dot" aria-hidden="true" />}
                            {msg.fromName}
                          </span>
                          <div className="email-row-actions">
                            {msg.hasAttachments && <Paperclip size={12} aria-hidden="true" />}
                            <small>{formatTime(msg.dateMs)}</small>
                          </div>
                        </div>
                        <div className="email-row-subject">{msg.subject}</div>
                        <div className="email-row-snippet">{msg.snippet}</div>
                      </div>
                    </div>
                  );
                })
              )}
              {hasNextPage && (
                <div
                  ref={emailSentinelRef}
                  className="field-hint"
                  style={{ padding: "12px 16px", textAlign: "center" }}
                >
                  {isFetchingNextPage ? "Loading next 10 emails…" : "Scroll for more emails…"}
                </div>
              )}
            </div>
          </Panel>

          <Panel tone="neutral" className="email-reader-panel">
            {!activeMsg ? (
              <p className="field-hint">
                Select any email from the list to read, reply, or triage.
              </p>
            ) : (
              <>
                <div className="email-reader-head">
                  <h2>{activeMsg.subject}</h2>
                  <div className="email-toolbar-right">
                    <IconButton
                      label={activeMsg.isStarred ? "Unstar" : "Star"}
                      onClick={() =>
                        void runAction([activeMsg.id], activeMsg.isStarred ? "unstar" : "star")
                      }
                    >
                      <Star
                        size={16}
                        fill={activeMsg.isStarred ? "#f6bf26" : "none"}
                        color={activeMsg.isStarred ? "#f6bf26" : "currentColor"}
                      />
                    </IconButton>
                    <IconButton
                      label="Archive"
                      onClick={() => void runAction([activeMsg.id], "archive")}
                    >
                      <Archive size={16} />
                    </IconButton>
                    <IconButton
                      label="Delete to trash"
                      onClick={() => void runAction([activeMsg.id], "trash")}
                    >
                      <Trash2 size={16} />
                    </IconButton>
                  </div>
                </div>

                <div className="email-reader-meta">
                  <div>
                    <strong>{activeMsg.fromName}</strong> &lt;{activeMsg.fromEmail}&gt;
                  </div>
                  <span>{formatTime(activeMsg.dateMs)}</span>
                </div>

                {activeMsg.attachments.length > 0 && (
                  <p className="field-hint">
                    <Paperclip size={13} aria-hidden="true" /> Attachments:{" "}
                    {activeMsg.attachments.map((a) => a.filename).join(", ")}
                  </p>
                )}

                {detailQuery.isLoading ? (
                  <p className="field-hint">Loading full email content…</p>
                ) : activeMsg.htmlBody ? (
                  <iframe
                    title={activeMsg.subject}
                    className="email-reader-iframe"
                    sandbox="allow-popups allow-popups-to-escape-sandbox"
                    srcDoc={wrapEmailHtml(activeMsg.htmlBody)}
                  />
                ) : (
                  <div className="email-reader-plain">
                    {activeMsg.textBody || activeMsg.snippet}
                  </div>
                )}

                <div className="email-toolbar-left">
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setReplyMode("reply");
                      setReplyTo(activeMsg.fromEmail);
                      setReplyOpen(true);
                    }}
                  >
                    <Reply size={15} aria-hidden="true" />
                    Reply
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setReplyMode("forward");
                      setReplyTo("");
                      setReplyText(
                        `\n\n--- Forwarded message ---\n${activeMsg.textBody || activeMsg.snippet}`,
                      );
                      setReplyOpen(true);
                    }}
                  >
                    <Forward size={15} aria-hidden="true" />
                    Forward
                  </Button>
                </div>

                {replyOpen && (
                  <form onSubmit={(e) => void handleSendReply(e)} className="email-reply-box">
                    {replyMode === "forward" && (
                      <Field label="Forward to" htmlFor="forward-to">
                        <Input
                          id="forward-to"
                          type="email"
                          required
                          placeholder="recipient@example.com"
                          value={replyTo}
                          onChange={(e) => setReplyTo(e.target.value)}
                        />
                      </Field>
                    )}
                    <Field
                      label={
                        replyMode === "reply" ? `Replying to ${activeMsg.fromEmail}` : "Message"
                      }
                      htmlFor="reply-body"
                    >
                      <textarea
                        id="reply-body"
                        className="field-input"
                        rows={4}
                        required
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write your reply…"
                      />
                    </Field>
                    <div className="email-toolbar-right">
                      <Button variant="ghost" onClick={() => setReplyOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={sending}>
                        <Send size={14} aria-hidden="true" />
                        {sending ? "Sending…" : "Send"}
                      </Button>
                    </div>
                  </form>
                )}
              </>
            )}
          </Panel>
        </div>
      )}

      <Dialog open={composeOpen} onClose={() => setComposeOpen(false)} title="New message">
        <form onSubmit={(e) => void handleSendCompose(e)} className="email-compose-form">
          <Field label="To" htmlFor="compose-to">
            <Input
              id="compose-to"
              type="email"
              required
              placeholder="recipient@example.com"
              value={composeTo}
              onChange={(e) => setComposeTo(e.target.value)}
            />
          </Field>
          <Field label="Cc (optional)" htmlFor="compose-cc">
            <Input
              id="compose-cc"
              type="email"
              placeholder="cc@example.com"
              value={composeCc}
              onChange={(e) => setComposeCc(e.target.value)}
            />
          </Field>
          <Field label="Subject" htmlFor="compose-subject">
            <Input
              id="compose-subject"
              required
              value={composeSubject}
              onChange={(e) => setComposeSubject(e.target.value)}
            />
          </Field>
          <Field label="Message" htmlFor="compose-body">
            <textarea
              id="compose-body"
              className="field-input"
              rows={6}
              required
              value={composeBody}
              onChange={(e) => setComposeBody(e.target.value)}
            />
          </Field>
          <div className="dialog-actions">
            <Button variant="secondary" onClick={() => setComposeOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={sending}>
              <Send size={15} aria-hidden="true" />
              {sending ? "Sending…" : "Send email"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
