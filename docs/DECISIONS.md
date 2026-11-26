# Phase 0 decisions

| Decision                                                               | Basis                                                                                                  | Follow-up                                                                                                    |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Use the attached JSON as the offline contract source                   | The named local path was absent. The sibling export is readable, alongside a YAML export.              | Keep the original outside version control. Compare an authoritative replacement if the backend supplies one. |
| Keep design-dependent decisions open                                   | Figma MCP did not return file contents.                                                                | Verify frames, roles, states, variables and assets before locking routes or UI.                              |
| Record example shapes and conflicts separately from backend guarantees | Seven saved responses cover five request entries; write payloads and prose disagree in several places. | Get sanitized canonical fixtures and a permission matrix before implementing.                                |
| Start with a thin feature-based frontend                               | The proposed P0 slice spans auth, projects and tasks.                                                  | Adopt optional dependencies only when an approved use case warrants them.                                    |
| Preserve the empty workspace and defer app and Git setup               | Phase 0 requested inspection and documentation.                                                        | Confirm the intended Git checkout or initialize it in a later authorized task.                               |
| Leave competition AI eligibility open                                  | No applicable official rules were located.                                                             | Record the organizer's policy and submission disclosure when available.                                      |

## Phase 1 decisions

- The editable Figma duplicate is the active source. MCP verified the three requested pages. Named paint and text styles supply the first CSS primitives.
- React Router, TanStack Query, Axios, React Hook Form and Zod form the requested foundation. Feature and asset directories begin with their first approved consumer.
- The formerly empty workspace is a standalone local Git repository on main. The foundation remains uncommitted and local.
- The design-to-API links are candidate bindings. Feature code waits for approved schemas, permission rules and scope.

## Phase 3A decisions

- The only parsed login and registration response field is the collection script's data.token. auth/me must return a successful object response before the frontend opens the protected route. Permissions remain backend decisions.
- Sign-up reveals password confirmation when a password is entered because the API requires it but the Figma frame does not show it. Remember Me starts unchecked as a privacy choice. Registration Remember Me changes frontend storage only.
- OAuth and recovery controls disclose their pending status locally. They do not initiate provider, password, or OTP requests.
- Rubik applies to Navbar and auth wordmarks per the Figma context. Inter continues for the forms and shared components. Existing higher-contrast field and badge colors are retained.

## Phase 4A decisions

- Keep the verified top-navbar composition on desktop and provide a keyboard-operable sidebar drawer on phones.
- Route the dashboard through the existing auth guard. Keep the view-model specimen in a guarded development entry point and require a sanitized wire response before publishing populated live charts or metrics.
- Keep local navigation search usable. Link to explicit protected pending states for modules outside Phase 4A. Keep notification, download and AI actions transparent until their data contracts are confirmed.

## Phase 4A.1

Render verified dashboard counter values and empty collections, withhold unknown live point and item fields, and keep Google pending until a browser-safe contract exists. Tests use local synthetic payloads. The recovery form uses generic delivery feedback to avoid disclosing account existence.

## Phase 4B

Gate creation on verified exact documented role strings. Leave all endpoint authorization with the server. Use project-scoped team removals and withhold project file deletion while membership cannot be verified. Keep unknown response fields opaque. Dashboards now plot the user-verified timeline fields. Preserve the English, Arabic and French locale preference for new UI.

## Phase 4C

Use the documented board keys to group cards and send only the status PATCH enum on moves. Expose server refusal and unconfirmed results, restore the optimistic snapshot and reconcile affected reads. Leave authorization and transition enforcement to the server because the export provides no task permission matrix. Avoid pagination links, comments, guest selection and attachment previews until the relevant contracts are confirmed.

## Phase 4D

| Frontend action                                                 | Administrator                      | Project Manager             | Team Member                 |
| --------------------------------------------------------------- | ---------------------------------- | --------------------------- | --------------------------- |
| User directory, creation, edit, activation and confirmed delete | Allowed by documented admin policy | Denied                      | Denied                      |
| Create project                                                  | Allowed                            | Allowed                     | Denied                      |
| Read projects                                                   | Backend documents all projects     | Backend limits by access    | Backend limits by access    |
| Existing project team, task and file actions                    | Server decides per resource        | Server decides per resource | Server decides per resource |

The collection documents team creation for Admin/PM, team update for Admin or the specific Team Lead, team deletion for Admin, and project deletion for Admin or creator. The current project-team actions assign or remove a team from a project. They do not manage the team record itself. No system privilege is inferred from a team role, a role object with an unknown representation, opaque permissions, or a successful read. Existing task and file actions gain no new role claims. Google OAuth stays pending.
