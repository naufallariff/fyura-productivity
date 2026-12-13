"use client";
import { BriefcaseBusiness, Eye, Pencil, Trash2 } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { hasPendingFollowUp, type Application, type Outcome } from "@/shared/job-tracker/model";
import { UrlOverview } from "./application-editor";

export function ApplicationCollection({
  visible,
  hasRecords,
  view,
  names,
  status,
  today,
  outcomes,
  onOpen,
}: {
  visible: Application[];
  hasRecords: boolean;
  view: string;
  names: string[];
  status: string;
  today: string;
  outcomes: ReadonlyMap<string, Outcome>;
  onOpen: (type: "detail" | "edit" | "delete", id: string) => void;
}) {
  const columns: DataTableColumn<Application>[] = [
    {
      key: "company",
      priority: 1,
      label: "Company / role",
      getValue: (a) => `${a.company} — ${a.role}`,
      render: (a) => (
        <button className="job-open" onClick={() => onOpen("detail", a.id)}>
          <strong>{a.company}</strong>
          <span>{a.role}</span>
          {(a.recruiterName || a.cvVersion) && (
            <small className="job-row-submeta">
              {[a.recruiterName, a.cvVersion ? `CV: ${a.cvVersion}` : ""]
                .filter(Boolean)
                .join(" · ")}
            </small>
          )}
        </button>
      ),
    },
    {
      key: "status",
      label: "Stage",
      getValue: (a) => a.status,
      render: (a) => {
        const outcome = outcomes.get(a.status);
        const stageDotColor =
          outcome === "successful"
            ? "var(--lime)"
            : outcome === "unsuccessful" || outcome === "withdrawn"
              ? "var(--muted)"
              : outcome === "open"
                ? "var(--aqua)"
                : "var(--violet)";
        return (
          <Button
            variant="secondary"
            onClick={() => onOpen("edit", a.id)}
            aria-label={`Change status for ${a.company}`}
          >
            <span
              className="job-stage-dot"
              style={{ background: stageDotColor }}
              aria-hidden="true"
            />
            {a.status}
          </Button>
        );
      },
    },
    {
      key: "arrangement",
      label: "Work & location",
      headerClassName: "job-table-secondary",
      cellClassName: () => "job-table-secondary",
      getValue: (a) => [a.workArrangement, a.location].filter(Boolean).join(" · ") || "—",
      render: (a) => (
        <>
          <span>{a.workArrangement || "—"}</span>
          {a.location && <small>{a.location}</small>}
        </>
      ),
    },
    {
      key: "salary",
      priority: 2,
      label: "Salary",
      headerClassName: "job-table-secondary",
      cellClassName: () => "job-table-secondary",
      getValue: (a) => a.expectedSalary || "—",
      render: (a) => a.expectedSalary || "—",
    },
    {
      key: "appliedOn",
      label: "Submitted",
      headerClassName: "job-table-secondary",
      cellClassName: () => "job-table-secondary",
      getValue: (a) => a.appliedOn || "—",
      render: (a) => a.appliedOn || "—",
    },
    {
      key: "followUpOn",
      priority: 2,
      label: "Follow-up",
      cellClassName: () => "job-table-follow-up",
      getValue: (a) => a.followUpOn || "—",
      render: (a) => {
        const isOverdue = hasPendingFollowUp(a, outcomes) && a.followUpOn < today;
        return (
          <>
            <span>{a.followUpOn || "—"}</span>
            {isOverdue && <small className="job-overdue-tag">Overdue</small>}
          </>
        );
      },
    },
    {
      key: "listing",
      label: "Listing",
      filterable: false,
      headerClassName: "job-table-secondary",
      cellClassName: () => "job-table-secondary",
      render: (a) => <UrlOverview value={a.listingUrl} label="Listing" />,
    },
    {
      key: "actions",
      priority: 1,
      label: "Actions",
      filterable: false,
      render: (a) => (
        <div className="job-row-actions">
          <IconButton
            label={`View details for ${a.company}`}
            onClick={() => onOpen("detail", a.id)}
          >
            <Eye size={15} />
          </IconButton>
          <IconButton label={`Edit ${a.company}`} onClick={() => onOpen("edit", a.id)}>
            <Pencil size={15} />
          </IconButton>
          <IconButton label={`Delete ${a.company}`} onClick={() => onOpen("delete", a.id)}>
            <Trash2 size={15} />
          </IconButton>
        </div>
      ),
    },
  ];

  return (
    <>
      {visible.length === 0 ? (
        <div className="job-empty">
          <BriefcaseBusiness size={32} aria-hidden="true" />
          <h3>
            {hasRecords ? "No matching applications" : "A little space for your next opportunity."}
          </h3>
          <p>
            {hasRecords
              ? "Adjust your search or archive filter."
              : "Add your first application whenever you are ready."}
          </p>
        </div>
      ) : view === "table" ? (
        <DataTable
          ariaLabel="Application table"
          tableClassName="job-table"
          columns={columns}
          rows={visible}
          getRowKey={(a) => a.id}
          getRowLabel={(a) => `${a.company} · ${a.role}`}
          batchSize={6}
        />
      ) : (
        <div className="job-board" role="region" aria-label="Application board" tabIndex={0}>
          {names
            .filter((name) => !status || name === status)
            .map((name) => (
              <section className="job-column" key={name}>
                <header>
                  <h3>{name}</h3>
                  <span>{visible.filter((a) => a.status === name).length}</span>
                </header>
                <div className="job-cards">
                  {visible
                    .filter((a) => a.status === name)
                    .map((a) => (
                      <article className="job-card" key={a.id}>
                        <button className="job-open" onClick={() => onOpen("detail", a.id)}>
                          <strong>{a.company}</strong>
                          <span>{a.role}</span>
                        </button>
                        <p>
                          {[a.workArrangement, a.location].filter(Boolean).join(" · ") ||
                            "Location not recorded"}
                        </p>
                        <p>{a.expectedSalary || "Salary unknown"}</p>
                        {a.followUpOn && <small>Follow-up {a.followUpOn}</small>}
                        <Button variant="secondary" onClick={() => onOpen("edit", a.id)}>
                          Edit / move stage
                        </Button>
                      </article>
                    ))}
                </div>
              </section>
            ))}
        </div>
      )}
    </>
  );
}
