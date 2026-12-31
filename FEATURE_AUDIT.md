# Feature Audit

Status labels: **Fully implemented**, **Partially implemented**, **UI only**, **Mock data**, **Broken**, **Missing**. “Implemented” refers to source-level paths, not successful production operation. Severity reflects user/security/operational impact of identified gaps.

## Feature inventory

| Feature | Status | Evidence and gaps | Priority |
|---|---|---|---|
| App shell, routing, responsive component system | Partially implemented | React Router pages, Tailwind and UI primitives exist; no automated coverage and app source mixes demo and live state | Medium |
| Sign up/login/current user | Partially implemented | Backend bcrypt/JWT endpoints and frontend flows exist. No rate limiting, backend validation, email verification, password reset, refresh/revocation, or secure cookie storage. Local demo credentials also seed to browser storage | Critical |
| Role-based navigation | Partially implemented | Client route guards protect admin pages; seller route accepts any authenticated user. Authorization must be enforced by API and varies by endpoint | High |
| Browse sale/rent/leasing inventory | Partially implemented | Listing route uses API-backed context when reachable and local mocks otherwise. API returns all matching records without pagination; listing page filters approval/type client-side | High |
| Search and filtering | Partially implemented | Search, property type, price, location, amenities, bedrooms/BHK, furnishing and construction status are client filters over loaded data. No server-side query contract, pagination, sorting, or indexed search | High |
| Property detail | Partially implemented | Details fetch by ID if not in collection; collection enforces visibility but `GET /properties/:id` does not, so pending/rejected listings may be directly disclosed | Critical |
| Map and location picker | Partially implemented | Leaflet map and browser geocoding/reverse-geocoding calls exist; provider availability, privacy, error handling, and production limits are not established | Medium |
| Seller listing submission | Partially implemented | Form validation and image selection exist; form encodes images as base64 and API create is available. API accepts arbitrary workflow/metrics fields and any authenticated role; backend validation missing | High |
| Seller property management | Partially implemented | Dashboard UI reads shared properties/leads; API owner checks exist for property update/delete. Seller route is not seller-role gated and local/API identity mapping can omit listings | High |
| Admin approvals and moderation | Partially implemented | Admin UI calls property update and server allows admins; create/update API does not constrain workflow fields and UI action handlers show success without awaiting failures for approve/reject | High |
| Buyer dashboard | Partially implemented | Favorites and recent viewed counts/cards exist; recent views are local-only and dashboard listing count depends on property sellerInfo fields that API mapping can leave empty | Medium |
| Favorites | Partially implemented | Prisma model/API scoped to token user; client falls back to local storage for any API error, including authorization/server errors | High |
| Comparison | Partially implemented | API and local guest/user state exist; API does not enforce four-item cap and client silently caps only display/list state; API failure fallback can fork state | Medium |
| Reviews and helpful votes | Mock data / UI only | ReviewsContext reads seeded/localStorage data, creates and increments locally. Backend review endpoints exist but are not wired to context; public backend endpoints have no validation/authentication | High |
| Leads/contact seller | Partially implemented | Public API create and seller/admin listing/mutation exist; frontend context falls back to local data on all failures. Lead payload and seller ID are client-controlled; dashboard relies on seller role data | Critical |
| AI chat | Partially implemented | OpenRouter proxy/service and chat UI exist; integration requires server key. Endpoint is public, caller controls model/messages, and no payload/rate/cost controls are present | High |
| AI recommendations | Mock data / Partially implemented | Calls AI using hard-coded preferences (₹10m, 3 bedrooms, apartment), not signed-in user preferences. JSON parse failure returns first three properties with synthetic scores/reasons | Medium |
| Analytics | UI only | Dashboard computes counts from client-loaded properties/leads; “from last month” text is static and no time-series/analytics endpoint exists | Medium |
| Contact form | UI only | Builds a `mailto:` link; no server submission or delivery tracking | Low |
| Careers/about/terms/privacy | UI only | Static content pages, no workflow/backend behavior | Low |
| Image/media management | UI only / Broken for production-scale use | File selection converts content to base64 and passes it to property API; no object storage, size cap, content inspection, or media lifecycle | High |
| Database migrations and seed | Partially implemented | One initial migration and seed script. Seed creates properties sequentially without upsert/cleanup; repeated seed runs can duplicate rows. Mock review IDs reference mock property IDs while database property IDs are generated UUIDs, so review seed foreign-key references do not match seeded property IDs | High |
| Production deployment | Partially implemented | Vercel SPA rewrite exists. No Render service manifest, production env example, CI pipeline, migration release step, or deployment health/readiness check found | High |
| Automated tests | Missing | No test files or test scripts present | High |

## Bugs and concrete behavior gaps

1. **Critical — private property disclosure:** `GET /properties/:id` has no approval/owner/admin visibility filter, unlike `GET /properties`; a caller who knows an ID can read pending/rejected records.
2. **High — privileged property creation fields:** `POST /properties` accepts caller-provided `approvalStatus`, `featured`, `views`, `enquiries`, and `listingPackage`; an ordinary signed-in user can create an already-approved/featured listing or inflate counters.
3. **High — property update mass assignment:** `PATCH /properties/:id` passes the entire body to Prisma after only owner/admin authorization. Owners can edit moderation and commercial fields; admins can mutate arbitrary scalar/JSON fields. Use explicit field allowlists and dedicated moderation actions.
4. **High — approval UI false success:** `AdminDashboard` invokes `approveProperty`/`rejectProperty` without awaiting or catching the promise, then immediately displays success/info toast. API rejection can leave state unchanged while reporting success.
5. **High — local fallback masks failures:** `LeadsContext`, `FavoritesContext`, and `ComparisonContext` fall back locally after any API error. Authenticated actions can appear to succeed while being absent from production database; local state is not synchronized to API.
6. **High — local seeded data and credentials:** first-run browser storage receives fixed admin/seller credentials and property/review fixtures. This can be mistaken for production-backed behavior and passwords are plaintext in local storage.
7. **High — review records mismatch:** Prisma seed creates properties with generated IDs, then attempts review creation with mock review property IDs such as `"1"`, likely causing FK failure. Seed is also non-idempotent.
8. **Medium — search price range parser:** `usePropertyFilters` destructures values from a mapper that returns either a number or `[number, Infinity]`; later it indexes `min[0]`/`max[1]`. The range representation is inconsistent and normal ranges can compare against `undefined`, breaking price filter results.
9. **Medium — property detail direct-fetch mapping:** detail fallback does only partial JSON mapping and supplies fallback coordinates. It does not apply the collection's approval visibility logic.
10. **Medium — seller dashboard identity assumptions:** dashboard filters by `sellerInfo.id/email`, but persisted ownership is `sellerId`; if JSON sellerInfo is absent/inconsistent, a seller's properties/metrics may disappear. Context collection filtering similarly checks sellerInfo instead of the API `sellerId` (although API already includes own listings).
11. **Medium — view/enquiry counter race and write amplification:** each detail route visit calls `incrementViews`, which sends a full property PATCH using a read-modify-write count; concurrent hits lose increments, and property update permissions make guest view increments fail. Inquiry count follows same client update path.
12. **Medium — filter/view UX:** “list” mode changes grid columns but uses the same card; filters are entirely client-side and category routes only show approved records, even where auth collection may include own pending records.
13. **Low — contact form claim:** submit says a message will be sent but only launches user's mail client; user may not have a client configured and app cannot confirm delivery.
14. **Low — documentation drift:** README repeats setup commands and duplicates seed/dev instructions; `PROJECT_WORKFLOW.md` describes localStorage/demo workflow as though it were the complete app flow.

## Duplicate or weakly separated code

- `src/lib/localDb.ts` duplicates database entities and CRUD workflows locally while parallel API endpoints exist.
- API context mapping and filtering are repeated between backend and frontend; property visibility is inconsistently enforced.
- `src/lib/security.ts` contains validation, sanitization, UUID, HTML escaping, and an in-memory rate limiter, but audited backend routes do not use it. Client-side rate limiting is not a server protection.
- Backend uses repeated try/catch/console.error/status-500 blocks rather than shared error handling.

