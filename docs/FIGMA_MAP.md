# Figma inventory

The active design is the [editable CollabSpace duplicate](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=0-1), file key `1lBOIsXObyRmT3XBQk1SYQ`. On Nov 25, 2026, MCP session `7561d692-aac0-40eb-8592-ff040c36e787` succeeded and metadata returned complete XML for UX [21:162](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=21-162), Design system [42:162](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=42-162) and UI Design [0:1](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=0-1). Read-only inspection supersedes the Phase 0 access blocker on the original file.

## Screen and API mapping

Frames and names come from the duplicate. Endpoint associations are implementation candidates against the offline Postman inventory. They do not establish response shapes, access rules or runtime behavior. Paths below are relative to `/api/v1`.

| Screen or state                             | Figma nodes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Documented API                                                                                                                                                    | Open contract or design question                                                                                           |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Sign in and sign up                         | [225:9362](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=225-9362), [225:9824](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=225-9824)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | POST /auth/login, POST /auth/register, GET /auth/me                                                                                                               | Confirm session schema, role mapping and social callback. Recovery endpoints exist; confirm corresponding frames.          |
| Dashboard                                   | [285:12895](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=285-12895)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | GET /dashboard                                                                                                                                                    | Confirm cards, date/team/project filters and aggregates.                                                                   |
| All Projects and create project             | [114:1915](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=114-1915), [139:2255](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-2255)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | GET/POST /projects                                                                                                                                                | Confirm filter payload, pagination and team/user picker permissions.                                                       |
| Alpha overview and teams                    | [181:1158](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=181-1158), [181:1982](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=181-1982)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | GET /projects/:projectId/overview, GET/POST /projects/:projectId/teams, GET /teams, GET /team-roles                                                               | Confirm project membership role, progress and roster payloads.                                                             |
| Project Tasks, Tasks Page and Create Task   | [181:1418](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=181-1418), [107:11473](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=107-11473), [141:2397](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=141-2397), [136:2126](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2126)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | GET/POST /tasks, GET /projects/:projectId/tasks/kanban, PATCH /tasks/:taskId/status, PATCH /tasks/:taskId/assign                                                  | Confirm board grouping and transitions. Upload follows task creation; guest-picker behavior is unspecified.                |
| Project Files and Files                     | [181:2367](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=181-2367), [139:1219](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-1219)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | GET/POST /files, GET /files/:fileId/download, DELETE /files/:fileId                                                                                               | Confirm file list DTO, MIME limits and download headers.                                                                   |
| Meetings, join screen and Add Meeting       | [114:2597](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=114-2597), [114:3107](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=114-3107), [139:2808](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-2808)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | GET/POST /meetings, GET /meetings/:meetingId, PATCH /meetings/:meetingId/attendance, GET /meetings/:meetingId/summary, POST /meetings/:meetingId/summary/generate | meeting_link is documented; native call controls have no matching API. Resolve attendee, attendance and transcript fields. |
| Chats and wireframe states                  | [126:2481](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=126-2481), [127:745](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-745), [127:1135](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-1135), [127:1403](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-1403), [127:1561](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-1561), [127:1654](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-1654), [127:2532](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-2532)                                                                                                                                                                                                                             | GET/POST /projects/:projectId/messages, PATCH/DELETE /messages/:messageId, project message mark-read and unread-count                                             | Project-scoped REST only. Confirm chat discovery/scope, pagination, events and Reverb authorization.                       |
| Ask AI and conversation                     | [225:9992](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=225-9992), [229:5948](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=229-5948)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | POST /ai/ask                                                                                                                                                      | Resolve query vs prompt. Conversation history, thread persistence and streaming are undocumented.                          |
| Reports                                     | [104:2653](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=104-2653)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | GET /reports/projects, /reports/tasks, /reports/teams, /reports/users                                                                                             | Confirm graph series, time windows, period comparisons and export if needed.                                               |
| Profile overview, settings, tasks and files | [214:8454](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=214-8454), [214:8536](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=214-8536), [214:8573](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=214-8573), [214:8743](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=214-8743)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | GET /auth/me, POST /auth/profile, DELETE /auth/profile/avatar, PUT /auth/password, GET /auth/profile/tasks, GET /auth/profile/files                               | Confirm editable fields, pagination and any settings beyond the profile contract.                                          |
| Notification and search overlays            | [209:6425](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=209-6425), [225:10323](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=225-10323)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | GET /notifications and /notifications/unread-count, PATCH /notifications/:notificationId/read                                                                     | No documented unified search endpoint. Confirm result types and search scope.                                              |
| Dashboard filter and language overlays      | [139:1513](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-1513), [139:1571](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-1571), [139:1583](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-1583), [139:2654](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-2654), [139:2996](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-2996), [163:995](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-995), [163:1089](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1089), [163:1339](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1339), [163:1353](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1353) | GET /projects and GET /tasks cover some filters                                                                                                                   | Dashboard filter parameters and language preference persistence are undocumented.                                          |

## Page inventory

UI Design includes named screens, overlay frames, component specimens, exploratory wireframes and case-study art. Multiple frames can illustrate one route. Anonymous frames and mockups need design-owner confirmation before they establish routes or states. The inventories below list the direct metadata children.

### UI Design [0:1](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=0-1)

- [104:2653](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=104-2653) Reports (frame)
- [285:12895](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=285-12895) Dashboard (frame)
- [283:11070](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=283-11070) Frame 2147224297 (frame)
- [139:1513](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-1513) Teams overlay (frame)
- [139:1571](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-1571) Project overlay (frame)
- [139:1583](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-1583) Duration overlay (frame)
- [139:2654](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-2654) My task overlay (frame)
- [139:2996](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-2996) Language overlay (frame)
- [114:1915](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=114-1915) All Projects (frame)
- [139:2255](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-2255) New Project overlya (frame)
- [139:2808](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-2808) Add Meeting overlay (frame)
- [181:1158](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=181-1158) All Projects / Alpha (frame)
- [181:1418](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=181-1418) All Projects / Alpha / Tasks (frame)
- [181:1982](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=181-1982) All Projects / Alpha / teams (frame)
- [181:2367](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=181-2367) All Projects / Alpha / Files (frame)
- [114:2597](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=114-2597) Meetings (frame)
- [114:3107](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=114-3107) Meetings / join Meeting (frame)
- [107:11473](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=107-11473) Tasks Page (frame)
- [225:9362](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=225-9362) Sign in (frame)
- [225:10317](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=225-10317) Frame 2147224287 (frame)
- [225:9824](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=225-9824) Sign up (frame)
- [225:9992](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=225-9992) Ask AI (frame)
- [141:2397](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=141-2397) Create Task Overlay (frame)
- [136:2126](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2126) Frame 2147224473 (frame)
- [126:2481](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=126-2481) Chats (frame)
- [127:1403](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-1403) Wireframe - 20 (frame)
- [127:1654](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-1654) Wireframe - 22 (frame)
- [127:1135](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-1135) Wireframe - 19 (frame)
- [127:2532](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-2532) Wireframe - 24 (frame)
- [127:745](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-745) Wireframe - 16 (frame)
- [127:1561](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-1561) Wireframe - 21 (frame)
- [139:1219](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-1219) Files (frame)
- [163:995](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-995) Project overlay (frame)
- [163:1089](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1089) Project overlay (frame)
- [163:1124](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1124) Component 1 (frame)
- [163:1148](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1148) Frame 2147224506 (frame)
- [163:1185](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1185) Component 3 (instance)
- [163:1304](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1304) Frame 2147224499 (frame)
- [163:1339](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1339) My task overlay (frame)
- [163:1353](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1353) My task overlay (frame)
- [190:4108](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=190-4108) Dashboard (section)
- [225:9072](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=225-9072) Sing in/ Up (section)
- [225:10035](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=225-10035) Ask AI (section)
- [190:4109](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=190-4109) Projects (section)
- [191:4110](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=191-4110) Tasks (section)
- [191:4111](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=191-4111) Chats (section)
- [191:4112](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=191-4112) Meetings (section)
- [191:4113](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=191-4113) Report (section)
- [214:8445](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=214-8445) Profile (section)
- [108:2705](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=108-2705) Navbar (frame)
- [229:5948](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=229-5948) Ask Ai/ chat (frame)
- [209:6425](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=209-6425) Notification overlay (frame)
- [212:7895](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=212-7895) Frame (frame)
- [214:8454](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=214-8454) Profile/overview (frame)
- [214:8536](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=214-8536) Profile/Settomgs (frame)
- [214:8573](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=214-8573) Profile / tasks (frame)
- [214:8743](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=214-8743) Profile / files (frame)
- [225:10323](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=225-10323) Search Bar overlay (frame)
- [233:2930](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=233-2930) Frame 101894 (frame)
- [263:3901](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=263-3901) Competitive Analysis (frame)
- [263:4234](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=263-4234) Persona #1 (frame)
- [263:4303](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=263-4303) Group 43674 (frame)
- [263:4320](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=263-4320) notion-icon logo (frame)
- [263:4324](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=263-4324) Asana logo (frame)
- [263:4332](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=263-4332) notion logo (frame)
- [263:4337](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=263-4337) asana logo (frame)
- [263:4341](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=263-4341) Trello logo (frame)
- [263:4346](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=263-4346) Layer_2 (frame)
- [263:4357](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=263-4357) slack logo (frame)
- [263:4365](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=263-4365) Competitive Analysis (frame)
- [263:4647](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=263-4647) clickup logo (frame)
- [273:7148](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=273-7148) Case Study (frame)
- [321:3805](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=321-3805) Cover (frame)
- [321:2972](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=321-2972) Cover (frame)
- [319:2945](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=319-2945) Frame 2147224606 (frame)
- [290:3405](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=290-3405) Cover (frame)
- [278:4177](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=278-4177) Frame 2147224589 (frame)
- [278:3665](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=278-3665) UX Persona (frame)
- [284:11353](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=284-11353) stash:chart-trend-up-light (frame)
- [285:11439](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=285-11439) Frame 2147224599 (frame)

### UX [21:162](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=21-162)

- [21:291](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=21-291) User Persona [hidden] (frame)
- [23:367](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=23-367) User Persona [hidden] (frame)
- [31:2](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=31-2) Persona #1 [hidden] (frame)
- [31:137](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=31-137) Persona #1 [hidden] (frame)
- [31:68](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=31-68) Persona #1 (frame)
- [47:162](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=47-162) Group 43674 (frame)
- [47:202](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=47-202) Competitive Analysis (frame)
- [57:790](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=57-790) Meetings (frame)
- [57:1119](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=57-1119) Meetings (frame)
- [56:908](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=56-908) Wireframe - 7 (frame)
- [56:1256](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=56-1256) Wireframe - 3 (frame)
- [56:1292](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=56-1292) Wireframe - 6 (frame)
- [56:1333](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=56-1333) Wireframe - 4 (frame)
- [56:1360](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=56-1360) Wireframe - 5 (frame)
- [56:1556](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=56-1556) Wireframe - 1 (frame)
- [75:1433](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=75-1433) Dashboard (frame)
- [75:1802](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=75-1802) All Projects (frame)
- [75:2120](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=75-2120) All Projects / project (frame)
- [75:2482](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=75-2482) Meetings / join Meeting (frame)
- [75:2611](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=75-2611) Meetings (frame)
- [106:2684](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=106-2684) DummyUI (frame)
- [106:4413](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=106-4413) DummyUI (frame)
- [106:6142](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=106-6142) DummyUI (frame)
- [105:1338](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1338) Wireframe - 11 (frame)
- [105:1374](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1374) Wireframe - 12 (frame)
- [105:1415](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1415) Wireframe - 13 (frame)
- [105:1442](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1442) Wireframe - 14 (frame)
- [105:1478](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1478) Wireframe - 15 (frame)
- [105:1741](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1741) Frame 2147224298 (frame)
- [105:1747](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1747) Frame 2147224299 (frame)
- [105:1791](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1791) Wireframe - 8 (frame)
- [105:1793](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1793) Wireframe - 9 (frame)
- [105:1795](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1795) Wireframe - 10 (frame)
- [105:1822](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1822) Graph (frame)
- [106:8279](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=106-8279) DummyUI (frame)
- [107:9263](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=107-9263) Button (frame)
- [107:9432](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=107-9432) Colors (frame)
- [107:9502](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=107-9502) Typography (frame)
- [107:9507](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=107-9507) Icones (frame)
- [107:9592](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=107-9592) Blue (frame)
- [107:9715](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=107-9715) Blue (frame)
- [200:5910](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=200-5910) Wireframe - 24 (frame)
- [200:5946](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=200-5946) Wireframe - 25 (frame)
- [200:5987](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=200-5987) Wireframe - 26 (frame)
- [200:6014](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=200-6014) Wireframe - 23 (frame)
- [200:6140](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=200-6140) Wireframe - 27 (frame)
- [200:6176](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=200-6176) Navbar (instance)
- [200:6177](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=200-6177) Primary (frame)
- [200:6178](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=200-6178) BG Color (frame)
- [200:6179](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=200-6179) Bg color 3 (frame)
- [200:6180](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=200-6180) Secondary (frame)
- [200:6181](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=200-6181) cil:send (frame)
- [341:5099](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=341-5099) Competetive anlaysis (section)

### Design system [42:162](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=42-162)

- [57:2042](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=57-2042) Support Colors (frame)
- [57:2170](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=57-2170) Typography (frame)
- [57:2268](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=57-2268) Frame (frame)
- [63:2299](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=63-2299) Icones (frame)
- [104:1625](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=104-1625) layout guide (frame)
- [108:2295](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=108-2295) Primary (frame)
- [108:2428](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=108-2428) Secondary (frame)
- [108:2662](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=108-2662) Combonets (section)

Asset references include the design-system icon sheet [63:2299](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=63-2299), UI navbar [108:2705](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=108-2705), UX persona illustration [21:293](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=21-293) and competitive-analysis logos in UI Design. The design-system layout guide [104:1625](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=104-1625) declares a PNG export preset. Competitive-analysis art is evidence for the case study. Asset exports and font redistribution were deferred until a product slice identifies the assets it uses.

## Verified design tokens

Read-only Plugin API returned 135 local paint styles, 12 text styles, zero local effect styles, and zero local variable collections or variables. Paint and text styles are the verified token source. CSS mirrors the primary and secondary ramps, neutral surfaces and type values. UI-specific semantic aliases can follow the first approved screen. Inter is documented as the intended family. The foundation placeholder uses a system font and ships no font files.

Design System typography specimens include base 16 and scale 1.25. The named styles below are the source for the code values.

| Figma text style          | Family | Size | Weight | Line height |
| ------------------------- | ------ | ---- | ------ | ----------- |
| Team C Text/H1 Bold       | Inter  | 61px | 600    | 150%        |
| Team C Text/H2            | Inter  | 49px | 600    | 150%        |
| Team C Text/H3            | Inter  | 39px | 600    | 150%        |
| Team C Text/H4            | Inter  | 31px | 600    | 150%        |
| Team C Text/H5            | Inter  | 25px | 500    | 150%        |
| Team C Text/H6            | Inter  | 20px | 500    | 150%        |
| Team C Text/Body Re       | Inter  | 16px | 400    | 150%        |
| Team C Text/Body Me       | Inter  | 16px | 500    | 150%        |
| Team C Text/small Body r  | Inter  | 14px | 400    | 150%        |
| Team C Text/small Body M  | Inter  | 14px | 500    | 150%        |
| Team C Text/Caption       | Inter  | 13px | 400    | 150%        |
| Team C Text/Small Caption | Inter  | 12px | 400    | 150%        |

| Figma paint style                          | Solid layers in order                              |
| ------------------------------------------ | -------------------------------------------------- |
| Primary color/primary color-50             | `#E6EFFF`                                          |
| Primary color/primary color-100            | `#B0CCFE`                                          |
| Primary color/primary color-200            | `#8AB3FD`                                          |
| Primary color/primary color-300            | `#5490FC`                                          |
| Primary color/primary color-400            | `#337BFC`                                          |
| Primary color/primary color-500            | `#005AFB`                                          |
| Primary color/primary color-600            | `#0052E4`                                          |
| Primary color/primary color-700            | `#0040B2`                                          |
| Primary color/primary color-800            | `#00328A`                                          |
| Primary color/primary color-900            | `#002669`                                          |
| BG color                                   | `#F6F8FA`                                          |
| BG label color                             | `#F3F4F6`                                          |
| secodary/secodary-50                       | `#E9E9EA`                                          |
| secodary/secodary-100                      | `#BCBCBD`                                          |
| secodary/secodary-200                      | `#9C9C9D`                                          |
| secodary/secodary-300                      | `#6E6E71`                                          |
| secodary/secodary-400                      | `#525255`                                          |
| secodary/secodary-500                      | `#27272B`                                          |
| secodary/secodary-600                      | `#232327`                                          |
| secodary/secodary-700                      | `#1C1C1F`                                          |
| secodary/secodary-800                      | `#151518`                                          |
| secodary/secodary-900                      | `#101012`                                          |
| Text Color                                 | `#000712`                                          |
| sub color                                  | `#4A4A4A` at 80% opacity, `#000000` at 20% opacity |
| White                                      | `#FFFFFF`                                          |
| Support colors/dark pink/Light             | `#FAECF6`                                          |
| Support colors/dark pink/Light :hover      | `#F8E3F1`                                          |
| Support colors/dark pink/Light :active     | `#F0C5E2`                                          |
| Support colors/dark pink/Normal            | `#CD45A2`                                          |
| Support colors/dark pink/Normal :hover     | `#B93E92`                                          |
| Support colors/dark pink/Normal :active    | `#A43782`                                          |
| Support colors/dark pink/Dark              | `#9A347A`                                          |
| Support colors/dark pink/Dark :hover       | `#7B2961`                                          |
| Support colors/dark pink/Dark :active      | `#5C1F49`                                          |
| Support colors/dark pink/Darker            | `#481839`                                          |
| Support colors/Redish/Light                | `#FFEAF1`                                          |
| Support colors/Redish/Light :hover         | `#FEDFEA`                                          |
| Support colors/Redish/Light :active        | `#FDBDD4`                                          |
| Support colors/Redish/Normal               | `#FA2B75`                                          |
| Support colors/Redish/Normal :hover        | `#E12769`                                          |
| Support colors/Redish/Normal :active       | `#C8225E`                                          |
| Support colors/Redish/Dark                 | `#BC2058`                                          |
| Support colors/Redish/Dark :hover          | `#961A46`                                          |
| Support colors/Redish/Dark :active         | `#701335`                                          |
| Support colors/Redish/Darker               | `#580F29`                                          |
| Support colors/Green/Light                 | `#EAF6EA`                                          |
| Support colors/Green/Light :hover          | `#DFF2E0`                                          |
| Support colors/Green/Light :active         | `#BDE3BE`                                          |
| Support colors/Green/Normal                | `#2BA52E`                                          |
| Support colors/Green/Normal :hover         | `#279529`                                          |
| Support colors/Green/Normal :active        | `#228425`                                          |
| Support colors/Green/Dark                  | `#207C23`                                          |
| Support colors/Green/Dark :hover           | `#1A631C`                                          |
| Support colors/Green/Dark :active          | `#134A15`                                          |
| Support colors/Green/Darker                | `#0F3A10`                                          |
| Support colors/Red/Light                   | `#FBEAEA`                                          |
| Support colors/Red/Light :hover            | `#FAE0DF`                                          |
| Support colors/Red/Light :active           | `#F4BFBD`                                          |
| Support colors/Red/Normal                  | `#DB302A`                                          |
| Support colors/Red/Normal :hover           | `#C52B26`                                          |
| Support colors/Red/Normal :active          | `#AF2622`                                          |
| Support colors/Red/Dark                    | `#A42420`                                          |
| Support colors/Red/Dark :hover             | `#831D19`                                          |
| Support colors/Red/Dark :active            | `#631613`                                          |
| Support colors/Red/Darker                  | `#4D110F`                                          |
| Support colors/Yellow/Light                | `#FFFAE7`                                          |
| Support colors/Yellow/Light :hover         | `#FFF8DB`                                          |
| Support colors/Yellow/Light :active        | `#FFF0B5`                                          |
| Support colors/Yellow/Normal               | `#FFCF0F`                                          |
| Support colors/Yellow/Normal :hover        | `#E6BA0E`                                          |
| Support colors/Yellow/Normal :active       | `#CCA60C`                                          |
| Support colors/Yellow/Dark                 | `#BF9B0B`                                          |
| Support colors/Yellow/Dark :hover          | `#997C09`                                          |
| Support colors/Yellow/Dark :active         | `#735D07`                                          |
| Support colors/Yellow/Darker               | `#594805`                                          |
| Support colors/Violet 2/violet 2-50        | `#F2EAF2`                                          |
| Support colors/Violet 2/violet 2-100       | `#D7BED7`                                          |
| Support colors/Violet 2/violet 2-200       | `#C39EC4`                                          |
| Support colors/Violet 2/violet 2-300       | `#A872A9`                                          |
| Support colors/Violet 2/violet 2-400       | `#975798`                                          |
| Support colors/Violet 2/violet 2-500       | `#7D2D7E`                                          |
| Support colors/Violet 2/violet 2-600       | `#722973`                                          |
| Support colors/Violet 2/violet 2-700       | `#592059`                                          |
| Support colors/Violet 2/violet 2-800       | `#451945`                                          |
| Support colors/Violet 2/violet 2-900       | `#351335`                                          |
| Support colors/Dark orange/dark orange-50  | `#FFF5E6`                                          |
| Support colors/Dark orange/dark orange-100 | `#FDE1B0`                                          |
| Support colors/Dark orange/dark orange-200 | `#FDD28A`                                          |
| Support colors/Dark orange/dark orange-300 | `#FCBE54`                                          |
| Support colors/Dark orange/dark orange-400 | `#FBB133`                                          |
| Support colors/Dark orange/dark orange-500 | `#FA9E00`                                          |
| Support colors/Dark orange/dark orange-600 | `#E49000`                                          |
| Support colors/Dark orange/dark orange-700 | `#B27000`                                          |
| Support colors/Dark orange/dark orange-800 | `#8A5700`                                          |
| Support colors/Dark orange/dark orange-900 | `#694200`                                          |
| Support colors/redd/redd-50                | `#FFEDE6`                                          |
| Support colors/redd/redd-100               | `#FDC7B0`                                          |
| Support colors/redd/redd-200               | `#FDAC8A`                                          |
| Support colors/redd/redd-300               | `#FC8654`                                          |
| Support colors/redd/redd-400               | `#FB6F33`                                          |
| Support colors/redd/redd-500               | `#FA4B00`                                          |
| Support colors/redd/redd-600               | `#E44400`                                          |
| Support colors/redd/redd-700               | `#B23500`                                          |
| Support colors/redd/redd-800               | `#8A2900`                                          |
| Support colors/redd/redd-900               | `#692000`                                          |
| Support colors/Dark violit/dark violit-50  | `#EBE8EB`                                          |
| Support colors/Dark violit/dark violit-100 | `#C0B7BF`                                          |
| Support colors/Dark violit/dark violit-200 | `#A195A1`                                          |
| Support colors/Dark violit/dark violit-300 | `#766476`                                          |
| Support colors/Dark violit/dark violit-400 | `#5C465B`                                          |
| Support colors/Dark violit/dark violit-500 | `#331832`                                          |
| Support colors/Dark violit/dark violit-600 | `#2E162E`                                          |
| Support colors/Dark violit/dark violit-700 | `#241124`                                          |
| Support colors/Dark violit/dark violit-800 | `#1C0D1C`                                          |
| Support colors/Dark violit/dark violit-900 | `#150A15`                                          |
| Support colors/soft violet/soft violet-50  | `#FEFBFE`                                          |
| Support colors/soft violet/soft violet-100 | `#FBF2FD`                                          |
| Support colors/soft violet/soft violet-200 | `#F9ECFC`                                          |
| Support colors/soft violet/soft violet-300 | `#F6E3FA`                                          |
| Support colors/soft violet/soft violet-400 | `#F5DDF9`                                          |
| Support colors/soft violet/soft violet-500 | `#F2D5F8`                                          |
| Support colors/soft violet/soft violet-600 | `#DCC2E2`                                          |
| Support colors/soft violet/soft violet-700 | `#AC97B0`                                          |
| Support colors/soft violet/soft violet-800 | `#857588`                                          |
| Support colors/soft violet/soft violet-900 | `#665968`                                          |
| Support colors/greeenish/greeenish-50      | `#E6F8F7`                                          |
| Support colors/greeenish/greeenish-100     | `#B1E8E6`                                          |
| Support colors/greeenish/greeenish-200     | `#8CDDDA`                                          |
| Support colors/greeenish/greeenish-300     | `#57CDC9`                                          |
| Support colors/greeenish/greeenish-400     | `#36C4BE`                                          |
| Support colors/greeenish/greeenish-500     | `#04B5AE`                                          |
| Support colors/greeenish/greeenish-600     | `#04A59E`                                          |
| Support colors/greeenish/greeenish-700     | `#03817C`                                          |
| Support colors/greeenish/greeenish-800     | `#026460`                                          |
| Support colors/greeenish/greeenish-900     | `#024C49`                                          |

## Prototype evidence

UI Design declares one flow start, “Flow 2”, at Wireframe - 19, node [127:1135](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-1135). Named overlays and variants above are observed frames. Loading, empty, error, permission, and mobile behavior require explicit review before delivery.

The UI Design scan inspected 16,987 nodes exposing reactions and found 518 actions with destination IDs. Navigation evidence includes sign-in ↔ sign-up, project list → Alpha → Tasks/Teams/Files, Meetings → Join Meeting, Ask AI → conversation, and navbar links to the principal modules. These are prototype links. Successful auth, data loading and permissions still require explicit product states.

| State group              | Verified frames and controls                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard filters        | Team [139:1513](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-1513), project [139:1571](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-1571), duration [139:1583](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-1583), task scope [139:2654](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-2654)                                                                                                                                                                                                                                                                                                                                                                             |
| Create overlays          | Project [139:2255](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-2255), meeting [139:2808](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-2808), task [141:2397](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=141-2397)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Search and notifications | Recent searches [225:10323](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=225-10323), notification list [209:6425](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=209-6425)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Language options         | English, Arabic and French labels in [139:2996](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=139-2996). Translation and RTL coverage remain open.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Report filters           | Period [163:995](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-995) and report metric [163:1089](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1089)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Chat                     | Project select-chat [127:1403](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-1403) and [127:1654](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-1654), project conversation [127:1135](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-1135) and [127:2532](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-2532), direct inbox select-chat [127:745](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-745), direct conversation [127:1561](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=127-1561). The collection has no direct messaging, team channel, archive, pin or poll endpoints. |
| Chat overlays            | Options [163:1339](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1339), attachments and poll [163:1353](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1353), message/composer overlay [163:1304](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1304)                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Interactive variants     | Primary button hover [107:9426](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=107-9426) and [107:9315](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=107-9315). Additional component transitions target [163:1122](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1122), [163:1123](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1123), [163:1166](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1166), [163:1167](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=163-1167).                                                                                                                 |

## UI Design export presets

The read-only inventory found 26 configured exports on UI Design. A screenshot-frame preset does not make that screen a reusable product asset.

- [126:2481](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=126-2481) Chats (PNG)
- [263:3901](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=263-3901) Competitive Analysis (PDF)
- [263:4303](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=263-4303) Group 43674 (PNG)
- [263:4365](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=263-4365) Competitive Analysis (PNG)
- [273:7148](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=273-7148) Case Study (PNG)
- [321:4638](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=321-4638) Cover (PNG)
- [269:6685](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=269-6685) Frame 2147224558 (PNG)
- [273:6733](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=273-6733) Frame 2147224559 (PNG)
- [272:5049](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=272-5049) UX Persona (PNG)
- [290:5072](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=290-5072) UX Persona (PNG)
- [273:6884](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=273-6884) Competitive Analysis (PNG)
- [290:5616](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=290-5616) Competitive Analysis (PNG)
- [290:5875](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=290-5875) Frame 2147224600 (PNG)
- [273:7149](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=273-7149) UX Persona (PNG)
- [274:7910](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=274-7910) UX Persona (PNG)
- [274:14251](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=274-14251) UX Persona (PNG)
- [280:3412](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=280-3412) UX Persona (PNG)
- [280:4212](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=280-4212) UX Persona (PNG)
- [280:4612](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=280-4612) UX Persona (PNG)
- [299:3136](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=299-3136) UX Persona (PNG)
- [299:3513](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=299-3513) UX Persona (PNG)
- [280:5012](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=280-5012) UX Persona (PNG)
- [285:25015](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=285-25015) Note (PNG)
- [321:3805](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=321-3805) Cover (JPG)
- [321:2972](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=321-2972) Cover (PNG)
- [278:4177](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=278-4177) Frame 2147224589 (PNG)

The Design System component section `108:2662` contains 48 Button variant nodes under `57:1405`. Their metadata names record Primary, Outline and Secondary types, and Default, Inactive, Focus and Hover states. Variant names also record left-icon, right-icon and icon-only properties. Button examples include `57:1430` (Primary Default) and `57:1448` (Primary Focus).

UX exposes no prototype flow starts and two configured exports, `47:162` (PNG) and `47:202` (PDF), both research artifacts.

## Other direct page layers

These metadata layers include standalone research diagrams, labels and image references. They are not route frames.

### UI Design

- [299:10123](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=299-10123) image 1838 (rounded-rectangle)
- [104:3909](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=104-3909) image 1 (rounded-rectangle)
- [136:2133](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2133) Rectangle 40093 (rounded-rectangle)
- [136:2134](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2134) Rectangle 40094 (rounded-rectangle)
- [136:2140](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2140) 04:00 PM (text)
- [136:2139](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2139) Dec 18, 2025 (text)
- [136:2375](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2375) Upload Attachment (text)
- [136:2243](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2243) Notification (text)
- [136:2331](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2331) Location (text)
- [136:2244](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2244) Set Reminder (text)
- [136:2285](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2285) Rectangle 40098 (rounded-rectangle)
- [136:2374](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2374) Rectangle 40102 (rounded-rectangle)
- [136:2378](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2378) Rectangle 40103 (rounded-rectangle)
- [136:2380](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2380) Rectangle 40104 (rounded-rectangle)
- [136:2327](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2327) Rectangle 40099 (rounded-rectangle)
- [136:2329](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2329) Rectangle 40100 (rounded-rectangle)
- [136:2330](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2330) 1 hour before event (text)
- [136:2286](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2286) Email (text)
- [136:2379](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2379) Meeting room (text)
- [136:2381](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2381) Select Files (text)
- [136:2328](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=136-2328) Slack (text)
- [265:3901](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=265-3901) image 1830 (rounded-rectangle)
- [278:4183](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=278-4183) n 1 (rounded-rectangle)
- [283:11067](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=283-11067) Screenshot 2025-12-16 120555 (rounded-rectangle)
- [283:11077](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=283-11077) Screenshot 2025-12-16 120710 (rounded-rectangle)
- [283:11068](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=283-11068) Screenshot 2025-12-16 120709 (rounded-rectangle)
- [283:11069](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=283-11069) Screenshot 2025-12-16 120309 (rounded-rectangle)
- [283:11078](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=283-11078) Screenshot 2025-12-16 120711 (rounded-rectangle)

### UX

- [51:912](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=51-912) image 3 (rounded-rectangle)
- [105:1477](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1477) image 1 (rounded-rectangle)
- [105:1797](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1797) Reports (shape-with-text)
- [105:1798](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1798) (D-M-Y) Reports (shape-with-text)
- [105:1799](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1799) Project Preformance summery (shape-with-text)
- [105:1800](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1800) Meetings summery (shape-with-text)
- [105:1801](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1801) KPI’s Reports (shape-with-text)
- [105:1802](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1802) Reports (shape-with-text)
- [105:1803](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1803) By Filteration (shape-with-text)
- [105:1804](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1804) (D-M-Y) Report (shape-with-text)
- [105:1805](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1805) Project progress (shape-with-text)
- [105:1806](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1806) Meetng summery (shape-with-text)
- [105:1807](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1807) Personal (shape-with-text)
- [105:1808](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1808) KPI’s (shape-with-text)
- [105:1809](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1809) Print/Save Report (shape-with-text)
- [105:1810](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1810) Connector line (connector)
- [105:1811](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1811) Connector line (connector)
- [105:1812](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1812) Connector line (connector)
- [105:1813](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1813) Connector line (connector)
- [105:1814](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1814) Connector line (connector)
- [105:1815](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1815) Connector line (connector)
- [105:1816](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1816) image 2 (rounded-rectangle)
- [105:1817](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1817) image 7 (rounded-rectangle)
- [105:1818](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1818) {35DDA448-107E-4211-A256-BE729CB9A44F} 1 (rounded-rectangle)
- [105:1819](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1819) image 4 (rounded-rectangle)
- [105:1820](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1820) image 5 (rounded-rectangle)
- [105:1821](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=105-1821) image 6 (rounded-rectangle)
- [200:6175](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=200-6175) image 8 (rounded-rectangle)
- [285:15618](https://www.figma.com/design/1lBOIsXObyRmT3XBQk1SYQ/Collabpspace--Team-C--Copy-?node-id=285-15618) image 1836 (rounded-rectangle)

## Phase 2 implementation evidence

Figma MCP session `a58d4ad2-016e-4f19-a2bf-565e28996e67` returned screenshot or detailed context for the Components section, Navbar, Sign in and Dashboard. The section and Dashboard returned sparse context at the parent level. Detailed reads covered Button examples, a Dashboard card, Create Task overlay, Project overlay and project tabs. Implementation uses individual exports and structured DOM.

| Primitive                  | Source nodes                                            | Implemented variants and states                                                                                                                                              |
| -------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button                     | 57:1430, 57:1442, 57:1454, 57:1457, 225:9792            | Primary, outline, secondary and sign-in provider. Start and end icon slots, icon-only with required accessible name, full width, default, hover, focus-visible and inactive. |
| Input, Checkbox, Select    | 225:9807, 225:9815, 225:9729, 225:9780                  | Label, leading icon, error and hint, native checked and disabled state, field and compact selects.                                                                           |
| Badge, Avatar, Card        | 285:12895, 285:12898, 108:2705                          | Neutral, info, success, warning and danger badges, photo or initials avatars at 24 and 32 px, and a 16 px rounded card.                                                      |
| Modal, Dropdown, Tabs      | 141:2397, 139:1571, 181:1418                            | Labeled native dialog, selectable dropdown with check indicator, and tabs with current-panel selection and roving keyboard focus.                                            |
| Spinner and state messages | Existing Inter scale, primary colors and surface styles | Loading, empty and error patterns are inferred. The inspected screens supply no canonical component for these states.                                                        |

The Sign in screen supplied the 601 px panel, 64 px panel padding, 56 px fields and 48 px header inset. Dashboard supplied the 72 px navbar, 64 px horizontal gutters and 24 px content offset. Navbar context specifies Rubik. Phase 2 uses local Inter throughout as requested, so letter widths differ slightly in the wordmark and navigation. Muted field text uses #63738A to improve legibility against the field backgrounds. Badge text uses darker accessible tones. Focus outlines and the dialog scrim are implementation decisions.

The verified source frames are desktop. Inferred widths reduce workspace gutters and collapse search to its icon at 1120 px, move the nav links to a scrollable second row at 840 px, and reduce auth panel padding and hide visible profile text at 600 px. The name remains accessible. Narrow layouts keep the document inside the viewport.

Figma assets exported locally include search, notification, chevron, check, selection indicator, close, add, email, lock, Google, two divider segments and a preview-only avatar. The Inter font is sourced from the upstream Inter project and includes its license. No whole-screen image is used by application code.

The desktop auth specimen retains the verified panel geometry. Browser text metrics place the heading slightly lower than the Figma render and the fractional divider artwork is rendered in a 1 px slot. The workspace specimen compares the navbar and shell geometry and uses component samples in the content area.

## Phase 3A auth comparison

MCP session 90ca6a3a-0244-4f61-9df2-6a7fee05b72a returned design context and rendered references for Sign In 225:9362 and Sign Up 225:9824. The auth panels preserve the 601 px desktop width and source center offsets. Sign Up uses its verified #FAFAFA panel background and 36 px bold heading. Navbar and auth wordmarks use local Rubik. The Sign Up name icon was exported individually, and remaining imagery reuses the Phase 2 assets.

Functional differences are the conditional password-confirmation field, unchecked Remember Me by default, visible error and status feedback, and explanatory pending states for Google and password recovery. English is the available locale for this slice. Field labels and placeholder text retain the higher-contrast #63738A substitution for #718096, as do the previously documented badge contrast changes. Mobile reflows the original desktop content and is an implementation inference.

## Phase 4A dashboard implementation

MCP session 46e23b96-17b9-4c30-a43e-6231651798f7 returned the rendered Dashboard 285:12895. The rendered composition is its nested frame 285:13263 with Navbar instance 285:13679. Detailed reads covered metrics 285:13266, 285:13289, 285:13310 and 285:13333, project timeline 285:13350, active projects 285:13414, files 285:13451, tasks 285:13484, teams 285:13535, meetings 285:13610 and Ask AI 285:13668. Search and notifications were inspected at 225:10323 and 209:6425.

The desktop implementation follows the 72 px header, 64 px gutters, 24 px gaps and the four, two, one grid breakpoints. No persistent desktop sidebar is visible in the rendered frame. Tablet and mobile behavior are inferred. Mobile uses a native left drawer. The chart and gauge are rendered from the view model and differ from the static illustration. Fixture names and avatar fallbacks differ from the design; the live profile stays generic pending verified fields. Phase-limited download, AI and notifications controls explain what is pending. Static icons and the assistant illustration were exported individually rather than using a screenshot.

## Phase 4A.1

The existing language overlay reference 139:2996 supplies English, Arabic and French. Auth uses the shared compact control, with locale persistence and Arabic document direction. Recovery reuses the AuthLayout and shared fields, since no approved recovery frame was available. The dashboard keeps its grid and substitutes honest empty or contract-pending sections when populated fields are unknown.

## Phase 4B

MCP session 9364cd6d-5983-4ad0-a650-749dc24ab33d supplied screenshots and detailed context for Projects 114:1915, Overview 181:1158, Tasks 181:1418, Teams 181:1982, Files 181:2367 and Create Project 139:2255. The implementation follows the table headings, breadcrumb, tab selection, responsive overview grid and creation modal pattern. The populated data rows, gauges, avatars, guest picker and creation-time attachments require verified response fields or additional contracts. Project Tasks exposes a pending tab for Phase 4C. The Figma tables and cards were not copied as fixture data.

## Pre-4C language QA

The authenticated Navbar exposes the language dropdown between notifications and the account control. MCP session 2f01f40c-b48c-4d14-b074-72239490de0b confirmed Figma node 139:2996. The shared dropdown reuses the rounded surface, separators and selected check indicator. Labels appear in each language's own spelling.

## Phase 4C implementation evidence

Read-only MCP session d500aa05-dc87-40a0-9891-96d7849ee039 returned screenshots and detailed context for standalone Tasks 107:11473, Project Tasks 181:1418 and Create Task 141:2397. Prototype reactions link the standalone project and task-scope filters to 139:1571 and 139:2654, the creation trigger to 141:2397 and project tabs to the existing destinations. The prototype supplied no drag transition rules.

Both boards follow the four tinted columns, dashed add actions, priority pills and card hierarchy. At tablet the columns wrap to two and at mobile to one. The status selector supplies a keyboard and touch alternative. Data-dependent sample avatars, reviewer names, progress, comments and project completion are omitted pending contracts. The form uses the documented due date and priority, allows a known assignee ID and uploads after task creation from task details. The design depicts a start date, multiple guests and a creation-time attachment picker, which lack equivalent create fields or a verified returned task ID.

## Phase 4D administration evidence

Read-only MCP session f555e413-521c-4b46-b077-f7e740b83995 inspected UX, Design System and UI Design metadata and the screenshot and detailed context for Projects 114:1915. No dedicated User Management screen was found. The administrator directory adapts the verified workspace list hierarchy, Inter typography, table rows, shared modal and controls. Role badges, detail actions and horizontal scrolling on narrow screens are implementation decisions.

## Phase 4E.2 project workspace

Read-only session de96b728-e3bc-4782-aed9-a004b622910c returned screenshots and design context for Overview 181:1158, Tasks 181:1418, Teams 181:1982 and Files 181:2367. The shared header follows the observed project identity, completion, schedule and tab layout. Overview uses card surfaces for the verified description and metrics. The chart, task ratios, roster cards and file metadata in the frames require independently verified data.

## Phase 5A chat and notifications

Read-only MCP session 905335c0-f791-4f2b-a901-9d06f293b525 supplied screenshots and context for chat nodes 126:2481, 127:745, 127:1403, 127:1654, 127:1135, 127:2532 and 127:1561, and notifications 209:6425. The implemented chat uses the verified side-by-side directory, header, message area and composer, stacked on mobile. The notification dialog uses the existing Navbar overlay pattern. Message bubbles, direct inbox, avatars, thread overlays, counts and notification rows require verified data or APIs before rendering.

## Phase 5B meetings

MCP returned detailed contexts and screenshots for Meetings 114:2597, Join Meeting 114:3107 and Add Meeting 139:2808. The implemented route follows the heading, add action and filter hierarchy. The form uses the shared modal and a responsive date/time row. Calendar cells, participant avatars, video and transcript surfaces depend on contracts still missing. Date/time filters use the API periods instead of the design-only week selector.

## Meetings, Teams and Chat correction

Read-only Figma screenshots and context were requested before edits for Meetings 114:2597, Join 114:3107, Add Meeting 139:2808, Project Teams 181:1982, Chats 126:2481 and chat variants 127:745, 127:1403, 127:1654, 127:1135, 127:2532 and 127:1561. The Design System page 42:162 returned no selected layer. The weekly calendar now uses seven day columns, hourly rows, compact cards, participant avatars and Join controls. Chat uses sender-aligned bubbles, and the Teams view uses named selection and roster cards. Dialog pixel parity and undocumented Join and Chat variants remain unverified.

## Phase 6A visual evidence

Figma MCP returned screenshot and design context before edits for Reports 104:2653, Ask AI 225:9992 and AI Conversation 229:5948. Reports uses the three KPI panels and two-column chart/detail layout. Ask AI uses the centered greeting and wide composer. Localized suggestions and project selection extend the empty frame. Populated charts, detailed report fields, and the conversation bubble view could not be verified against live data. The existing authenticated Navbar is shared.

Local Chromium captures at 1440 × 1024 were compared against the Figma frame geometry. The report panel grid aligns with the reference; the data and form areas show empty or unavailable states. The Ask AI greeting and composer align with the empty reference, with project scope and suggestions added below the prompt. Mobile 390 × 844 uses stacked report panels and wrapped composer controls. Both routes were captured in EN, AR and FR in ignored local artifacts.

## Project and Files fidelity correction

Retrieved rendered screenshots and design context for Projects 114:1915, Overview 181:1158, Tasks 181:1418, Teams 181:1982, Files 181:2367, New Project 139:2255 and standalone Files 139:1219. The Files views use the reference Recent Files and All Files card grids. The Project shell uses the breadcrumb/title and aligned schedule panel. The Overview groups description, chart, facts and a verified progress gauge, and Project Teams uses four tinted roster columns at desktop widths. The Projects table retains the verified progress column and working filters. The New Project modal uses the reference panel width and a full-width action.

The project timeline, team task ratios and member activity in Figma require dedicated response fields. The project create request has no verified guest or embedded file payload. The project Tasks board retains its existing workflow and does not show unsupported avatar, comment or progress metadata. These differences prevent full visual parity.

The same localhost fixtures were used for before and after browser captures at 1440 × 1024 and 390 × 844. The captures are in the ignored local project-audit folder. The standalone filter toolbar still differs from the compact Figma controls, and the creation dialog uses the fields supported by the existing API.

The Phase 6A follow-up captured the current Reports empty panels and Ask AI draft composer at 1440 × 1024 and 390 × 844 in the ignored local phase6a-review folder. The report submission form and populated charts and conversation still differ from the rendered references because their contracts remain open.

## Phase 6B visual evidence

Retrieved rendered screenshots and design context for Profile Overview 214:8454, Settings 214:8536, My Tasks 214:8573, My Files 214:8743 and Search Overlay 225:10323 before editing. The profile views reuse a shared identity header, metric panels, tabs and the file grid. Settings uses grouped panels. The search dialog uses the 311 px recent-search panel width and adds an input, heading and result states around the reference content. It is centered for keyboard focus and mobile access. The authenticated Navbar remains present.

Desktop and mobile captures used the same local fixtures in EN, AR and FR at 1440 × 1024 and 390 × 844. The empty task and file states, unavailable activity and metrics, editable avatar controls, and disabled password flow differ from the populated reference. No Figma mock account or metrics are shipped.

## Final Project and Task correction

Retrieved rendered screenshots and design context for Projects 114:1915, Overview 181:1158, Project Tasks 181:1418, Teams 181:1982, Files 181:2367, Tasks 107:11473 and Create Task 141:2397. Design System 42:162 returned page-level context and a rendered page overview. The Components section supplied component metadata.

The file grid uses the Figma PDF glyph, constrained code and SQL icons, compact spacing and wrapping. Task boards preserve the four-lane structure and compact headers. The Create Task panel uses the 720 px reference width and full-width action. The project search/selection is one combobox, and selection controls reuse the shared field styling with a styled browser picker where supported. At desktop widths screenshots were compared at 1440 × 1024. The isolated Create Task frame was compared using its 720 px panel width within the full browser screenshot.

The Overview timeline and team task ratios still need populated backend evidence. Task create renders the documented fields and authorized assignee selection. Figma guest invitations, start date and embedded files are absent from the verified create contract. Existing task move controls, file search and pagination remain visible as functional differences.

## Release visual pass

Inspected rendered Dashboard 285:12895, Projects 114:1915, Project Overview 181:1158, Tasks 107:11473, Chats 126:2481, Meetings 114:2597, Reports 104:2653 and Profile 214:8454. Applied the Dashboard card order and assistant treatment, compact Projects filters, Chat directory styling and a less crowded Meetings toolbar. KPI definitions, unsupported populated panels, direct chat, profile statistics and endpoint-specific reports still prevent full populated parity.

## Portfolio P2 visual comparison

Read-only Figma MCP session `2940f6d2-21cf-4383-ad7e-b43fd882d443` returned rendered references for sign-in, sign-up, Navbar, Dashboard, Projects and all four project tabs, Kanban, task creation, Meetings, meeting creation and Join, project and direct chat variants, Notifications, standalone Files, Reports, Ask AI, AI Conversation, all Profile tabs, Settings, and recent searches. Dashboard and Join required explicit screenshot reads. The project and language overlays were also rendered. The desktop comparison uses the 1440 × 1024 workspace viewport. Standalone Files and individual overlays have different frame heights. The viewport comparison for those screens is approximate.

| Area                            | Result                                                                                                                                                                                                                                                                                                         |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth and Navbar                 | Kept the shared locale control and added the optional real job title line under the Navbar identity. Language and administrator controls add width beyond the reference. Recovery has no identified design frame.                                                                                              |
| Dashboard and Reports           | Compared the four-column dashboard and report KPI/chart layout. Verified data, zero and unavailable states can differ from the populated prototypes. Report series and detailed report fields still require endpoint evidence.                                                                                 |
| Projects, tabs, Teams and Tasks | Matched the project and task toolbar search geometry using the shared compact search field. Styled the extra task filter disclosure. Verified filters, status controls, table columns and roster actions are visible beyond the reference. Project analytics and member progress remain only partially mapped. |
| Meetings and Chat               | Compared the week grid and calendar controls. The app has a seven-day grid and extra view/filter controls. The chat directory uses the reference width and viewport proportion. Direct inbox, team channels, video and transcript features in Figma lack verified integration.                                 |
| Files and Notifications         | Bounded file icons and kept compact downloads beside verified metadata. Authorized actions and pagination add controls absent from the design. Notification rows and unread counts need verified populated data.                                                                                               |
| Profile, Search and Ask AI      | Brought Settings to stacked labels, pill fields, field icons and a divided save row. Profile metrics and activity are gated by contract evidence. Search adds an accessible input and live result sections around the reference recent list. Ask AI conversation remains gated.                                |
| Administrator                   | The UI inventory does not identify a dedicated administrator reference. Browser QA uses the shared workspace layout and checks the Administrator navigation gate.                                                                                                                                              |

Before and after browser evidence is stored under ignored `.local/p2/`. The final matrix recorded 173 route checks at 1440 × 1024, 768 × 1024 and 390 × 844 across English, French and Arabic, plus Search and Notifications screenshots. It detected no horizontal document overflow, unexpected requests or console errors. Browser interception uses a local fixture API surface and synthetic roles. It checks client presentation and navigation visibility.

## Portfolio visual review

The review used the CollabSpace Figma file `1lBOIsXObyRmT3XBQk1SYQ` and local browser captures with isolated test data. Edge completed 207 checks across 23 route states, three locales and viewport widths of 1440, 768 and 390 CSS pixels. The check found no page-level horizontal overflow or application console errors. The screenshot set is stored locally under `.local/release-candidate/fidelity-sweep-*.png`. Sample names, avatars and statistics in Figma are illustrative. Route and viewport smoke checks do not establish pixel-level or interaction parity.

| Screen                                     | Figma evidence                                             | Comparison and decision                                                                                                                                                                                                              |
| ------------------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Sign In, Sign Up and Navbar                | `225:9362`, `225:9824`, `108:2705`                         | Current centered forms and pill navigation follow the reference. Keep the newer brand, localization controls, validation and recovery.                                                                                               |
| Dashboard                                  | `285:12895`                                                | Shared grid and bounded panels follow the reference. Use tabular numerals for reported counts. The verified API values determine which indicators and trends can be shown.                                                           |
| Projects and project workspace             | `114:1915`, `181:1158`, `181:1418`, `181:1982`, `181:2367` | Project list uses the Figma file icon and spacing, with live progress and the task avatar fallback. Keep localized project tabs and independently verified task, roster and file states.                                             |
| Tasks and Files                            | `107:11473`, `139:1219`                                    | Compared the four colored Kanban lanes and file card grid. Keep the existing keyboard actions, scoped filters, and available previews. Fields such as reviewers and comment counts need API evidence.                                |
| Meetings and Chats                         | `114:2597`, `126:2481`                                     | Matched the Meetings heading and add icon and styled the filter disclosure. Refined the chat directory divider and current selection. The calendar keeps its seven-day layout and the chat directory shows authorized project chats. |
| Reports and Ask AI                         | `104:2653`, `225:9992`, `229:5948`                         | Strengthened the data hierarchy in report cards. The product keeps verified charts and its scoped, draft-capable assistant. Report submission and illustrative analytics require backend evidence.                                   |
| Profile, Settings and personal resources   | `214:8454`, `214:8536`, `214:8573`, `214:8743`             | Restored circular backgrounds behind profile metric icons. Personal resources keep the shared task and file components. Editing is limited to supported fields.                                                                      |
| Notifications and Global Search            | `209:6425`, `225:10323`                                    | Reference overlays were reviewed against the product's search history and notification list. Existing read actions, empty states and keyboard support remain in use.                                                                 |
| User Management, recovery and route errors | Shared design system                                       | These routes use the product's shared cards, controls and typography. A dedicated matching Figma frame was not verified.                                                                                                             |
