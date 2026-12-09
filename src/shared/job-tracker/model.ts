export type Outcome = "open" | "successful" | "unsuccessful" | "withdrawn";
export interface JobStatus {
  id: string;
  name: string;
  outcome: Outcome;
  position: number;
}
export const STANDARD_STATUSES: Omit<JobStatus, "id">[] = [
  { name: "Saved", outcome: "open", position: 0 },
  { name: "Applied", outcome: "open", position: 1 },
  { name: "Screening", outcome: "open", position: 2 },
  { name: "Interview", outcome: "open", position: 3 },
  { name: "Offer", outcome: "successful", position: 4 },
  { name: "Rejected", outcome: "unsuccessful", position: 5 },
  { name: "Withdrawn", outcome: "withdrawn", position: 6 },
];
export interface Application {
  id: string;
  company: string;
  role: string;
  status: string;
  workArrangement: string | null;
  location: string | null;
  listingUrl: string | null;
  descriptionArchiveUrl: string | null;
  cvVersion: string | null;
  expectedSalary: string | null;
  appliedOn: string | null;
  followUpOn: string | null;
  recruiterName: string | null;
  recruiterContact: string | null;
  notes: string | null;
  postMortem: string | null;
  archivedAt: string | null;
}
export interface JobEvent {
  id: string;
  applicationId: string;
  kind: "NOTE" | "APPLICATION_SUBMITTED" | "STATUS_CHANGED" | "FOLLOW_UP";
  occurredAt: string;
  createdAt: string;
  fromStatus: string | null;
  toStatus: string | null;
  notes: string | null;
}
export function pipelineNames(statuses: JobStatus[], applications: Application[]) {
  return [
    ...new Set([
      ...statuses
        .toSorted((a, b) => a.position - b.position || a.name.localeCompare(b.name))
        .map((s) => s.name),
      ...applications.map((a) => a.status).toSorted(),
    ]),
  ];
}
export const inactiveFollowUpOutcomes = ["unsuccessful", "withdrawn"] as const;

export function hasPendingFollowUp(
  application: Application,
  outcomes: ReadonlyMap<string, Outcome>,
): application is Application & { followUpOn: string } {
  const outcome = outcomes.get(application.status);
  return (
    !!application.followUpOn &&
    !application.archivedAt &&
    !inactiveFollowUpOutcomes.some((inactive) => inactive === outcome)
  );
}

export function jobMetrics(applications: Application[], statuses: JobStatus[], today: string) {
  const active = applications.filter((a) => !a.archivedAt);
  const outcomes = new Map(statuses.map((s) => [s.name, s.outcome]));
  return {
    total: active.length,
    open: active.filter((a) => outcomes.get(a.status) === "open").length,
    successful: active.filter((a) => outcomes.get(a.status) === "successful").length,
    due: active.filter((a) => hasPendingFollowUp(a, outcomes) && a.followUpOn <= today).length,
    unclassified: active.filter((a) => !outcomes.has(a.status)).length,
  };
}
export function linkOverview(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return { href: url.href, host: url.hostname, path: url.pathname };
  } catch {
    return null;
  }
}
