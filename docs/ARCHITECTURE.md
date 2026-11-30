# Frontend architecture

React, strict TypeScript and Vite. React Router composes lazy workspace routes, and TanStack Query manages server state. CSS Modules handle component styles and `src/styles/tokens.css` centralizes verified primitive design values.

| Directory       | Responsibility                                                                           |
| --------------- | ---------------------------------------------------------------------------------------- |
| `src/app/`      | Router composition, providers, query client and integration smoke test                   |
| `src/pages/`    | Route entry points that compose features                                                 |
| `src/layouts/`  | Route shells                                                                             |
| `src/features/` | Product UI, business rules, query hooks and validated contracts                          |
| `src/shared/`   | Shared infrastructure and reusable primitives. The Axios instance lives in `shared/api`. |
| `src/assets/`   | Locally shipped assets                                                                   |
| `src/styles/`   | Global stylesheet and centralized design variables                                       |

App composes pages and layouts. Pages and layouts consume feature entry points and shared modules. Shared modules stay independent of app, route and feature code. Prefer page or app composition for new workflows. Existing feature integrations use narrow interfaces such as the session context, project picker and pure resource models.

- TypeScript uses `strict: true`, and Vite, Vitest and TypeScript share the `@/` alias. Validate consumed response fields at feature boundaries. Use Zod where runtime data needs validation and React Hook Form for approved forms.
- Copy `.env.example` to `.env.local` to override the public API origin. The Axios instance defaults to the supplied origin when unset. Future feature calls supply `/api/v1` paths and their confirmed auth, payload and download options. Browser-managed multipart boundaries apply.
- Use TanStack Query for server state, local React state for transient state, and URL parameters for route-level filters. Scoped caching and mutation invalidation belong with the feature contracts.
- Confirm auth DTOs and expiry before implementing credential persistence or route guards. Server authorization remains authoritative. Confirm Kanban transitions before optimistic updates.
- Keep a future Reverb adapter in chat until an approved feature shares it. Resolve authorization, reconnect, deduplication and HTTP reconciliation first.
- Confirm responsive, focus, loading, empty, denied and error states before implementing the first product slice. See [Figma inventory](FIGMA_MAP.md).

Use `npm ci` then `npm run dev`. The project scripts cover lint, typecheck, tests, production build and formatting.

## Phase 2 shared UI

- `src/shared/ui/` exposes native controls, presentation primitives and interactive overlays. Controls accept native React input props and preserve refs. Tabs manage their local selection and keyboard focus. The dropdown uses details and native radios. Modal uses the browser dialog lifecycle. Feature containers own network state and actions when those arrive.
- `src/layouts/` includes AuthLayout, WorkspaceLayout and Navbar. The Navbar accepts typed route items and optional action callbacks and profile data. WorkspaceLayout supplies a skip link and content landmark. The production router continues to render the foundation root.
- `src/assets/` contains individual Figma exports and the local Inter variable font with its OFL license. CSS Modules consume centralized variables from `src/styles/tokens.css`.
- For local verification, run `npm run dev` and open `/__ui` or `/__ui?view=auth`. The lazy route is gated by `import.meta.env.DEV`. The preview, static specimen content and preview-only assets are eliminated from the production build.

## Phase 3A session boundary

Thin sign-in and sign-up pages compose a common AuthForm. The feature owns request schemas, runtime parsing, RHF form feedback, session state and route guards. SessionProvider sits under QueryClientProvider. It restores saved sessions through auth/me and clears private queries on session changes. The Axios interceptors attach Bearer auth only to relative versioned API requests using the configured origin and invalidate the current matching token on authenticated 401. A feature-level 403 remains an access decision and does not end unrelated sessions.

Remember Me is opt-in. An unchecked session uses sessionStorage for reloads in the same tab. A checked session uses localStorage across browser restarts. Both are readable by same-origin JavaScript and are vulnerable to XSS. The current API describes Bearer tokens and supplies no verified cookie replacement, refresh path or lifetime contract. Never log tokens or persist credentials. A failed network restore preserves the token for retry without exposing protected routes. The app validates an opaque profile object and makes no client-side role or permission inference.

## Phase 4A shell and dashboard

The existing RequireSession guard wraps AuthenticatedLayout. The layout composes WorkspaceLayout, Navbar and the shared native dialog. The desktop has horizontal navigation; narrow phones use a left navigation drawer, and tablet navigation wraps into a second row. Search filters local destinations, Account delegates sign-out to SessionProvider, and destination routes explain their phase status.

DashboardPage owns query orchestration. DashboardView renders UI states and contains presentation-only filters, cards and charts. The feature's view model is independent of the backend. The guarded /__dashboard route is compiled only with Vite DEV and supplies synthetic presentation data. The production dashboard never consumes those values. No changes were made to authentication, session storage or guard semantics.

## Phase 4A.1 boundaries

SessionProvider carries validated profile data in memory and clears it with the session. Identity does not authorize frontend routes or actions on its own. The shared locale store persists only the language preference and sets the document direction through App. Recovery keeps email and OTP in component state and does not create a session.

## Phase 4B

Protected project routes load lazily. Thin route entry points compose project list, detail, teams and files features. Query hooks use cancellation and contracts at the API boundary. A shared feedback component exposes transport and contract states. Explicit mutation dialogs provide pending, denied, confirmed and unconfirmed results and invalidate affected project, file and dashboard queries. CSS Modules use logical directions and the shared translation dictionary. Validation code is split out of the main entry.

## Pre-4C locale and dashboard boundary

The locale module owns persistence and language updates. The app applies document language and direction. The central dictionary supplies static strings to the shell, shared controls and feature UI. Server-provided names and arbitrary messages stay in their original language. Dashboard decoding isolates field and section failures so the presentation can retain validated data.

## Phase 4C Tasks

The protected Tasks route lazy loads the same task workspace used by the project Tasks tab. The task feature owns schemas, Axios adapters, query keys, forms and board layouts. It reuses the shared modal, resource feedback, controls, translation dictionary and tokens. Drag-and-drop and the status selector share a single mutation, snapshot and restore the current scoped query on failure and invalidate tasks, projects and dashboard when settled. Attachment writes also invalidate files. Native drag is desktop-oriented while the status selector supports keyboard and touch input.

## Shared language switcher

AuthLayout and Navbar both render the shared LanguageSwitcher, which supplies language labels and the current locale to the existing Dropdown. The locale store and application-level document direction remain the source of truth. The language presentation uses the same CSS Module, typography, colors, spacing, chevron and selected indicator in both layouts. The dropdown handles keyboard selection, Escape and outside-pointer dismissal. Sign In, Sign Up and all password recovery steps inherit the switcher through AuthLayout.

## Phase 4D authorization

The authorization feature exposes typed policy checks, a session-backed hook and reusable access and route guards. Only exact documented system-role strings from auth/me enter the policy. A shared check gates the administrator route, shell navigation and dashboard link. The project creation interaction uses the same policy. Existing authenticated workspace reads and membership-scoped writes remain backend decisions. The users feature owns contracts, queries and mutation dialogs. Updating or deleting the current account reuses session restoration and private cache cleanup. Other account writes invalidate user and dependent workspace data. The existing authenticated 401 interceptor ends the matching session, while 403 remains resource-specific.

## Portfolio P3 API and cache boundaries

- `shared/api/laravel-page.ts` defines the verified Laravel list envelope. Files, Chat and Teams require current and last page fields. Projects and Meetings also require per-page and total counts. Each feature owns row schemas and resource scope checks. Request adapters check that the returned page matches the request before caching it.
- File row and page parsing live in `features/files/model.ts`. Profile can reuse the parser without importing file transport. File uploads, previews, downloads and list queries remain in the file adapter.
- Query keys retain the feature prefix and the applicable resource ID, filters and page. An authorized project list snapshot can seed a summary. An invalidated summary refetches when the route mounts even if a list snapshot exists.
- Session changes clear private queries. A task status mutation tracks the exact query instance it updated. Rollback and invalidation only proceed while that instance is still in the cache, so a late result cannot restore cleared task data or invalidate the replacement session's queries.
