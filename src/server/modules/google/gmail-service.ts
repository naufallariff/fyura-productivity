import "server-only";
import { z } from "zod";
import { DomainError } from "@/server/core/errors";
import {
  buildGmailSearchQuery,
  decodeGmailMessage,
  encodeRfc2822Email,
  type DecodedGmailMessage,
  type GmailCategory,
  type RawGmailMessage,
} from "@/shared/google/gmail";
import {
  getGoogleConnectionStatus,
  getValidGoogleAccessToken,
  type GoogleConnectionPublicStatus,
} from "./service";

const GMAIL_API = "https://gmail.googleapis.com/gmail/v1/users/me";

function hasGmailScope(scopes: string[]): boolean {
  return scopes.some(
    (s) =>
      s.includes("gmail.modify") || s.includes("gmail.readonly") || s.includes("mail.google.com"),
  );
}

export interface GmailListResponse {
  google: GoogleConnectionPublicStatus;
  missingScope: boolean;
  messages: DecodedGmailMessage[];
  nextPageToken: string | null;
  resultSizeEstimate: number;
}

export async function listGmailWorkspace(
  userId: string,
  opts: {
    category: GmailCategory;
    unreadOnly?: boolean;
    hasAttachment?: boolean;
    text?: string;
    pageToken?: string;
    maxResults?: number;
  },
): Promise<GmailListResponse> {
  const google = await getGoogleConnectionStatus(userId);
  if (!google.connected || !hasGmailScope(google.scopes)) {
    return {
      google,
      missingScope: true,
      messages: [],
      nextPageToken: null,
      resultSizeEstimate: 0,
    };
  }

  const accessToken = await getValidGoogleAccessToken(userId);
  const q = buildGmailSearchQuery(opts);
  const params = new URLSearchParams({
    maxResults: String(Math.min(50, Math.max(1, opts.maxResults ?? 10))),
  });
  if (q) params.set("q", q);
  if (opts.pageToken) params.set("pageToken", opts.pageToken);

  const listRes = await fetch(`${GMAIL_API}/messages?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (listRes.status === 401 || listRes.status === 403) {
    return {
      google,
      missingScope: true,
      messages: [],
      nextPageToken: null,
      resultSizeEstimate: 0,
    };
  }

  if (!listRes.ok) {
    throw new DomainError("SERVICE_UNAVAILABLE", "Could not fetch messages from Gmail.");
  }

  const listJson = (await listRes.json()) as {
    messages?: { id: string; threadId: string }[];
    nextPageToken?: string;
    resultSizeEstimate?: number;
  };

  const stubs = listJson.messages ?? [];
  const fetched = await Promise.all(
    stubs.slice(0, 30).map(async (stub) => {
      const msgRes = await fetch(
        `${GMAIL_API}/messages/${encodeURIComponent(stub.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date&metadataHeaders=Message-ID`,
        { headers: { Authorization: `Bearer ${accessToken}` } },
      );
      if (!msgRes.ok) return null;
      const raw = (await msgRes.json()) as RawGmailMessage;
      return decodeGmailMessage(raw);
    }),
  );

  return {
    google,
    missingScope: false,
    messages: fetched.filter((m): m is DecodedGmailMessage => Boolean(m)),
    nextPageToken: listJson.nextPageToken ?? null,
    resultSizeEstimate: listJson.resultSizeEstimate ?? stubs.length,
  };
}

export async function getGmailMessageDetail(
  userId: string,
  messageId: string,
): Promise<DecodedGmailMessage> {
  const accessToken = await getValidGoogleAccessToken(userId);
  const res = await fetch(`${GMAIL_API}/messages/${encodeURIComponent(messageId)}?format=full`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new DomainError("NOT_FOUND", "Email message could not be loaded.");
  }
  const raw = (await res.json()) as RawGmailMessage;
  const decoded = decodeGmailMessage(raw);

  // Resolve cid: inline images from Gmail attachment parts so <img> tags render in the reader
  const pendingInline = (decoded.inlineImages ?? []).filter(
    (img) => !img.dataUri && img.attachmentId && decoded.htmlBody.includes(`cid:${img.cid}`),
  );
  if (pendingInline.length > 0) {
    let resolvedHtml = decoded.htmlBody;
    await Promise.all(
      pendingInline.slice(0, 12).map(async (img) => {
        try {
          const attRes = await fetch(
            `${GMAIL_API}/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(img.attachmentId)}`,
            { headers: { Authorization: `Bearer ${accessToken}` } },
          );
          if (!attRes.ok) return;
          const attJson = (await attRes.json()) as { data?: string };
          if (!attJson.data) return;
          const b64 = attJson.data.replace(/-/g, "+").replace(/_/g, "/");
          const pad = b64.length % 4;
          const padded = pad === 0 ? b64 : b64 + "=".repeat(4 - pad);
          resolvedHtml = resolvedHtml
            .split(`cid:${img.cid}`)
            .join(`data:${img.mimeType};base64,${padded}`);
        } catch {
          // Ignore individual inline image fetch errors
        }
      }),
    );
    return { ...decoded, htmlBody: resolvedHtml };
  }

  return decoded;
}

const mutateSchema = z
  .object({
    ids: z.array(z.string().min(1)).min(1).max(50),
    action: z.enum(["markRead", "markUnread", "star", "unstar", "archive", "trash", "untrash"]),
  })
  .strict();

export async function mutateGmailMessages(userId: string, body: unknown) {
  const parsed = mutateSchema.safeParse(body);
  if (!parsed.success) {
    throw new DomainError("VALIDATION_FAILED", "Invalid email batch action payload.");
  }

  const accessToken = await getValidGoogleAccessToken(userId);
  const { ids, action } = parsed.data;

  if (action === "trash" || action === "untrash") {
    await Promise.all(
      ids.map((id) =>
        fetch(`${GMAIL_API}/messages/${encodeURIComponent(id)}/${action}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ),
    );
    return { updated: ids.length };
  }

  const addLabelIds: string[] = [];
  const removeLabelIds: string[] = [];
  if (action === "markRead") removeLabelIds.push("UNREAD");
  if (action === "markUnread") addLabelIds.push("UNREAD");
  if (action === "star") addLabelIds.push("STARRED");
  if (action === "unstar") removeLabelIds.push("STARRED");
  if (action === "archive") removeLabelIds.push("INBOX");

  const res = await fetch(`${GMAIL_API}/messages/batchModify`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ids, addLabelIds, removeLabelIds }),
  });

  if (!res.ok) {
    throw new DomainError(
      "SERVICE_UNAVAILABLE",
      "Gmail update failed. Reconnect if write scope is missing.",
    );
  }
  return { updated: ids.length };
}

const sendSchema = z
  .object({
    to: z.string().trim().email(),
    cc: z.string().trim().max(320).optional(),
    subject: z.string().trim().min(1).max(300),
    body: z.string().trim().min(1).max(20000),
    threadId: z.string().trim().optional(),
    inReplyTo: z.string().trim().optional(),
  })
  .strict();

export async function sendGmailMessage(userId: string, body: unknown) {
  const parsed = sendSchema.safeParse(body);
  if (!parsed.success) {
    throw new DomainError(
      "VALIDATION_FAILED",
      "Valid recipient, subject, and message body are required.",
    );
  }

  const accessToken = await getValidGoogleAccessToken(userId);
  const raw = encodeRfc2822Email(parsed.data);

  const res = await fetch(`${GMAIL_API}/messages/send`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      raw,
      ...(parsed.data.threadId ? { threadId: parsed.data.threadId } : {}),
    }),
  });

  if (!res.ok) {
    throw new DomainError("SERVICE_UNAVAILABLE", "Could not send email via Gmail.");
  }
  return (await res.json()) as { id: string; threadId: string };
}
