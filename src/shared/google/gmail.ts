export type GmailCategory =
  "primary" | "promotions" | "social" | "updates" | "forums" | "starred" | "sent" | "trash" | "all";

export interface GmailHeader {
  name?: string;
  value?: string;
}

export interface GmailPart {
  mimeType?: string;
  filename?: string;
  body?: { data?: string; size?: number; attachmentId?: string };
  headers?: GmailHeader[];
  parts?: GmailPart[];
}

export interface RawGmailMessage {
  id: string;
  threadId?: string;
  labelIds?: string[];
  snippet?: string;
  internalDate?: string;
  payload?: GmailPart;
}

export interface GmailInlineImage {
  cid: string;
  attachmentId: string;
  mimeType: string;
  dataUri?: string;
}

export interface DecodedGmailMessage {
  id: string;
  threadId: string;
  labelIds: string[];
  subject: string;
  fromRaw: string;
  fromName: string;
  fromEmail: string;
  toRaw: string;
  messageIdHeader: string;
  dateMs: number;
  snippet: string;
  isUnread: boolean;
  isStarred: boolean;
  hasAttachments: boolean;
  attachments: { filename: string; mimeType: string; size: number }[];
  inlineImages?: GmailInlineImage[];
  textBody: string;
  htmlBody: string;
}

export function buildGmailSearchQuery(opts: {
  category?: GmailCategory;
  unreadOnly?: boolean;
  hasAttachment?: boolean;
  text?: string;
}): string {
  const parts: string[] = [];
  const cat = opts.category ?? "primary";

  if (cat === "primary") parts.push("in:inbox category:primary");
  else if (cat === "promotions") parts.push("in:inbox category:promotions");
  else if (cat === "social") parts.push("in:inbox category:social");
  else if (cat === "updates") parts.push("in:inbox category:updates");
  else if (cat === "forums") parts.push("in:inbox category:forums");
  else if (cat === "starred") parts.push("is:starred");
  else if (cat === "sent") parts.push("in:sent");
  else if (cat === "trash") parts.push("in:trash");

  if (opts.unreadOnly) parts.push("is:unread");
  if (opts.hasAttachment) parts.push("has:attachment");
  if (opts.text?.trim()) parts.push(opts.text.trim());

  return parts.join(" ");
}

function fromBase64Url(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4;
  const padded = pad === 0 ? normalized : normalized + "=".repeat(4 - pad);
  if (typeof Buffer !== "undefined") {
    return Buffer.from(padded, "base64").toString("utf8");
  }
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function sanitizeEmailHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

function parseFromHeader(raw: string): { name: string; email: string } {
  const match = raw.match(/^(.*?)\s*<([^>]+)>$/);
  if (match) {
    const cleanName = match[1]!.replace(/^["']|["']$/g, "").trim();
    return { name: cleanName || match[2]!, email: match[2]!.trim() };
  }
  return { name: raw.trim() || "Unknown sender", email: raw.trim() };
}

function toStandardBase64(base64url: string): string {
  const normalized = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4;
  return pad === 0 ? normalized : normalized + "=".repeat(4 - pad);
}

function collectParts(
  part: GmailPart | undefined,
  acc: {
    texts: string[];
    htmls: string[];
    attachments: { filename: string; mimeType: string; size: number }[];
    inlineImages: GmailInlineImage[];
  },
) {
  if (!part) return;
  const mime = (part.mimeType || "").toLowerCase();
  const contentIdRaw =
    part.headers?.find((h) => (h.name || "").toLowerCase() === "content-id")?.value ?? "";
  const cid = contentIdRaw.replace(/^[<\s]+|[>\s]+$/g, "");

  if (cid && mime.startsWith("image/")) {
    if (part.body?.data) {
      acc.inlineImages.push({
        cid,
        attachmentId: part.body.attachmentId ?? "",
        mimeType: mime,
        dataUri: `data:${mime};base64,${toStandardBase64(part.body.data)}`,
      });
    } else if (part.body?.attachmentId) {
      acc.inlineImages.push({
        cid,
        attachmentId: part.body.attachmentId,
        mimeType: mime,
      });
    }
  }

  if (part.filename && part.filename.trim().length > 0 && !cid) {
    acc.attachments.push({
      filename: part.filename.trim(),
      mimeType: mime || "application/octet-stream",
      size: part.body?.size ?? 0,
    });
  }
  if (part.body?.data) {
    if (mime === "text/plain") acc.texts.push(fromBase64Url(part.body.data));
    else if (mime === "text/html") acc.htmls.push(sanitizeEmailHtml(fromBase64Url(part.body.data)));
  }
  if (Array.isArray(part.parts)) {
    for (const child of part.parts) collectParts(child, acc);
  }
}

export function decodeGmailMessage(raw: RawGmailMessage): DecodedGmailMessage {
  const headers = raw.payload?.headers ?? [];
  const getHeader = (target: string) =>
    headers.find((h) => (h.name || "").toLowerCase() === target.toLowerCase())?.value ?? "";

  const fromRaw = getHeader("From");
  const parsedFrom = parseFromHeader(fromRaw);
  const labelIds = raw.labelIds ?? [];

  const collected = {
    texts: [] as string[],
    htmls: [] as string[],
    attachments: [] as { filename: string; mimeType: string; size: number }[],
    inlineImages: [] as GmailInlineImage[],
  };
  collectParts(raw.payload, collected);

  let htmlBody = collected.htmls.join("\n").trim();
  for (const img of collected.inlineImages) {
    if (img.dataUri && htmlBody.includes(`cid:${img.cid}`)) {
      htmlBody = htmlBody.split(`cid:${img.cid}`).join(img.dataUri);
    }
  }

  return {
    id: raw.id,
    threadId: raw.threadId ?? raw.id,
    labelIds,
    subject: getHeader("Subject") || "(no subject)",
    fromRaw,
    fromName: parsedFrom.name,
    fromEmail: parsedFrom.email,
    toRaw: getHeader("To"),
    messageIdHeader: getHeader("Message-ID"),
    dateMs: Number(raw.internalDate || 0) || Date.now(),
    snippet: decodeHtmlEntities(raw.snippet ?? ""),
    isUnread: labelIds.includes("UNREAD"),
    isStarred: labelIds.includes("STARRED"),
    hasAttachments: collected.attachments.length > 0,
    attachments: collected.attachments,
    inlineImages: collected.inlineImages,
    textBody: collected.texts.join("\n\n").trim(),
    htmlBody,
  };
}

export function encodeRfc2822Email(input: {
  to: string;
  subject: string;
  body: string;
  cc?: string;
  inReplyTo?: string;
}): string {
  const lines = [
    `To: ${input.to.trim()}`,
    ...(input.cc?.trim() ? [`Cc: ${input.cc.trim()}`] : []),
    `Subject: ${input.subject.trim()}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    ...(input.inReplyTo?.trim()
      ? [`In-Reply-To: ${input.inReplyTo.trim()}`, `References: ${input.inReplyTo.trim()}`]
      : []),
    "",
    input.body,
  ];
  const raw = lines.join("\r\n");
  if (typeof Buffer !== "undefined") {
    return Buffer.from(raw, "utf8").toString("base64url");
  }
  const bytes = new TextEncoder().encode(raw);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
