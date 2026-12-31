# Deployment guide

This repository contains CI verification but no provider deployment workflow or Render service manifest. Configure the existing Vercel and Render services directly; CI never deploys on pull requests.

## Render backend

Set the service root directory to `server`, use Node 20, build with `npm ci && npm run build`, and start with `npm start`. The start script runs `npm run prisma:deploy` before starting the compiled server. The server connects to PostgreSQL before opening its HTTP listener, so an unavailable database prevents it from accepting traffic.

Set these Render environment variables:

- `NODE_ENV=production`
- `DATABASE_URL` to the Render PostgreSQL connection string (keep it private)
- `JWT_SECRET` to a unique high-entropy value meeting the backend validation rules
- `CLIENT_ORIGIN=https://property-hub-kappa.vercel.app` (add only exact HTTPS origins that should be allowed)
- `OPENROUTER_API_KEY` only if the AI endpoint is enabled
- `MAX_AI_OUTPUT_TOKENS` optionally, between 128 and 4096

Configure Render's health check path as `/health/ready`. `/health/live` only confirms that the process responds; `/health/ready` runs a lightweight `SELECT 1` and returns 503 when the database cannot be reached. Do not place backend secrets in Vercel variables.

## Vercel frontend

Set `VITE_API_URL` to the exact public HTTPS origin of the deployed Render API and `VITE_DEMO_MODE=false`, then rebuild/redeploy the frontend. The repository does not contain the Render service's actual public URL, so it must be copied from the existing Render service configuration. Production Vite builds reject a missing/non-HTTPS API origin and reject demo mode.

Verify the deployed browser origin exactly matches one entry in backend `CLIENT_ORIGIN`; CORS does not accept arbitrary subdomains. Test signup/login, approved and private property visibility, search, lead submission, and admin moderation with designated non-production accounts/data.

## Database migration and recovery

Prisma migrations are applied in timestamp order by `prisma migrate deploy`. Keep migration files committed and review generated SQL before release. The Phase 4 migrations add unique constraints/tables and B-tree listing indexes. PostgreSQL may lock tables while building indexes; assess table size and expected deployment window before applying to a large live table. For larger datasets, replace the index migration with an operationally reviewed concurrent-index approach before deployment; `CREATE INDEX CONCURRENTLY` cannot run in a transaction and needs separate deployment handling.

The application start command applies migrations before the server listens. This is suitable for the current additive schema changes, but running multiple Render instances can cause each start command to contend on migration locking. For a multi-instance rollout, use a single release/pre-deploy migration step supported by the service plan, then roll application instances.

Never use `prisma db push` in production. Do not run production migration commands from a developer workstation. Take/confirm a provider backup or point-in-time recovery capability before a schema release. For recovery, stop or roll back application code first when needed, restore the database from the provider backup/PITR for destructive data loss, and coordinate schema rollback as a forward migration. Avoid manually dropping new indexes/constraints while application code depends on them. The repository does not automate backup creation or destructive rollback.

## Release checklist

1. Merge only after CI passes, including PostgreSQL integration tests.
2. Review migration SQL and ensure the Render database backup/recovery point is available.
3. Deploy the backend; confirm startup/migration completion and `/health/ready` is 200.
4. Deploy the frontend with the exact Render API origin; confirm browser requests pass CORS.
5. Smoke-test authentication, search/filter/pagination, lead creation, admin moderation, and seller/admin dashboard aggregates beyond the first page.
6. Review Render structured logs using returned `x-request-id` values. Do not share logs containing user details from other app layers.

No production deployment or production database operation was performed as part of this code change.
