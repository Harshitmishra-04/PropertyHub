# Current Architecture Audit

Scope: static inspection of repository source and configuration on 2026-12-31. No application code was changed. Runtime behavior, deployed environment settings, production database state, and provider credentials were not available for verification.

## Overview

The repository is a Vite single-page React application with a separate Express/Prisma API under `server/`. The source is organized into `src/pages`, `src/components` (including a large generated-style `ui` directory and map components), `src/contexts`, `src/hooks`, `src/lib`, `src/services`, and `src/data`. The backend currently consists of one `server/src/index.ts` file; there are no route/controller/service/middleware modules.

| Layer | Observed implementation | Audit status |
|---|---|---|
| Browser app | React 18, TypeScript, Vite, React Router, Tailwind, Radix/shadcn-style components | Implemented client shell; feature reliability varies |
| Frontend state | Context providers for auth, properties, leads, favorites, recent views, comparisons, reviews | Split between API-backed and `localStorage`; no coherent persistence boundary |
| API client | `src/lib/api.ts`, fetch helpers with optional bearer token in localStorage | Thin shared wrapper; no timeout, cancellation, runtime response validation, or centralized refresh/error policy |
| Backend | Express 4, all endpoints in `server/src/index.ts`, Prisma Client | Monolithic API; inline authorization and persistence; no centralized validation/error layer |
| Database | PostgreSQL via Prisma; User, Property, Review, Lead, Favorite, Comparison | Relational core exists, but many constrained values are free-form strings and several relations are weakly modeled |
| AI | Frontend calls `/ai/chat`; backend proxies OpenRouter | Real provider integration is present when configured; public endpoint is not authenticated or rate limited |
| Deployment | Root `vercel.json` SPA rewrite; Vite config; no Render manifest or backend deployment config found | Frontend fallback exists; backend build/start configuration is represented only by npm scripts |

## Frontend structure and route map

- Entry: `src/main.tsx` initializes local demo data (`ensureSeeded()`), Leaflet setup, QueryClient, theme/router, error boundary, and nested contexts.
- Routes in `src/App.tsx`: `/`, `/login`, `/buy`, `/rent`, `/leasing`, `/property/:id`, `/sell`, `/about`, `/contact`, `/careers`, `/terms`, `/privacy`, `/compare`, `/dashboard`, `/admin`, `/analytics`, `/seller-dashboard`, and wildcard not-found.
- `/dashboard`, `/admin`, `/analytics`, and `/seller-dashboard` have client-side route guards. Only `/admin` and `/analytics` require admin in the UI. `/seller-dashboard` accepts any signed-in role.
- Pages cover home/search, listings/details, listing submission, dashboards, comparison, static content, contact, and login. Reusable components include property cards, filters, search, map, reviews, chat/recommendations, navigation, and UI primitives.
- `@tanstack/react-query` is installed and its provider is created, but the audited feature data flows use custom contexts and direct fetch; no query hooks were found in those paths.

## Data flow and persistence

- On startup, `src/main.tsx` calls `ensureSeeded()` from `src/lib/localDb.ts`. First-time browser storage receives hard-coded demo properties, reviews, a local admin (`admin@local` / `admin123`) and seller (`seller@local` / `seller123`), plus empty leads. Passwords and all local entities are stored in browser localStorage.
- Auth context uses backend `/auth/login`, `/auth/signup`, and `/auth/me`, storing a bearer JWT in `localStorage` under `ph:token`. Its fallback/demo local auth helpers are not used by `AuthContext` login/signup.
- Properties and leads try API then use local storage fallback in several contexts. Reviews and recently viewed are local-only. Favorites/comparisons try API for signed-in users but fall back locally on any API error. Guest comparisons use a separate `comparisonList` key.
- Property listing filters run in the browser after fetching the entire result set. The API list endpoint supports only the `type` query parameter and has no paging.
- The home, details, admin, seller, and analytics UI consume the same properties context; admin figures are based on what that endpoint returns, not a dedicated reporting API.

## Backend route inventory

| Route | Observed behavior |
|---|---|
| `GET /health` | Static health response; does not check database/provider readiness |
| `POST /auth/signup`, `POST /auth/login`, `GET /auth/me` | Password signup/login, bcrypt hash, 7-day JWT, current-user lookup |
| `GET /admin/users` | Admin-only user list excluding password hashes |
| `POST /ai/chat` | Public OpenRouter proxy; accepts caller-provided messages and model |
| `GET /properties`, `GET /properties/:id` | List visibility filtering on collection endpoint; single-item endpoint returns any found property without visibility check |
| `POST /properties`, `PATCH /properties/:id`, `DELETE /properties/:id` | Authenticated create; owner/admin update/delete; update accepts the whole request body; create accepts caller-controlled workflow/metrics fields |
| `POST /leads`, `GET /leads`, `PATCH /leads/:id`, `DELETE /leads/:id` | Public lead creation; authenticated listing/mutation; seller list scoped, admin list global |
| `GET/POST /properties/:id/reviews`, `POST /reviews/:id/helpful` | Public read/create/helpful increment; no author authentication or validation |
| `GET/POST /favorites`, `DELETE /favorites/:propertyId` | Authenticated and scoped to token user |
| `GET/POST /comparisons`, `DELETE /comparisons/:propertyId` | Authenticated and scoped to token user |

## Tests and quality controls

No test files or test scripts are present in the tracked source inventory. Root scripts include Vite dev/build/lint/preview; server scripts include dev/build/start and Prisma commands. Static inspection was performed; no builds, lint runs, or live requests were run as part of this audit.

## Architectural concerns

- Local demo persistence and real API persistence are mixed at feature boundaries. API failure can silently fork data into browser storage, making the UI appear successful while production data is unchanged.
- A single untyped-at-runtime Express file owns routing, auth, validation, provider integration, and data access. Several handlers use `any` and Prisma errors are reduced to generic 500s.
- Client role checks improve navigation only; they cannot establish server authorization. Server checks are inconsistent across endpoints.
- The property API returns full unbounded lists and the frontend implements all search filtering locally.
- Media upload converts files to base64 strings; there is no object-storage upload service.
- Environment values are read from `VITE_API_URL`, `CLIENT_ORIGIN`, `JWT_SECRET`, `DATABASE_URL`, and `OPENROUTER_API_KEY` in code/docs. The committed root/server `.env` files were not inspected for values. `.gitignore` lists `.env` patterns, but existing tracked status was not verified.

