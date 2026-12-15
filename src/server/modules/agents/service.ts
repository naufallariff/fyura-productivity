import "server-only";
import { createAgentAuthorization } from "./authorization";
import { agentStore } from "./repository";
export const agentAuthorization = createAgentAuthorization(agentStore);
