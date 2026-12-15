export interface JobSyncConflict {
  key: string;
  label: string;
  app: boolean;
  sheet: boolean;
  changes?: { field: string; app: string; sheet: string }[];
}
export interface JobSheetStatus {
  enabled: boolean;
  writeAccess: boolean;
  spreadsheetId: string;
  appOrigin?: string;
  lastSyncedAt: string | null;
  lastAttemptAt: string | null;
  conflicts: JobSyncConflict[];
}
