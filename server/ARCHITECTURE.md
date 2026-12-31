# Backend architecture transition

## Current runtime layout

`server.ts` owns HTTP startup and graceful shutdown. `app.ts` configures Express and mounts all feature routers. `config/env.ts` validates runtime settings, and `config/database.ts` provides the shared Prisma client. `middleware/` contains authentication, role checks, Zod request parsing, and centralized errors. `utils/` contains async error forwarding, typed application errors, and the in-memory limiter.

Each feature has a route module with wired validation and auth middleware. Auth, users, properties, leads, reviews, favorites, comparisons, recent views, and AI controllers delegate to feature services; controllers have no Prisma queries. Services own business rules and Prisma operations. Feature validation schemas live under `modules/` and are re-exported from `security.ts` for compatibility tests. `API.md` records endpoint contracts.

The dashboard module has role-checked seller and admin aggregate endpoints. Seller listing/lead status and engagement totals use Prisma aggregate/groupBy queries, and seller listing rows are paginated. Admin listing status totals cover all rows while pending moderation and general listing rows are independently paginated. Admin analytics uses server-side groupBy/aggregate queries. Collection screens pass stored property IDs to the visibility-filtered property search API instead of selecting from a shared capped listing context.

No feature-specific handlers remain in the former `index.ts`; that file has been removed. `createApp` accepts an injected Prisma client and secret so endpoint tests can run against an isolated in-memory Prisma-shaped fixture. Real PostgreSQL integration tests use a separate explicit `TEST_DATABASE_URL`. Startup waits for Prisma database connectivity before listening and disconnects on SIGINT/SIGTERM. The package start script applies committed migrations with `prisma migrate deploy` before starting the process.

`/health/live` checks process liveness; `/health/ready` checks database connectivity. Request middleware assigns an `x-request-id` and writes minimal JSON request/error logs. No payloads, query parameters, IP addresses, credentials, or raw exception messages are logged.

Rate limits are process-local and bounded. This is adequate only as a per-instance safeguard; limits multiply across replicas and reset on process restart. A distributed store was not introduced because the repository does not define or provision one. See `DEPLOYMENT.md` for migration and recovery guidance and `TESTING.md` for the test layers and PostgreSQL setup.
