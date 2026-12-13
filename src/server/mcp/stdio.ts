import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createProductivityServer } from "./server";

async function main() {
  const server = createProductivityServer({
    origin: process.env.FYURA_MCP_ORIGIN ?? "http://localhost:3000",
    session: process.env.FYURA_MCP_SESSION_COOKIE ?? "",
  });
  await server.connect(new StdioServerTransport());
}
main().catch(() => {
  console.error("Fyura MCP could not start. Check origin and private session configuration.");
  process.exitCode = 1;
});
