import { assertValid } from "@/server/core/validation";

export function validateScheduleItem(record: {
  startMinute: number;
  endMinute: number;
  endDayOffset?: number;
}) {
  const minutes = record.endMinute + (record.endDayOffset ?? 0) * 1440 - record.startMinute;
  assertValid(
    minutes > 0 && minutes <= 1440,
    "Agenda duration must be between one minute and one day",
  );
}
