import { z } from "zod";
import {
  uuid,
  title,
  text,
  instant,
  dateOnly,
  httpsUrl,
  listQuery,
  nonemptyPatch,
  position,
} from "@/server/core/validation";

export const applicationsCreate = z
  .object({
    company: title(160),
    role: title(160),
    status: title(80),
    workArrangement: text(80),
    location: text(200),
    listingUrl: httpsUrl.nullable().optional(),
    descriptionArchiveUrl: httpsUrl.nullable().optional(),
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
