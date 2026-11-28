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
export const eventsPatch = nonemptyPatch(
  eventsCreate.omit({ applicationId: true, kind: true, occurredAt: true }),
);
export const eventsQuery = listQuery.extend({ applicationId: uuid.optional() }).strict();
