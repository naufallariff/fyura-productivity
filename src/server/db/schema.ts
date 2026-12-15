import { sql } from "drizzle-orm";
import type { JobSyncConflict } from "@/shared/job-tracker/sheets";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  customType,
} from "drizzle-orm/pg-core";

// Builders are fresh per table. Database triggers maintain updatedAt on writes.
const timestamps = () => ({
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
const id = () => uuid("id").primaryKey().defaultRandom();
const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });
const owner = () =>
  uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

export const agentGrants = pgTable(
  "agent_grants",
  {
    id: id(),
    userId: owner(),
    tokenHash: text("token_hash").notNull(),
    name: text("name").notNull(),
    canWrite: boolean("can_write").notNull().default(false),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("agent_grants_hash_uq").on(t.tokenHash),
    index("agent_grants_owner_idx").on(t.userId),
    check("agent_grants_hash_chk", sql`${t.tokenHash} ~ '^[0-9a-f]{64}$'`),
    check("agent_grants_name_chk", sql`char_length(${t.name}) between 1 and 80`),
  ],
);
export const agentPairings = pgTable(
  "agent_pairings",
  {
    id: id(),
    userId: owner(),
    codeHash: text("code_hash").notNull(),
    challenge: text("challenge").notNull(),
    callback: text("callback").notNull(),
    name: text("name").notNull(),
    canWrite: boolean("can_write").notNull().default(false),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("agent_pairings_hash_uq").on(t.codeHash),
    index("agent_pairings_owner_idx").on(t.userId),
    check("agent_pairings_hash_chk", sql`${t.codeHash} ~ '^[0-9a-f]{64}$'`),
    check("agent_pairings_proof_chk", sql`${t.challenge} ~ '^[A-Za-z0-9_-]{43}$'`),
  ],
);

export const users = pgTable(
  "users",
  {
    id: id(),
    email: text("email").notNull(),
    name: text("name"),
    locale: text("locale").notNull().default("en"),
    timezone: text("timezone").notNull().default("Asia/Jakarta"),
    photoData: bytea("photo_data"),
    photoVersion: uuid("photo_version"),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("users_email_uq").on(t.email),
    check(
      "users_photo_size_chk",
      sql`${t.photoData} IS NULL OR octet_length(${t.photoData}) <= 65536`,
    ),
    check("users_photo_pair_chk", sql`(${t.photoData} IS NULL) = (${t.photoVersion} IS NULL)`),
    check(
      "users_email_normalized_chk",
      sql`${t.email} = lower(btrim(${t.email})) and char_length(${t.email}) between 3 and 320`,
    ),
  ],
);

export const userPreferences = pgTable(
  "user_preferences",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    themeMode: text("theme_mode").notNull().default("light"),
    themeBundle: text("theme_bundle").notNull().default("ocean"),
    backgroundStyle: text("background_style").notNull().default("aurora"),
    backgroundColor: text("background_color").notNull().default("#f6f9ff"),
    fontFamily: text("font_family").notNull().default("inter"),
    fontScale: integer("font_scale").notNull().default(100),
    density: text("density").notNull().default("comfortable"),
    reduceMotion: boolean("reduce_motion").notNull().default(false),
    reduceTransparency: boolean("reduce_transparency").notNull().default(false),
    ...timestamps(),
  },
  (t) => [
    check("user_preferences_mode_chk", sql`${t.themeMode} in ('light', 'dark', 'system')`),
    check(
      "user_preferences_background_style_chk",
      sql`${t.backgroundStyle} in ('aurora', 'mist', 'solid')`,
    ),
    check("user_preferences_background_color_chk", sql`${t.backgroundColor} ~ '^#[0-9a-fA-F]{6}$'`),
    check("user_preferences_font_family_chk", sql`${t.fontFamily} in ('inter', 'system')`),
    check("user_preferences_font_scale_chk", sql`${t.fontScale} between 90 and 120`),
    check("user_preferences_density_chk", sql`${t.density} in ('comfortable', 'compact')`),
    check(
      "user_preferences_bundle_chk",
      sql`char_length(btrim(${t.themeBundle})) between 1 and 64`,
    ),
  ],
);

export const activityCategories = pgTable(
  "activity_categories",
  {
    id: id(),
    userId: owner(),
    name: text("name").notNull(),
    color: text("color").notNull().default("#38bdf8"),
    position: integer("position").notNull().default(0),
    isFocus: boolean("is_focus").notNull().default(false),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("activity_categories_id_owner_uq").on(t.id, t.userId),
    uniqueIndex("activity_categories_name_uq").on(t.userId, sql`lower(${t.name})`),
    check("activity_categories_name_chk", sql`char_length(btrim(${t.name})) between 1 and 80`),
    check("activity_categories_color_chk", sql`${t.color} ~ '^#[0-9a-fA-F]{6}$'`),
    check("activity_categories_position_chk", sql`${t.position} >= 0`),
  ],
);

// Actual past/current activity, without status or agenda/timer linkage. Absolute times support midnight crossings.

export const timeBlocks = pgTable(
  "time_blocks",
  {
    id: id(),
    userId: owner(),
    categoryId: uuid("category_id").notNull(),
    activity: text("activity").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }).notNull(),
    ...timestamps(),
  },
  (t) => [
    index("time_blocks_owner_start_idx").on(t.userId, t.startedAt, t.id),
    index("time_blocks_owner_end_idx").on(t.userId, t.endedAt),
    foreignKey({
      name: "time_blocks_category_owner_fk",
      columns: [t.categoryId, t.userId],
      foreignColumns: [activityCategories.id, activityCategories.userId],
    }),
    check("time_blocks_activity_chk", sql`char_length(btrim(${t.activity})) between 1 and 500`),
    check("time_blocks_range_chk", sql`${t.endedAt} > ${t.startedAt}`),
  ],
);

// Recurring local times. ISO weekday 1=Monday. No fixed slots or daily activity count.

export const weeklyScheduleItems = pgTable(
  "weekly_schedule_items",
  {
    id: id(),
    userId: owner(),
    weekday: integer("weekday").notNull(),
    title: text("title").notNull(),
    startMinute: integer("start_minute").notNull(),
    endMinute: integer("end_minute").notNull(),
    endDayOffset: integer("end_day_offset").notNull().default(0),
    categoryId: uuid("category_id"),
    ...timestamps(),
  },
  (t) => [
    index("weekly_schedule_owner_day_idx").on(t.userId, t.weekday, t.startMinute, t.id),
    foreignKey({
      name: "weekly_schedule_category_owner_fk",
      columns: [t.categoryId, t.userId],
      foreignColumns: [activityCategories.id, activityCategories.userId],
    }),
    check("weekly_schedule_title_chk", sql`char_length(btrim(${t.title})) between 1 and 200`),
    check("weekly_schedule_weekday_chk", sql`${t.weekday} between 1 and 7`),
    check(
      "weekly_schedule_time_chk",
      sql`${t.startMinute} between 0 and 1439 and ${t.endMinute} between 0 and 1440 and ${t.endDayOffset} in (0, 1) and (${t.endMinute} + ${t.endDayOffset} * 1440 - ${t.startMinute}) between 1 and 1440`,
    ),
  ],
);

export const projects = pgTable(
  "projects",
  {
    id: id(),
    userId: owner(),
    title: text("title").notNull(),
    description: text("description"),
    color: text("color").notNull().default("#818cf8"),
    starred: boolean("starred").notNull().default(false),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("projects_id_owner_uq").on(t.id, t.userId),
    index("projects_owner_updated_idx").on(t.userId, t.updatedAt, t.id),
    check("projects_title_chk", sql`char_length(btrim(${t.title})) between 1 and 120`),
    check(
      "projects_description_chk",
      sql`${t.description} is null or char_length(${t.description}) <= 20000`,
    ),
    check("projects_color_chk", sql`${t.color} ~ '^#[0-9a-fA-F]{6}$'`),
  ],
);

export const projectColumns = pgTable(
  "project_columns",
  {
    id: id(),
    userId: owner(),
    projectId: uuid("project_id").notNull(),
    title: text("title").notNull(),
    position: integer("position").notNull(),
    isDone: boolean("is_done").notNull().default(false),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("project_columns_id_project_owner_uq").on(t.id, t.projectId, t.userId),
    index("project_columns_order_idx").on(t.userId, t.projectId, t.position),
    foreignKey({
      name: "project_columns_project_owner_fk",
      columns: [t.projectId, t.userId],
      foreignColumns: [projects.id, projects.userId],
    }).onDelete("cascade"),
    check("project_columns_title_chk", sql`char_length(btrim(${t.title})) between 1 and 80`),
    check("project_columns_position_chk", sql`${t.position} >= 0`),
  ],
);

export const projectTasks = pgTable(
  "project_tasks",
  {
    id: id(),
    userId: owner(),
    projectId: uuid("project_id").notNull(),
    columnId: uuid("column_id").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    position: integer("position").notNull(),
    dueOn: date("due_on", { mode: "string" }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("project_tasks_id_project_owner_uq").on(t.id, t.projectId, t.userId),
    index("project_tasks_order_idx").on(t.userId, t.columnId, t.position, t.id),
    index("project_tasks_due_idx").on(t.userId, t.dueOn),
    foreignKey({
      name: "project_tasks_column_owner_fk",
      columns: [t.columnId, t.projectId, t.userId],
      foreignColumns: [projectColumns.id, projectColumns.projectId, projectColumns.userId],
    }).onDelete("cascade"),
    check("project_tasks_title_chk", sql`char_length(btrim(${t.title})) between 1 and 200`),
    check("project_tasks_position_chk", sql`${t.position} >= 0`),
    check(
      "project_tasks_description_chk",
      sql`${t.description} is null or char_length(${t.description}) <= 20000`,
    ),
  ],
);

// Project task checklist only. Daily agenda checkmarks never enter the database.

export const projectTaskChecklistItems = pgTable(
  "project_task_checklist_items",
  {
    id: id(),
    userId: owner(),
    projectId: uuid("project_id").notNull(),
    taskId: uuid("task_id").notNull(),
    title: text("title").notNull(),
    position: integer("position").notNull(),
    isDone: boolean("is_done").notNull().default(false),
    ...timestamps(),
  },
  (t) => [
    index("project_task_checklist_order_idx").on(t.userId, t.taskId, t.position),
    foreignKey({
      name: "project_task_checklist_owner_fk",
      columns: [t.taskId, t.projectId, t.userId],
      foreignColumns: [projectTasks.id, projectTasks.projectId, projectTasks.userId],
    }).onDelete("cascade"),
    check(
      "project_task_checklist_title_chk",
      sql`char_length(btrim(${t.title})) between 1 and 200`,
    ),
    check("project_task_checklist_position_chk", sql`${t.position} >= 0`),
  ],
);

export const projectLabels = pgTable(
  "project_labels",
  {
    id: id(),
    userId: owner(),
    projectId: uuid("project_id").notNull(),
    name: text("name").notNull(),
    color: text("color").notNull(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("project_labels_id_project_owner_uq").on(t.id, t.projectId, t.userId),
    uniqueIndex("project_labels_name_uq").on(t.userId, t.projectId, sql`lower(${t.name})`),
    foreignKey({
      name: "project_labels_project_owner_fk",
      columns: [t.projectId, t.userId],
      foreignColumns: [projects.id, projects.userId],
    }).onDelete("cascade"),
    check("project_labels_name_chk", sql`char_length(btrim(${t.name})) between 1 and 40`),
    check("project_labels_color_chk", sql`${t.color} ~ '^#[0-9a-fA-F]{6}$'`),
  ],
);

export const projectTaskLabels = pgTable(
  "project_task_labels",
  {
    userId: owner(),
    projectId: uuid("project_id").notNull(),
    taskId: uuid("task_id").notNull(),
    labelId: uuid("label_id").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.taskId, t.labelId] }),
    index("project_task_labels_label_idx").on(t.userId, t.labelId),
    foreignKey({
      name: "project_task_labels_task_owner_fk",
      columns: [t.taskId, t.projectId, t.userId],
      foreignColumns: [projectTasks.id, projectTasks.projectId, projectTasks.userId],
    }).onDelete("cascade"),
    foreignKey({
      name: "project_task_labels_label_owner_fk",
      columns: [t.labelId, t.projectId, t.userId],
      foreignColumns: [projectLabels.id, projectLabels.projectId, projectLabels.userId],
    }).onDelete("cascade"),
  ],
);

// Editable vocabulary; application/event text snapshots survive vocabulary removal.
export const jobStatuses = pgTable(
  "job_statuses",
  {
    id: id(),
    userId: owner(),
    name: text("name").notNull(),
    outcome: text("outcome").notNull().default("open"),
    position: integer("position").notNull().default(0),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("job_statuses_owner_name_uq").on(t.userId, t.name),
    check("job_statuses_name_chk", sql`char_length(btrim(${t.name})) between 1 and 80`),
    check(
      "job_statuses_outcome_chk",
      sql`${t.outcome} in ('open', 'successful', 'unsuccessful', 'withdrawn')`,
    ),
    check("job_statuses_position_chk", sql`${t.position} >= 0`),
  ],
);

export const jobApplications = pgTable(
  "job_applications",
  {
    id: id(),
    userId: owner(),
    company: text("company").notNull(),
    role: text("role").notNull(),
    workArrangement: text("work_arrangement"),
    location: text("location"),
    listingUrl: text("listing_url"),
    descriptionArchiveUrl: text("description_archive_url"),
    cvVersion: text("cv_version"),
    expectedSalary: text("expected_salary"),
    status: text("status").notNull(),
    appliedOn: date("applied_on", { mode: "string" }),
    followUpOn: date("follow_up_on", { mode: "string" }),
    recruiterName: text("recruiter_name"),
    recruiterContact: text("recruiter_contact"),
    notes: text("notes"),
    postMortem: text("post_mortem"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex("job_applications_id_owner_uq").on(t.id, t.userId),
    index("job_applications_owner_status_idx").on(t.userId, t.status, t.updatedAt, t.id),
    index("job_applications_follow_up_idx").on(t.userId, t.followUpOn),
    check("job_applications_company_chk", sql`char_length(btrim(${t.company})) between 1 and 160`),
    check("job_applications_role_chk", sql`char_length(btrim(${t.role})) between 1 and 160`),
    check("job_applications_status_chk", sql`char_length(btrim(${t.status})) between 1 and 80`),
    check(
      "job_applications_listing_url_chk",
      sql`${t.listingUrl} is null or char_length(${t.listingUrl}) <= 2000`,
    ),
    check(
      "job_applications_archive_url_chk",
      sql`${t.descriptionArchiveUrl} is null or char_length(${t.descriptionArchiveUrl}) <= 2000`,
    ),
    check(
      "job_applications_notes_chk",
      sql`(${t.notes} is null or char_length(${t.notes}) <= 20000) and (${t.postMortem} is null or char_length(${t.postMortem}) <= 20000)`,
    ),
  ],
);

export const jobApplicationEvents = pgTable(
  "job_application_events",
  {
    id: id(),
    userId: owner(),
    applicationId: uuid("application_id").notNull(),
    kind: text("kind").notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    fromStatus: text("from_status"),
    toStatus: text("to_status"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("job_application_events_timeline_idx").on(t.userId, t.applicationId, t.occurredAt, t.id),
    index("job_application_events_activity_idx").on(t.userId, t.occurredAt),
    foreignKey({
      name: "job_application_events_owner_fk",
      columns: [t.applicationId, t.userId],
      foreignColumns: [jobApplications.id, jobApplications.userId],
    }).onDelete("cascade"),
    check(
      "job_application_events_kind_chk",
      sql`${t.kind} in ('APPLICATION_SUBMITTED', 'STATUS_CHANGED', 'FOLLOW_UP', 'NOTE')`,
    ),
    check(
      "job_application_events_status_chk",
      sql`(${t.fromStatus} is null or char_length(btrim(${t.fromStatus})) between 1 and 80) and (${t.toStatus} is null or char_length(btrim(${t.toStatus})) between 1 and 80) and (${t.kind} <> 'STATUS_CHANGED' or (${t.toStatus} is not null and ${t.fromStatus} is distinct from ${t.toStatus}))`,
    ),
    check(
      "job_application_events_notes_chk",
      sql`${t.notes} is null or char_length(${t.notes}) <= 10000`,
    ),
  ],
);

// One dashboard per user in v1; widget rows store layout, never duplicated KPI totals.

export const jobSheetSync = pgTable(
  "job_sheet_sync",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    spreadsheetId: text("spreadsheet_id").notNull(),
    enabled: boolean("enabled").notNull().default(false),
    baseline: jsonb("baseline").$type<Record<string, string>>().notNull().default({}),
    conflicts: jsonb("conflicts").$type<JobSyncConflict[]>().notNull().default([]),
    lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true }),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
    leaseToken: uuid("lease_token"),
    leaseUntil: timestamp("lease_until", { withTimezone: true }),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("job_sheet_sync_workbook_uq").on(table.spreadsheetId),
    check("job_sheet_sync_baseline_chk", sql`jsonb_typeof(${table.baseline}) = 'object'`),
    check("job_sheet_sync_conflicts_chk", sql`jsonb_typeof(${table.conflicts}) = 'array'`),
  ],
);

export const dashboardWidgets = pgTable(
  "dashboard_widgets",
  {
    id: id(),
    userId: owner(),
    widgetKey: text("widget_key").notNull(),
    gridX: integer("grid_x").notNull(),
    gridY: integer("grid_y").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    config: jsonb("config").$type<Record<string, unknown>>().notNull().default({}),
    ...timestamps(),
  },
  (t) => [
    index("dashboard_widgets_owner_idx").on(t.userId),
    check("dashboard_widgets_key_chk", sql`char_length(btrim(${t.widgetKey})) between 1 and 80`),
    check(
      "dashboard_widgets_grid_chk",
      sql`${t.gridX} >= 0 and ${t.gridY} >= 0 and ${t.width} between 1 and 12 and ${t.height} > 0 and ${t.gridX} + ${t.width} <= 12`,
    ),
    check("dashboard_widgets_config_chk", sql`jsonb_typeof(${t.config}) = 'object'`),
  ],
);

export const rateLimits = pgTable(
  "rate_limits",
  {
    userId: owner(),
    bucket: text("bucket").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.bucket] }),
    check("rate_limits_count_chk", sql`${t.count} >= 0`),
  ],
);

export const privateRoomSettings = pgTable(
  "private_room_settings",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    pinHash: text("pin_hash"),
    blurMode: boolean("blur_mode").notNull().default(true),
    targetReleaseDays: integer("target_release_days").notNull().default(180),
    targetFullDays: integer("target_full_days").notNull().default(365),
    startedOn: date("started_on", { mode: "string" })
      .notNull()
      .default(sql`CURRENT_DATE`),
    ...timestamps(),
  },
  (t) => [
    check(
      "private_room_settings_targets_chk",
      sql`${t.targetReleaseDays} between 30 and 365 and ${t.targetFullDays} between 60 and 1095 and ${t.targetFullDays} >= ${t.targetReleaseDays}`,
    ),
  ],
);

export const privateRoomEntries = pgTable(
  "private_room_entries",
  {
    id: id(),
    userId: owner(),
    loggedOn: date("logged_on", { mode: "string" }).notNull(),
    entryKind: text("entry_kind").notNull(),
    intensity: integer("intensity"),
    occurrenceCount: integer("occurrence_count").notNull().default(1),
    happenedMinute: integer("happened_minute"),
    stateTags: jsonb("state_tags").$type<string[]>().notNull().default([]),
    cueTrigger: text("cue_trigger"),
    strategy: text("strategy"),
    notes: text("notes"),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    ...timestamps(),
  },
  (t) => [
    index("private_room_entries_owner_date_idx").on(t.userId, t.loggedOn, t.occurredAt, t.id),
    check(
      "private_room_entries_kind_chk",
      sql`${t.entryKind} in ('clean_day', 'urge_resisted', 'lapse')`,
    ),
    check(
      "private_room_entries_intensity_chk",
      sql`${t.intensity} is null or (${t.intensity} between 1 and 10)`,
    ),
    check("private_room_entries_count_chk", sql`${t.occurrenceCount} between 1 and 999`),
    check(
      "private_room_entries_minute_chk",
      sql`${t.happenedMinute} is null or ${t.happenedMinute} between 0 and 1439`,
    ),
    check("private_room_entries_tags_chk", sql`jsonb_typeof(${t.stateTags}) = 'array'`),
    check(
      "private_room_entries_text_chk",
      sql`(${t.cueTrigger} is null or char_length(${t.cueTrigger}) <= 300) and (${t.strategy} is null or char_length(${t.strategy}) <= 500) and (${t.notes} is null or char_length(${t.notes}) <= 10000)`,
    ),
  ],
);

export const googleConnections = pgTable(
  "google_connections",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    googleEmail: text("google_email"),
    scopes: jsonb("scopes").$type<string[]>().notNull().default([]),
    accessTokenEncrypted: text("access_token_encrypted").notNull(),
    refreshTokenEncrypted: text("refresh_token_encrypted"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    status: text("status").notNull().default("connected"),
    ...timestamps(),
  },
  (t) => [
    check("google_connections_status_chk", sql`${t.status} in ('connected', 'needs_reconnect')`),
    check("google_connections_scopes_chk", sql`jsonb_typeof(${t.scopes}) = 'array'`),
  ],
);

export const financeSnapshots = pgTable(
  "finance_snapshots",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    spreadsheetId: text("spreadsheet_id")
      .notNull()
      .default("16k0Yl8cFwwGRDE9m3dNZGTs0dlaVjLPwvYYOq4-y0yQ"),
    spreadsheetTitle: text("spreadsheet_title"),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
    syncError: text("sync_error"),
    snapshot: jsonb("snapshot").$type<Record<string, unknown>>(),
    ...timestamps(),
  },
  (t) => [
    check(
      "finance_snapshots_sheet_id_chk",
      sql`char_length(btrim(${t.spreadsheetId})) between 10 and 128`,
    ),
  ],
);

export const googleWorkspaceCache = pgTable("google_workspace_cache", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  gmailSnapshot: jsonb("gmail_snapshot").$type<Record<string, unknown>>(),
  calendarSnapshot: jsonb("calendar_snapshot").$type<Record<string, unknown>>(),
  gmailSyncedAt: timestamp("gmail_synced_at", { withTimezone: true }),
  calendarSyncedAt: timestamp("calendar_synced_at", { withTimezone: true }),
  ...timestamps(),
});

export const noteCategories = pgTable(
  "note_categories",
  {
    id: id(),
    userId: owner(),
    name: text("name").notNull(),
    color: text("color").notNull().default("#06d6c6"),
    position: integer("position").notNull().default(0),
    ...timestamps(),
  },
  (t) => [
    index("note_categories_owner_pos_idx").on(t.userId, t.position, t.id),
    check("note_categories_name_chk", sql`char_length(btrim(${t.name})) between 1 and 80`),
    check("note_categories_color_chk", sql`${t.color} ~ '^#[0-9a-fA-F]{6}$'`),
  ],
);

export const notes = pgTable(
  "notes",
  {
    id: id(),
    userId: owner(),
    categoryId: uuid("category_id").references(() => noteCategories.id, { onDelete: "set null" }),
    title: text("title").notNull().default(""),
    content: text("content").notNull().default(""),
    pinned: boolean("pinned").notNull().default(false),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    index("notes_owner_updated_idx").on(t.userId, t.pinned, t.updatedAt, t.id),
    check("notes_title_chk", sql`char_length(${t.title}) <= 240`),
    check("notes_content_chk", sql`char_length(${t.content}) <= 50000`),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
