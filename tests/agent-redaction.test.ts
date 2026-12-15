import { describe, expect, it, vi } from "vitest";
const captured = vi.hoisted(
  () => [] as Array<{ beforeSend: (event: Record<string, unknown>) => Record<string, unknown> }>,
);
vi.mock("@sentry/nextjs", () => ({
  init: (options: (typeof captured)[number]) => captured.push(options),
  captureRouterTransitionStart: vi.fn(),
}));
import "../src/sentry.server.config";
import "../src/sentry.edge.config";
import "../src/instrumentation-client";
import { redact } from "../src/server/observability/redact";
describe("pairing secrets never leave error reporting", () => {
  it("removes request body, headers, cookies and URL query in all three Sentry configs", () => {
    expect(captured).toHaveLength(3);
    for (const config of captured) {
      const result = config.beforeSend({
        request: {
          url: "https://example.test/api/agent/redeem?code=sensitive",
          data: { verifier: "sensitive" },
          headers: { authorization: "sensitive" },
          cookies: { session: "sensitive" },
          query_string: "code=sensitive",
        },
      });
      expect(JSON.stringify(result)).not.toContain("sensitive");
    }
  });
  it("redacts PKCE verifier keys", () => {
    expect(
      JSON.stringify(redact({ verifier: "private-proof", code: "private-code" })),
    ).not.toContain("private-");
  });
});
