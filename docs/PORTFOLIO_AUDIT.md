# Portfolio audit

Baseline b77910d. The portfolio-edition branch preserves the competition version on main. Evidence includes the repository, offline Postman, prior supplied live QA, fresh Figma MCP renders and Chromium captures of the exact checkpoint. No live requests or publication were performed.

The offline export contains 86 requests and seven saved responses. The API map tracks which examples cover each endpoint.

## Feature status

Verified live applies only to the stated operation. Fixture-tested establishes local behavior. Partial identifies incomplete capabilities or evidence. Missing indicates an absent workflow. No critical broken workflow was reproduced.

| Feature                                      | Status         | Evidence and gap                                                                                                                                                  |
| -------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign-in and identity                         | Verified live  | Prior QA confirmed login and supplied auth/me. Restore, 401 and invalid identity are fixture-tested.                                                              |
| Registration, recovery and logout            | Fixture-tested | Verify staging delivery, throttle and revocation.                                                                                                                 |
| Google OAuth                                 | Missing        | Provider redirect and token exchange unresolved.                                                                                                                  |
| Three-role authorization and user management | Partial        | Prior Admin/PM QA and local checks for all roles. Obtain server denial matrix and current-session role/deactivation readbacks.                                    |
| Dashboard                                    | Partial        | Verified counters and timeline points. Missing populated card fields and KPI definitions.                                                                         |
| Projects list and creation                   | Verified live  | Prior QA confirmed listing and creation. Laravel paging has fixtures.                                                                                             |
| Project Overview and Teams tab               | Partial        | Missing overview and populated project roster separate from the list summary.                                                                                     |
| Team directory and membership                | Partial        | Live directory envelope supplied. Admin candidates and roles wired. Need attach and roster readback, write outcomes and non-admin candidate scope.                |
| Tasks and Kanban                             | Partial        | Transition and rollback fixture-tested. Need populated task detail, assignment eligibility and status readback.                                                   |
| Files                                        | Partial        | Verified list envelope and local mapping tests. Need live upload results, download headers and attachment scoping.                                                |
| Project chat                                 | Partial        | Live message page supplied. Local polling, paging and drafts. Need nested reply, attachment and mention metadata. Direct chat and Reverb integration are missing. |
| Meetings                                     | Partial        | Prior live schedule and list. Need independent detail, cancellation, attendance and AI summaries.                                                                 |
| Reports                                      | Partial        | Routing and member authorization fixture-tested. Need populated KPI, chart, table and submission contracts.                                                       |
| Notifications                                | Partial        | Polling and bulk mark-read transport. Need list, unread count and per-item action examples.                                                                       |
| Ask AI                                       | Partial        | Draft UI only. Resolve query versus prompt and obtain authorized answer schema. Conversation persistence is missing.                                              |
| Profile and Settings                         | Partial        | Verified identity, fixture-tested multipart limits. Need activity, metrics, personal collection envelopes and password-change field resolution.                   |
| Global Search                                | Partial        | Debounce, keyboard and project navigation fixture-tested. Tasks and files are first-page matches.                                                                 |
| Localization and responsive shell            | Fixture-tested | Baseline matrix covered Admin/EN desktop, PM/FR mobile and Team Member/AR mobile. Full combinations and assistive tech remain open.                               |
| Deployment                                   | Partial        | Netlify config and SPA rewrite built locally. Host, CORS, monitoring and permissions remain open.                                                                 |

## Severity and root causes

| Severity | Finding                                                                                                                                                                                                          | Affected files                                                                                                                          |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| High     | Missing read-after-write evidence can block the core demo at team or task assignment. Project list summaries cannot establish attached membership.                                                               | src/features/teams/api.ts, src/features/tasks/ProjectAssignee.tsx, src/features/projects/api.ts                                         |
| High     | Bearer tokens are browser-readable, and lifetime, rotation and a cookie alternative are undocumented. Client roles are affordances and backend authorization must be verified.                                   | src/features/auth/session-storage.ts, src/features/auth/SessionProvider.tsx, netlify.toml                                               |
| High     | Public use requires code, assets, brand, backend and competition permission. Access to a design file alone does not establish redistribution rights.                                                             | src/assets, README.md, docs/FIGMA_MAP.md                                                                                                |
| Medium   | Strict TypeScript and feature boundaries support local changes. Cross-feature imports, broad invalidation, uneven envelope classification and long combined views add maintenance cost.                          | src/features/dashboard/DashboardView.tsx, src/features/profile/Profile.tsx, src/shared/api/resource.ts, docs/ARCHITECTURE.md            |
| Medium   | Project summaries can scan pages, calendar reads all pages, and chat/notifications poll. Initial JS is about 406 kB raw and 130 kB gzip, and the assistant raster is 1.11 MB. No measured runtime budget exists. | src/features/projects/api.ts, src/features/meetings/api.ts, src/features/chat/api.ts, src/features/notifications/api.ts, vite.config.ts |
| Medium   | Automated tests protect adapters, guards and interactions, but do not prove role denials, persistence, focus restoration, contrast or mobile scroll usability.                                                   | Feature tests, src/shared/ui/overlays.tsx, src/shared/ui/NamedCombobox.tsx, src/features/tasks/Tasks.tsx                                |

## Rendered comparison

Figma native frames are 1440 × 1024 and MCP returned scaled 1024 × 729 renders. Compared with desktop Chromium captures of b77910d and a 390 × 844 Arabic Profile capture. Local artifacts are under ignored .local/release.

| Frame               | Browser evidence                           | Observed gap                                                                                      |
| ------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| Dashboard 285:12895 | dashboard-en-1440.png                      | Card order aligns. Verified categories differ from the Figma KPI breakdown and populated panels.  |
| Projects 114:1915   | projects-en-1440.png                       | Table structure holds. Search is taller, filters differ, and counts replace team avatars.         |
| Tasks 107:11473     | tasks-en-1440.png                          | Four lanes hold. Filter spacing, move controls and missing progress, avatars and comments differ. |
| Chat 126:2481       | chats-en-1440.png                          | Sidebar and empty center hold. Recent sender previews and direct rows are missing.                |
| Meetings 114:2597   | meetings-en-1440.png                       | Hourly grid and current-day highlight hold. Toolbar, day count and populated cards differ.        |
| Reports 104:2653    | reports-en-1440.png                        | Panel geometry holds. Charts and submission form require evidence.                                |
| Profile 214:8454    | profile-en-1440.png and profile-ar-390.png | RTL and metric panels render. The desktop design is populated and mobile geometry is inferred.    |

No source change was warranted under the confirmed-critical-only constraint. See [API evidence](API_MAP.md), [Figma inventory](FIGMA_MAP.md) and [roadmap](PORTFOLIO_ROADMAP.md).

## P1.1 results

Added project metadata editing for the Administrator/Project Manager client affordance using the existing project-management gate. The backend still decides resource access. The PUT payload contains name, priority and status. Project and dashboard caches refresh following the write. The shared mutation dialog and task creation now lock duplicate in-flight submits. Project assignment omits teams already returned by the roster. Member actions derive the selected row from the refreshed roster.

Added adapter and integration cases for invalid input, Administrator and Project Manager update and refetch, same-tick duplicate submissions, and a hidden edit action for Team Members. Existing tests cover task rollback and workspace role gates. Production staging remains unverified.

Local Chromium fixture smoke verified project edit, one write per submit pair and reload for Administrator and Project Manager. Team Member had no edit action. The local harness and audit remain ignored. All 88 unit and integration tests passed, along with lint, strict typecheck, format and production build.

## P1.2 results

Inspected rendered Chat 126:2481, 127:745 and 127:1403, Notifications 209:6425, and project and standalone Files 181:2367 and 139:1219 before editing. The existing project chat directory and file card structure remain. The notification panel now uses the compact reference width, while populated layout parity depends on the unavailable item contract.

Chat rejects mismatched page metadata, follows the latest history only when appropriate, resets scroll on loaded page changes and retains controlled polling. The submitted message captures its reply target, and duplicate detection distinguishes identical drafts sent to different threads. Existing text, reply, edit, delete and bulk read transports remain in place.

Files uses the authenticated blob endpoint for both downloads and previews. Previews are limited to bounded PNG, JPEG and WebP responses displayed as images from revocable object URLs. SVG and other media have no preview. Deletion is confirmed in the UI, limited to rows with an explicit uploader matching the authenticated user, and refreshes file, project and dashboard queries. This is a conservative client affordance and the backend remains authoritative.

The offline collection contains no saved notification list or count payloads, no populated nested chat parent or attachment examples, and no role-specific file deletion evidence. Keep the current verified notification filter and bulk mark-read behavior. Live writes were not exercised.

## P1.3 results

Reviewed rendered Meetings calendar, Join, Add Meeting, Reports, Ask AI and Conversation frames. The weekly grid now positions events by minute and duration, partitions overlaps into columns and keeps date math stable across month/year and DST boundaries. Compact overlap cards use ellipsis and open existing details. The wider schedule dialog uses the reference panel width and the documented fields. Returned dates and times remain civil wall-clock values because the API does not identify a timezone.

Member productivity is now a separate scope. Denied or invalid IDs issue no report requests and authorized URLs load only that member report. Workspace report states still distinguish an empty response from an unavailable payload. No chart values or zeros are inferred.

Ask AI retains an unsent question and the project selection when switching scopes. Suggestions do not overwrite a draft. Submission and conversation history remain unavailable because the saved query/prompt examples conflict and no response is verified.

## Portfolio P1.4 evidence

- Profile Settings separates the save or removal response from the subsequent identity refresh. A recoverable refresh error offers a read-only retry. Avatar previews are available only after image validation and are revoked when replaced, cleared, saved, or unmounted.
- My Tasks and My Files suppress cached rows when a refresh fails, including a backend denial. A confirmed empty response remains distinct from unrecognized content.
- Global Search limits recent terms to the active identity in memory, prevents failed sources from contributing stale links, and preserves keyboard navigation. Projects and teams use supported server filtering. Tasks and files search the first loaded page.
- Reviewed Figma Profile Overview, Settings, My Tasks, My Files and Search Overlay. The app uses shared field and modal treatments. Figma's populated metrics, activity rows and progress bars require verified fields before meaningful values can be rendered.
- Missing evidence includes populated stats and activity from `GET /api/v1/auth/me`, populated personal tasks and files with their independent collection and paging fields, and the accepted request keys for `PUT /api/v1/auth/password`. Profile and avatar writes were not exercised against a live backend.

## Portfolio P2 results

- Test stability. Targeted Dashboard and Profile tests passed. The unmodified full suite passed 95 tests. One run spent about 30 seconds per isolated worker initializing its environment. The Windows sandbox separately denied a forked worker spawn with `EPERM`. A permanent hung test did not reproduce. Chat, Projects, Reports, Tasks and Users tests now clear their query caches after each test, releasing query garbage-collection timers and cancelling any outstanding cached queries. The full suite passed again with 95 tests before visual changes.
- Visual. Compared the rendered Figma references to fixture-backed browser captures. Corrected the Settings hierarchy, workspace search controls, chat directory geometry, file action alignment and Navbar identity. The [Figma map](FIGMA_MAP.md) records the comparison and outstanding mismatches.
- Remaining constraints. Populated report charts, AI response states, meeting transcripts, granular dashboard sections, notification rows and personal metrics require verified API contracts. No dedicated administrator or recovery design was identified. Organizer AI-use and disclosure rules remain unverified.

## Portfolio P3 results

- Consolidated the Laravel pagination envelope across Projects, Teams, Files, Chat and Meetings. Row validation, response-specific empty states and resource scope checks remain with each endpoint. A mismatched response page is now an error before it enters the requested query cache.
- Moved the file model out of its transport module, removed a second Chat parse, delegated project creation form validation to its existing Zod boundary and removed an overridden profile icon rule.
- Fixed project summaries that could skip a requested refresh and task rollback that could recreate a cleared private cache entry. Regression tests cover both, plus mismatched pages and distinct metadata requirements.
- Reviewed query keys, session subscriptions, polling and preview object URL cleanup. Privacy still depends on the server authorization model and session boundary. Already-dispatched writes can finish after sign-out, and the backend remains authoritative.

## Portfolio P4 security, performance and accessibility

- Session review covered remembered and tab-scoped tokens, cross-tab storage events, logout cache clearing, matching-token 401 handling and resource-level 403. Role gates restrict client affordances. The server must enforce resource access. Browser storage still exposes tokens to script running on the same origin. The current API evidence supplies no cookie-based alternative.
- Reviewed text rendering, external URLs, raster previews and blob downloads. The current UI renders supplied strings as text. Meeting links exclude non-HTTPS schemes and embedded credentials. Downloads now release their temporary URL even when link activation fails.
- Netlify now restricts script, form, frame and object sources. Inline styles remain permitted for current layout code. HTTPS image and connection sources support the configured API origin and remote avatars. CORS and behavior on the deployed host require authorized verification.
- The npm advisory scan reported zero known advisories. A filename scan and high-confidence text-pattern scan over 50 commits reachable from the starting portfolio and main refs found no credential-pattern matches. The only matching environment filename was the example. These checks have limited coverage and do not establish absence of private data.
- The Dashboard replaces the 1024 × 1536 assistant raster with a 96 × 144 derivative for its 48 px display slot. The bundled image fell from 1,114,702 to 12,600 bytes. The main JS remained about 405.8 kB raw and 130.2 kB gzip. The Dashboard chunk is 36.5 kB raw, AuthForm 45.8 kB, Tasks 15.9 kB and Meetings 13.0 kB. Rubik dropped from 359.8 kB TTF to 112.6 kB WOFF2. Inter remains 352.2 kB. Existing polling remains foreground-only for chat and notifications.
- Lighthouse 13.6.0 ran in headless Edge on the localhost production preview with configured headers. Sign-in scored 69 performance, 100 accessibility and 100 best practices. Sign-up scored 80, 100 and 100. Both transferred about 680 kB, down from 920 kB. LCP was approximately 5.12 s and 4.83 s respectively under simulated mobile throttling. Sign-in total blocking time increased in this run, so the performance scores are a lab snapshot. The favicon resolved the missing-resource error and Zod's interpreted parser eliminated its CSP probe warning without enabling script evaluation. Reports remain ignored under `.local/p4/`.
- The fixture browser checked 45 route and viewport combinations across sign-in, sign-up, dashboard, files and meetings in English, Arabic and French. It detected no horizontal overflow, CSP violations, unexpected requests or runtime console errors. Search and Notifications closed and restored launcher focus at all nine locale and viewport combinations.
- Shared dialogs restore keyboard focus when closed or removed while focus is inside them. Textareas now receive the common focus-visible treatment. The [manual test plan](MANUAL_TEST_PLAN.md) specifies fixture and authorized staging cases, including desktop, tablet, mobile, RTL and assistive-technology checks.
