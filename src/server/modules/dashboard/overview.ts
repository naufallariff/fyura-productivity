import "server-only";
import { findProfile } from "@/server/modules/user/repository";
import { readOverview } from "./repository";
import { withUser } from "@/server/db/tx";
import { requireRecord } from "@/server/core/errors";

export function getOverview(userId: string) {
  return withUser(userId, async (tx) => {
    const profile = requireRecord(await findProfile(tx, userId));
    const parts = new Intl.DateTimeFormat("en", {
      timeZone: profile.timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const part = (name: string) => parts.find((item) => item.type === name)!.value;
    const today = `${part("year")}-${part("month")}-${part("day")}`;
    return readOverview(tx, userId, today);
  });
}
