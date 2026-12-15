import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createProductivityServer } from "./server";
import { loadAgentCredential, trustedAgentOrigin } from "./credential-store";

async function main() {
  const origin = trustedAgentOrigin(process.env.FYURA_MCP_ORIGIN ?? "http://localhost:3000");
  // Existing explicitly injected session mode remains compatible; pairing never extracts one.
  const session = process.env.FYURA_MCP_SESSION_COOKIE;
  const credential = session
    ? null
    : await loadAgentCredential(origin, process.env.FYURA_MCP_PROFILE ?? "codex-orca");
  if (!session && !credential) throw new Error("Agent pairing required");
  const server = createProductivityServer({
    origin,
    ...(session ? { session } : { agentToken: credential!.token }),
  });
  await server.connect(new StdioServerTransport());
}
main().catch(() => {
  console.error(
    "FYURA_AUTH_REQUIRED: pair this client profile in Fyura Settings; no credential printed.",
  );
  process.exitCode = 1;
});
