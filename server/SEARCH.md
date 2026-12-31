# Property search and query notes

## Previous behavior

`GET /properties` accepted only `type` and returned the complete visible result set ordered by `createdAt` descending. `PropertiesProvider` fetched that array; `PropertyList` then filtered it in the browser for type, location, property type, price range, BHK, city, amenities, construction status, and furnishing. There was no server pagination or sort parameter.

## Current behavior

The endpoint accepts validated paging and search parameters documented in [API.md](./API.md). It applies visibility and all requested filters in one Prisma `where` clause, counts that same clause, and fetches only the requested page. The supported sort values map to fixed Prisma order clauses and include `id` as a stable tie-breaker. The property listing page sends filters, sort, and page to the API and cancels an outdated request when the query changes.

The listing page requests `summary=true`, which selects the fields required by cards and maps. Other callers retain the complete property record by default. `PropertiesProvider` requests the first 100 records to keep existing home and dashboard contexts bounded; those contexts do not yet expose pagination controls.

## Indexes

Added indexes align with observed query shapes:

- `(approvalStatus, createdAt, id)` supports the common approved listing order.
- `(approvalStatus, type, createdAt, id)` supports sale/rent/leasing lists in newest order.
- `(approvalStatus, propertyType, createdAt, id)` supports property-type filters in newest order.
- `(sellerId, createdAt, id)` supports seller-owned listing order.
- `(approvalStatus, price, id)` and `(approvalStatus, area, id)` support those filtered/sorted result sets.
- `(approvalStatus, bedrooms, id)` supports bedroom filters.

Substring searches use case-insensitive `contains`; ordinary B-tree indexes do not accelerate arbitrary substring scans. No trigram extension/index was added because PostgreSQL extension availability and the write/storage cost have not been verified in the deployed database. City/locality, furnished, construction status, and JSON amenities filters remain correctness-first filters without dedicated indexes.

## Performance evidence and limits

Run `npm run benchmark:search` from `server/` for a repeatable synthetic payload check. On its 1,000-row fixture it returned 20 rows, made two mocked Prisma calls (page plus count), and serialized 1,228,831 bytes for the old full-array fixture versus 9,117 bytes for the new page response. Its elapsed time is explicitly a mock-adapter timing, not PostgreSQL timing. No isolated PostgreSQL test database is configured here, so there are no real query timings, `EXPLAIN ANALYZE` plans, or production before/after measurements.

## Deployment

Deploy the new migration before or alongside the backend release using `npm run prisma:deploy` in the server package. The migration adds indexes only and does not alter property data. The response from `GET /properties` is now a paginated envelope; the in-repository frontend callers have been updated. External API consumers that expected a raw array must adapt to `data` and `pagination`.
