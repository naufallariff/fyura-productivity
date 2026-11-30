import { z } from "zod";
import {
  uuid,
  title,
  text,
  instant,
  dateOnly,
  listQuery,
  nonemptyPatch,
  position,
} from "@/server/core/validation";

const relaxedRequiredText = (length: number) =>
  z
    .string()
    .trim()
    .max(length)
    .transform((value) => value || "-");

const relaxedLinkText = z
  .string()
  .trim()
  .max(2000)
  .refine(
    (value) => !/^(?:javascript|data|vbscript):/i.test(value),
    "Unsafe URL scheme is not allowed",
  )
  .transform((value) => value || null)
  .nullable()
  .optional();

export const applicationsCreate = z
  .object({
    company: relaxedRequiredText(160).default("-"),
    role: relaxedRequiredText(160).default("-"),
    status: relaxedRequiredText(80).default("-"),
    workArrangement: text(80),
    location: text(200),
    listingUrl: relaxedLinkText,
    descriptionArchiveUrl: relaxedLinkText,
    cvVersion: text(200),
    expectedSalary: text(500),
    appliedOn: dateOnly.nullable().optional(),
    followUpOn: dateOnly.nullable().optional(),
    recruiterName: text(200),
    recruiterContact: text(1000),
    notes: text(),
    postMortem: text(),
    archivedAt: instant.nullable().optional(),
  })
  .strict();
export const applicationsPatch = nonemptyPatch(applicationsCreate);
export const applicationsQuery = listQuery
  .extend({ status: title(80).optional(), followUpBefore: dateOnly.optional() })
  .strict();

export const eventsCreate = z
  .object({
    applicationId: uuid,
    kind: z.enum(["APPLICATION_SUBMITTED", "FOLLOW_UP", "NOTE"]),
    occurredAt: instant,
    notes: text(10000),
  })
  .strict();
export const eventsPatch = nonemptyPatch(eventsCreate.omit({ applicationId: true, kind: true }));
export const eventsQuery = listQuery.extend({ applicationId: uuid.optional() }).strict();

const statusOutcome = z.enum(["open", "successful", "unsuccessful", "withdrawn"]);
export const statusCreate = z
  .object({
    name: title(80),
    outcome: statusOutcome.default("open"),
    position: position.default(0),
  })
  .strict();
export const statusPatch = nonemptyPatch(statusCreate.extend({ outcome: statusOutcome, position }));
export const statusQuery = listQuery;
export const changeSchema = z
  .object({
    expectedStatus: title(80),
    expectedFollowUpOn: dateOnly.nullable(),
    changes: applicationsPatch,
    occurredAt: instant,
    notes: text(10000),
  })
  .strict();
export const followUpSchema = z
  .object({
    expectedFollowUpOn: dateOnly.nullable(),
    followUpOn: dateOnly.nullable(),
    occurredAt: instant,
    notes: text(9000),
  })
  .strict();
