export interface AgentPairRequest {
  challenge: string;
  callback: string;
  state: string;
  name: string;
}
export function readAgentPairRequest(query: URLSearchParams): AgentPairRequest | null {
  if (query.get("agent_pair") !== "1") return null;
  const challenge = query.get("challenge") ?? "",
    callback = query.get("callback") ?? "",
    state = query.get("state") ?? "",
    name = query.get("name") ?? "";
  const url = new URL(callback);
  if (
    !/^[A-Za-z0-9_-]{43}$/.test(challenge) ||
    !/^[A-Za-z0-9_-]{43}$/.test(state) ||
    !name.trim() ||
    name.length > 80 ||
    callback.length > 160 ||
    url.protocol !== "http:" ||
    url.hostname !== "127.0.0.1" ||
    Number(url.port) < 1024 ||
    Number(url.port) > 65535 ||
    url.pathname !== "/fyura-pair" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw Error("Invalid pairing request; start again in your terminal");
  return { challenge, callback, state, name };
}
