"use client";
import { useEffect, useRef, useState } from "react";
import { BriefcaseBusiness, Eye, Pencil, Trash2 } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { hasPendingFollowUp, type Application, type Outcome } from "@/shared/job-tracker/model";
import { UrlOverview } from "./application-editor";
const JOB_TABLE_BATCH = 10;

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
  const [limit, setLimit] = useState(JOB_TABLE_BATCH);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLTableRowElement | null>(null);
  const displayed = visible.slice(0, limit);
  const hasMore = visible.length > limit;

  useEffect(() => {
    const root = scrollRef.current;
    const target = sentinelRef.current;
    if (!root || !target || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setLimit((curr) => curr + JOB_TABLE_BATCH);
        }
      },
      { root, rootMargin: "100px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore]);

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
        <div
          ref={scrollRef}
          className="job-table-scroll"
          tabIndex={0}
          role="region"
          aria-label="Application table"
        >
          <table className="job-table">
            <thead>
              <tr>
                {[
                  "Company / role",
                  "Stage",
                  "Work & location",
                  "Salary",
                  "Submitted",
                  "Follow-up",
                  "Listing",
                  "Actions",
                ].map((label) => (
                  <th
                    key={label}
                    scope="col"
                    className={["Company / role", "Stage", "Follow-up", "Actions"].includes(label) ? undefined : "job-table-secondary"}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {displayed.map((a) => {
                const outcome = outcomes.get(a.status);
                const stageDotColor =
                  outcome === "successful"
                    ? "var(--lime)"
                    : outcome === "unsuccessful" || outcome === "withdrawn"
                      ? "var(--muted)"
                      : outcome === "open"
                        ? "var(--aqua)"
                        : "var(--violet)";
                const isOverdue = hasPendingFollowUp(a, outcomes) && a.followUpOn < today;
                return (
                  <tr key={a.id}>
                    <td>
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
                    </td>
                    <td>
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
                    </td>
                    <td className="job-table-secondary">
                      <span>{a.workArrangement || "—"}</span>
                      {a.location && <small>{a.location}</small>}
                    </td>
                    <td className="job-table-secondary">{a.expectedSalary || "—"}</td>
                    <td className="job-table-secondary">{a.appliedOn || "—"}</td>
                    <td className="job-table-follow-up">
                      <span>{a.followUpOn || "—"}</span>
                      {isOverdue && <small className="job-overdue-tag">Overdue</small>}
                    </td>
                    <td className="job-table-secondary">
                      <UrlOverview value={a.listingUrl} label="Listing" />
                    </td>
                    <td>
                      <div className="job-row-actions">
                        <IconButton
                          label={`View details for ${a.company}`}
                          onClick={() => onOpen("detail", a.id)}
                        >
                          <Eye size={15} />
                        </IconButton>
                        <IconButton
                          label={`Edit ${a.company}`}
                          onClick={() => onOpen("edit", a.id)}
                        >
                          <Pencil size={15} />
                        </IconButton>
                        <IconButton
                          label={`Delete ${a.company}`}
                          onClick={() => onOpen("delete", a.id)}
                        >
                          <Trash2 size={15} />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {hasMore && (
                <tr ref={sentinelRef}>
                  <td colSpan={8} className="field-hint" style={{ textAlign: "center", padding: 12 }}>
                    Scroll to load more applications…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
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
