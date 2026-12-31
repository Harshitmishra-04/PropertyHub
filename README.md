# PropertyHub

PropertyHub is an existing real estate marketplace with a React/Vite frontend and an Express, Prisma, and PostgreSQL backend. Backend routes are organized as a modular monolith by feature.

## Local setup

Requirements: Node.js 20, npm, and a disposable PostgreSQL database.

1. Copy `.env.example` to `.env` and set `VITE_API_URL` (usually `http://localhost:4000`).
2. Copy `server/.env.example` to `server/.env`. Set `DATABASE_URL` to your local database and configure a unique strong `JWT_SECRET`.
3. From `server/`, run `npm ci`, `npm run prisma:generate`, `npm run prisma:deploy`, then `npm run dev`.
4. From the repository root, run `npm ci`, then `npm run dev`.

Use `npm run prisma:migrate` only when creating a development migration. Do not use `prisma db push` to deploy schema changes. The optional seed script is for development databases only.

## Checks

Frontend (root): `npm test`, `npx tsc --noEmit`, `npm run build`, `npm run lint`.

Backend (`server/`): `npm test`, `npx prisma validate`. `npm test` runs mocked endpoint and security tests. The real PostgreSQL suite runs only when `TEST_DATABASE_URL` is explicitly set to an isolated database with `test` in its name; see [TESTING.md](TESTING.md).

GitHub Actions runs both suites with a disposable PostgreSQL service for pull requests and pushes to `main`. It does not deploy.

## Configuration and deployment

See [.env.example](.env.example), [server/.env.example](server/.env.example), [DEPLOYMENT.md](DEPLOYMENT.md), [TESTING.md](TESTING.md), [server/API.md](server/API.md), and [server/ARCHITECTURE.md](server/ARCHITECTURE.md). Production deployments must configure the Render backend URL in Vercel as `VITE_API_URL`; that URL is public client configuration. Keep database credentials, JWT secret, and AI provider key on the backend only.

## Structure

- `src/`: React pages, components, contexts, and client utilities.
- `server/src/modules/`: feature routes, controllers, services, and validation.
- `server/prisma/`: PostgreSQL schema and ordered Prisma migrations.
- `.github/workflows/ci.yml`: build, lint, schema, and test checks.

Seller, admin, and admin analytics dashboards use dedicated server-side aggregate and paginated listing endpoints. Favorites, recent views, and comparisons request only their stored property IDs through the visibility-filtered property API; they do not rely on the shared first 100 listing records.
