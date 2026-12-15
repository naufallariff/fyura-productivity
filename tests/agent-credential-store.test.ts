import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  credentialPath,
  loadAgentCredential,
  saveAgentCredential,
  trustedAgentOrigin,
} from "../src/server/mcp/credential-store";
describe("private credential origin/profile binding", () => {
  it("rejects unsafe origins and path-traversal profiles", () => {
    for (const url of [
      "http://evil.example",
      "https://user:secret@example.com",
      "https://example.com/path",
    ])
      expect(() => trustedAgentOrigin(url)).toThrow();
    expect(() => credentialPath("https://example.com", "../other")).toThrow();
  });
  it.skipIf(process.platform !== "win32")(
    "roundtrips only a new synthetic DPAPI fixture without plaintext files",
    async () => {
      const base = await mkdtemp(join(tmpdir(), "fyura-dpapi-test-"));
      try {
        const c = {
          origin: "http://127.0.0.1:43210",
          profile: "synthetic-a",
          token: "fya_" + randomBytes(32).toString("base64url"),
          expiresAt: new Date(Date.now() + 60000).toISOString(),
        };
        await saveAgentCredential(c, base);
        expect((await loadAgentCredential(c.origin, c.profile, base))?.token).toBe(c.token);
        expect(
          (await readFile(credentialPath(c.origin, c.profile, base))).includes(
            Buffer.from(c.token),
          ),
        ).toBe(false);
        expect(await loadAgentCredential(c.origin, "synthetic-b", base)).toBeNull();
        expect(await loadAgentCredential("http://127.0.0.1:43211", c.profile, base)).toBeNull();
      } finally {
        await rm(base, { recursive: true, force: true });
      }
    },
    15000,
  );
});
