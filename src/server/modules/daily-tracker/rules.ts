import { assertValid } from "@/server/core/validation";

export function validateTimeBlock(record: { startedAt: Date; endedAt: Date }, now = new Date()) {
  assertValid(record.endedAt > record.startedAt, "End must follow start");
  assertValid(record.startedAt <= now, "Time blocks record past or ongoing activity");
}
