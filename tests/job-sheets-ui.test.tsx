import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { JobSheetsConnection } from "../src/components/job-tracker/sheets-connection";
const status = {
  enabled: false,
  writeAccess: false,
  spreadsheetId: "example",
  lastSyncedAt: null,
  lastAttemptAt: null,
  conflicts: [],
};
describe("Job Sheets controls", () => {
  it("explains write consent without requesting session tokens", () => {
    const html = renderToStaticMarkup(
      <JobSheetsConnection initialStatus={status} onSynced={async () => {}} />,
    );
    expect(html).toContain('name="features" value="jobSheets"');
    expect(html).toContain("Enable Sheets access");
    expect(html).not.toContain('type="password"');
  });
  it("offers explicit linking and synchronization state", () => {
    const html = renderToStaticMarkup(
      <JobSheetsConnection
        initialStatus={{ ...status, writeAccess: true }}
        onSynced={async () => {}}
      />,
    );
    expect(html).toContain("Link Job Sheets");
    expect(html).toContain("comparison");
  });
  it("shows both sides of a conflict before a user chooses a resolution", () => {
    const html = renderToStaticMarkup(
      <JobSheetsConnection
        initialStatus={{
          ...status,
          enabled: true,
          writeAccess: true,
          conflicts: [
            {
              key: "applications:example",
              label: "Example Co",
              app: true,
              sheet: true,
              changes: [{ field: "status", app: "Applied", sheet: "Interview" }],
            },
          ],
        }}
        onSynced={async () => {}}
      />,
    );
    for (const text of ["Example Co", "Applied", "Interview", "Use app", "Use Sheets"])
      expect(html).toContain(text);
  });
});
