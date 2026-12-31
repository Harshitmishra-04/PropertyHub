# Improvement Roadmap

Rankings reflect the source audit. Work is ordered by dependency and risk reduction; completing the current high-risk gaps comes before broad feature expansion. No implementation was performed in this audit.

## Critical

1. **Close property visibility bypass.** Apply a shared server-side visibility policy to list and detail endpoints; prove anonymous users cannot fetch pending/rejected listings while owners/admins can see the intended records.
2. **Secure deployment secrets.** Remove default JWT signing fallback and require validated production configuration at startup. Rotate any deployed secret if its actual configuration is weak or absent.
3. **Harden lead intake and access.** Resolve seller from property ownership, validate payloads, limit abuse, and restrict lead list/mutation to admin or owning seller. Remove any user-role global lead visibility.

## High

4. **Define backend request/response contracts.** Add runtime schemas and normalization for signup/login, properties, leads, reviews, favorites, comparisons, and AI. Enforce role/status enums and payload limits. Return consistent 400/401/403/404/409/429 errors.
5. **Eliminate mass assignment and privilege escalation.** Whitelist property create/update fields; server owns `sellerId`, `approvalStatus`, `featured`, `views`, `enquiries`, and package state. Separate moderation/admin operations and await UI results before success notifications.
6. **Unify persistence.** Remove silent API-to-local writes for authenticated operations. Decide whether local storage is guest-only cache/demo mode; make offline mode explicit and prevent local data from being represented as server success. Wire reviews to the database or label/remove the non-persistent workflow.
7. **Stabilize auth lifecycle.** Add server-side normalization, password policy, throttling, credential lifecycle (verification/reset), token expiry/rotation/revocation strategy, and safer browser token handling. Isolate demo credentials from production builds.
8. **Constrain and protect AI usage.** Validate message roles/count/size, enforce model allowlist and timeout, add rate/cost limits and appropriate auth/abuse controls, and avoid sending unnecessary property/user data. Replace hard-coded recommendations with a defined preference source and do not invent fallback AI explanations.
9. **Move media to managed storage.** Add upload validation and object storage; persist URLs/object keys instead of base64 blobs. Enforce MIME, size, dimensions, access and deletion policies.
10. **Make seed/migrations production-safe.** Use stable fixture IDs or resolve generated IDs before review inserts, use upserts/transactions, and separate demo seeding from production deployment. Establish a reviewed migration/release step.
11. **Add automated tests.** Cover auth/role matrix, property visibility and ownership, mass assignment, lead scoping, review validation, search filters, persistence errors and migration/seed behavior. Add API integration tests against disposable PostgreSQL and frontend workflow tests.
12. **Add deployment and observability controls.** Document/automate Render build/start and migration sequence, require environment variables, add DB readiness health check, request IDs, structured redacted logs, security headers, and production CORS allowlist.

## Medium

13. **Move filtering/pagination to API.** Add validated filters (type, city/locality, property type, price range, beds, amenities, status), stable sort, cursor/page pagination, and count metadata. Keep UI filters synchronized with URL for shareable searches.
14. **Improve schema/query design.** Use numeric/decimal currency storage, enums/check constraints, indexes aligned to measured filters/sorts, explicit seller relations, and defined deletion/retention strategy. Use atomic increments or event-based counters.
15. **Build real analytics.** Add aggregate/time-window endpoints and accurately labeled time series; do not display static “from last month” text as measured data. Scope seller metrics to owner.
16. **Resolve ownership data duplication.** Treat `sellerId`/User as authoritative and remove identity-based frontend filtering on embedded `sellerInfo`; decide whether seller contact snapshot is intentional and update it consistently.
17. **Refactor backend structure.** Split route modules, controllers, domain services, auth/role middleware, validation, and centralized error handling. Introduce typed request user context and avoid `any` in security-sensitive paths.
18. **Review feature semantics.** Add server-side comparison cap; define review author/one-per-property/helpful vote behavior; decide whether recently viewed should be account-synced or intentionally browser-local; make seller-only route role-aware.
19. **Improve frontend data lifecycle.** Add loading/error/empty states consistently, request cancellation, cache invalidation, and optimistic updates only with rollback. Avoid refetching all properties after every local storage write.
20. **Correct filters and map dependency handling.** Fix price-range parsing and add tests for range boundaries; document external geocoding/tiles dependency and limits.

## Low

21. **Repair documentation.** Replace repeated README setup fragments with one frontend/backend flow, distinguish demo and production persistence, and describe actual deployment variables without secrets.
22. **Improve static pages and contact behavior.** Either integrate contact form delivery with visible failure state or clearly expose mailto behavior; verify placeholder business/contact claims before public deployment.
23. **Accessibility and presentation review.** Audit form labels, error announcements, map keyboard support, responsive behavior, and meaningful list/map toggle labels.

## Recommended implementation order

1. Close direct property disclosure, default JWT secret, and lead authorization/attribution issues.
2. Define and enforce backend validation, field allowlists, role/status policies, body limits, and error handling.
3. Remove silent authenticated local fallbacks and set one source of truth for each feature; wire reviews consistently.
4. Stabilize auth lifecycle, AI abuse controls, and media storage.
5. Make migrations/seeding/deployment deterministic and production-ready.
6. Add API and UI tests for security and core workflows before expanding behavior.
7. Add paginated server-side search, query/index improvements, and accurate analytics.
8. Refactor modules and polish docs, UX, accessibility, and lower-priority content.

