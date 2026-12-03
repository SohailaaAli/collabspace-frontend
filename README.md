# CollabSpace frontend

## Live Demo

[View CollabSpace on Vercel](https://collabspace-eta.vercel.app)


CollabSpace is a collaboration workspace for projects, teams, tasks, files, chat and meetings. The frontend uses React, strict TypeScript, Vite, React Router, TanStack Query, Axios, Zod and CSS Modules. The workspace supports English, Arabic and French, including Arabic RTL.

## Run locally

Use Node.js 24 and npm. Run these commands from the repository root in PowerShell.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Set `VITE_API_BASE_URL` to the approved API origin. Vite embeds this value into the client build, so keep it public. Sign in with an account provisioned by the backend. Roles and resource access are server-authoritative.

## Verify

```powershell
npm run lint
npm run typecheck
npm run format:check
npm test
npm run build
npm run preview -- --host 127.0.0.1
```

Open the preview address shown by Vite. Refresh a deep URL such as `/projects` or `/profile/settings` to check the SPA fallback. Automated tests isolate their adapters and do not need backend credentials.

## Deploy to Netlify

The build publishes `dist/`. The included redirect rule serves the SPA for client routes while keeping static files available. For another static host, configure the equivalent fallback to `index.html`. Ensure the API owner allows the deployed HTTPS origin through CORS.

### Vercel

Use the Vite preset with Node 24. The included `vercel.json` sets the build output, SPA rewrite and security headers. Set `VITE_API_BASE_URL` to the approved HTTPS API origin in both Preview and Production. The variable is bundled into the browser and carries no credentials. The API owner must allow the exact frontend origin, the required methods and the `Authorization` request header in CORS before verifying authenticated routes. [Vercel’s Vite SPA guide](https://vercel.com/docs/frameworks/frontend/vite)

Run the following only after deployment is authorized, using an existing Netlify site. Replace the site ID and set the approved API origin before building.

```powershell
$env:VITE_API_BASE_URL = 'https://collabspace.huma-volve.com'
npm ci
npm run build
npx netlify-cli login
npx netlify-cli deploy --dir=dist --site YOUR_NETLIFY_SITE_ID --prod
```

[Netlify CLI guide](https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/) · [SPA rewrite behavior](https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/)

## Architecture and features

- `src/app` configures guarded lazy routes and providers. `src/layouts` contains the shared authenticated shell.
- `src/features` keeps endpoint decoding, query hooks, mutations and views beside their owning feature. `src/shared` contains the Axios client, design-system controls and translation dictionaries.
- Projects, team rosters, Kanban, Files, project chat and Meetings use documented endpoints. File downloads use authenticated blob requests.
- Profile and Settings use the authenticated identity and documented avatar/profile writes. Global Search combines server-side project and team search with first-page task and file filtering.
- Administrator-only User Management is guarded in the frontend and enforced by the API. Remember Me retains a browser-readable token, which increases exposure if client-side script is compromised. Keep exports and credentials in ignored local storage.

## Known limitations

- Ask AI remains draft-only while `query` versus `prompt` and the answer envelope are unresolved. Personal Reports are available to signed-in users. The Project Manager aggregate reports use the supplied response captures. Administrator and Team Member aggregate authorization, plus the individual member report body, still need evidence.
- Populated project team responses and post-mutation readbacks require authorized fixtures. Some profile and notification collections, per-notification actions, password change and Google OAuth remain limited by missing or conflicting backend evidence.
- Live role-specific behavior, deployment-origin CORS and competition AI-use/disclosure rules require release-owner confirmation.

[Architecture](docs/ARCHITECTURE.md) · [API evidence](docs/API_MAP.md) · [Figma audit](docs/FIGMA_MAP.md)
