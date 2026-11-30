# Portfolio roadmap

Keep main at b77910d. Build the first portfolio walkthrough around Projects, Teams, Kanban and Files on portfolio-edition.

| Priority | Task                            | Dependencies                                                                                      | Acceptance criteria                                                                                                                                                                                    |
| -------- | ------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P0       | Obtain publication permission   | Project contributors, competition organizer, Figma and asset owners, backend owner                | Record code and design redistribution permissions, asset/font licenses, brand and screenshot approvals, disclosure rules and approved backend scope. Replace anything without permission.              |
| P0       | Prove core workflow             | Isolated staging tenant, three disposable role accounts, sanitized team roster and task readbacks | Create a project, attach a team, assign a named member, create a task, move it and verify persistence after reload. Check server refusals across all roles and ensure UI rollback and cache isolation. |
| P0       | Choose a safe public demo       | Backend consent, approved origin/CORS, demo storage, retention and reset policy                   | Use isolated seeded writes or a clearly labeled read-only demo. Keep production credentials, identities, files and raw exports out of all artifacts.                                                   |
| P0       | Qualify deployment              | Approved host, session lifecycle, error monitoring and rollback owner                             | Exercise protected deep links, expired sessions, sign-out, service failure and all three roles. Review build output and SPA fallback and document rollback.                                            |
| P1       | Finish response contracts       | Populated dashboard, overview, roster, personal lists, notification and report evidence           | Add endpoint-specific populated, empty, malformed, 403 and applicable 422 fixtures. Preserve zeroes, validate pagination and prove readback for mutations.                                             |
| P1       | Visual and accessibility QA     | Approved Figma references, representative authorized data                                         | Compare desktop and mobile in EN/FR/AR. Verify keyboard flow, focus restoration, reduced motion, contrast, assistive announcements and RTL scrolling. Document intentional differences.                |
| P1       | Measure and improve performance | Browser traces and realistic seeded volume                                                        | Record initial JS, asset sizes and route timings. Bound calendar and project reads with documented parameters. Justify poll intervals and set a regression budget.                                     |
| P2       | Finish optional integrations    | Accepted OAuth, Ask AI, password, report submission and Reverb contracts                          | Demonstrate success and failure in isolated staging or keep an honest unavailable state.                                                                                                               |
| P2       | Publish case study              | P0 sign-off and approved attribution                                                              | Include architecture decisions, evidence labels, limitations, approved captures and reproducible setup.                                                                                                |

See the [audit](PORTFOLIO_AUDIT.md) for affected files and [API evidence](API_MAP.md) for contract details. Stop here before starting implementation slices.

## P1.1 staging evidence checklist

Provide an explicitly authorized isolated origin and disposable Administrator, Project Manager and Team Member accounts through an approved secure channel. Provide a second inaccessible project with its own team and task for negative checks. Agree on permitted writes, cleanup and data retention before exercising the workflow.

1. Administrator signs in, reads the authorized users page, updates a test user role, and confirms the role through user detail and a fresh auth/me session. Capture role/status changes and the denied users response for the other roles.
2. Administrator or Project Manager creates a test team, fetches the live team-role catalog, adds or updates a named user, and verifies the roster after reload. Record who may add, edit and remove members and capture 403 or 422 cases.
3. Project Manager creates and edits a test project, then attaches and removes a test team. Capture the request bodies, write status/envelopes and the dedicated project-team response before and after each write. Include populated and empty shapes, project progress, paging and resource-scope denials.
4. Project Manager creates and assigns a test task to an eligible team member. Team Member opens it and moves it through an allowed transition. Capture task detail, Kanban state and project/dashboard counters after reload. Include an excluded assignee or transition, and a cross-project denial.
5. Repeat after sign-out and reload. Keep only sanitized endpoint-specific responses, relative paths, methods, HTTP status, role and resource relationship. Strip tokens, cookies, account details and private storage URLs.

Until these captures are available, keep populated project-team mapping and runtime authorization marked partial. Do not infer association from the project list teams array.

## P1.2 follow-up evidence

- Notifications needs populated, empty and denied list cases, the exact unread count envelope, stable item IDs, read timestamps and read/delete outcomes. Accept only after a fixture-backed read, mark-read and delete test validates both the feed and count.
- Chat needs nested reply and attachment examples, scoped 403 cases and ambiguous send readbacks. Validate thread display and sender permissions without assuming a nested DTO or retrying an uncertain write.
- Files needs isolated uploader and non-uploader checks, successful and forbidden DELETE readbacks, and actual binary headers and MIME values for representative previews. Verify cache refresh, absence of stale rows and denial behavior. Retain strict raster preview and avoid direct storage URLs.

## P1.3 follow-up evidence

- Meetings requires accepted participant and attendance write examples, populated detail and summary reads, and timezone/DST and overnight semantics. Confirm the summary input field and obtain action-item IDs plus an idempotency or conversion readback contract before enabling task creation.
- Reports requires populated and empty endpoint-specific responses, explicit zero handling, units, period definitions and documented filter parameters. Validate role scoping and chart accessibility with those fixtures.
- Ask AI requires accepted workspace and project request examples, safe answer and error envelopes, limits, and retry semantics after uncertain sends. Preserve draft-only behavior until then and avoid assuming persistent conversations.

## Portfolio P1.4 follow-up

- Validate a sanitized populated `GET /api/v1/auth/me` response for profile metric definitions, recent activity and join date. Acceptance requires rendering returned zero values and distinguishing absent values.
- Obtain sanitized populated and empty responses for `/api/v1/auth/profile/tasks` and `/api/v1/auth/profile/files`, including response metadata and supported filters. Acceptance requires endpoint-specific validation and evidence-backed navigation between pages.
- Resolve `password` and `password_confirmation` versus `new_password` and `new_password_confirmation` with an approved backend specification or isolated authorized test. Acceptance requires confirmed success and validation response contracts before enabling the form.
- Recheck populated Profile and Search states when backend evidence is available. The app's shared Search overlay includes a composer, result sections and source scope text in addition to the Figma recent-search list.

## Portfolio P2 remaining acceptance criteria

- Verify the populated calendar and Join screen, reporting series, AI conversation, notifications and profile metrics when the corresponding sanitized evidence is available. Use original frame dimensions for each comparison and record intentional interaction differences.
- Obtain a reviewed administrator and recovery reference and explicit mobile design guidance where the source provides desktop frames only.
- Continue to run tests with the checked-in isolation settings and investigate any future stall using the verbose per-file timings. Keep assertion strength and test timeouts unchanged.

## Portfolio P3 follow-up

- For additional pagination contracts, reuse the shared envelope only after verifying the response shape. Keep row fields, empty semantics and permission tests at the feature boundary.
- Extend the late-mutation coverage when other features introduce optimistic state. Test cache replacement and concurrent user changes using isolated fixtures.
- Move cross-feature composition to route entry points when those workflows change. Keep stable feature APIs and current CSS Modules where no concrete defect requires changes.

## Portfolio P4 follow-up

- On authorized staging, verify production header delivery, CORS for the exact frontend origin, denied resource access for each role and logout revocation. Tighten the CSP connection and image sources after deployment origins are confirmed.
- Record authenticated Lighthouse results alongside signed-out results with repeatable fixture data if the dashboard or list transfer budget changes. Measure font delivery, large project/calendar datasets and polling traffic before further optimization.
- Complete the live, manual screen-reader and 200% zoom passes in the [manual test plan](MANUAL_TEST_PLAN.md). Retain sanitized status and response evidence for blocked features.
