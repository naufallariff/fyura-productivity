# Fyura Workspace — Product Requirements

## Release preparation checkpoint - 29 November 2026

Owner requested staged preparation for Vercel and public GitHub safety. Dashboard remains unimplemented and is next; do not deploy the older `main` selected in the supplied Vercel screenshot. Local branch `refactor/v2-ui-architecture` was at `8e06d58` and seven commits ahead of its local remote-tracking ref at inspection; fetch/recheck actual remote refs before any release. Do not push without authorization.

Current evidence: 64 offline tests and typecheck passed; lint completed with one warning from ignored local Playwright artifacts, addressed in ESLint configuration. An isolated webpack build compiled but could not complete TypeScript because sandbox denied the dependency junction; it is not a passing production build. Supabase read-only metadata and advisor results are in the backend handbook. The public repo's current `.env.example` had non-generic identifiers; its current examples were sanitized, but Git history still contains prior values. A limited local-history scan of 3,987 named blobs found no matches for private keys and common GitHub/AWS/Google API token patterns; it is not a comprehensive secret scan or a complete remote-history audit. Review historical exposure and rotate any real secret if found.

Remaining: implement and verify Dashboard; assess the Supabase event-trigger advisor via append-only Drizzle migration if warranted; run a normal clean production build, comprehensive secret/dependency scan, live isolated RLS/CRUD and OAuth checks, confirm deployment target/configuration, verify performance/backup, and only then complete deployment. Keep owner informed and update these owning records as work advances.

## 1. Product overview

Fyura Workspace is a private, personal workspace for tracking productivity, projects, learning, career activity, personal records, and selected Google Workspace data. It is designed for one person's work and planning; it is not a team collaboration product unless a later requirement says otherwise.

The first product scope runs from the user/profile foundation through Daily Tracker, Weekly Scheduler, Project Tracker, Job Tracker, and the Dashboard. Build the Dashboard last because its widgets depend on data and metrics from the other modules.

## 2. Product principles

- Keep each module understandable and independently changeable. Reuse shared behavior where it has the same meaning; do not force unrelated features into generic abstractions.
- Separate presentation, domain rules, persistence, and external integrations. Use names that identify the module and responsibility.
- Treat the existing backend, authentication, security, and performance work as valuable context. Inspect and preserve working contracts; change them only when an identified requirement needs it.
- Use the latest owner review and approved creative compositions as visual authority. FigCraft is a rough reference for module/content context, not a binding layout. Supplied images and sketches do not establish unconfirmed interaction or data requirements.
- Prefer Apple Human Interface Guidelines, clear hierarchy, confident vivid color, soft liquid/glass surfaces, and Apple-like typography. Use these as visual direction, not as a reason to reduce readability or accessibility.
- Prefer native, established select/dropdown and search patterns. Do not invent a visually unrelated search control for an individual page.
- Use performance techniques when the measured or expected shape of the feature calls for them; the catalogue in `.agents/rules/performance.md` is a decision aid, not a checklist.

## 3. Delivery boundary

### In-scope product foundation and modules

The target scope includes user identity/profile/preferences; Daily Tracker; Weekly Scheduler; Project Tracker; Job Tracker; Dashboard (implemented last); and the shared login, navigation, search, theme, and settings needed by these pages.

#### User, profile, and preferences

- Authenticate with the currently configured Google OAuth/allowlist flow unless a separate auth redesign is agreed.
- Store the application profile (email, display name, locale, timezone) and durable preferences such as theme mode, background, typography and density. Keep fixed key bindings in code until user-editable bindings are required.
- Settings should be typed and validated. Use structured columns for stable preferences rather than an unvalidated catch-all JSON object.
- Profile photo: accept JPEG/PNG/WebP up to 10 MiB locally; prepare a center-cropped 256px WebP before uploading. Server validates and re-encodes, strips metadata and stores at most 64 KiB, never the original. Display circular avatars with initials fallback; allow preview/cancel, save and remove. Photo data is private to the authenticated account and excluded from ordinary profile JSON.

#### Dashboard (implement last)

- Show user-selected widgets backed by data from implemented modules, such as focus time, productivity measures, project progress, and job-application status.
- Let the user arrange and resize widgets on a flexible grid (12 columns or a justified equivalent). Persist widget selection/configuration and placement per user.
- Compute widget metrics from source module data. Do not store duplicate KPI totals unless measured scale later requires a cache with a clear invalidation policy.
- Do not implement finance, investment, budget, notes, learning, private-room, Gmail, or Calendar widgets while their source modules remain “coming soon.”

Agree the shared data model before implementation. Then finish each module in reviewable batches, with its backend/API ready before UI integration. Existing local schema is context to review, not the new schema specification.

### Out of current scope (“coming soon”)

These groups are deferred and must not be implemented without a later scope change:

- **Personal finance:** finances, investments, goals, and budgets.
- **Personal notes:** notes, journal, learning, and tadabur.
- **Private space:** bad-habit tracking and related private journaling. The detailed psychological model needs research and a separate requirement decision.
- **Google Workspace:** Gmail and Calendar integration.

## 4. Job Tracker requirements

### 4.1 Purpose

Let the user record applications, review their current pipeline, see upcoming follow-ups, and retain application details and post-mortem notes.

### 4.2 Information to preserve

The current personal tracker has approximately nine records. The source fields are:

- company and role
- work arrangement (WFO/WFH) and location/area
- job listing URL and job-description archive URL
- submitted CV version
- expected salary
- submission date and current status
- next follow-up date
- recruiter name/contact
- notes and post-mortem

The product may group or rename fields to make entry and reading clearer. It must not silently discard information during migration. Before a real data import, map every source field to a destination field or explicitly mark it as intentionally omitted with the user's agreement.

### 4.3 User-visible capabilities

The FigCraft Job Tracker design (`figcraft://node/10259`) currently shows:

- application KPI cards
- table and Kanban view choices
- add-application action
- search, filter, sort, and column/view controls
- follow-up queue
- career activity summary
- archive access

These are design-observed elements, not all confirmed behavior. For each implementation batch, inspect the node and relevant reference images, compare them, and ask the user only when the difference changes behavior, information architecture, or a consequential visual choice.

### 4.4 Data and history

Use `job_applications` for application details, current status, submission date, next follow-up date, recruiter contact, and notes/post-mortem. Use `job_application_events` for dated events belonging to an application, such as application submission, status changes, and follow-ups actually performed. Table and Kanban views read the current application records; application details can show an event timeline. Update the current status and its corresponding event in one transaction. Derive supported metrics from these records without inventing history during spreadsheet import. Enforce ownership for both tables and their relationship.

The owner confirmed editable standard statuses, unrestricted transitions, confirmation before writes, flexible event dates, manual entry and free-text salary on 29 November 2026. Company/role/status remain required; other details stay optional. Recruiter contact stays bounded text. Import is outside this batch.

### 4.5 Confirmed Job Tracker decisions - 29 November 2026

The owner answered the prepared questions and delegated remaining routine decisions. Older unanswered questions are superseded by these decisions and explicit implementation choices.

1. **Stages:** standard Saved / Applied / Screening / Interview / Offer / Rejected / Withdrawn are offered through explicit setup. Add, rename, remove and order stages; moves are unrestricted. Each stage has an editable open/successful/unsuccessful/withdrawn classification; only Offer starts successful. No setup write on page load. Custom application status text is also accepted. Removing a choice preserves applications/history; unmatched values stay visible and unclassified. Renaming updates current matching labels atomically, retaining historical text without inventing a transition.
2. **Confirmation and dates:** application edits have a review step. Status and event save together with a user-selected effective date/time in the account timezone. A past event date dates history, without replaying the current record. Creation retains its present-time NOTE and never invents submission history. Event dates/notes can be corrected with confirmation; correction/deletion does not replay current state.
3. **Follow-up:** each performed follow-up is a separate event, preserving earlier events and previous/next schedule. Choose the next date or clear it explicitly; no automatic interval. Application stage stays separate, so following up does not erase Interview/Offer. Schedule changes in the application editor also record previous/next dates as a NOTE. No messages or notifications.
4. **Entry and links:** manual only. Listing/archive accept HTTPS URLs, with a local host/path overview and safe external link. This is not fetched metadata, embedded content or a scraper. No import, sample records or inferred history.
5. **Salary:** optional bounded free text for any currency, range, negotiable or unknown/blank. No conversion or calculations.

Implemented at authenticated `/jobs`: table/board, CRUD/archive/restore, search/status/archive filters, sorting, classified counts, due queue, all application details and dated timeline editing. Stage moves use the edit/review form, not drag. Applied migration 0006 adds owner-protected `job_statuses`; existing application/event tables remain. See the backend/frontend handbooks for API compatibility and verification limits.

## 5. Productivity requirements (in scope)

### 5.1 Daily Tracker

The Daily Tracker persists **time blocks only in the database**. It summarizes recorded blocks over a selectable period, shows time allocation by activity category, and compares unique elapsed time with the previous day. Unique time is the primary measure: overlapping blocks must not count the same elapsed minute twice. Total recorded duration can appear as a separately labeled secondary detail. The UI must name the measure being compared; do not label raw time as a general productivity score.

Activity categories are user-managed data shared by Weekly Scheduler and Daily Tracker. A user can create, rename, recolor, reorder, and archive categories; archived categories remain available to interpret older time blocks. Focus-time summaries, if included, are calculated from time blocks in categories marked as focus. There is no separate day record or focus-session record in Daily Tracker.

The rough layout direction is:

1. Four balanced KPI cards.
2. A three-column workspace with approximate `1:3:1` proportions: mini calendar and time allocation; a full time-block calendar; a focus timer widget and a compact preview of today's weekly agenda.
3. A history area with time-block history and a notes-history card visibly marked “Coming soon.” Notes, Journal, Learning, Tadabur, and idea capture are out of current scope, so this card has no data source or persistence yet.

The calendar image references under `ui-references/ref-ui/calendar-*` are visual references. The FigCraft node `9944` is a rough design direction and may evolve. There is no separate daily-record/status table in the current data scope; illness, holiday, or out-of-home status is not required as persisted data.

Focus timer presets and a manual duration are desired as a standalone widget. Timer history uses browser storage only and resets weekly. It creates no database records or time blocks. Application time metrics use recorded time blocks.

Confirmed interaction: open on today in the account timezone. Drag is the primary time-entry interaction; creation, moving and resizing use a 15-minute grid and open the editor before persistence. The Add time block form is the keyboard/tap alternative. Category selection uses the shared custom dropdown, always offers Add new (including empty lists), and caps the popup at ten rows with internal scroll, or fewer where viewport space is limited. Quick creation preserves the activity draft and selects the created category. A separate category manager supports name, color, focus classification, order and archive.

The daily agenda widget previews the selected day's Weekly Scheduler entries with functional checkboxes. Checkmarks use browser storage only, scoped by user, local date, and agenda-entry ID, and reset weekly. Each date has separate checkmarks, so checking Monday does not check Tuesday. They do not enter the database or change time blocks. They are a temporary personal aid describing the intended agenda, not evidence that an activity actually happened. Checklist input must never be used as a source for actual-activity or productivity metrics; entered time blocks are the source of truth.

Weekly browser-storage reset uses Monday 00:00 in the user's configured timezone as the default week boundary. Retain only the current week's checkmarks and timer history. Check the week on widget initialization, before storage access, when a browser tab regains focus, and while the page remains open across the boundary. Browser storage does not expire by itself: if the app is closed at the boundary, discard expired records on the next visit before displaying them. This state belongs to that browser/device and is not synchronized across devices.

Time blocks record activities that have already happened or are underway, using their entered start/end times. For example, the user can record a past exercise interval or a current work interval from 08:00 to 10:00. An end time later than now is allowed for an ongoing activity. Time blocks have no planned/in-progress/completed status and do not complete agenda items. Time-block history lists these records; it is not a status-transition log.

### 5.2 Weekly Scheduler

Approved presentation: compact vivid pocket notes hanging on a decorative clothesline. Each card has independent scrolling and can fold/unfold; opening a card shows the complete selected day in a centered, opaque frosted dialog, with add/edit/delete through existing APIs. Motion respects reduced-motion preferences. No emoji, weekday entry-count label or table layout.

Store an editable weekly agenda whose entries can be added, edited, removed, and moved in time. Initial data is in [archived weekly source](archive/data-weekly-schudler.md). Its tabular format is an import/source format, not a UI layout requirement. Store one row per agenda entry with a weekday, title, start time, and end time. Each entry has its own time range; there is no fixed slot grid, shared set of time rows, or limit of ten activities per day. A day may contain any number of entries. Daily Tracker reads the selected weekday's entries as a compact preview with functional checkboxes stored in browser storage and reset weekly. FigCraft node `9324` and `ui-references/ref-ui/weekly-schudler-*` are design references. Design a readable non-table presentation that accommodates short and long daily agendas.

### 5.3 Project Tracker

The intended project experience includes flexible drag-and-drop work organization informed by Trello and Notion, useful project KPIs, and a relevant upcoming-work summary. FigCraft node `10098` and `ui-references/ref-ui/project-ref*` are references. Only actions supported by an agreed project workflow should be implemented.

Confirmed Project behavior: each project is one board. The creation form offers a standard Backlog / In progress / Review / Done template or an empty board. Only Done starts with completion classification; columns can be renamed, reordered and marked complete independently of their names. Creation is explicit and transactional; opening the module never seeds a board. Tasks support title, plain-text description, due date, column/order, archive, checklists and project labels. Completion comes from the task column, not checklist percentage. Board and list share search/column/overdue filtering and archive access. Upcoming work and KPIs derive from unarchived tasks in the selected project, using the account timezone for local due dates; next seven days includes today and six following dates. Drag and form/buttons offer equivalent task movement; column ordering has buttons. Deleting projects/columns explicitly warns about cascading child deletion.

## 6. Workspace shell and visual direction (in scope)

- The sidebar may expand and collapse, with a tree of modules. Dashboard is a top-level destination; module pages sit under their module.
- The proposed floating navigation bar has breadcrumb/context on one side and account, notifications, search, and theme controls on the other. Hide-on-scroll and reveal-on-scroll-up are desired behaviors to validate against accessibility and usability.
- Search should open a coherent command/search experience. Keyboard shortcuts belong in settings; do not display an unimplemented shortcut hint.
- Light mode is the default; dark mode is available. Theme motion should be smooth, brief, and respect reduced-motion preferences.
- Preserve the approved vivid hero and lime/red-pink accents, balanced by neutral working surfaces, clear/frosted glass, the reference-palette background and a deliberately composed dark mode. No separate per-color themes. Every inset/control owns a readable text/background pair. Shared input/select/dropdown design and alignment are specified in [frontend/DESIGN.md](frontend/DESIGN.md).
- Liquid/glass styling, soft motion, subtle dimensional depth, and expressive color are personal visual preferences. Keep contrast, legibility, responsive behavior, and interaction feedback ahead of decorative effects.
- Login reference: `figcraft://node/1436`.

## 7. Quality requirements

- Validate input at server boundaries and keep domain rules separate from transport and persistence.
- Protect user-owned data with the established authentication, ownership, and database-policy model. Do not weaken security to make a UI flow convenient.
- Select performance measures per feature. Avoid adding caching, memoization, background jobs, edge execution, or client state libraries without a concrete need and invalidation/lifecycle plan.
- Keep the UI keyboard accessible, responsive, readable with long content, and respectful of reduced motion.
- Verify only the changed behavior and its direct dependencies. Do not rerun already successful unrelated checks without a reason.

## 8. Confirmed decisions and remaining product questions

Confirmed on 28 November 2026:

- Build Weekly Scheduler before Daily Tracker. Keep Project Tracker, Job Tracker, and Dashboard afterward, with Dashboard last.
- Weekly Scheduler stores a recurring weekday pattern. Date-specific exceptions are out of this phase; record what actually happened in time blocks.
- Daily comparison uses **unique elapsed time** as its primary metric. Overlapping intervals are not counted twice. Total block duration may be secondary and explicitly labeled.
- Agenda checkmarks and timer history remain browser-only with Monday 00:00 weekly expiry in the user timezone. They never determine actual activity or time metrics.
- Retain existing Google/NextAuth allowlist authentication and internal owner UUID. Do not reopen this as an undecided provider selection.
- User-owned category data and the application/event model are already implemented in the backend. Remaining UI choices must not be mistaken for an unbuilt data model.

Questions to resolve only in the relevant module batch:

1. Weekly Scheduler: the owner chose non-blocking overlap warnings and authorized archive initialization. Migration 0003 was applied through Drizzle after login and target/owner verification; 70 entries were confirmed, with all titles preserved and category unset. Next is owner UI review and authenticated mutation review.
2. Daily Tracker: today-first, drag-primary with form fallback, and inline category creation plus a category manager are settled. Review the implemented UI; unique elapsed time and summed recorded duration have distinct labels.
3. Project Tracker: settled - explicitly choose the standard four-column template or an empty board in the creation form; no initialization on page load.
4. Job Tracker: confirm actual spreadsheet mapping, status vocabulary, salary representation and follow-up behavior before importing. Source record counts are historical context, not verified current data.

Do not re-ask settled decisions unless the user changes them. Suggestions above are not approvals to change stored data or seed an account.

## 9. Reference index

- Product source document: this file.
- Personal visual preferences: [Product persona](product-persona.md).
- Repository operating instructions: [AGENTS.md](../AGENTS.md).
- UI design reference: `ui-references/` and the FigCraft nodes listed above.
- Current schema: `src/server/db/schema.ts`; [backend contract and integration status](backend/README.md); fresh baseline SQL under `drizzle/`. Historical definitions are commented in `docs/archive/legacy-schema.ts.txt`.

## 10. Delivery checkpoint and continuation

| Area             | Current state                                                                                                  | Next work                                                                                   |
| ---------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Backend/schema   | Implemented against the 15-table baseline and appearance migration                                             | Inspect owning module and run focused checks when integrating it                            |
| Foundation       | Implemented; real-session profile/settings saves checked; circular compressed avatar added                     | Owner chooses/tests real profile photo; full OAuth round-trip automation remains unverified |
| Weekly Scheduler | Owner-approved vivid pocket notes; API-connected; seeded entries rendered in real session                      | Preserve UI; historical real-account mutation review remains unverified                     |
| Daily Tracker    | Implementation batch complete; calendar, CRUD, metrics, categories and local widgets implemented               | Optional visual review is not a prerequisite; direct DB integration remains unverified      |
| Project Tracker  | Board/list, project/column/task editors, checklist/labels, metrics and atomic initialization/order implemented | Optional owner review; real-account write/RLS verification remains open                     |
| Job Tracker      | Implemented: applications, configurable stages, dated timeline and follow-ups                                  | Manual entry; migration 0006 applied; authenticated writes remain unverified                |
| Dashboard        | Backend endpoints exist; UI deferred                                                                           | Build last from verified source metrics                                                     |

This is a continuation checkpoint, not permission to reset infrastructure or recreate removed legacy UI. Continue from current source. Preview URLs/ports are session-local and must be verified before claiming the server is running.

Current continuation - 29 November 2026: Foundation, Weekly, Daily, Project and Job Tracker are implemented. Dashboard is next and last. Job migration 0006 was applied through Drizzle after explicit owner authorization and target/ledger verification; read-only checks confirmed forced RLS, owner policy, restricted runtime grants and update trigger. No actual application/status records were initialized or changed. Twenty-four focused offline tests (21 Job plus 3 backend rules), typecheck and focused lint passed. Browser fixtures use mocked APIs and fallback fonts, not authentication or live DB writes. Preserve completed modules; visual review is optional.

### Current new-chat prompt - Dashboard

```text
Lanjutkan C:\Users\naufa\Documents\Project\fyura-productivity pada branch refactor/v2-ui-architecture.
Baca AGENTS.md, PRD, persona, DESIGN, backend handbook, workflow dan aturan/skill lokal relevan.
Foundation, Weekly, Daily, Project (090ad0d), dan Job Tracker sudah diimplementasikan. Temukan commit Job terbaru dengan git log. Pertahankan semuanya; lanjut Dashboard terakhir. Review visual bukan gate.
Job /jobs: table/board, status fleksibel dan klasifikasi, CRUD/arsip, konfirmasi status bertanggal, timeline dan follow-up manual. Salary teks; URL overview lokal host/path. Tidak ada impor/riwayat rekaan. Drizzle 0006 applied setelah izin khusus owner; jangan ulang/reset/reseed.
Verifikasi Job: 24 tes offline, typecheck/lint, browser fixture light/dark 375-1920px. Metadata keamanan/ledger dicek read-only; live writes/RLS, OAuth, production build dan sesi akun belum diverifikasi. Port 3000 listening tetapi HTTP/browser tidak terjangkau pada sesi itu. FigCraft Job 10259 belum berhasil diinspeksi (7979 tidak tersedia).
Inspeksi schema/service/API/callers Dashboard dan source metrics sebelum UI. Pakai widget/modul yang ada; jangan gunakan timer/checkmark sebagai waktu aktual atau buat skor produktivitas. Tanyakan keputusan material tersisa sambil melanjutkan pekerjaan independen.
Pertahankan full-width liquid glass, kontrol floating tanpa outline permanen, overlay opaque frosted, navbar transparan, spacing seimbang dan pasangan teks/background di light/dark.
Jangan baca/ubah .env.local, ulang loader DB smoke yang ditolak, bypass auth, pakai akun nyata sebagai fixture, commit ui-references atau push. Izin khusus 29 November hanya untuk preflight/migrasi 0006 lewat Drizzle, bukan izin umum mengulang loader smoke.
Closeout: update dokumen pemilik/workflow, commit scope batch tanpa push, refresh Codebase Memory MCP setelah commit dan verifikasi selesai. Laporkan gap jujur.
```

### Historical Weekly and Daily learning notes

Latest batch (28 November 2026): seven non-table day cards, weekday filtering, CRUD forms, category selection, explicit next-day ending and overlap warnings are implemented. The public foundation preview uses archived entries and temporary in-memory edits, never account data. Preview add/edit/delete and an eleventh entry were exercised. After owner login, migration 0003 initialized 70 entries and authenticated rendering passed. Profile save and settings save/reload passed. Circular profile photos use client/server compression; migration 0004 was applied and isolated live photo upload/read/delete/security tests passed. Fifteen focused offline tests and typecheck/lint passed. The real-owner photo was not overwritten by a test. Missing-account sessions return to login. Closeout order is in both workflows: update status documents, commit, refresh Codebase Memory MCP.

- Explain the data flow from weekly schedule schema through repository/service/API/UI into Daily Tracker's agenda preview. Show why a checked agenda is not an actual time block.
- Demonstrate unique elapsed time with overlapping blocks and explain how user timezone and day boundaries affect the comparison.
- Explain weekly browser-storage expiry for timer/checkmarks, including a tab left open at Monday 00:00 or an app reopened after the boundary.
- Archived schedule mapping: Monday–Sunday map to weekdays 1–7; each cell becomes an entry; `04:30–05:45` maps to minutes 270–345; `endDayOffset=0`, `categoryId=null`. All 70 titles (including emojis and the English Academy asterisk) stay unchanged, including adjacent repeated weekend activities. Overlap feedback is settled: warn without blocking save. Migration 0003 was applied through Drizzle on 28 November 2026.

Latest owner correction: Weekly cards and activity titles have no emoji and no entry count below weekday headings. Migration 0005 cleaned the seeded titles; future API writes normalize titles to plain text. Historical source/seed migration stay unchanged. The owner selected vivid hanging pocket notes: independent scroll per card, fold/unfold, and a centered full-day dialog. Implemented on Weekly and the public reference preview; see DESIGN.

Pocket-note verification: 11 focused weekly/domain tests, typecheck/lint and browser interactions passed. Real-account Weekly shows seven notes and its persisted agenda; preview mutations stay in memory and reset on reload. Opaque modal/drawer, light/dark responsiveness and profile spacing/white personalizing action were checked. Existing auth/origin/RLS contracts remain unchanged; no new migration or real-account data mutation was needed. `ui-references/` is ignored and untracked, with local files retained.

Daily delivery (28 November 2026): today's day calendar, API-backed time-block CRUD/history, unique/focus/recorded/overlap metrics, previous-day unique comparison, allocation and category management are implemented. The Weekly widget reads the selected weekday; checkmarks and the timer remain independent browser state. Twelve focused offline tests plus typecheck/lint passed. Browser checks used real authenticated reads and intercepted API fixtures for mutations, preserving owner data. They covered drag/move/resize, double-submit protection, category quick-add/draft preservation/archive, error retention, week reset while open and on reopening, storage failure fallback, and light/dark responsiveness at 375–1920px. FigCraft 9944 was read and rendered through the local CLI on port 7979; its old day statuses, completion scoring and reflection features do not override the active PRD. No migration was needed. Direct DB smoke testing failed at sandbox DNS before insertion, and escalation was rejected because its existing script loads `.env.local`; no live DB test success is claimed. Historical next step superseded: Daily and Project implementation batches are now complete; continue Job Tracker without a visual-review gate.
