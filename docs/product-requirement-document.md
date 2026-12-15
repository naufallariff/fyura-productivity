# Fyura Workspace — Product Requirements

**Checkpoint:** 13 December 2026. Branch `fix/ui-taste-and-charts` contains the current feature set. Release evidence and remaining checks are tracked in [Progress](progres.md).

## 1. Product goals

Job applications can reconcile with the three designated Job tabs in Google Sheets using separate write consent, owner-scoped database baselines, batched requests, explicit conflicts and controlled refresh without continuous polling. Tables adapt by available container width: six compact initial records, priority columns with details at medium widths, and labelled cards on mobile. See [the implementation contract and limitations](job-sheets-and-adaptive-tables.md).

Fyura is an allowlisted personal workspace for managing routines, projects, applications, finances, and notes. It brings reports into one customizable dashboard and gives each module its own workspace for managing records. Use the account timezone for local reporting dates, label each report's scope and calculation, and show useful loading, empty, and unavailable states.

## 2. Dashboard

| Default report       | Source and calculation                                                                                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monthly cash flow    | Synced finance ledger. Monthly inflow, outflow, and net (inflow minus outflow) over the latest six recorded months by default. Net worth uses the all-records snapshot. |
| Portfolio allocation | Synced holdings and market prices, which may be cached. Each asset class is a share of total market value.                                                              |
| Productivity         | Unique focus minutes divided by unique activity minutes.                                                                                                                |
| Tracked time         | Unique and summed activity time, with focus and overlap shown separately.                                                                                               |
| Daily routine        | Completed agenda checks per day for the current week, through today on this browser.                                                                                    |
| Time allocation      | Recorded activity duration by category divided by all recorded activity duration, including overlaps.                                                                   |
| Night Sleep          | Unique sleep minutes, recorded start and wake times, session duration, and record completeness.                                                                         |
| Habit tracking       | Current-week agenda completion grouped by habit, using checks and planned entries through today on this browser.                                                        |
| Job pipeline         | Current non-archived applications by stage and follow-ups due.                                                                                                          |
| Project progress     | Active projects and the share of non-archived tasks in Done columns of active projects.                                                                                 |
| Notes                | Current active and archived notes plus configured category count.                                                                                                       |

- A blank canvas previews the 11-card bento. **Use default dashboard** saves it. **Add default reports** adds missing presets without replacing saved widgets. Routine and habit tracking are distinct presets from the same source.
- Widget Builder lets the owner choose a supported source, measure, chart, title, period, row limit, and position or size. It explains the calculation and previews the result. Reports link to their source module.
- Desktop supports moving by handle and resizing from eight edges or corners, with collision checks. Numeric placement controls work without dragging. Tablet and phone layouts reflow in saved reading order.
- Time reports default to seven calendar days through today. Activity metrics exclude Night Sleep. A block whose activity or category is explicitly named `Night Sleep` is classified as sleep after case and whitespace normalization. Rest and naps remain activity unless explicitly labeled Night Sleep. Session minutes are clipped to the reporting window and elapsed time, including intervals across midnight. Record completeness tracks available interval data. Subjective sleep quality is unavailable.
- Gmail, Calendar, and Private Room stay in their own modules. Opening the dashboard reads existing report data and leaves sync and widget persistence to explicit actions.

## 3. Module requirements

| Module                                     | Current behavior                                                                                                                                                                                                              |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Account, Profile, Settings, and Foundation | Google OAuth and email allowlist, rolling 30-day session, private 256px WebP avatar, appearance and report-density settings, reporting timezone preview, and a public component studio with synthetic examples.               |
| Weekly Scheduler                           | Recurring weekday entries, optional categories, midnight crossing, and non-blocking overlap warnings. The template applies each week.                                                                                         |
| Daily Tracker                              | Enter actual time blocks, edit on a 15-minute grid, manage categories, and browse history with continuous scroll. Agenda checks and focus timer state reset Monday at 00:00 in the account timezone and remain browser-local. |
| Project Tracker                            | Board and list views, explicit standard or empty board setup, checklists, labels, archive, and optimistic moves. Column `isDone` determines completion.                                                                       |
| Job Tracker                                | Configurable stages, relaxed optional fields, dated status and follow-up events, and continuous scrolling in the follow-up queue and application history. Unsafe URL schemes are rejected.                                    |
| Personal Finance                           | Executive position and balances, portfolio and market views, cash flow and debt, and a filterable ledger. Charts use synced records and expose period and snapshot scope.                                                     |
| Notes                                      | Category-organized sticky notes with Markdown editing, preview, wiki-links, backlinks, graph, and archive.                                                                                                                    |
| Private Room                               | Separate passcode boundary. Users can add, edit, and delete daily check-ins and track 7-, 14-, or 30-day trends.                                                                                                              |
| Google Workspace                           | Opt-in Gmail and Calendar connections. Calendar supports timed events and exposes dates with all-day events through the Day/Week header and other views.                                                                      |

### Private Room check-ins and calculations

- **Clean day** records a day without a slip. **Resisted** records urges that were resisted. **Slip** records occurrences of the tracked behavior. Resisted and slip entries can store 1–999 occurrences in a single entry, with optional local occurrence time and intensity. Older entries count as one and preserve an unknown occurrence time.
- A day with any slip is a slip day. A recorded day with resisted urges and zero slips counts toward days without a slip. Days with no entries stay unclassified and leave the denominator.
- The rolling rate divides recorded days without a slip by recorded days in a seven-day window. The period comparison separately shows how often slips occur per recorded day and how many occur per slip day. Relative change requires a nonzero prior rate. The 3D brain view is illustrative and does not report medical recovery.

## 4. Verification and release

- GitHub CI passed lint, TypeScript, 123 offline tests, and the production build for the Dashboard default update. The 11-card layout and its save interaction were verified in the browser with synthetic data, including one-column reflow at 390 px.
- The configured application database has 13 Drizzle migrations through `0012`. That receipt covers the verified migration target. Check each deployment environment separately.
- Release verification still needs an authenticated preview smoke test of Google OAuth and connected modules and a fresh cross-owner CRUD/RLS check against the intended test deployment.

## Local-only agent enrollment (14 December 2026; not released)

Settings > AI agents must support owner-authenticated PKCE/loopback approval, explicit read-only/read+seven-existing-write selection, per-agent/all revocation and seven-day expiry. Tokens never appear in Settings/config/logs; the local client protects its own origin/profile credential with Windows DPAPI. Logout revokes paired access when enabled. Existing browser session/allowlist/Origin and repository RLS boundaries remain; the dedicated agent RPC rejects unsupported resources, tenant override and writes from read-only grants. Native production clients remain read-only until a separate release/approval decision.

Migration 0014 is pending and AGENT_PAIRING_ENABLED defaults off. Local synthetic identity/domain fixtures plus actual native Codex/AGY stdio/DPAPI smoke are implementation evidence, not production login or PostgreSQL RLS evidence. No production data/migration/deploy occurred. Free-tier constraints, request budgets, release checks and rollback are specified in [Agent auth](agent-auth.md); no Google call per MCP domain operation, no keepalive/polling service, no billing/API enablement, and no guarantee of unused account quota.

## 5. References

- [Progress and release evidence](progres.md)
- [Frontend design](frontend/DESIGN.md) and [Product persona](product-persona.md)
- [Backend handbook](backend/README.md) and [Architecture evaluation](evaluasi-dan-rekomendasi.md)
- [Historical references](archive/)
