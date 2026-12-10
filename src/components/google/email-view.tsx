"use client";

import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
import { HeroOrbits } from "@/components/foundation/hero-orbits";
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
import "./email.css";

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
  const [pageToken, setPageToken] = useState<string | undefined>(undefined);
  const [pageHistory, setPageHistory] = useState<(string | undefined)[]>([]);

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

  const listQuery = useQuery({
    queryKey: ["gmail", "list", category, unreadOnly, hasAttachment, appliedSearch, pageToken],
    queryFn: ({ signal }) =>
      listGmailClient(
        { category, unread: unreadOnly, hasAttachment, q: appliedSearch, pageToken },
        signal,
      ),
    staleTime: 30_000,
  });

  const detailQuery = useQuery({
    queryKey: ["gmail", "detail", activeId],
    queryFn: ({ signal }) => getGmailDetailClient(activeId!, signal),
    enabled: Boolean(activeId),
  });

  const data = listQuery.data;
  const messages = data?.messages ?? [];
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
      await runAction([msg.id], "markRead");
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

  return (
    <div className="email-workspace">
      <PageHeading
        eyebrow="Google Workspace · Gmail"
        title="Email"
        description="Split-pane Gmail inbox with category tabs, search filters, batch triage, and instant compose/reply."
      />

      <Panel tone="ink" className="email-intro">
        <HeroOrbits variant="daily" />
        <div>
          <span className="eyebrow">GMAIL WORKSPACE</span>
          <h2>
            Clear your inbox.
            <br />
            Keep focus on what matters.
          </h2>
          <p>
            Search messages, filter by category or unread status, triage in batches, and reply
            without leaving your Fyura workspace.
          </p>
        </div>
        <span className="email-intro-icon" aria-hidden="true">
          <Mail size={32} />
        </span>
      </Panel>

      <ModuleAmbientBar caption="Live Gmail API sync · Send & Modify enabled." timezone={timezone} />

      <div className="email-hero-actions">
        <form
          className="email-search-form"
          onSubmit={(e) => {
            e.preventDefault();
            setPageToken(undefined);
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
            Cloud Console, then click <strong>Authorize Gmail &amp; Calendar</strong> above to
            grant read, organize, and send permissions.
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
                  setPageToken(undefined);
                  setPageHistory([]);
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
                    setPageToken(undefined);
                    setPageHistory([]);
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
                      onClick={() => {
                        setUnreadOnly((v) => !v);
                        setPageToken(undefined);
                      }}
                    >
                      Unread
                    </button>
                    <button
                      type="button"
                      className={`email-filter-chip ${hasAttachment ? "is-active" : ""}`}
                      onClick={() => {
                        setHasAttachment((v) => !v);
                        setPageToken(undefined);
                      }}
                    >
                      Has attachment
                    </button>
                  </>
                )}
              </div>

              <div className="email-toolbar-right">
                <small className="field-hint">
                  {messages.length} / page {pageHistory.length + 1}
                  {data?.nextPageToken ? " · more" : ""}
                </small>
                {pageHistory.length > 0 && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      const prev = pageHistory[pageHistory.length - 1];
                      setPageHistory((h) => h.slice(0, -1));
                      setPageToken(prev);
                    }}
                  >
                    Prev
                  </Button>
                )}
                {data?.nextPageToken && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setPageHistory((h) => [...h, pageToken]);
                      setPageToken(data.nextPageToken!);
                    }}
                  >
                    Next
                  </Button>
                )}
              </div>
            </div>

            <div className="email-rows">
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
                      <span className="email-row-sender">{msg.fromName}</span>
                      <span className="email-row-subject">
                        {msg.subject}{" "}
                        <span className="email-row-snippet">— {msg.snippet}</span>
                      </span>
                      <div className="email-row-actions">
                        {msg.hasAttachments && <Paperclip size={12} aria-hidden="true" />}
                        <small>{formatTime(msg.dateMs)}</small>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Panel>

          <Panel tone="neutral" className="email-reader-panel">
            {!activeMsg ? (
              <p className="field-hint">Select any email from the list to read, reply, or triage.</p>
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
                    sandbox=""
                    srcDoc={activeMsg.htmlBody}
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
                      setReplyText(`\n\n--- Forwarded message ---\n${activeMsg.textBody || activeMsg.snippet}`);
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
                      label={replyMode === "reply" ? `Replying to ${activeMsg.fromEmail}` : "Message"}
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
