import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AgentPairApproval } from "../src/components/settings/agent-pairing";
import { readAgentPairRequest } from "../src/shared/agents/pairing";
describe("pairing approval UI", () => {
  it("starts without write grant or confirmation and shows public fingerprint only", () => {
    const html = renderToStaticMarkup(
      <AgentPairApproval
        pair={{
          name: "Codex",
          challenge: "a".repeat(43),
          state: "s".repeat(43),
          callback: "http://127.0.0.1:43210/fyura-pair",
        }}
        busy={false}
        approve={() => {}}
      />,
    );
    expect(html).toContain("aaaaaaaa");
    expect(html).toContain("disabled");
    expect(html).not.toContain("checked=");
    expect(html).not.toContain('type="password"');
    expect(html).not.toContain("fya_");
    expect(html).toContain("seven days");
  });
  it("rejects malformed pairing URL before approval", () => {
    expect(readAgentPairRequest(new URLSearchParams())).toBeNull();
    expect(() =>
      readAgentPairRequest(
        new URLSearchParams({
          agent_pair: "1",
          challenge: "bad",
          callback: "https://evil.example",
          state: "bad",
          name: "A",
        }),
      ),
    ).toThrow();
  });
});
