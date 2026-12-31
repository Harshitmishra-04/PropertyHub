# Security Audit

This is a source-level review, not a penetration test. Findings are prioritized by exploitability and impact. No deployed secrets or production database were inspected.

## Critical

1. **Private listing access control bypass — `server/src/index.ts`, `GET /properties/:id`.** The collection endpoint hides unapproved listings from guests, but the detail route returns a property by ID with no authentication or approval check. Pending/rejected data is exposed if its ID is known. Apply the same visibility policy to every read path and test anonymous/owner/admin cases.
2. **Unauthenticated lead creation with attacker-controlled seller attribution — `POST /leads`.** Anyone can create arbitrary leads, set `sellerId`/`sellerName`, and submit buyer PII without schema validation, CAPTCHA/rate limits, or confirming property ownership. This enables spam and forged CRM entries. Derive seller from the selected property on the server, validate, throttle, and add abuse controls.
3. **Weak/default JWT signing secret — `JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me"`.** If deployment omits the variable, tokens are signed with a known public fallback. Fail startup when missing/weak in production; never use a known fallback.

## High

4. **Property workflow escalation — `POST /properties`.** Any authenticated account can set `approvalStatus: "approved"`, `featured`, `listingPackage`, and arbitrary counters. Server should whitelist public listing fields, derive ownership, and force pending/default values.
5. **Mass assignment on property update — `PATCH /properties/:id`.** Owner/admin check is present, but `data` is the raw body. Owners can change approval, featured status, metrics, owner IDs and any Prisma scalar. Apply explicit allowlists; restrict moderation fields to admin-specific endpoint/action.
6. **Review abuse and integrity — review create/helpful endpoints are public.** No authentication, rating bounds, content length, duplicate policy, or vote deduplication. Anyone can fabricate reviews and inflate helpful counts. Validate and establish author/vote policy.
7. **AI proxy cost/abuse — `POST /ai/chat`.** Public endpoint has no authentication, request size/message count limits, model allowlist, timeout, or rate/cost budget. `model` is user-controlled and messages are passed through. Add provider-specific constraints, request validation, throttling, and spend controls.
8. **Password and account input validation absent on server.** Signup checks truthiness only, stores supplied email/name without normalization or length bounds, and accepts short/weak passwords. Frontend checks can be bypassed. Validate server-side and use generic auth errors/appropriate status codes.
9. **Bearer token stored in localStorage.** Any successful XSS can extract a seven-day JWT. Prefer HttpOnly Secure SameSite cookies or short-lived tokens plus rotation; tighten CSP and avoid untrusted HTML. There is no logout/revocation mechanism server-side.
10. **Authenticated write fallbacks conceal authorization and persistence failures.** Leads/favorites/comparisons catch every API error and mutate local storage, making failed 401/403/500 writes look successful; creates split across data stores. Fail closed for authenticated operations and only enable explicit offline mode.
11. **Unbounded JSON body and media payload.** `express.json()` has no explicit size cap; frontend converts selected images to base64. Large requests can exhaust process memory. Enforce body limits, file validation, and external object storage.
12. **Production CORS configuration is permissive by default for local.** `CLIENT_ORIGIN` defaults to localhost, and requests without Origin are explicitly allowed. This is not an auth bypass by itself, but misconfiguration can break deployment expectations and non-browser clients remain unrestricted. Require explicit production origins and clarify that CORS is not authorization.
13. **Lead access role gap.** `GET /leads` returns all leads to any user whose role is not exactly `seller` (including ordinary `user` role); PATCH/DELETE likewise allow any authenticated user if `sellerId` matches or role is admin. A normal account can access global leads through GET. Explicitly limit route to admin or seller and query scope accordingly.
14. **Broken access scoping possibility for leads.** Public lead creation trusts payload sellerId; if it names an account, that seller can see/edit/delete the forged record under seller-scoped checks. Resolve seller through property ownership, not request data.

## Medium

15. **No rate limiting on login/signup/lead/review/favorite/provider endpoints.** `src/lib/security.ts` defines a client-side in-memory helper, but server routes do not use it. Client controls are bypassable and reset on reload.
16. **No centralized request validation.** API handlers trust `req.body`, cast to `any`, and rely on Prisma errors; malformed enum-like strings and oversized inputs have inconsistent 500 responses.
17. **Database errors may reveal operational details in logs.** Several handlers log raw provider response text/error objects. Ensure logs redact PII, prompts, provider responses and database details; return correlation IDs.
18. **Single-property and list endpoint policy mismatch.** Beyond disclosure, frontend maps direct-fetch response differently than collection records and may render unapproved records.
19. **No security headers or explicit content security policy.** Express setup has CORS and JSON parser but no helmet/security headers. Vercel config only has SPA rewrite.
20. **No account lockout, email verification, password reset, or credential lifecycle controls.** The API exposes basic signup/login only.
21. **Admin user and analytics data lack pagination.** An authorized admin can request the entire table; scaling and privacy scope are not bounded.
22. **Rate/validation helper is dead code.** `src/lib/security.ts` includes sanitizers and a rate limiter, but code references do not show backend route use. HTML escaping is not a substitute for context-safe output encoding; React already escapes normal text.
23. **Database ID and payload assumptions leak as generic 500s.** Invalid IDs/foreign keys result in internal-error responses rather than 400/404 and can create noisy logs.

## Low

24. **Demo credentials are fixed and predictable.** Browser-seeded credentials are not backend accounts by default, but are visible constants and should be clearly isolated from production builds.
25. **Client trusts API response shape.** Mapping contains JSON parsing paths that can throw and type assertions rather than runtime schemas; malformed responses can break rendering.
26. **No CSRF mitigation if auth changes to cookies.** Current bearer token is not automatically sent cross-site; cookie migration must include SameSite/CSRF design.

## Positive controls observed

- Password hashes use bcrypt with cost factor 10.
- JWT verification checks token signature and loads current user; admin middleware checks database role rather than trusting only token role.
- CORS uses an explicit configured-origin list for browser requests.
- `/admin/users` excludes `passwordHash`.
- Property update/delete enforce owner-or-admin checks; favorites/comparisons derive user ID from authenticated token.

## Immediate security priorities

Close direct-property visibility bypass, remove known JWT fallback, scope lead endpoints, fix seller attribution, and prevent property mass assignment before further production feature work.

