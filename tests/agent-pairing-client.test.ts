import { describe, expect, it } from "vitest";
import { validatePairCallback } from "../src/server/mcp/pairing-client";
describe("local callback state binding", () => {
  it("requires exact state, path, bounded code and no duplicate/extra fields", () => {
    const state = "s".repeat(43),
      code = "c".repeat(43);
    const valid = new URL(`http://127.0.0.1:43210/fyura-pair?state=${state}&code=${code}`);
    expect(validatePairCallback(valid, state)).toBe(code);
    for (const url of [
      valid.href.replace(state, "x".repeat(43)),
      valid.href.replace("/fyura-pair", "/other"),
      valid.href + "&code=duplicate",
      valid.href.replace(code, "short"),
    ])
      expect(() => validatePairCallback(new URL(url), state)).toThrow();
  });
});
