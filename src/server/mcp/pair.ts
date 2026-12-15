import { pairAgent } from "./pairing-client";
const args = process.argv.slice(2);
const option = (name: string, fallback: string) => {
  const i = args.indexOf(name);
  return i < 0 ? fallback : (args[i + 1] ?? "");
};
pairAgent({
  origin: option("--origin", "https://fyura-productivity.vercel.app"),
  profile: option("--profile", "codex-orca"),
  announce(url, fingerprint) {
    console.log("Open this public approval URL in your signed-in browser:");
    console.log(url);
    console.log(
      "Compare pairing fingerprint: " + fingerprint + ". Waiting at most five minutes; no polling.",
    );
  },
}).then(
  () =>
    console.log(
      "Agent credential saved with Windows DPAPI for this client profile. Restart this MCP client.",
    ),
  () => {
    console.error(
      "Pairing failed or expired. No credential printed; review Settings before starting again.",
    );
    process.exitCode = 1;
  },
);
