"use client";
import { BriefcaseBusiness } from "lucide-react";
import { Button } from "@/components/ui/button";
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
  onOpen: (type: "detail" | "edit", id: string) => void;
}) {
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
                  "Arrangement / location",
                  "Salary",
                  "Submitted",
                  "Follow-up",
                  "Listing",
                ].map((label) => (
                  <th
                    key={label}
                    scope="col"
                    className={["Company / role", "Stage", "Follow-up"].includes(label) ? undefined : "job-table-secondary"}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((a) => (
                <tr key={a.id}>
                  <td>
                    <button className="job-open" onClick={() => onOpen("detail", a.id)}>
                      <strong>{a.company}</strong>
                      <span>{a.role}</span>
                    </button>
                  </td>
                  <td>
                    <Button
                      variant="secondary"
                      onClick={() => onOpen("edit", a.id)}
                      aria-label={`Change status for ${a.company}`}
                    >
                      {a.status}
                    </Button>
                  </td>
                  <td className="job-table-secondary">
                    {a.workArrangement || "—"}
                    <small>{a.location}</small>
                  </td>
                  <td className="job-table-secondary">{a.expectedSalary || "Unknown"}</td>
                  <td className="job-table-secondary">{a.appliedOn || "—"}</td>
                  <td className="job-table-follow-up">
                    {a.followUpOn || "—"}
                    {hasPendingFollowUp(a, outcomes) && a.followUpOn < today && <small>Overdue</small>}
                  </td>
                  <td className="job-table-secondary">
                    <UrlOverview value={a.listingUrl} label="Listing" />
                  </td>
                </tr>
              ))}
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
