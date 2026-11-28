import { beforeEach, expect, it, vi } from "vitest";
import { DomainError } from "@/server/core/errors";
const mocks = vi.hoisted(() => ({ auth: vi.fn(), getAccount: vi.fn() }));
vi.mock("@/server/auth/auth", () => ({ auth: mocks.auth }));
vi.mock("@/server/config/env", () => ({ env: { ALLOWED_EMAILS: ["owner@example.com"] } }));
vi.mock("@/server/modules/user/service", () => ({ getAccount: mocks.getAccount }));
import { currentAccount } from "@/server/auth/account";
beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({
    user: { id: "a0000000-0000-4000-8000-000000000001", email: "owner@example.com" },
  });
});
it("treats a session referencing a removed account as signed out", async () => {
  mocks.getAccount.mockRejectedValue(new DomainError("NOT_FOUND", "Record not found"));
  expect(await currentAccount()).toBeNull();
});
it("does not hide database failures as a signed-out session", async () => {
  mocks.getAccount.mockRejectedValue(new Error("Database unavailable"));
  await expect(currentAccount()).rejects.toThrow("Database unavailable");
});
it("does not load account data for a disallowed session", async () => {
  mocks.auth.mockResolvedValue({
    user: { id: "a0000000-0000-4000-8000-000000000001", email: "other@example.com" },
  });
  expect(await currentAccount()).toBeNull();
  expect(mocks.getAccount).not.toHaveBeenCalled();
});
