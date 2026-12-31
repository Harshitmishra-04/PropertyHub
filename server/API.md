# PropertyHub API reference

Base URLs are deployment-specific. JSON request bodies are limited to 12 MB. Protected endpoints use `Authorization: Bearer <JWT>`; tokens last seven days.

| Method and endpoint | Access | Request | Success |
|---|---|---|---|
| `GET /health` | Public | — | `{ status: "ok" }` |
| `GET /health/live` | Public | — | `{ status: "ok" }`; process liveness only |
| `GET /health/ready` | Public | — | `{ status: "ready" }`; database connectivity, or `503 { status: "not_ready" }` |
| `POST /auth/signup` | Public | `{ name, email, password }`; name 2–100 chars, valid email, password 8–200 chars | `200 { token, user: { id, email, name, role } }` |
| `POST /auth/login` | Public | `{ email, password }` | `200 { token, user }` |
| `GET /auth/me` | Authenticated | — | `{ id, email, name, role }` |
| `GET /admin/users` | Admin | — | Users ordered newest first: id, email, name, role, provider, createdAt |
| `GET /admin/dashboard?page=1&pendingPage=1&limit=10` | Admin | Optional `approvalStatus=pending|approved|rejected` filters the general property page | All-record counts by approval status, a paginated general listings page, and an independently paginated pending moderation page |
| `GET /admin/analytics` | Admin | — | Server aggregates for total/status counts, views, enquiries, leads, property types, top cities, and average prices by listing type |
| `GET /seller/dashboard?page=1&limit=10` | Seller or user | Paginated own listings | All-record listing counts by status, aggregate views/enquiries, lead counts by status, and a paginated own listings page |
| `GET /properties` | Public; optional JWT | See search query parameters below; optional comma-separated `ids` (up to 100 UUIDs) fetches only matching visible properties | `{ data: Property[], pagination: { page, limit, total, totalPages, hasNextPage, hasPreviousPage } }`; guests see approved, users also see own, admins see all |
| `POST /properties` | Authenticated | Property listing fields; seller identity and moderation/system fields are server controlled | `201` created property |
| `GET /properties/:id` | Public; optional JWT | UUID path id | `200` property; unavailable/private properties return 404 |
| `PATCH /properties/:id` | Owner or admin | Allowlisted property update fields | `200` updated property |
| `DELETE /properties/:id` | Owner or admin | UUID path id | `204` |
| `PATCH /admin/properties/:id/moderation` | Admin | `{ approvalStatus: "approved"\|"rejected" }`; pending listings only | `200` updated property |
| `POST /properties/:id/view` | Public | UUID path id | `{ recorded: true }`; 60 events per IP/property per 10 minutes |
| `POST /leads` | Public | `{ propertyId, buyerName, buyerEmail, buyerPhone, message? }` | `201` lead with `propertyTitle`; increments enquiry counter atomically |
| `GET /leads` | Seller or admin | — | Seller-scoped or all lead rows with `propertyTitle` |
| `PATCH /leads/:id` | Lead seller or admin | Optional `status`, `notes` | Updated lead with `propertyTitle` |
| `DELETE /leads/:id` | Lead seller or admin | UUID path id | `204` |
| `GET /properties/:id/reviews` | Public; optional JWT | UUID property id | Review array with `userName`, `hasVotedHelpful` |
| `POST /properties/:id/reviews` | Authenticated | `{ rating: 1..5, comment: 3..1000 chars }` | `201` review; one review per user/property |
| `POST /reviews/:id/helpful` | Authenticated | UUID review id | Updated review; one helpful vote per user/review |
| `GET /recently-viewed` | Authenticated | — | Up to 10 `{ propertyId }` rows, newest first |
| `POST /recently-viewed` | Authenticated | `{ propertyId }` | `201` persisted recently-viewed row; retains newest 10 |
| `GET /favorites` | Authenticated | — | Current user's favorite rows |
| `POST /favorites` | Authenticated | `{ propertyId }` | `201` favorite row (idempotent upsert) |
| `DELETE /favorites/:propertyId` | Authenticated | UUID property id | `204` |
| `GET /comparisons` | Authenticated | — | Current user's comparison rows |
| `POST /comparisons` | Authenticated | `{ propertyId }` | `201` comparison row (idempotent upsert) |
| `DELETE /comparisons/:propertyId` | Authenticated | UUID property id | `204` |
| `DELETE /comparisons` | Authenticated | — | `204`, clears current user's list |
| `POST /ai/chat` | Public | `{ messages: [{ role, content }], model? }` | `{ content }`; accepted roles system/user/assistant |

## Error responses

Validation errors return `400`; missing/invalid authentication returns `401`; role or ownership failures return `403`; missing or hidden resources return `404`; duplicate review/vote conflicts return `409`; oversized JSON returns `413`; rate limits return `429`. AI configuration/provider failures can return `503`, `402`, or `502`. Unexpected failures return a generic `500`.

The server applies 10 auth attempts per IP per 15 minutes, five leads per IP per 15 minutes, 20 AI calls per IP per minute, and 60 view events per IP/property per 10 minutes. These limits use bounded process-local memory, reset on restart, and apply independently on each backend instance. A shared limiter requires shared infrastructure and is not configured.

Every response includes an `x-request-id`. Valid caller-provided IDs are preserved; invalid or missing IDs are replaced. JSON logs include request ID, method, route template, status, duration, and unexpected error name/code. They omit request bodies, query strings, headers, IP addresses, and exception messages.

## Property search query parameters

`GET /properties` defaults to `page=1`, `limit=20`; `limit` is capped at 100. Filters can be combined: `type`, `q` (title/location/city/locality substring), `propertyType`, comma-separated `propertyTypes`, `city`, `locality`, `minPrice`, `maxPrice`, `minBedrooms`, `maxBedrooms`, comma-separated `bhk`, `minBathrooms`, `minArea`, `maxArea`, `furnished`, `constructionStatus`, `approvalStatus`, and comma-separated `amenities`. Numeric bounds are inclusive and zero is valid. `approvalStatus` never bypasses visibility rules. Sort is allowlisted: `newest` (default), `oldest`, `priceAsc`, `priceDesc`, `areaAsc`, `areaDesc`. Every sort includes an ID tie-breaker. Listing pages may use `summary=true` to return only fields used by cards and maps; the default response retains the complete property record for existing consumers.
