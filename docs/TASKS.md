# Scope and milestones

Priorities are provisional and informed by the verified Figma frames and offline API inventory. Confirm them against the competition brief and backend fixtures before locking the demo. See the [screen-to-API map](FIGMA_MAP.md).

| Priority | Candidate workflow                                                                                                   | API dependencies and open scope                                                                                                                                                                                                                                                                                |
| -------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0       | Sign in and restore session, open an accessible project, view tasks and move one task                                | Login → `auth/me` → projects → project overview or Kanban → status PATCH. Confirm auth and pagination envelopes, viewer roles, required project data and allowed transitions.                                                                                                                                  |
| P1       | Team and project membership, task assignment, dashboard, meetings, one AI capability                                 | Team roles and permitted user lookup precede assignments. Meetings require project access and an attendee contract. AI assistant requires prompt/response agreement. Summary action items require a confirmed summary schema and safe task creation semantics. Favor the AI interaction required by the brief. |
| P1       | Registration, account recovery and profile, files, notification inbox and HTTP project chat if required for the demo | OTP sequence and avatar validation precede account polish. File upload precedes chat attachment. Notification and chat lists require pagination and read-state contracts.                                                                                                                                      |
| P2       | Realtime chat, OAuth, extended reporting and administration                                                          | Private channel authorization, provider callback and redirect, chart DTOs, and endpoint permission matrix. Bring forward features explicitly required by the brief.                                                                                                                                            |

| Date (Africa/Cairo) | Proposed outcome                                                                                                                                                                                               |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nov 24              | Finish Phase 0 audit and record design, contract, repository and rules blockers.                                                                                                                               |
| Nov 25              | Foundation and Figma inventory completed. Confirm competition rules and close P0 API questions with the backend owner.                                                                                         |
| Nov 26              | If authorized and evidence is available, implement the approved vertical slice and validate against agreed fixtures or an authorized test environment. Add the agreed AI interaction if required for the demo. |
| Nov 27              | Rehearse roles and critical paths, resolve submission blockers, complete any AI-use disclosure and submit against the official checklist and deadline.                                                         |

Next task is a P0 contract review using sanitized login, profile, project list, Kanban and task status examples. Use the verified frames to agree the first slice and request the organizer's official rules. Outstanding evidence may compress the implementation window.

## Phase 2 handoff

The shared UI and development specimens are ready for a product slice. The next authorized implementation should compose the verified sign-in frame from AuthLayout and shared controls once the organizer’s AI rules and the sanitized login and session contracts are available. Confirm keyboard and error-state copy with the design owner, then proceed to the project list and task board after their fixtures are agreed.

## Phase 3A handoff

Obtain sanitized login, registration, auth/me and logout success and error fixtures and an authorized test environment or disposable account. Verify token expiry and browser CORS before treating auth as a release candidate. Confirm the organizer's AI-use and disclosure rules. OAuth and password recovery remain pending verified contracts.

## Phase 4A handoff

Request sanitized dashboard and auth fixtures and confirm access with an authorized account. Verify totals, chart filters, file IDs, notification fields, profile shape and the AI prompt/request contract. Start Phase 4B only under separate authorization. Live auth verification, Google OAuth, password recovery and competition AI-use disclosure remain unresolved.

## Phase 4A.1 handoff

Obtain sanitized non-empty dashboard response samples, especially timeline points, each collection item type, and pagination fields. Confirm Google redirect, state, callback and session handoff and verify authentication and recovery with authorized test access. Phase 4B requires separate authorization.

## Phase 4B handoff

Request sanitized populated project, overview, team and file responses with IDs, field types, pagination and permission examples. Confirm role representation for creation and project-file membership before enabling deletion. Then connect verified rows and evaluate Phase 4C Kanban contracts under separate authorization.

## Pre-4C QA handoff

Capture the sanitized real dashboard response if any section remains unmapped after deploying the corrected build. Confirm populated project, team and file response fields and permissions before wiring those rows. Phase 4C remains outside this checkpoint.

## Phase 4C follow-up

Obtain sanitized populated task list, project Kanban, task detail and mutation responses. Confirm pagination parameters, assignment eligibility, permission and transition rules, PUT semantics, attachment read metadata and upload limits, and whether a comments endpoint exists. Competition AI-use and disclosure rules remain unverified. Phase 5 requires separate authorization.

## Phase 4D follow-up

Request sanitized populated directory and account detail responses and canonical 401, 403 and 422 examples. Confirm production role representation, transition and membership permissions for existing workspace writes, and effects of deactivation or self-role changes. Live verification remains pending authorized access. Phase 5A requires separate authorization.

## Phase 4E.1 follow-up

Verify populated GET /projects/:projectId/overview, GET /projects/:projectId/teams, GET /tasks and GET /projects/:projectId/tasks/kanban responses independently. The confirmed Projects pagination envelope applies only to GET /projects.
