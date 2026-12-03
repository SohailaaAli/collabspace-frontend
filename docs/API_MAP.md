# API contract inventory

The requested base is `https://collabspace.huma-volve.com`. Paths below are relative to `/api/v1`. The attached Postman JSON is the source, since `.local/postman.json` was absent. The requests reference `{{base_url}}`; the export does not resolve it. This is an offline inventory of 86 saved requests across 13 folders (79 unique method/path pairs). Saved examples describe the collection, and runtime behavior remains unverified. Register and three login variants contain test scripts. No scripts were executed.

## Auth and roles

The first nine authentication entries have no explicit auth configuration. Logout and every subsequent request specify Bearer auth. The collection describes Sanctum tokens, but references different token variable names in prose and configuration. Confirm login/register response shape, canonical token binding, role identifiers, expiry, revocation, 401/403 payloads and CORS.

- System roles are Administrator, Project Manager and Team Member. Registration describes Team Member as the default. Project list prose says Administrators see all projects, while PMs and members see projects they created, belong to directly or access via teams.
- Team creation and project creation are documented for Admin/PM, team update for Admin/Team Lead, team deletion for Admin and project deletion for Admin/project creator. Chat edit is documented for author/Admin. User list and create/update/delete plus AI settings update are documented as Admin only. Member productivity and audit logs are labeled Admin/PM. Confirm remaining endpoint policies and whether resource membership further narrows access.
- Team roles come from `GET /team-roles`. Send the exact returned `value`. The sample returns `default` and `is_leader`. Team Lead and Tech Lead are leader examples and Member is the default. Confirm project membership role values separately.

## Contract gaps and conflicts

| Area                | Evidence and resolution needed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Response coverage   | Seven saved examples across five request entries. Confirm success/error envelopes, resource schemas and nullability, create/delete statuses, list pagination metadata and 401/403/404/409/422/429 shapes. Project overview, Kanban, dashboard, chat and AI have no saved responses.                                                                                                                                                                                                                                   |
| Recovery            | The collection documents a six-digit string OTP, shared 10 requests/minute/IP, generic forgot-password response, invalid/expired code errors and token revocation on reset. Confirm timing semantics and 429 response.                                                                                                                                                                                                                                                                                                |
| OAuth               | Google redirect description allows HTTP 302 or JSON. Callback example posts a token while prose also refers to a provider callback code. Facebook and LinkedIn appear in prose only. Confirm browser redirect, state handling and supported providers.                                                                                                                                                                                                                                                                |
| Projects and tasks  | Project create uses `teams` and `members[].role`, while later assignment uses `team_ids`. Confirm payloads and project role enum. Task create and assign samples include `team_id` without matching field documentation. Confirm PUT partial-update semantics and permitted Kanban transitions. Kanban response prose names `pending`, `in_progress`, `in_review` and `completed`, while status write examples use display strings.                                                                                   |
| Meetings            | Schedule example uses `participants`; prose specifies `attendee_ids`. Attendance example uses `attendance[].attended` boolean; prose specifies a single `user_id` and a `status` enum (`attended`, `absent`, `excused`). Summary generation uses `transcript` in JSON and `notes` in prose. Confirm timezone, summary lifecycle and idempotency of creating tasks from action items.                                                                                                                                  |
| AI assistant        | All three examples use `query`. General request description requires `prompt`. Confirm response fields, citations if supported, error/rate-limit contract, access scope and whether responses are synchronous or streamed.                                                                                                                                                                                                                                                                                            |
| Lists and filters   | Only teams and projects explicitly show `page`; multiple other lists show `per_page`. Confirm page/cursor semantics, caps, ordering, totals and defaults. Teams describe page 1 and size 15. Projects show `sort=newest`; other sort values are unspecified. Task prose also lists `priority`, `assigned_to`, `due_date`, and `overdue` (1/0). File prose also lists `task_id` and `search`. Personal tasks prose mentions sorting but provides no parameter names. Meeting filters name `upcoming`, `past`, `today`. |
| Upload and download | Profile POST is multipart. Avatar supports JPG/JPEG/PNG/WebP up to 2 MB and 4000?4000. Profile prose allows `name`, disabled in the sample. Project file upload requires binary `file` and `project_id`, with optional `name` and a documented 20 MB cap. Task upload uses `task_id`; confirm its size/type policy. Confirm accepted MIME types, attachment permissions, and download content type/disposition and filename.                                                                                          |
| Realtime            | Chat prose names Laravel Reverb and the private channel `private-projects.{id}`. No socket handshake or channel authorization request is saved. Confirm WSS host/path/port and client config, wire channel name, auth endpoint/headers and membership rules, event names and schemas, ordering, reconnect/replay and HTTP reconciliation. Mention notification generation is documented, but no notification subscription contract is supplied.                                                                       |
| Team validation     | Create team prose limits name to 255 and description to 1000, with an optional member array and default role Member. Assignment documents at least one member and updates existing roles. Validate allowed role values against the endpoint and preserve the example 422 field path.                                                                                                                                                                                                                                  |

## Saved requests

Paths use named resource parameters in place of example IDs. Body fields and types describe the saved payload, with requiredness only established where separately documented. A tilde after a query or multipart field marks a disabled Postman entry. A dash indicates the export supplied no entry in that column.

### 1. Authentication

| Request                                  | Method and path                     | Query | Example body shape                                                           | Responses                                                                                                         |
| ---------------------------------------- | ----------------------------------- | ----- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Register                                 | `POST /auth/register`               | ?     | `{name:string, email:string, password:string, password_confirmation:string}` | ?                                                                                                                 |
| Login (Admin)                            | `POST /auth/login`                  | ?     | `{email:string, password:string, remember:boolean}`                          | ?                                                                                                                 |
| Login (Project Manager)                  | `POST /auth/login`                  | ?     | `{email:string, password:string}`                                            | ?                                                                                                                 |
| Login (Team Member)                      | `POST /auth/login`                  | ?     | `{email:string, password:string}`                                            | ?                                                                                                                 |
| Forgot Password                          | `POST /auth/forgot-password`        | ?     | `{email:string}`                                                             | `200 {success:boolean, message:string, data:{expires_in_minutes:number}}`                                         |
| Verify Reset OTP                         | `POST /auth/verify-reset-otp`       | ?     | `{email:string, otp:string}`                                                 | `200 {success:boolean, message:string, data:null} / 422 {success:boolean, message:string, errors:{otp:[string]}}` |
| Reset Password                           | `POST /auth/reset-password`         | ?     | `{email:string, otp:string, password:string, password_confirmation:string}`  | `200 {success:boolean, message:string, data:null} / 422 {success:boolean, message:string, errors:{otp:[string]}}` |
| Social Auth Redirect (Google)            | `GET /auth/social/google/redirect`  | ?     | ?                                                                            | ?                                                                                                                 |
| Social Auth Callback (Google Mock/Token) | `POST /auth/social/google/callback` | ?     | `{token:string}`                                                             | ?                                                                                                                 |
| Logout                                   | `POST /auth/logout`                 | ?     | ?                                                                            | ?                                                                                                                 |

### 2. Profile

| Request                                | Method and path               | Query | Example body shape                                                                         | Responses |
| -------------------------------------- | ----------------------------- | ----- | ------------------------------------------------------------------------------------------ | --------- |
| Get Profile (/me)                      | `GET /auth/me`                | ?     | ?                                                                                          | ?         |
| Update Profile with Avatar (form-data) | `POST /auth/profile`          | ?     | `multipart: avatar:file, job_title:text, years_of_experience:text, phone:text, name~:text` | ?         |
| Remove Avatar                          | `DELETE /auth/profile/avatar` | ?     | ?                                                                                          | ?         |
| Change Password                        | `PUT /auth/password`          | ?     | `{current_password:string, password:string, password_confirmation:string}`                 | ?         |
| Get User Tasks                         | `GET /auth/profile/tasks`     | ?     | ?                                                                                          | ?         |
| Get User Files                         | `GET /auth/profile/files`     | ?     | ?                                                                                          | ?         |

### 3. Teams

| Request                 | Method and path                         | Query                     | Example body shape                                                                   | Responses                                                                                                 |
| ----------------------- | --------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| List Team Roles         | `GET /team-roles`                       | ?                         | ?                                                                                    | `200 {success:boolean, message:string, data:{roles:[{value:string, is_leader:boolean}], default:string}}` |
| List Teams              | `GET /teams`                            | `page, per_page, search~` | ?                                                                                    | ?                                                                                                         |
| Create Team             | `POST /teams`                           | ?                         | `{name:string, description:string, members:[{user_id:number, role_in_team:string}]}` | `422 {success:boolean, message:string, errors:{members.0.role_in_team:[string]}}`                         |
| Get Team Details        | `GET /teams/:teamId`                    | ?                         | ?                                                                                    | ?                                                                                                         |
| Update Team             | `PUT /teams/:teamId`                    | ?                         | `{name:string, description:string}`                                                  | ?                                                                                                         |
| Assign Members to Team  | `POST /teams/:teamId/members`           | ?                         | `{members:[{user_id:number, role_in_team:string}]}`                                  | ?                                                                                                         |
| Remove Member from Team | `DELETE /teams/:teamId/members/:userId` | ?                         | ?                                                                                    | ?                                                                                                         |
| Delete Team             | `DELETE /teams/:teamId`                 | ?                         | ?                                                                                    | ?                                                                                                         |

### 4. Projects

| Request                                          | Method and path                             | Query                                               | Example body shape                                                                                                                                               | Responses |
| ------------------------------------------------ | ------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| List Projects                                    | `GET /projects`                             | `page, per_page, search~, status~, priority~, sort` | ?                                                                                                                                                                | ?         |
| Create Project                                   | `POST /projects`                            | ?                                                   | `{name:string, description:string, start_date:string, deadline:string, priority:string, status:string, teams:[number], members:[{user_id:number, role:string}]}` | ?         |
| Get Project Overview                             | `GET /projects/:projectId/overview`         | ?                                                   | ?                                                                                                                                                                | ?         |
| Get Project Teams & Task Progress (Figma Screen) | `GET /projects/:projectId/teams`            | ?                                                   | ?                                                                                                                                                                | ?         |
| Update Project                                   | `PUT /projects/:projectId`                  | ?                                                   | `{name:string, priority:string, status:string}`                                                                                                                  | ?         |
| Assign Teams to Project                          | `POST /projects/:projectId/teams`           | ?                                                   | `{team_ids:[number]}`                                                                                                                                            | ?         |
| Remove Team from Project                         | `DELETE /projects/:projectId/teams/:teamId` | ?                                                   | ?                                                                                                                                                                | ?         |
| Delete Project                                   | `DELETE /projects/:projectId`               | ?                                                   | ?                                                                                                                                                                | ?         |

### 5. Tasks & Kanban Board

| Request                                 | Method and path                         | Query                          | Example body shape                                                                                                                          | Responses |
| --------------------------------------- | --------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| List Tasks (with filters)               | `GET /tasks`                            | `project_id, status, per_page` | ?                                                                                                                                           | ?         |
| Get Kanban Board for Project            | `GET /projects/:projectId/tasks/kanban` | ?                              | ?                                                                                                                                           | ?         |
| Create Task                             | `POST /tasks`                           | ?                              | `{name:string, description:string, project_id:number, team_id:number, assigned_to:number, priority:string, status:string, due_date:string}` | ?         |
| Get Task Details                        | `GET /tasks/:taskId`                    | ?                              | ?                                                                                                                                           | ?         |
| Update Task                             | `PUT /tasks/:taskId`                    | ?                              | `{name:string, priority:string, status:string}`                                                                                             | ?         |
| Update Task Status (Kanban Drag & Drop) | `PATCH /tasks/:taskId/status`           | ?                              | `{status:string}`                                                                                                                           | ?         |
| Assign Task                             | `PATCH /tasks/:taskId/assign`           | ?                              | `{assigned_to:number, team_id:number}`                                                                                                      | ?         |
| Delete Task                             | `DELETE /tasks/:taskId`                 | ?                              | ?                                                                                                                                           | ?         |

### 6. Meetings & AI Summaries

| Request                                      | Method and path                                  | Query                               | Example body shape                                                                                                                                           | Responses |
| -------------------------------------------- | ------------------------------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- |
| List Meetings (with filters)                 | `GET /meetings`                                  | `project_id, time_filter, per_page` | ?                                                                                                                                                            | ?         |
| Schedule Meeting                             | `POST /meetings`                                 | ?                                   | `{title:string, description:string, meeting_date:string, start_time:string, end_time:string, meeting_link:string, project_id:number, participants:[number]}` | ?         |
| Get Meeting Details                          | `GET /meetings/:meetingId`                       | ?                                   | ?                                                                                                                                                            | ?         |
| Update Meeting / Reschedule                  | `PUT /meetings/:meetingId`                       | ?                                   | `{title:string, meeting_date:string, start_time:string, end_time:string, meeting_link:string}`                                                               | ?         |
| Mark Attendance                              | `PATCH /meetings/:meetingId/attendance`          | ?                                   | `{attendance:[{user_id:number, attended:boolean}]}`                                                                                                          | ?         |
| Generate AI Meeting Summary                  | `POST /meetings/:meetingId/summary/generate`     | ?                                   | `{transcript:string}`                                                                                                                                        | ?         |
| Get Meeting Summary                          | `GET /meetings/:meetingId/summary`               | ?                                   | ?                                                                                                                                                            | ?         |
| Update Meeting Summary Manually              | `PUT /meetings/:meetingId/summary`               | ?                                   | `{summary:string, decisions_made:[string]}`                                                                                                                  | ?         |
| Convert Summary Action Items to Kanban Tasks | `POST /meetings/:meetingId/summary/create-tasks` | ?                                   | `{default_priority:string, default_due_date:string}`                                                                                                         | ?         |
| Delete Meeting                               | `DELETE /meetings/:meetingId`                    | ?                                   | ?                                                                                                                                                            | ?         |

### 7. File Management

| Request                   | Method and path               | Query                  | Example body shape                                 | Responses |
| ------------------------- | ----------------------------- | ---------------------- | -------------------------------------------------- | --------- |
| List Files (with filters) | `GET /files`                  | `project_id, per_page` | ?                                                  | ?         |
| Upload File to Project    | `POST /files`                 | ?                      | `multipart: file:file, project_id:text, name:text` | ?         |
| Upload File to Task       | `POST /files`                 | ?                      | `multipart: file:file, task_id:text`               | ?         |
| Get File Details          | `GET /files/:fileId`          | ?                      | ?                                                  | ?         |
| Download File             | `GET /files/:fileId/download` | ?                      | ?                                                  | ?         |
| Delete File               | `DELETE /files/:fileId`       | ?                      | ?                                                  | ?         |

### 8. Real-Time Project Chat

| Request                                   | Method and path                                  | Query      | Example body shape                                                             | Responses |
| ----------------------------------------- | ------------------------------------------------ | ---------- | ------------------------------------------------------------------------------ | --------- |
| List Project Messages                     | `GET /projects/:projectId/messages`              | `per_page` | ?                                                                              | ?         |
| Send Message (with Mentions & Attachment) | `POST /projects/:projectId/messages`             | ?          | `{message:string, parent_id:null, file_attachment_id:null, mentions:[number]}` | ?         |
| Send Thread Reply                         | `POST /projects/:projectId/messages`             | ?          | `{message:string, parent_id:number}`                                           | ?         |
| Edit Message                              | `PATCH /messages/:messageId`                     | ?          | `{message:string}`                                                             | ?         |
| Delete Message                            | `DELETE /messages/:messageId`                    | ?          | ?                                                                              | ?         |
| Mark All Messages as Read                 | `POST /projects/:projectId/messages/mark-read`   | ?          | ?                                                                              | ?         |
| Get Unread Messages Count                 | `GET /projects/:projectId/messages/unread-count` | ?          | ?                                                                              | ?         |

### 9. Notifications

| Request                        | Method and path                             | Query      | Example body shape | Responses |
| ------------------------------ | ------------------------------------------- | ---------- | ------------------ | --------- |
| List User Notifications        | `GET /notifications`                        | `per_page` | ?                  | ?         |
| List Unread Notifications      | `GET /notifications`                        | `status`   | ?                  | ?         |
| Get Unread Notifications Count | `GET /notifications/unread-count`           | ?          | ?                  | ?         |
| Mark Notification as Read      | `PATCH /notifications/:notificationId/read` | ?          | ?                  | ?         |
| Mark All Notifications as Read | `POST /notifications/mark-all-read`         | ?          | ?                  | ?         |
| Delete Notification            | `DELETE /notifications/:notificationId`     | ?          | ?                  | ?         |

### 10. Dashboard & AI Assistant

| Request                                  | Method and path  | Query | Example body shape                  | Responses |
| ---------------------------------------- | ---------------- | ----- | ----------------------------------- | --------- |
| Get Dashboard Overview                   | `GET /dashboard` | ?     | ?                                   | ?         |
| Ask AI Assistant (General Workspace Q&A) | `POST /ai/ask`   | ?     | `{query:string}`                    | ?         |
| Ask AI Assistant (Project-Scoped)        | `POST /ai/ask`   | ?     | `{query:string, project_id:number}` | ?         |
| Ask AI Assistant (Overdue Tasks Audit)   | `POST /ai/ask`   | ?     | `{query:string}`                    | ?         |

### 11. Reports Module

| Request                               | Method and path              | Query | Example body shape | Responses |
| ------------------------------------- | ---------------------------- | ----- | ------------------ | --------- |
| Project Reports                       | `GET /reports/projects`      | ?     | ?                  | ?         |
| Task Reports & Productivity           | `GET /reports/tasks`         | ?     | ?                  | ?         |
| Team Performance Reports              | `GET /reports/teams`         | ?     | ?                  | ?         |
| Personal Productivity Report          | `GET /reports/users`         | ?     | ?                  | ?         |
| Member Productivity Report (Admin/PM) | `GET /reports/users/:userId` | ?     | ?                  | ?         |

### 12. User Management (Admin)

| Request                  | Method and path         | Query      | Example body shape                                                                                                       | Responses |
| ------------------------ | ----------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------ | --------- |
| List Users               | `GET /users`            | `per_page` | ?                                                                                                                        | ?         |
| Create User (Admin Only) | `POST /users`           | ?          | `{name:string, email:string, password:string, role:string, job_title:string, years_of_experience:number, status:string}` | ?         |
| Show User Details        | `GET /users/:userId`    | ?          | ?                                                                                                                        | ?         |
| Update User (Admin Only) | `PUT /users/:userId`    | ?          | `{role:string, status:string, job_title:string}`                                                                         | ?         |
| Delete User (Admin Only) | `DELETE /users/:userId` | ?          | ?                                                                                                                        | ?         |

### 13. System Administration & Compliance

| Request                         | Method and path    | Query      | Example body shape                        | Responses |
| ------------------------------- | ------------------ | ---------- | ----------------------------------------- | --------- |
| Get AI Configuration Settings   | `GET /ai/settings` | ?          | ?                                         | ?         |
| Update AI Settings (Admin Only) | `PUT /ai/settings` | ?          | `{settings:[{key:string, value:string}]}` | ?         |
| List Audit Logs (Admin/PM)      | `GET /audit-logs`  | `per_page` | ?                                         | ?         |

## Phase 1 integration

The centralized Axios instance uses the supplied origin via the public Vite configuration. Phase 1 contains no runtime API bindings. The [verified screen inventory](FIGMA_MAP.md) links frames and overlays to the saved endpoints and records missing search, preferences, AI conversation history and native meeting-control contracts. The Phase 0 response and access questions remain open.

## Additional design-to-contract gaps

- The create-project overlay shows an upload area. The collection documents file upload against an existing project ID, so confirm whether creation and upload are a two-step interaction and how failed uploads are retried.
- Direct inbox and team-channel chat wireframes extend beyond the documented project-message API. Pin, archive and poll controls also need a contract or an explicit scope decision.
- Report overlays expose period and metric selectors. The listed reports do not include matching request parameters or response examples.

## Phase 3A authentication evidence

| Operation           | Sanitized offline evidence                                                                                                                                                           | Frontend consumption                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| POST /auth/login    | Saved requests send email and password. Admin sample and prose document optional boolean remember. Post-response scripts read data.token.                                            | Validate only the documented Bearer token field.                                                                |
| POST /auth/register | Saved request sends name, email, password and matching password_confirmation. Prose requires at least eight password characters and describes HTTP 201. Its script reads data.token. | Send the four documented fields. The Remember Me preference controls browser storage.                           |
| GET /auth/me        | Bearer auth and a user object are documented in prose.                                                                                                                               | Require successful HTTP and an object response. Treat the content as opaque and derive no roles or permissions. |
| POST /auth/logout   | Bearer auth and HTTP 200 revocation are described.                                                                                                                                   | Send the prior token, clear local session and queries immediately, and report failure to confirm revocation.    |

All four endpoints have zero saved responses. Tests use synthetic Axios responses, which establish client behavior only. The email/password/login status handling and conditional 422 field mapping rely on HTTP status and the collection's comparable saved auth validation errors. Confirm auth-specific validation fields, exact response envelope, token expiry, CORS and logout semantics from sanitized fixtures or authorized disposable accounts. No live backend requests were sent during Phase 3A verification. No credentials from the collection were used.

## Phase 4A dashboard evidence

The collection documents authenticated GET /api/v1/dashboard and describes aggregates, a yearly timeline, active projects, task ratios, teams, meetings, files and activity logs. It supplies zero saved responses and no query parameters. The production TanStack Query integration fetches only this endpoint. It treats 204 as empty, 403 as denied, retries transient failures on demand and expressly withholds unverified response fields from the UI. Existing authenticated 401 handling remains authoritative.

The populated view uses an isolated development UI model and never parses it from wire JSON. Obtain a sanitized dashboard response before adding the production normalization adapter. Confirm aggregate definitions, project and period filters, team structure, file identifiers, notifications and profile fields. Search currently filters only local navigation. The Ask AI prompt/query conflict remains open; no AI, notification, file-download or aggregate fallback requests are sent by the dashboard.

## Phase 4A.1 manual QA evidence

User-supplied QA established dashboard and profile success envelopes. Dashboard renders numeric overview counters, including zero, and uses verified collection wrappers to distinguish empty lists from populated lists with undocumented fields. Timeline period and year are displayed when typed. Timeline point keys and populated item schemas remain unverified, so live chart values and item details are withheld. Profile maps the verified user identity, retains nullable fields and keeps role and permission entries opaque. Production calls use existing endpoint paths.

The requested .local/postman.json was absent. Inspection used the adjacent Postman JSON export. Recovery uses its three documented endpoints with sanitized synthetic tests. Google documents a redirect or JSON alternative and a mock/token callback. The browser callback, state validation, redirect target schema and token handoff remain unverified. OAuth stays pending.

## Phase 4B contract coverage

The adjacent Postman export describes project list filters (page, per_page, search, status, priority and the saved newest sort), project overview, project team progress, team assignment and removal, and project-scoped file listing, upload and binary download. No saved responses establish populated fields, list envelopes, pagination metadata or project-to-file membership. Reads render empty for HTTP 204 and report other successful payloads as unmapped. Presence of an explicit success=false response is an error. Request pages can be changed without claiming that a next page exists. Direct project, team and file identifiers bridge the unavailable row mapping.

Creation sends only the documented basic project fields. Team assignment sends team_ids, and removal uses the documented project-scoped route. Upload sends multipart file, project_id and optional name and enforces 20 MB. Downloads use the documented binary route. A file deletion API adapter exists, but the project file screen withholds deletion until membership can be verified. A mutation reports completion only on an explicit positive envelope or HTTP 201/204. Unconfirmed responses advise checking before retrying.

User-provided QA defines project_overview.data row fields. The dashboard now validates label, month, month_number, year, is_future, projects, created_tasks and completed_tasks, then plots the selected metric with numeric zero preserved and future markers distinguished. Other dashboard collections remain subject to the Phase 4A.1 evidence limits.

## Pre-4C dashboard QA

The Phase 4B dashboard adapter used a single strict schema for counters, timeline and every collection. A nullable pagination object, missing section or invalid counter could reject an otherwise useful HTTP 200. The decoder now validates known fields independently. It preserves numeric and decimal-string zeroes, explicit null and empty collections. Unknown fields remain unmapped at section level. Explicit success=false is an error. Invalid envelopes and denied requests do not offer retry. The exact manual live response was unavailable, so verification used a sanitized partial response locally.

## Phase 4C task coverage

The JSON export and adjacent request YAMLs confirm GET /tasks, GET /projects/:projectId/tasks/kanban, GET /tasks/:taskId, POST /tasks, PUT /tasks/:taskId, PATCH /tasks/:taskId/{status,assign} and POST /files for a task attachment. The list uses the documented per_page value and optional project ID, status, priority, assignee ID, due date and overdue parameters. The text search filters the loaded result. Page and cursor parameters and metadata remain unverified, so there are no next or previous controls.

The Kanban groups are pending, in_progress, in_review and completed. Status requests send Pending, In Progress, In Review or Completed. The server decides which role and transition combinations are permitted. Create sends only documented fields, edit sends the exact sample fields and assign sends the documented assignee ID. The example-only team_id is omitted. Attachments use the existing task ID and binary file. Attachment result rows, policy limits, member lookup and comment endpoints are unavailable. Confirm PUT semantics before extending edit to other fields.

Task reads have no saved response examples. The adapter accepts only recognizable containers and rows with a safe numeric ID, name and known status or documented column. Optional documented fields are validated; unfamiliar or conflicting rows show a contract warning. Direct arrays, items objects and the existing success/data convention are compatibility shapes that still require live confirmation for Tasks. Unknown write responses are shown as unconfirmed. No live API calls were made during this phase.

## Google OAuth deployment check

On Nov 26, 2026 the documented GET /api/v1/auth/social/google/redirect returned HTTP 200 JSON with success, message, data.provider and data.authorization_url. The target was a Google authorization-code URL. It had no client_id, state or PKCE challenge and used http://127.0.0.1:8000/api/v1/auth/social/google/callback as redirect_uri. The response did not set a cookie. No Google URL was followed and URL parameters containing credentials or tokens were not recorded.

An OPTIONS request to the documented callback with Origin http://localhost:5173 and a JSON POST preflight returned HTTP 204, wildcard origin and permission for POST with Content-Type. This confirms the observed CORS behavior only. Google Console configuration, registered redirect URIs, deployed frontend origins, callback behavior and session handoff could not be verified. No callback POST was sent.

The Postman mock documents POST with a token, while the prose also mentions a provider code. Neither request has a saved response. Before enabling the button, provide a configured Google client, registered HTTPS callback for the deployed web flow, supported frontend origins, the production code exchange and session response, and the server behavior for state validation, PKCE if supported, cancellation, expiry and denial. Validate the corrected flow with an authorized test account.

## Phase 4D administration

The adjacent JSON and request YAMLs list GET/POST /api/v1/users and GET/PUT/DELETE /api/v1/users/:id. List, create, update and delete are explicitly administrator-only; the frontend also guards user details inside this directory. List sends the saved per_page value of 15. The update sends the documented sample fields role, status and job_title. Create also sends name, email and password, with optional years_of_experience from the sample. Status values are active and inactive. System role strings are Administrator, Project Manager and Team Member. The team-specific role_in_team is a separate contract.

The export contains no saved user response bodies. The adapter accepts recognizable rows with a safe ID, name and email from a bare array, an items collection or a success/data wrapper. Those response shapes are defensive compatibility candidates, not observed live schemas. Detail mutations require a matching recognized user record. Unknown row fields remain unspecified, and unfamiliar rows or wrappers show a contract notice. Confirm pagination metadata, nested role representations, inactive-account handling, self-edit and deletion semantics, and mutation success envelopes with sanitized backend examples.

## Phase 4E.1 live project list

Manual QA supplied a verified GET /api/v1/projects response with success=true and a Laravel resource collection. Project rows come from data.data and the pager uses data.meta.current_page and data.meta.last_page. per_page and total are also validated. Page requests continue through the configured API origin with numeric page and current filters. Returned pagination link URLs are not used. The table displays start date, deadline, status, priority, percentage, file count and the length of the returned teams array. It does not infer nested team fields or treat zero as missing.

The available Postman export still has zero saved responses for Project Teams, Tasks list and Project Kanban. Project Teams uses readResource and treats successful non-204 payloads as unmapped. Tasks handles its own known compatibility wrappers and Kanban column keys. A nested Laravel wrapper could still be unmapped on those routes. Capture each endpoint independently before adding a decoder. Project overview likewise lacks a populated response example.

## Phase 4E.2 workspace and team evidence

The verified GET /projects list is the only available populated project response. The workspace observes a matching cached list query, retaining its filters and revalidating after invalidation. For a direct visit without a cached match it reads the first list page. The existing GET /projects/:projectId/overview request can deny access but is not a verified source of individual fields. The export provides no separate GET /projects/:projectId request.

See the consolidated Phase 4E.3 response matrix below.

POST /teams accepts name and optional description. The implementation uses the documented Administrator/Project Manager policy and invalidates team and dashboard queries. Production does not infer list shapes from the Projects envelope or populate uncertain records with Figma sample content.

## Phase 4E.3 consolidated response evidence

The Postman JSON and adjacent request descriptions were audited offline. The available populated evidence remains the manual GET /projects response and the saved GET /team-roles catalog. The saved POST /teams response is a 422 example. No explicitly authorized live test session or additional populated response fixture was supplied.

| Area and documented operations                                                                   | Missing sanitized evidence and effect                                                                                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET /projects/:id/overview                                                                       | Populated response with project identity, description, schedule, chart/task metrics and nullability, plus forbidden and missing-resource examples. The export has no standalone project detail endpoint. Cold links now resolve basic identity via independently queried authorized GET /projects pages. |
| POST /projects, PUT /projects/:id, DELETE /projects/:id                                          | Confirmed mutation envelopes and update/delete resource scope. Existing create uses documented fields and re-reads the list.                                                                                                                                                                             |
| GET /teams, GET /teams/:id, POST /teams, PUT /teams/:id, DELETE /teams/:id                       | Populated directory and detail pagination, safe ID/name fields and membership, plus confirmed write results. Search and role-gated creation are wired; usable named results and team detail remain blocked.                                                                                              |
| GET /projects/:id/teams, POST /projects/:id/teams, DELETE /projects/:id/teams/:teamId            | Populated project-team identity, membership and task counts, eligibility and authorization for assignment/removal, and successful write results. The documented payload is team_ids.                                                                                                                     |
| POST /teams/:id/members and DELETE /teams/:id/members/:userId                                    | Authorized candidate source with stable IDs and names, exact role and roster shape, scope restrictions, and successful write responses. The role catalog cannot supply identities and GET /users remains Administrator-only.                                                                             |
| GET /tasks, GET /projects/:id/tasks/kanban and GET /tasks/:id                                    | Populated list, columns and detail envelopes, project and assignee identities, and nullable fields. Existing task decoders remain independent of Projects.                                                                                                                                               |
| POST /tasks, PUT /tasks/:id, PATCH /tasks/:id/status, PATCH /tasks/:id/assign, DELETE /tasks/:id | Confirmed mutation responses, allowed status transitions, role-specific denial and populated read-after-write captures. Assignment additionally needs a verified eligible-member source.                                                                                                                 |
| GET /files, GET /files/:id, GET /files/:id/download, POST /files, DELETE /files/:id              | File list/detail IDs, name, project/task membership, upload outcomes, and download headers. Existing upload and binary API adapters remain; the manual download entry was removed until a project-scoped row can provide the ID.                                                                         |

Workspace task creation and filtering now use project names from the verified list, with the existing My Tasks filter using the session identity. No project, member, team or file identifier needs to be typed for these workflows. Task mutations reconcile tasks, projects, teams and dashboard caches. Team creation invalidates teams, projects and dashboard.

## Phase 5A chat and notifications

No authorized session capture or saved Postman responses are available for either module. All requests were inspected offline. Verified project list rows supply the chat directory. Chat reads send per_page=20 to GET /projects/:id/messages and notification reads use GET /notifications with per_page=15 and optional status=unread. These reads recognize HTTP 204 as empty, explicit failure as an error and other successful bodies as unavailable until a decoder is verified. Active successful reads poll every 30 seconds in the foreground and stop when the view closes or an error occurs.

Text sends use POST /projects/:id/messages with message only. The two documented bulk read routes are POST /projects/:id/messages/mark-read and POST /notifications/mark-all-read. Confirmed writes and unconfirmed successful HTTP responses trigger scoped invalidation. Ambiguous sends keep the draft and suppress the unchanged resend while it remains the last attempt. No optimistic history entries are inserted.

| Contract needed                                                                                          | What it unlocks                                                                                                                         |
| -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Populated project message list and thread reply examples                                                 | Stable message IDs, sender and author identity, timestamps, ordering, pagination and parent-child rendering                             |
| Send/reply, PATCH /messages/:id and DELETE /messages/:id results                                         | Verified persistence and ID-based actions. Edit is documented for author or Administrator. Delete permissions still need confirmation.  |
| Eligible project member and project-scoped uploaded-file summaries                                       | Mention IDs, attachment IDs and download mapping. The send contract accepts an existing file_attachment_id rather than a binary upload. |
| Both unread-count endpoints                                                                              | Actual counts, including zero, exact value path and numeric type. The bell has no static unread indicator.                              |
| Populated notification pages and PATCH /notifications/:uuid/read and DELETE /notifications/:uuid results | UUID, title/body, timestamps, read-state and supported link targets. No per-item action is exposed without verified rows.               |
| Reverb configuration and private channel authorization                                                   | Host/path, client key, auth endpoint, actual channel and event names, reconnect and history reconciliation.                             |

Direct messaging, team-specific chat channels and calls shown in Figma have no documented endpoints. Backend project membership and authorization remain authoritative for all roles.

## Phase 5B meetings

The protected Meetings route reads GET /meetings with documented project_id, time_filter and per_page filters. POST /meetings sends only title, project ID, optional description and HTTPS link, and date and time fields. Times are normalized to HH:MM:SS and end must follow start on the supplied date. The server remains authoritative for access. Scheduling invalidates meetings, projects, notifications and dashboard queries.

The export contains zero saved responses across the meeting operations. There is no authorized populated fixture in the workspace. The list distinguishes an empty HTTP 204 response from an unmapped success. A verified list and detail DTO with stable IDs, link, project, role permissions and timezone semantics is needed for calendar rows, external joining, rescheduling and cancellation. A verified eligible-member source and accepted attendee_ids versus participants payload are needed for invitations. The attendance examples disagree on a batch of booleans versus one user and a status enum. Summary generation examples disagree on transcript versus notes. Summary generation, retrieval and editing need a verified meeting target and summary response with editable fields. Conversion requires verified action item identity, a confirmed create-tasks result and server idempotency or conversion state to prevent duplicates across sessions. These actions remain gated.

## Phase 5B.1 live meeting list

The supplied live list example verifies success/data.data and Laravel page metadata. The client maps titles, project names, schedule, status, participant counts and HTTPS join links. Date and time are displayed as supplied wall-clock values with localized formatting and no timezone conversion. Calendar and list views group the returned page by date. Pagination reuses filters and numeric page metadata and ignores returned link URLs.

Details show the verified list snapshot while GET /meetings/:id loads. The detail decoder independently checks the success wrapper, fields and matching ID. Incompatible detail responses retain the list snapshot; forbidden or missing detail responses suppress detail actions. Confirmed reschedule and cancellation invalidate the related queries. PUT sends the documented fields and DELETE uses the verified row ID through the authenticated client. Neither action infers permission from creator or participant data. No authorization, attendance, invitation or summary contract was derived from the list example.

## Meetings, Teams and Chat correction

Team directory and project chat now parse the endpoint-specific Laravel `data.data` and `data.meta` envelopes using the supplied response evidence. Team details can render from the directory roster. Project-team reads still need an independently verified populated response, and adding new members requires an authorized candidate source. Chat reads recognize nullable parent and attachment fields. Rendering nested attachment, mention and parent metadata requires separate populated examples. Existing controlled polling remains in place. No live mutations were performed.

## Phase 6A report and assistant evidence

The Postman export supplied five report GET requests, no query filters and zero response examples. Each report read runs independently. A 204 gives an empty state, 403 gives access denied and an unverified successful response remains unavailable. Aggregate cards, charts and tables need one sanitized populated and empty response per endpoint, including definitions, units, reporting period, and row fields. The member endpoint is scoped to Administrator and Project Manager and still enforces server authorization. The Administrator directory links to individual reports. A Project Manager can follow an authorized member report link without querying the Administrator directory.

All three AI request examples send `query`; the request description says `prompt`. Obtain an accepted request for both workspace and project scope, a populated answer envelope, and the error/rate-limit contract. The draft composer is available; it sends no POST. Detailed report submission, voice, attachments, feedback, streaming and conversation persistence have no approved contract.

## Verified Files list

GET /api/v1/files now decodes the supplied Laravel `data.data` and `data.meta` response. The view uses documented project filtering and page navigation. Filename search filters the loaded page because the collection supplies no server-side file search parameter. Recent Files uses the latest dated entries from the first returned page. The adapter excludes storage paths, direct URLs and uploader emails.

Uploads continue through documented multipart POST /files and invalidate file, project and dashboard queries. Download controls request the documented GET /files/:id/download as a blob through authenticated Axios. The save name comes from the display name and is sanitized. Live binary headers and real upload/download outcomes remain unverified.

## Phase 6B profile and search evidence

The collection documents multipart POST /auth/profile with optional name, job_title, years_of_experience, phone and avatar, and DELETE /auth/profile/avatar. The name is optional in the description and disabled in the saved form example. Uploads validate JPEG, PNG and WebP, 2 MiB and both decoded image dimensions up to 4000 pixels. After a write, authenticated GET /auth/me refreshes Navbar identity. The saved profile endpoints have no response samples, so writes and response handling still need an authorized live test.

PUT /auth/password remains blocked. The saved body uses password and password_confirmation, while the request description requires new_password and new_password_confirmation. Obtain an accepted sanitized request and failure example, including whether changing passwords revokes the current session. The client stores no password and sends no password change request.

The /auth/me user fields are reused. Populated stats and activity need sanitized evidence. The My Tasks and Files reads use their dedicated endpoints and render only payloads accepted by existing task or file decoders. A 204 is empty. Their populated endpoint-specific envelopes and pagination remain unverified.

Search calls existing project and team search endpoints and filters the first authorized tasks and files result pages locally. Recent searches are stored in memory for the authenticated layout and clear when it unmounts. No global search endpoint is assumed.

## Final assignment and file audit

The saved project assignment request sends team_ids to POST /projects/:id/teams. The separate GET /projects/:id/teams is the project roster source. The Projects list may expose an empty teams array independently. The saved assignment response and the populated project roster response are both missing. Existing assignment invalidation refreshes projects, teams, tasks, dashboard and notifications. The frontend never inserts an assigned team based on a write alone.

The task assignment request description confirms PATCH /tasks/:id/assign with assigned_to. The extra team_id in the example stays omitted. Create and reassign selectors use named members of teams returned by the project's roster read. Administrator-only member addition uses the existing authorized Users directory and team-role catalog. Existing roster role changes and removals remain delegated to the backend. The Administrator candidate picker covers the returned directory page. A broader candidate search needs a documented authorized lookup.

Project roster reads distinguish explicit empty success, unmapped successful payloads, and HTTP errors. File pages reject malformed envelopes and out-of-project rows. HTTP 403 is displayed as access denied for both. Live assignment, role-specific denials, exact project roster fields and read-after-write behavior still require a sanitized authorized capture.

## Release evidence audit

Rechecked the available Postman export and user-provided fixtures. The accepted session identity is required before unlocking private routes. Invalid 200 profile bodies no longer enable the workspace. Dashboard, project, team directory, file, chat and meetings decoders keep endpoint-specific shapes. Project roster attachment and task write persistence still need authorized read-after-write evidence. Notifications and Reports lack populated response examples. The Ask AI and password-change conflicts remain unresolved. See the previous phase entries for their exact field names.

## Personal productivity capture

The user confirmed that GET /api/v1/reports/users returned the sanitized productivity response. Its data contains user, tasks, meetings, files, productivity and a yearly chart grouped by month. The runtime parser uses endpoint-specific fields and retains server values, including zero counts, 100% rates and the score. When the underlying count is zero, the UI explains the rate alongside that count. The payload does not establish the response for GET /reports/users/:id or any aggregate report.

Reports queries remain independently cancellable with bounded GETs. Confirm populated and empty responses and the authorized role boundaries for projects, tasks, teams and individual member reports before enabling their metrics. The [RBAC matrix](RBAC_MATRIX.md) records resource-level questions. No detailed report submission appears in Postman.

## Aggregate Reports response captures

The supplied Reports browser capture shows HTTP 200 for Projects, Tasks, Teams and Personal Productivity as a Project Manager. The two Projects attachments describe the same shape. Projects now render the server average completion, per-project progress, duplicate-name IDs and monthly project/task counts. Tasks render completion and on-time rates, priority and status breakdowns, and monthly created/completed counts. Teams render the verified member, workload and completion fields, including zero counts and null descriptions. These captures do not establish other role boundaries or the response to the individual user route.

## Final release Reports evidence

The supplied Project Manager capture verifies successful aggregate Projects, Tasks and Teams requests and personal productivity at `GET /api/v1/reports/users`. Administrator and Team Member aggregate authorization remains unverified. The individual member endpoint still needs a populated response and scoped permission evidence. See the [role matrix](RBAC_MATRIX.md).
