# Testing

## Test layers

- Frontend `npm test`: Node tests for the filter and guest collection helpers.
- Backend `npm test`: TypeScript build, isolated mocked-Prisma HTTP endpoint regression tests, error middleware tests, and security/schema tests.
- Backend PostgreSQL integration test: `server/tests/postgres.integration.test.cjs` uses a real Prisma client and database constraints. It is skipped unless `TEST_DATABASE_URL` is explicitly supplied.

The mocked endpoint tests do not establish PostgreSQL behavior. CI runs the real integration test against its disposable PostgreSQL 16 service after applying migrations. Mocked endpoint coverage includes seller/admin dashboard counts, analytics aggregates, role guards, collection ID visibility, filtered results, and pagination; PostgreSQL-backed checks remain separate.

## Safe local PostgreSQL integration run

Create a disposable database whose name contains `test` (the checked-in example ends in `propertyhub_test`). Do not reuse the application's configured `DATABASE_URL` or any production/staging credentials. Set `TEST_DATABASE_URL` to that disposable database, then from `server/` run:

```sh
npm ci
npm run prisma:deploy
npm test
```

The integration test refuses URLs that do not contain a test database name. It only removes records created by its run, identified by generated fixture IDs and emails. Use a fresh disposable database when in doubt. `DATABASE_URL` is not used by the test client.

## CI

`.github/workflows/ci.yml` runs on pull requests and pushes to `main`. It installs both packages with lockfiles, validates Prisma, migrates the temporary PostgreSQL service, builds and tests the backend, type-checks/tests/builds the frontend, and runs lint. No deployment secrets or deployment step are configured.

## Current local constraints

The development machine used for this change had neither an accessible PostgreSQL service nor a working Docker daemon. Therefore the actual PostgreSQL-backed suite could not be executed locally; local backend test output records it as skipped. This run also had no GitHub CLI or connected workflow-trigger capability, and changes are still uncommitted on `main`, so no actual Actions run was triggered or verified. Its result remains pending until the workflow is run in GitHub.
