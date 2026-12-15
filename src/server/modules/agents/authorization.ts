import { createHash, randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { DomainError } from "@/server/core/errors";
import { parse, uuid } from "@/server/core/validation";

export const hashAgentSecret = (value: string) => createHash("sha256").update(value).digest("hex");
const proof = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const callbackSchema = z
  .string()
  .max(160)
  .refine((value) => {
    try {
      const u = new URL(value);
      return (
        u.protocol === "http:" &&
        u.hostname === "127.0.0.1" &&
        Number(u.port) >= 1024 &&
        Number(u.port) <= 65535 &&
        u.pathname === "/fyura-pair" &&
        !u.search &&
        !u.hash &&
        !u.username &&
        !u.password
      );
    } catch {
      return false;
    }
  }, "A bound loopback callback is required");
export const authorizeAgentSchema = z
  .object({
    challenge: proof,
    callback: callbackSchema,
    name: z.string().trim().min(1).max(80),
    canWrite: z.boolean(),
  })
  .strict();
const redemptionSchema = z
  .object({ code: proof, verifier: proof, callback: callbackSchema })
  .strict();

export interface AgentGrant {
  id: string;
  userId: string;
  tokenHash: string;
  name: string;
  canWrite: boolean;
  expiresAt: Date;
  revokedAt: Date | null;
}
export interface AgentPair {
  userId: string;
  codeHash: string;
  challenge: string;
  callback: string;
  name: string;
  canWrite: boolean;
  expiresAt: Date;
}
export interface AgentStore {
  issue(pair: AgentPair): Promise<void>;
  redeem(
    codeHash: string,
    challenge: string,
    callback: string,
    grant: AgentGrant,
    now: Date,
  ): Promise<AgentGrant | undefined>;
  lookup(tokenHash: string): Promise<AgentGrant | undefined>;
  list(userId: string): Promise<AgentGrant[]>;
  revoke(userId: string, id: string, now: Date): Promise<void>;
  revokeAll(userId: string, now: Date): Promise<void>;
}
export function createAgentAuthorization(store: AgentStore, now = () => new Date()) {
  return {
    async authorize(userId: string, input: unknown) {
      parse(uuid, userId);
      const value = parse(authorizeAgentSchema, input);
      const code = randomBytes(32).toString("base64url");
      await store.issue({
        ...value,
        userId,
        codeHash: hashAgentSecret(code),
        expiresAt: new Date(+now() + 60_000),
      });
      return { code, callback: value.callback };
    },
    async redeem(input: unknown) {
      const value = parse(redemptionSchema, input);
      const token = "fya_" + randomBytes(32).toString("base64url");
      const grant = await store.redeem(
        hashAgentSecret(value.code),
        createHash("sha256").update(value.verifier).digest("base64url"),
        value.callback,
        {
          id: randomUUID(),
          userId: "",
          name: "",
          canWrite: false,
          tokenHash: hashAgentSecret(token),
          expiresAt: new Date(+now() + 7 * 86400_000),
          revokedAt: null,
        },
        now(),
      );
      if (!grant) throw new DomainError("UNAUTHORIZED", "Pairing expired, invalid or already used");
      return { token, expiresAt: grant.expiresAt.toISOString(), canWrite: grant.canWrite };
    },
    async authenticate(token: string, write = false) {
      if (!/^fya_[A-Za-z0-9_-]{43}$/.test(token))
        throw new DomainError("UNAUTHORIZED", "Agent credential required");
      const grant = await store.lookup(hashAgentSecret(token));
      if (!grant || grant.revokedAt || grant.expiresAt <= now())
        throw new DomainError("UNAUTHORIZED", "Agent credential expired or revoked");
      if (write && !grant.canWrite)
        throw new DomainError("FORBIDDEN", "Agent credential is read-only");
      return grant;
    },
  };
}
