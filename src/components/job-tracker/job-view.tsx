"use client";
import { ScrollHistory } from "@/components/ui/scroll-history";
import { useEffect, useRef, useState } from "react";
import { Plus, RefreshCw, Search } from "lucide-react";
import { PageHeading } from "@/components/foundation/page-heading";
import { Button, IconButton } from "@/components/ui/button";
import { Field, Input, Select, Switch } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";
import { Dialog } from "@/components/ui/dialog";
import { localDate } from "@/shared/daily-tracker/model";
import {
  hasPendingFollowUp,
  jobMetrics,
  pipelineNames,
  type Application,
} from "@/shared/job-tracker/model";
import { jobCommand, writeJob } from "@/client/job-tracker";
import { ApplicationEditor, UrlOverview } from "./application-editor";
import { Timeline } from "./timeline";
import { StatusManager } from "./status-manager";
import { useJobWorkspace, type JobsBootstrapPayload } from "./use-job-workspace";
import { ApplicationCollection } from "./application-collection";
import { JobSheetsConnection } from "./sheets-connection";
import "@/styles/modules/jobs.css";
type Modal =
  { type: "create" } | { type: "statuses" } | { type: "detail" | "edit"; id: string } | null;
export function JobView({
  timezone,
  initialData,
}: {
  timezone: string;
  initialData?: JobsBootstrapPayload;
}) {
  const workspace = useJobWorkspace(initialData);
  const { applications, statuses, loading, error, reload, applyOptimistic } = workspace;
  const [search, setSearch] = useState(""),
    [status, setStatus] = useState(""),
    [view, setView] = useState("table"),
    [sort, setSort] = useState("company"),
    [archive, setArchive] = useState(false);
  const [modal, setModal] = useState<Modal>(null),
    [busy, setBusy] = useState(false),
    [actionError, setActionError] = useState(""),
    [confirm, setConfirm] = useState<"delete" | "archive" | null>(null);
  const [today, setToday] = useState(() => localDate(new Date(), timezone));
  const lock = useRef(false);
  useEffect(() => {
    const update = () => setToday(localDate(new Date(), timezone));
    const timer = setInterval(update, 60000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, [timezone]);
  const selected = modal && "id" in modal ? applications.find((a) => a.id === modal.id) : undefined;
  const names = pipelineNames(statuses, applications),
    metrics = jobMetrics(applications, statuses, today);
  const visible = applications
    .filter(
      (a) =>
        Boolean(a.archivedAt) === archive &&
        (!status || a.status === status) &&
        [a.company, a.role, a.location, a.status, a.recruiterName, a.notes].some((value) =>
          value?.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
        ),
    )
    .toSorted((a, b) =>
      sort === "followUpOn"
        ? (a.followUpOn ?? "9999").localeCompare(b.followUpOn ?? "9999") ||
          a.company.localeCompare(b.company)
        : sort === "appliedOn"
          ? (b.appliedOn ?? "").localeCompare(a.appliedOn ?? "") ||
            a.company.localeCompare(b.company)
          : a.company.localeCompare(b.company) || a.id.localeCompare(b.id),
    );
  const outcomes = new Map(statuses.map(({ name, outcome }) => [name, outcome]));
  const followUps = applications
    .filter((a) => hasPendingFollowUp(a, outcomes))
    .toSorted((a, b) => a.followUpOn.localeCompare(b.followUpOn) || a.id.localeCompare(b.id));
  const stageCounts = names
    .map((stageName, index) => ({
      name: stageName,
      count: applications.filter((a) => !a.archivedAt && a.status === stageName).length,
      toneIndex: index % 6,
    }))
    .filter((item) => item.count > 0);
  const activeStageTotal = stageCounts.reduce((sum, item) => sum + item.count, 0);
  function close() {
    if (!busy) {
      setModal(null);
      setConfirm(null);
      setActionError("");
    }
  }
  function open(value: Modal) {
    setModal(value);
    setConfirm(null);
    setActionError("");
  }
  function detailAction() {
    if (lock.current || !selected) return;
    lock.current = true;
    const target = selected;
    const actionKind = confirm;
    const nextArchivedAt = target.archivedAt ? null : new Date().toISOString();
    setModal(null);
    setConfirm(null);
    setActionError("");
    void applyOptimistic(
      (current) => ({
        ...current,
        applications:
          actionKind === "delete"
            ? current.applications.filter((item) => item.id !== target.id)
            : current.applications.map((item) =>
                item.id === target.id ? { ...item, archivedAt: nextArchivedAt } : item,
              ),
      }),
      () =>
        actionKind === "delete"
          ? writeJob("job-applications", "DELETE", undefined, target.id)
          : writeJob("job-applications", "PATCH", { archivedAt: nextArchivedAt }, target.id),
    )
      .catch((failure) => {
        setActionError(
          failure instanceof Error ? failure.message : "Unable to update application.",
        );
      })
      .finally(() => {
        lock.current = false;
      });
  }
  return (
    <div className="job-workspace">
      <PageHeading title="Job tracker" description="Applications, stages, and follow-ups." />

      <div className="job-hero-actions">
        <Button disabled={loading || !!error} onClick={() => open({ type: "create" })}>
          <Plus size={16} aria-hidden="true" />
          Add application
        </Button>
      </div>
      <div className="job-metrics">
        {[
          ["Applications", metrics.total, "Unarchived records"],
          ["Open pipeline", metrics.open, `${metrics.unclassified} unclassified`],
          ["Successful", metrics.successful, "By your status classification"],
          ["Follow-ups due", metrics.due, `Scheduled on or before ${today}`],
        ].map(([label, value, hint], i) => (
          <Panel key={label} className={`job-metric job-metric--${i}`}>
            <span>{label}</span>
            <strong>{loading || error ? "-" : value}</strong>
            <small>{hint}</small>
          </Panel>
        ))}
      </div>
      <Panel className="job-main">
        <header className="job-toolbar">
          <div>
            <h2>Applications</h2>
            <p className="job-muted">Manual records. Your stages, your pace.</p>
          </div>
          <div className="job-actions">
            <IconButton label="Refresh jobs" disabled={loading} onClick={() => void reload()}>
              <RefreshCw size={18} />
            </IconButton>
            <Button
              variant="secondary"
              disabled={loading || !!error}
              onClick={() => open({ type: "statuses" })}
            >
              Manage statuses
            </Button>
          </div>
        </header>
        <div className="job-filters">
          <Field label="Search applications" htmlFor="job-search">
            <span className="job-search">
              <Search size={17} aria-hidden="true" />
              <Input
                id="job-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Company, role, notes…"
              />
            </span>
          </Field>
          <Field label="Status" htmlFor="job-filter">
            <Select
              id="job-filter"
              value={status}
              onValueChange={setStatus}
              options={[
                { value: "", label: "All statuses" },
                ...names.map((value) => ({ value, label: value })),
              ]}
            />
          </Field>
          <Field label="Sort" htmlFor="job-sort">
            <Select
              id="job-sort"
              value={sort}
              onValueChange={setSort}
              options={[
                { value: "company", label: "Company A-Z" },
                { value: "followUpOn", label: "Next follow-up" },
                { value: "appliedOn", label: "Latest submission date" },
              ]}
            />
          </Field>
          <Field label="View" htmlFor="job-view">
            <Select
              id="job-view"
              value={view}
              onValueChange={setView}
              options={[
                { value: "table", label: "Table" },
                { value: "board", label: "Board" },
              ]}
            />
          </Field>
        </div>
        <Switch
          label="Show archived applications"
          checked={archive}
          onChange={(e) => setArchive(e.target.checked)}
        />
        {loading ? (
          <p role="status">Loading applications…</p>
        ) : error ? (
          <div role="alert" className="job-review">
            <p>{error}</p>
            <Button onClick={() => void reload()}>Try again</Button>
          </div>
        ) : (
          <>
            {!statuses.length && (
              <div className="job-notice">
                <p>
                  Start with standard stages or create your own. Opening this page creates no
                  records.
                </p>
                <Button variant="secondary" onClick={() => open({ type: "statuses" })}>
                  Set up statuses
                </Button>
              </div>
            )}
            {activeStageTotal > 0 && (
              <div className="job-stage-overview" aria-label="Pipeline stage distribution">
                <div className="job-stage-strip" role="img" aria-label="Stage proportions">
                  {stageCounts.map((item) => (
                    <span
                      key={item.name}
                      className={`job-stage-seg job-stage-seg--${item.toneIndex}`}
                      title={`${item.name}: ${item.count}`}
                      style={{ width: `${Math.max(4, (item.count / activeStageTotal) * 100)}%` }}
                    />
                  ))}
                </div>
                <div className="job-stage-legend">
                  {stageCounts.map((item) => (
                    <span key={item.name}>
                      <i className={`job-stage-seg--${item.toneIndex}`} />
                      {item.name} <strong>{item.count}</strong>
                    </span>
                  ))}
                </div>
              </div>
            )}
            <ApplicationCollection
              visible={visible}
              hasRecords={applications.length > 0}
              view={view}
              names={names}
              status={status}
              today={today}
              outcomes={outcomes}
              onOpen={(type, id) => {
                if (type === "delete") {
                  setModal({ type: "detail", id });
                  setConfirm("delete");
                  setActionError("");
                } else {
                  open({ type, id });
                }
              }}
            />
          </>
        )}
      </Panel>
      <div className="job-secondary-grid">
        <Panel
          title="Follow-up queue"
          subtitle="Manual dates only. Record conversations in the timeline."
        >
          {!loading && !error && followUps.length > 0 && (
            <ScrollHistory items={followUps} label="Follow-up queue" className="job-follow-ups">
              {(a) => (
                <button
                  className="job-follow-up"
                  key={a.id}
                  onClick={() => open({ type: "detail", id: a.id })}
                >
                  <span>
                    <strong>{a.company}</strong>
                    <small>{a.role}</small>
                  </span>
                  <span>
                    {a.followUpOn}
                    <small>
                      {a.followUpOn! < today
                        ? "Overdue"
                        : a.followUpOn === today
                          ? "Due today"
                          : "Upcoming"}
                    </small>
                  </span>
                </button>
              )}
            </ScrollHistory>
          )}
          {!loading && !error && !followUps.length && (
            <p className="job-muted">No follow-ups scheduled.</p>
          )}
        </Panel>
        <JobSheetsConnection onSynced={reload} />
      </div>
      <Dialog
        open={!!modal}
        onClose={close}
        title={
          modal?.type === "create"
            ? "Add application"
            : modal?.type === "statuses"
              ? "Your pipeline stages"
              : modal?.type === "edit"
                ? "Edit application"
                : (selected?.company ?? "Application")
        }
        className="job-dialog"
      >
        {modal?.type === "statuses" && (
          <StatusManager statuses={statuses} onChanged={reload} onBusyChange={setBusy} />
        )}
        {(modal?.type === "create" || (modal?.type === "edit" && selected)) && (
          <ApplicationEditor
            key={modal.type === "edit" ? modal.id : "new"}
            application={modal.type === "edit" ? selected : undefined}
            statuses={names.length ? names : ["Applied"]}
            timezone={timezone}
            onCancel={close}
            onSave={async (input, occurredAt) => {
              const editingTarget = modal.type === "edit" ? selected : undefined;
              const tempId = editingTarget?.id ?? crypto.randomUUID();
              const optimisticApp: Application = {
                id: tempId,
                company: String(input.company ?? editingTarget?.company ?? ""),
                role: String(input.role ?? editingTarget?.role ?? ""),
                status: String(input.status ?? editingTarget?.status ?? "Applied"),
                workArrangement: (input.workArrangement as string | null | undefined) ?? null,
                location: (input.location as string | null | undefined) ?? null,
                listingUrl: (input.listingUrl as string | null | undefined) ?? null,
                descriptionArchiveUrl:
                  (input.descriptionArchiveUrl as string | null | undefined) ?? null,
                cvVersion: (input.cvVersion as string | null | undefined) ?? null,
                expectedSalary: (input.expectedSalary as string | null | undefined) ?? null,
                appliedOn: (input.appliedOn as string | null | undefined) ?? null,
                followUpOn: (input.followUpOn as string | null | undefined) ?? null,
                recruiterName: (input.recruiterName as string | null | undefined) ?? null,
                recruiterContact: (input.recruiterContact as string | null | undefined) ?? null,
                notes: (input.notes as string | null | undefined) ?? null,
                postMortem: (input.postMortem as string | null | undefined) ?? null,
                archivedAt: editingTarget?.archivedAt ?? null,
              };
              setModal(null);
              setActionError("");
              void applyOptimistic(
                (current) => ({
                  ...current,
                  applications: editingTarget
                    ? current.applications.map((item) =>
                        item.id === editingTarget.id ? optimisticApp : item,
                      )
                    : [...current.applications, optimisticApp],
                }),
                () =>
                  editingTarget
                    ? jobCommand<Application>(`job-applications/${editingTarget.id}/confirm`, {
                        expectedStatus: editingTarget.status,
                        expectedFollowUpOn: editingTarget.followUpOn,
                        changes: input,
                        occurredAt,
                      })
                    : writeJob<Application>("job-applications", "POST", input),
                (saved, current) => ({
                  ...current,
                  applications: current.applications.map((item) =>
                    item.id === tempId ? saved : item,
                  ),
                }),
              ).catch((failure) => {
                setActionError(
                  failure instanceof Error ? failure.message : "Unable to save application.",
                );
              });
            }}
          />
        )}
        {modal?.type === "detail" && selected && (
          <div className="job-detail">
            <div className="job-toolbar">
              <div>
                <h3>{selected.role}</h3>
                <p>
                  {selected.status} · {selected.archivedAt ? "Archived" : "Active record"}
                </p>
              </div>
              <Button disabled={busy} onClick={() => open({ type: "edit", id: selected.id })}>
                Edit application
              </Button>
            </div>
            <dl className="job-detail-fields">
              {[
                [
                  "Location / arrangement",
                  [selected.location, selected.workArrangement].filter(Boolean).join(" · "),
                ],
                ["Expected salary", selected.expectedSalary],
                ["Submitted", selected.appliedOn],
                ["Next follow-up", selected.followUpOn],
                ["CV version", selected.cvVersion],
                ["Recruiter", selected.recruiterName],
                ["Contact", selected.recruiterContact],
                ["Notes", selected.notes],
                ["Post-mortem", selected.postMortem],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value || "Not recorded"}</dd>
                </div>
              ))}
            </dl>
            <div className="job-form-grid">
              <UrlOverview label="Job listing" value={selected.listingUrl} />
              <UrlOverview label="Description archive" value={selected.descriptionArchiveUrl} />
            </div>
            <div className="job-actions">
              <Button variant="secondary" disabled={busy} onClick={() => setConfirm("archive")}>
                {selected.archivedAt ? "Restore application" : "Archive application"}
              </Button>
              <Button variant="danger" disabled={busy} onClick={() => setConfirm("delete")}>
                Delete application
              </Button>
            </div>
            {confirm && (
              <div className="job-review">
                <p>
                  {confirm === "delete"
                    ? "Delete this application and every timeline event permanently?"
                    : `${selected.archivedAt ? "Restore" : "Archive"} this application? Its timeline will be preserved.`}
                </p>
                <div className="job-actions">
                  <Button variant="secondary" disabled={busy} onClick={() => setConfirm(null)}>
                    Cancel action
                  </Button>
                  <Button
                    variant={confirm === "delete" ? "danger" : "primary"}
                    disabled={busy}
                    onClick={() => void detailAction()}
                  >
                    Confirm {confirm}
                  </Button>
                </div>
              </div>
            )}
            {actionError && (
              <p role="alert" className="field-error">
                {actionError}
              </p>
            )}
            <Timeline
              key={selected.id}
              application={selected}
              timezone={timezone}
              onApplicationChanged={reload}
              onBusyChange={setBusy}
            />
          </div>
        )}
      </Dialog>
    </div>
  );
}
