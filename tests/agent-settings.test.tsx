import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AgentSettings } from "../src/components/settings/agent-settings";

describe("Agent connection guide", () => {
  it("offers a stdio config without collecting credentials or claiming a connection", () => {
    const html = renderToStaticMarkup(<AgentSettings />);
    expect(html).toContain("fyura-productivity");
    expect(html).toContain("TSX_TSCONFIG_PATH");
    expect(html).toContain("FYURA_MCP_SESSION_COOKIE");
    expect(html).toContain("Not verified");
    expect(html).not.toMatch(/<input|<textarea|type=\"password\"/);
    expect(html).not.toContain("document.cookie");
  });
  it("explains isolation, limited scope and safe verification", () => {
    const html = renderToStaticMarkup(<AgentSettings />);
    for (const text of [
      "fyura_describe",
      "fyura_read",
      "fyura_change",
      "Private Room",
      "401",
      "403",
      "reconcile",
      "separate",
      "confirmation",
      "Streamable HTTP",
    ]) {
      expect(html).toContain(text);
    }
  });
});
