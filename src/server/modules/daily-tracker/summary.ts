import "server-only";
import { z } from "zod";
import { withUser } from "@/server/db/tx";
import { assertValid, instant, parse } from "@/server/core/validation";
import { summarizeTimeBlocks } from "./metrics";
import { listSummaryBlocks } from "./repository";

const range = z
  .object({ from: instant, until: instant })
  .strict()
  .refine(
    (value) =>
      value.until > value.from && value.until.getTime() - value.from.getTime() <= 366 * 86400000,
  );

export async function getTimeSummary(userId: string, input: unknown) {
  const query = parse(range, input);
  // A current activity's entered future end is not evidence of elapsed work yet.
  const until = new Date(Math.min(query.until.getTime(), Date.now()));
  return withUser(userId, async (tx) => {
    const rows = await listSummaryBlocks(tx, userId, query.from, until);
    assertValid(rows.length <= 10000, "Choose a smaller reporting interval");
    return { from: query.from, until, ...summarizeTimeBlocks(rows, query.from, until) };
  });
}
