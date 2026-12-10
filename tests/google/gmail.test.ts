import { describe, expect, it } from "vitest";
import {
  buildGmailSearchQuery,
  decodeGmailMessage,
  encodeRfc2822Email,
} from "@/shared/google/gmail";

function toB64Url(str: string): string {
  return Buffer.from(str, "utf8").toString("base64url");
}

describe("gmail MIME parser, query builder, and RFC2822 encoder", () => {
  it("builds category & filter search queries accurately", () => {
    expect(buildGmailSearchQuery({ category: "primary" })).toBe("in:inbox category:primary");
    expect(buildGmailSearchQuery({ category: "promotions", unreadOnly: true })).toBe(
      "in:inbox category:promotions is:unread",
    );
    expect(
      buildGmailSearchQuery({
        category: "starred",
        hasAttachment: true,
        text: "vercel",
      }),
    ).toBe("is:starred has:attachment vercel");
    expect(buildGmailSearchQuery({ category: "sent", text: "invoice" })).toBe("in:sent invoice");
  });

  it("decodes nested multipart Gmail messages extracting HTML, text, and metadata", () => {
    const rawMsg = {
      id: "msg-123",
      threadId: "thr-456",
      labelIds: ["INBOX", "UNREAD", "STARRED", "CATEGORY_PRIMARY"],
      snippet: "Hello Naufal, your preview is live.",
      internalDate: "1796910000000",
      payload: {
        mimeType: "multipart/alternative",
        headers: [
          { name: "Subject", value: "Hermes Agent v1.0 Update" },
          { name: "From", value: "Nous Research <updates@mail.nousresearch.com>" },
          { name: "To", value: "naufal@example.com" },
          { name: "Message-ID", value: "<abc@nousresearch.com>" },
        ],
        parts: [
          {
            mimeType: "text/plain",
            body: { data: toB64Url("Plain text body") },
          },
          {
            mimeType: "text/html",
            body: { data: toB64Url("<h1>Hermes v1.0</h1><p>Welcome</p><script>alert(1)</script>") },
          },
        ],
      },
    };

    const decoded = decodeGmailMessage(rawMsg);
    expect(decoded.subject).toBe("Hermes Agent v1.0 Update");
    expect(decoded.fromName).toBe("Nous Research");
    expect(decoded.fromEmail).toBe("updates@mail.nousresearch.com");
    expect(decoded.isUnread).toBe(true);
    expect(decoded.isStarred).toBe(true);
    expect(decoded.textBody).toBe("Plain text body");
    expect(decoded.htmlBody).toContain("<h1>Hermes v1.0</h1>");
    // Script tags must be stripped from sanitized HTML
    expect(decoded.htmlBody).not.toContain("<script>");
  });

  it("encodes valid base64url RFC2822 emails for send & reply", () => {
    const raw = encodeRfc2822Email({
      to: "alice@example.com",
      subject: "Re: Project Sync",
      body: "Sounds good, let's meet at 10 AM.",
      inReplyTo: "<msg-1@example.com>",
    });
    const text = Buffer.from(raw, "base64url").toString("utf8");
    expect(text).toContain("To: alice@example.com");
    expect(text).toContain("Subject: Re: Project Sync");
    expect(text).toContain("In-Reply-To: <msg-1@example.com>");
    expect(text).toContain("Sounds good, let's meet at 10 AM.");
  });
});
