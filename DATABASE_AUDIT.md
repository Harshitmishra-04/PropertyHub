# Database Audit

Source reviewed: `server/prisma/schema.prisma`, the sole initial migration, `server/prisma/seed.ts`, and Prisma usage in `server/src/index.ts`. No live database connection or production schema was inspected.

## Schema inventory

| Model | Fields/relations | Existing constraints/indexes |
|---|---|---|
| `User` | UUID ID, unique email, name, free-form role/provider, password hash, timestamps; owns properties/leads/favorites/comparisons/reviews | Primary key; unique email |
| `Property` | UUID ID; title, Float price/area, location/city/locality; beds/baths; image and JSON amenities/images/coordinates/sellerInfo/neighborhood; free-form listing/status/type/package fields; counters and optional details; optional seller relation | Primary key; seller FK, no supporting explicit seller/status/search indexes |
| `Review` | property FK, optional user FK, rating, comment, date, helpful count | Primary key; FKs only; no rating constraint or indexes for property/date |
| `Lead` | property FK, optional seller FK, buyer/seller PII, message/status/notes, timestamps | Primary key; FKs only; no indexes for seller/date/status/property |
| `Favorite` | user/property FKs and created timestamp | Unique `(userId, propertyId)`; supports composite lookup by user prefix |
| `Comparison` | user/property FKs and created timestamp | Unique `(userId, propertyId)`; supports composite lookup by user prefix |

## Findings

### High

- **Missing operational indexes:** `GET /properties` filters by `approvalStatus`, optional `type`, and orders by `createdAt`; seller visibility also uses `sellerId`. Add measured indexes such as `(approvalStatus, createdAt)`, `(type, approvalStatus, createdAt)`, and `sellerId` after checking production query plans. Reviews are queried by property and sorted by date; leads are filtered by seller and sorted by createdAt. Neither has indexes on these access paths.
- **Unbounded inventory queries:** property and lead `findMany` calls have no pagination or limits. This creates growing response size, memory, latency, and API cost. Add cursor/page pagination and stable ordering.
- **No domain constraints/enums:** roles, approval status, property type, construction status, listing package, lead status and seller type are strings. Invalid values can enter from API writes and drift between frontend unions and DB values. Use Prisma enums or validated constrained representations.
- **Float for currency/area:** `Property.price` and `area` use PostgreSQL `DOUBLE PRECISION`. Floating point is unsuitable for exact monetary amounts; use `Decimal`/numeric or integer minor units and define unit/currency semantics.
- **JSON fields hide relational/query guarantees:** amenities, images, coordinates, sellerInfo, and neighborhood are JSON. Some are reasonable snapshots, but seller identity/contact in `sellerInfo` duplicates `sellerId`/User, permits inconsistency, and causes frontend ownership filtering to disagree with database ownership.
- **Seed is not repeatable and review linkage is broken:** property creation generates UUIDs, while mock reviews contain fixed property IDs. Seed does not preserve property IDs, map review references, or use upsert; repeated execution duplicates properties and review seeding can fail on FK.
- **Delete workflow discards business history:** property deletion explicitly deletes reviews and leads plus saved records. This permanently removes customer inquiry history. Define archival/soft delete and retention policy; use FK cascades only when intended.

### Medium

- **FK delete behavior is inconsistent with application intent:** migration uses restrictive foreign keys for property reviews/leads/favorites/comparisons; delete endpoint compensates with a multi-delete transaction. User relations mostly `SET NULL`/`RESTRICT`. Explicitly document desired retention and deletion semantics.
- **Nullable ownership:** `Property.sellerId` and `Lead.sellerId` are nullable although listing/leads workflows imply an owner. Public lead input can create orphaned or misattributed leads.
- **No unique review policy:** users can create unlimited duplicate reviews for a property and guest reviews are permitted by schema/API.
- **No CHECK constraints:** ratings can be outside 1–5, counters negative, or price/area nonpositive if API paths bypass the UI.
- **No index for case-insensitive email lookup normalization:** signup/login use exact string; signup does not lowercase email. The unique constraint permits case variants depending on PostgreSQL collation, causing confusing duplicate identity behavior.
- **Timestamp conventions:** `updatedAt` has no database default in migration and relies on Prisma writes; external SQL writers can omit it. `@updatedAt` manages normal Prisma update behavior.
- **JSON coordinate shape is unchecked:** no DB-level or API-level guarantee for latitude/longitude structure/ranges.

### Low

- `provider` and role are denormalized strings where a constrained value can prevent accidental spelling drift.
- No audit-event/moderation history model exists, so approval, edits, and admin actions are not attributable over time.
- No dedicated image/media table/object key model; large base64 content can be stored inline in JSON/string fields and inflate rows.

## Query patterns observed

- Properties: `findMany({ where, orderBy: createdAt desc })`, no `select`, pagination, or count aggregation.
- Leads: `findMany` by seller (or global admin) ordered by `createdAt desc`, no pagination.
- Admin user listing: full user listing excluding hashes, no pagination.
- Reviews: `findMany` by property ordered by date desc, no pagination.
- Favorite/comparison lookups use compound unique keys and are comparatively well-indexed.
- Property views/enquiries use full entity fetch/update from the browser rather than atomic database increments.

