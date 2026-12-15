import { createHash, randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdir, readFile, writeFile, rename, unlink } from "node:fs/promises";
import { join } from "node:path";
import { homedir } from "node:os";
import { z } from "zod";

const credentialSchema = z
  .object({
    origin: z.string(),
    profile: z.string(),
    token: z.string().regex(/^fya_[A-Za-z0-9_-]{43}$/),
    expiresAt: z.iso.datetime(),
  })
  .strict();
export type StoredAgentCredential = z.infer<typeof credentialSchema>;
export function trustedAgentOrigin(value: string) {
  const u = new URL(value);
  if (
    u.username ||
    u.password ||
    u.pathname !== "/" ||
    u.search ||
    u.hash ||
    !(
      u.protocol === "https:" ||
      (u.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname))
    )
  )
    throw Error("Invalid trusted agent origin");
  return u.origin;
}
export function credentialPath(
  origin: string,
  profile: string,
  base = join(
    process.env.LOCALAPPDATA ?? join(homedir(), "AppData/Local"),
    "Fyura",
    "AgentCredentials",
  ),
) {
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(profile)) throw Error("Invalid credential profile");
  return join(
    base,
    createHash("sha256")
      .update(trustedAgentOrigin(origin) + "\n" + profile)
      .digest("hex") + ".dpapi",
  );
}
function dpapi(input: Buffer, operation: "Protect" | "Unprotect") {
  if (process.platform !== "win32") throw Error("Windows DPAPI is required; no plaintext fallback");
  const ps = join(
    process.env.SystemRoot ?? "C:/Windows",
    "System32/WindowsPowerShell/v1.0/powershell.exe",
  );
  const command =
    "Add-Type -AssemblyName System.Security; $data=[Convert]::FromBase64String([Console]::In.ReadToEnd()); $entropy=[Text.Encoding]::UTF8.GetBytes('Fyura.Agent.v1'); [Console]::Out.Write([Convert]::ToBase64String([Security.Cryptography.ProtectedData]::" +
    operation +
    "($data,$entropy,[Security.Cryptography.DataProtectionScope]::CurrentUser)))";
  const result = spawnSync(ps, ["-NoProfile", "-NonInteractive", "-Command", command], {
    input: input.toString("base64"),
    encoding: "utf8",
    windowsHide: true,
    timeout: 8000,
    maxBuffer: 64 * 1024,
  });
  if (result.status !== 0 || result.error) throw Error("Private credential protection failed");
  return Buffer.from(result.stdout.trim(), "base64");
}
export async function saveAgentCredential(value: StoredAgentCredential, base?: string) {
  const input = credentialSchema.parse(value);
  const path = credentialPath(input.origin, input.profile, base);
  const tmp = path + "." + randomUUID() + ".tmp";
  const encrypted = dpapi(Buffer.from(JSON.stringify(input)), "Protect");
  await mkdir(join(path, ".."), { recursive: true, mode: 0o700 });
  try {
    await writeFile(tmp, encrypted, { flag: "wx", mode: 0o600 });
    await rename(tmp, path);
  } finally {
    await unlink(tmp).catch(() => {});
  }
}
export async function loadAgentCredential(
  origin: string,
  profile: string,
  base?: string,
): Promise<StoredAgentCredential | null> {
  let encrypted: Buffer;
  try {
    encrypted = await readFile(credentialPath(origin, profile, base));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw Error("Private credential is unavailable");
  }
  if (encrypted.length > 16384) throw Error("Invalid protected credential");
  const input = credentialSchema.parse(JSON.parse(dpapi(encrypted, "Unprotect").toString("utf8")));
  if (
    input.origin !== trustedAgentOrigin(origin) ||
    input.profile !== profile ||
    new Date(input.expiresAt) <= new Date()
  )
    throw Error("Agent credential expired or has a different binding");
  return input;
}
