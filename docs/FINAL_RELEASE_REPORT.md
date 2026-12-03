# CollabSpace final release candidate

## 1. Executive summary

**NO-GO for public release.** The frontend candidate fixes verified navigation and report access issues. Production authorization, publication permissions, and the recurring startup report still require evidence.

The review used the original Postman export (86 request entries), the supplied sanitized QA responses, the app and its documentation, and rendered frames from the original Figma file. **PASS** means verified within the stated scope. **FAIL** means a confirmed defect. **BLOCKED** means an external dependency. **NOT TESTED** means the available evidence does not verify the result.

## 2. Implemented fixes

- **PASS** Removed the redundant Dashboard User Management link. The Administrator navigation and route guard remain in place.
- **PASS** Reports keeps personal productivity visible to signed-in users and runs aggregate queries only for the role confirmed by the supplied QA capture. Hidden aggregate cards do not issue requests. Removed the unsupported detailed report submission control.
- **PASS** Applied the app link color to default links and constrained long Navbar identity labels.
- **PASS** Added a Vercel Vite build, SPA rewrite and security headers. Ignored local Postman export and workspace directories.
- **PASS** Excluded ignored QA snapshots from Vitest discovery and gave the simulated stalled Dashboard import explicit teardown.

## 3. Endpoints and role permissions

The [endpoint and role matrix](RBAC_MATRIX.md) covers Dashboard, Projects, Teams, Tasks, Files, Meetings, Chat, Notifications, Reports, Ask AI, Profile, Search and Users. Postman’s endpoint descriptions were reviewed as documentation. Backend enforcement is authoritative.

| Operation                                       | Administrator                               | Project Manager                                                | Team Member                              |
| ----------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------- |
| User Management navigation and route            | Allowed by frontend policy                  | Guarded                                                        | Guarded                                  |
| Personal productivity `GET /reports/users`      | Signed-in self                              | Signed-in self, supplied live evidence                         | Signed-in self, fixture verified         |
| Aggregate `GET /reports/{projects,tasks,teams}` | Evidence needed, frontend omits requests    | Supplied live HTTP 200 and populated responses                 | Evidence needed, frontend omits requests |
| Individual `GET /reports/users/:id`             | Documented role, populated response pending | Documented role, resource audit and populated response pending | Guarded                                  |

Team Lead, Tech Lead, Intern and developer labels are team roles. They do not grant a system privilege. Cross-tenant read and write enforcement is **NOT TESTED** in this candidate.

## 4. Figma fidelity

Retrieved 28 rendered frames covering authentication, the Navbar, Dashboard, Projects and tabs, Tasks, Meetings, Chats, Reports, Profile, Ask AI, Notifications, Search, Files and the Design System. The narrow QA screenshot shows personal productivity first. The candidate retains that order and includes aggregate sections for the verified role. The Reports reference includes illustrative metrics and a detailed submission action. The product displays verified response fields and omits the unsupported action.

Open `.local/release-candidate/comparison.html` for side-by-side Dashboard and Reports captures. Compared with Figma, the Dashboard retains bounded card bodies and the embedded assistant. The aggregate Reports grid starts lower because the personal section precedes it. The supplied Figma renders and browser viewport captures are evidence of those differences. The baseline and candidate captures use isolated synthetic transport. Full prototype, interaction-by-interaction and pixel-level sign-off is **NOT TESTED**.

## 5. Functional verification

**PASS** ESLint, strict typecheck, Prettier and the production build passed. The full suite passed 171 tests across 24 files with Vitest forks and four workers. The focused regression run passed 61 tests. The regression cases exercise aggregate request gating, populated endpoint adapters, zero values, personal productivity and per-report failure isolation. The supplied live capture verifies the four report reads for one Project Manager. No new backend requests were issued during release verification.

## 6. Responsive verification

**PASS** The local production browser harness passed 483 fixture-backed route cases. It recorded no page-level horizontal overflow, app console errors or unexpected API calls. It checked 1920, 1440, 1024, 768, 390 and 320 CSS pixels in EN, FR and AR, plus a 720 CSS pixel viewport with 2× raster scaling for equivalent reflow. It opened Search and Notifications at 1440 and 390 and captured RTL screenshots. Native browser zoom, physical devices and component-level clipping across every overlay are **NOT TESTED**.

## 7. Localization

English, Arabic and French remain supported. The candidate does not add untranslated product copy. The browser matrix paired Administrator with EN, Project Manager with FR and Team Member with AR. User Management used an Administrator fixture across locales. Exhaustive copy, all role and locale permutations, assistive technology and keyboard interaction coverage across every route are **NOT TESTED**.

## 8. Security and accessibility

- **PASS** npm audit reported zero known advisories at review time. The tracked-history heuristic found no common private-key or credential patterns and no paths for real environment files or Postman collections. The check is pattern based and can miss secrets.
- **BLOCKED** Git history contains a non-noreply author email. Review its publication consent and history with the repository owner. Also confirm permission to publish the source, partner branding, Figma assets and backend details.
- Browser token storage, 401 session invalidation, 403 access handling and cache cleanup use the existing session design. The frontend still depends on safe handling of scripts and backend authorization. The new host configuration mirrors the existing CSP. Host verification remains **NOT TESTED**.

## 9. Performance

The candidate production entry is 5.04 kB minified and 2.37 kB gzip. The main shared JavaScript chunk is 231.48 kB minified and 72.65 kB gzip. Lazy route chunks include Dashboard at 41.99 kB minified and 11.41 kB gzip, Tasks at 22.98 kB and 7.69 kB gzip, and Reports at 11.87 kB and 3.58 kB gzip. Self-hosted Inter and Rubik are 352.24 kB and 112.55 kB respectively. No font subsetting was applied because it would require independently verifying script and glyph coverage.

| Local Lighthouse mobile        | Performance | LCP              | CLS           | TBT             |
| ------------------------------ | ----------- | ---------------- | ------------- | --------------- |
| Sign In, baseline to candidate | 64 → 72     | 9.10 s → 6.76 s  | 0.019 → 0.039 | 133 ms → 169 ms |
| Sign Up, baseline to candidate | 61 → 76     | 10.14 s → 5.98 s | 0.019 → 0.039 | 159 ms → 143 ms |

Accessibility scored 100 and best practices scored 96 on both routes in both runs. These are single runs per build and route on a shared local host. The build changes cannot be credited for the timing delta without repeated measurements. The candidate LCP remains slow. Authenticated-route and deployed performance are **NOT TESTED**.

## 10. Backend dependencies

- **BLOCKED** Obtain authorized aggregate Reports captures for Administrator and Team Member. Record the role, scoped resource, HTTP status and sanitized body for each endpoint. For individual productivity, capture allowed and denied PM cases and independently verify the successful response schema.
- **BLOCKED** Obtain a redacted authorized hard-refresh trace for BUG-001. Include timing and statuses for the document, lazy chunks, `auth/me` and Dashboard.
- **BLOCKED** Confirm the exact production Vercel origin in the backend CORS allowlist. The local build does not validate deployed CORS.

## 11. Unresolved defects and severity

| Severity | Item                                              | Status                                              |
| -------- | ------------------------------------------------- | --------------------------------------------------- |
| High     | BUG-001 intermittent startup recurrence           | Open. Trigger and live reproducibility unconfirmed. |
| High     | Ownership and publication permission              | BLOCKED                                             |
| High     | Production role scope and host-to-API access      | BLOCKED                                             |
| Medium   | Complete cross-module visual and screen-reader QA | NOT TESTED                                          |

## 12. GitHub and Vercel readiness

Use Node.js 24 and `npm ci`. Set `VITE_API_BASE_URL` to the approved public API origin. Never use a Vite client variable for a secret. Use `npm run build` then `npm run preview` for local checks. The Vercel configuration declares the Vite preset, build command, `dist` output, SPA route and security headers. Confirm deployed direct route loads, effective headers and authenticated CORS after authorization. See the [README](../README.md) for setup.

## 13. Local commits

- `43ce3d3` fixes verified Reports access and navigation.
- `f5c8aef` prepares Vercel hosting and ignores local exports.
- `92781d1` isolates Vitest discovery and gives the startup mock explicit teardown.
- This report is tracked in a separate release verification commit.

## 14. Release recommendation

**NO-GO for public release.** Resolve the high-severity items first. Official competition AI-use and disclosure rules also remain unresolved. The competition checkpoint on `main` is `b77910d`.
