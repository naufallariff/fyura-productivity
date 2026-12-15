import { createServer } from "node:http";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { saveAgentCredential, trustedAgentOrigin } from "./credential-store";
import { readBoundedJson, REDEEM_RESPONSE_BYTES } from "./bounded-json";

export function validatePairCallback(url: URL, state: string) {
  const returned = url.searchParams.get("state") ?? "";
  const code = url.searchParams.get("code") ?? "";
  if (
    url.pathname !== "/fyura-pair" ||
    returned.length !== state.length ||
    !timingSafeEqual(Buffer.from(returned), Buffer.from(state)) ||
    !/^[A-Za-z0-9_-]{43}$/.test(code)
  )
    throw Error("Invalid pairing callback");
  if ([...url.searchParams.keys()].length !== 2)
    throw Error("Unexpected pairing callback parameters");
  return code;
}
export async function pairAgent(options: {
  origin: string;
  profile: string;
  announce: (url: string, fingerprint: string) => void;
  credentialBase?: string;
  timeoutMs?: number;
}) {
  const origin = trustedAgentOrigin(options.origin);
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(options.profile)) throw Error("Invalid client profile");
  const verifier = randomBytes(32).toString("base64url"),
    state = randomBytes(32).toString("base64url"),
    challenge = createHash("sha256").update(verifier).digest("base64url");
  let callback = "",
    used = false,
    attempts = 0;
  await new Promise<void>((resolve, reject) => {
    const finish = (error?: Error) => {
      clearTimeout(timer);
      server.close();
      server.closeAllConnections();
      if (error) reject(error);
      else resolve();
    };
    const server = createServer(async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("Referrer-Policy", "no-referrer");
      try {
        if (++attempts > 16) throw Error("Pairing callback limit exceeded");
        if (
          used ||
          req.method !== "GET" ||
          (req.url?.length ?? 0) > 1024 ||
          req.headers.host !== new URL(callback).host ||
          (req.headers.origin && req.headers.origin !== origin)
        )
          throw Error("Invalid pairing callback");
        const code = validatePairCallback(new URL(req.url!, callback), state);
        used = true;
        const response = await fetch(origin + "/api/agent/redeem", {
          method: "POST",
          redirect: "error",
          headers: { "Content-Type": "application/json", origin },
          body: JSON.stringify({ code, verifier, callback }),
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok)
          throw Error("Pairing redemption failed; start a new pairing and review Settings");
        const { data } = await readBoundedJson<{ data: { token: string; expiresAt: string } }>(
          response,
          REDEEM_RESPONSE_BYTES,
        );
        await saveAgentCredential(
          { origin, profile: options.profile, token: data.token, expiresAt: data.expiresAt },
          options.credentialBase,
        );
        res.end("Pairing complete. Close this tab and return to your terminal.");
        // Let the small response flush; no heartbeat or long-lived local service remains.
        res.on("finish", () => finish());
      } catch {
        res.statusCode = 400;
        res.end("Pairing failed. Return to the terminal; no credential is shown here.");
        if (used || attempts > 16)
          res.on("finish", () => finish(Error("Pairing failed; check Settings and start again")));
      }
    });
    const timer = setTimeout(
      () => finish(Error("Pairing expired; no automatic retry")),
      Math.min(options.timeoutMs ?? 300000, 300000),
    );
    server.on("error", () => finish(Error("Could not bind the loopback pairing callback")));
    server.listen(0, "127.0.0.1", () => {
      const port = (server.address() as { port: number }).port;
      callback = `http://127.0.0.1:${port}/fyura-pair`;
      const approval = new URL("/settings", origin);
      for (const [k, v] of Object.entries({
        agent_pair: "1",
        challenge,
        callback,
        state,
        name: options.profile,
      }))
        approval.searchParams.set(k, v);
      options.announce(approval.href, challenge.slice(0, 8));
    });
  });
}
