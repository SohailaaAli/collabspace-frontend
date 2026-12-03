# CollabSpace RBAC matrix

Evidence comes from the original Postman export, the checked-in policy and the sanitized live captures referenced in [API_MAP.md](API_MAP.md). A UI action only requests server authorization. Public routes are separate from the three system roles. Team Lead, Tech Lead and Member are team roles and do not confer system-level access.

| Module                | Administrator                                                   | Project Manager                             | Team Member                             | Scope, live evidence and open questions                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------- | --------------------------------------------------------------- | ------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication        | Sign in, recover, logout                                        | Same                                        | Same                                    | Individual account. Registration defaults to Team Member. OAuth callback and redirect verification remain open.                                                                                                                                                                                                                                                                                                                                                                                 |
| Dashboard             | Visible                                                         | Visible                                     | Visible                                 | Authenticated GET. Captured dashboard sections validate response data. Role-by-role resource inclusion remains unverified.                                                                                                                                                                                                                                                                                                                                                                      |
| Projects              | Navigate, list, view and create                                 | Navigate, list, view and create             | Navigate, list and view                 | Collection documents Admin access to all, and PM/member access by creation or direct/team membership. Delete documents Admin or creator. Confirm resource write behavior and team attachment/removal for each role. Prior manual QA confirmed PM project creation.                                                                                                                                                                                                                              |
| Teams                 | Directory, create and authorized management                     | Directory, create and authorized management | Directory and authorized team resources | Collection documents Admin/PM creation, Admin/Team Lead update and Admin deletion. Team role catalog is verified. Member lookup, roster writes and resource boundaries need authorized role evidence.                                                                                                                                                                                                                                                                                           |
| Tasks                 | Tasks and project Kanban                                        | Same                                        | Same                                    | Server decides which tasks to expose and who can mutate them. Sanitized assignment PATCH success is documented. Eligibility, status transitions and per-role read-after-write coverage are incomplete.                                                                                                                                                                                                                                                                                          |
| Files                 | File listing and authorized actions                             | Same                                        | Same                                    | Project scope, personal uploader scope and protected downloads. Populated listing evidence exists. Confirm each role's upload/delete and cross-project denial.                                                                                                                                                                                                                                                                                                                                  |
| Meetings              | Calendar, list and authorized actions                           | Same                                        | Same                                    | Project-scoped meetings. Prior live evidence confirmed creation and list. Invitation, attendance/summary writes and per-role authorization need evidence.                                                                                                                                                                                                                                                                                                                                       |
| Chats                 | Project chats, documented moderation                            | Project chats                               | Project chats                           | Project membership is server-controlled. Edit is documented for author/Admin. Existing frontend limits delete to author. Message rows are verified. Confirm denied project, lifecycle mutations and realtime channel authorization.                                                                                                                                                                                                                                                             |
| Notifications         | Personal feeds and actions                                      | Same                                        | Same                                    | UUIDs and list unread counts verified. Confirm dedicated count response and cross-user denial.                                                                                                                                                                                                                                                                                                                                                                                                  |
| Reports               | Nav, personal, member route                                     | Nav, personal, aggregates, member route     | Nav, personal                           | Personal response verified from /reports/users. Admin/PM individual access is documented, including server authorization. The supplied Project Manager capture verifies the three aggregate reads for that session. The frontend sends aggregate requests only for the verified system role. Administrator and Team Member aggregate boundaries and the member response body still need evidence. A team role such as Intern does not affect personal Reports. Each query preserves server 403. |
| Ask AI                | Draft UI                                                        | Draft UI                                    | Draft UI                                | Request key and response missing. Project scoping through authorized project picker. No live POST. AI settings are separate from Ask AI.                                                                                                                                                                                                                                                                                                                                                        |
| Profile               | Own profile, settings and resources                             | Same                                        | Same                                    | /auth/me is verified. Avatar/profile mutation contracts documented; verify post-write identity and password behavior on an authorized disposable account.                                                                                                                                                                                                                                                                                                                                       |
| Global Search         | Search authorized sources                                       | Same                                        | Same                                    | Reuses project/team requests and first-page task/file reads. No standalone API. Backend limits visibility for each request.                                                                                                                                                                                                                                                                                                                                                                     |
| User Management       | Admin route, list, create, update and delete subject to backend | Hidden and guarded                          | Hidden and guarded                      | Collection specifies Admin. Prior QA confirmed Administrator login and role changes. Confirm cross-role denied requests and safe resource bounds.                                                                                                                                                                                                                                                                                                                                               |
| System administration | No general settings UI                                          | No general settings UI                      | No general settings UI                  | AI settings update is documented for Admin; audit logs are labeled Admin/PM. Read settings access and server authorization remain unverified.                                                                                                                                                                                                                                                                                                                                                   |

Authenticated 401 responses invalidate the matching local session and clear its query state. A 403 leaves the session intact and is rendered as access denied. Missing contracts and unavailable responses do not grant capabilities. No credentials from the export were used and no new live requests were issued.

## Original Postman endpoint inventory

Paths below are relative to /api/v1. Repeated examples are grouped. Sample numeric identifiers are parameterized.

### Authentication

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/forgot-password`
- `POST /auth/verify-reset-otp`
- `POST /auth/reset-password`
- `GET /auth/social/google/redirect`
- `POST /auth/social/google/callback`
- `POST /auth/logout`

### Profile

- `GET /auth/me`
- `POST /auth/profile`
- `DELETE /auth/profile/avatar`
- `PUT /auth/password`
- `GET /auth/profile/tasks`
- `GET /auth/profile/files`

### Teams

- `GET /team-roles`
- `GET /teams`
- `POST /teams`
- `GET /teams/:id`
- `PUT /teams/:id`
- `POST /teams/:id/members`
- `DELETE /teams/:id/members/:userId`
- `DELETE /teams/:id`

### Projects

- `GET /projects`
- `POST /projects`
- `GET /projects/:id/overview`
- `GET /projects/:id/teams`
- `PUT /projects/:id`
- `POST /projects/:id/teams`
- `DELETE /projects/:id/teams/:teamId`
- `DELETE /projects/:id`

### Tasks & Kanban Board

- `GET /tasks`
- `GET /projects/:id/tasks/kanban`
- `POST /tasks`
- `GET /tasks/:id`
- `PUT /tasks/:id`
- `PATCH /tasks/:id/status`
- `PATCH /tasks/:id/assign`
- `DELETE /tasks/:id`

### Meetings & AI Summaries

- `GET /meetings`
- `POST /meetings`
- `GET /meetings/:id`
- `PUT /meetings/:id`
- `PATCH /meetings/:id/attendance`
- `POST /meetings/:id/summary/generate`
- `GET /meetings/:id/summary`
- `PUT /meetings/:id/summary`
- `POST /meetings/:id/summary/create-tasks`
- `DELETE /meetings/:id`

### File Management

- `GET /files`
- `POST /files`
- `GET /files/:id`
- `GET /files/:id/download`
- `DELETE /files/:id`

### Real-Time Project Chat

- `GET /projects/:id/messages`
- `POST /projects/:id/messages`
- `PATCH /messages/:id`
- `DELETE /messages/:id`
- `POST /projects/:id/messages/mark-read`
- `GET /projects/:id/messages/unread-count`

### Notifications

- `GET /notifications`
- `GET /notifications/unread-count`
- `PATCH /notifications/:notificationId/read`
- `POST /notifications/mark-all-read`
- `DELETE /notifications/:notificationId`

### Dashboard & AI Assistant

- `GET /dashboard`
- `POST /ai/ask`

### Reports Module

- `GET /reports/projects`
- `GET /reports/tasks`
- `GET /reports/teams`
- `GET /reports/users`
- `GET /reports/users/:id`

### User Management (Admin)

- `GET /users`
- `POST /users`
- `GET /users/:id`
- `PUT /users/:id`
- `DELETE /users/:id`

### System Administration & Compliance

- `GET /ai/settings`
- `PUT /ai/settings`
- `GET /audit-logs`
