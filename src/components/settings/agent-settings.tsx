import { Panel } from "@/components/ui/panel";
import { AgentPairing } from "./agent-pairing";

const clientConfig = JSON.stringify(
  {
    mcpServers: {
      "fyura-productivity": {
        command: "C:/dev/tools/node/node.exe",
        args: [
          "--import",
          "file:///C:/dev/apps/personal/fyura-productivity/node_modules/tsx/dist/loader.mjs",
          "C:/dev/apps/personal/fyura-productivity/src/server/mcp/stdio.ts",
        ],
        env: {
          TSX_TSCONFIG_PATH: "C:/dev/apps/personal/fyura-productivity/tsconfig.json",
          FYURA_MCP_ORIGIN: "http://localhost:3000",
          FYURA_MCP_PROFILE: "codex-orca",
        },
      },
    },
  },
  null,
  2,
);

export function AgentSettings() {
  return (
    <div className="settings-grid">
      <AgentPairing />
      <Panel title="Connect an AI agent" subtitle="Local MCP · stdio" className="full-span">
        <p>
          <strong>Not verified.</strong> This guide does not inspect your client or test its
          connection.
        </p>
        <ol>
          <li>Start Fyura separately. Use a local MCP client that can launch a stdio process.</li>
          <li>
            Add the configuration below to your client. Adjust the Node executable, absolute project
            paths and trusted app origin to match your machine. Dependencies must already be
            restored.
          </li>
          <li>
            Run the local mcp:pair command for this origin and client profile, then approve the
            matching fingerprint in this signed-in browser. The agent credential is protected by
            Windows DPAPI. Legacy FYURA_MCP_SESSION_COOKIE injection is optional compatibility only;
            do not extract a browser cookie or paste credentials into Settings, chat, config or
            logs.
          </li>
          <li>
            Restart the MCP process after changing its environment, then follow the verification
            checklist.
          </li>
        </ol>
        <pre
          tabIndex={0}
          aria-label="MCP client configuration without credentials"
          style={{ overflowX: "auto", maxWidth: "100%", fontSize: "0.8rem", padding: 16 }}
        >
          <code>{clientConfig}</code>
        </pre>
        <p className="panel-note">
          The example assumes the client inherits the private credential environment. Client
          configuration formats and secret injection differ. No credential is generated or stored
          here. These instructions do not need Save changes.
        </p>
      </Panel>
      <Panel
        title="Access & recommended rules"
        subtitle="Review tool permissions in your AI client."
      >
        <ul>
          <li>
            <code>fyura_describe</code>: current account timezone and supported mutation schemas.
          </li>
          <li>
            <code>fyura_read</code>: projects, columns, cards, recurring weekly slots, categories,
            job applications and statuses. Results can contain personal content.
          </li>
          <li>
            <code>fyura_change</code>: create/update cards, move cards, create/update recurring
            slots and create/update applications, including status.
          </li>
        </ul>
        <p>
          Require confirmation for each write, review exact IDs and changes, and start with reads.
          Names are search terms; resolve ambiguous matches before writing. Review all pages when
          searching.
        </p>
        <p>
          Paired credentials have server-enforced read-only or read-plus-seven-write scopes. Client
          confirmation remains required before writes; enabling a tool cannot elevate a read-only
          credential. Legacy session mode retains its existing account permissions.
        </p>
        <p className="panel-note">
          Finance, Notes, Private Room, Gmail, Calendar, actual activity logging and delete
          operations are outside this adapter’s scope. Weekly slots are recurring plans.
        </p>
      </Panel>
      <Panel
        title="Keep accounts separate"
        subtitle="Identity is bound to the account that approved pairing."
      >
        <p>
          Run a separate client profile and MCP process for each user, with a private environment
          and separate conversation history. Never share session credentials or switch identity by
          passing a user ID.
        </p>
        <p>
          Browser approval verifies session, Origin and allowlist. The dedicated agent API checks
          the hashed credential owner and scope on every call; repositories retain RLS. Real
          two-account PostgreSQL verification is still pending.
        </p>
        <p>
          Paired credentials expire after seven days without automatic renewal. Revoke an agent or
          all access above; signing out revokes all paired access. Pair again when needed. Removing
          local configuration alone does not revoke server access.
        </p>
      </Panel>
      <Panel title="Verify in your client" subtitle="Begin with discovery and reads.">
        <ol>
          <li>
            Initialize the server and list tools. Expect fyura_describe, fyura_read and
            fyura_change.
          </li>
          <li>Call fyura_describe. Check that the timezone matches your intended account.</li>
          <li>
            Call fyura_read for projects. Check expected records and UI links privately. An empty
            result can be valid; it does not establish identity or isolation.
          </li>
          <li>
            Only after confirmation, test a write in an authorized test account and check it in
            Fyura. Do not use owner data as a fixture.
          </li>
        </ol>
        <p>
          Missing credential: startup fails. 401: pair again after expiry or revoke. 403: check
          account access and granted scopes. Connection failure: check app origin, paths and running
          app. Keep diagnostic output free of credentials.
        </p>
        <p>
          After a timeout or uncertain write, reconcile reads before a new request ID. Retry
          protection is process-local and does not survive restart.
        </p>
      </Panel>
      <Panel title="Direct connection limits" subtitle="No remote MCP endpoint is exposed.">
        <p>
          The current adapter uses stdio and has no listening port. Settings cannot launch a local
          client process or confirm its connection. Clients that require a remote URL cannot connect
          to this adapter directly.
        </p>
        <p>
          A future Streamable HTTP integration requires a separate authenticated transport and
          credential lifecycle design. The app URL is not an MCP endpoint. Do not expose the local
          process or publish session credentials to create one.
        </p>
      </Panel>
    </div>
  );
}
