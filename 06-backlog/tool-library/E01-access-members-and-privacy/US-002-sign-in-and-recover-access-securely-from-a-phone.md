---
id: US-002
title: Sign in and recover access securely from a phone
epic: E01
traces_to: [BR-006, NFR-002, NFR-011]
depends_on: [US-007]
components: [IdentityAccess, ApiService, WebClient, Localisation, PrimaryDatabase, JobRunner, EmailGateway, POST /auth/session, DELETE /auth/session, POST /auth/recovery, GET /me, Account, AuthSession, AuthToken, RateLimitBucket, Job]
creates: [IdentityAccess, JobRunner, EmailGateway, POST /auth/session, DELETE /auth/session, POST /auth/recovery, GET /me, Account, AuthSession, AuthToken, RateLimitBucket, Job]
priority: Must
estimate: XL
status: Draft
---

# US-002: Sign in and recover access securely from a phone

**As a** member, **I want** to sign in and recover access securely from my phone, **so that** only I can use my account.

## Acceptance Criteria
- [ ] Given an active account, when the member signs in with correct credentials on a supported phone browser, then a new secure session starts, the signed-in name is shown where a member name or identifier is available, and sign-out is easy to reach. After sign-out, the old session is rejected and client state is cleared.
- [ ] Given a wrong password, an unknown identifier or an inactive account, when sign-in is attempted, then the response is the same generic message with comparable timing. After 5 failures for an identifier in 15 minutes, further attempts are delayed or answered with 429, without a permanent lock. A higher per-IP limit also applies.
- [ ] Given any identifier, when recovery is requested, then the response is the same whether or not an account exists. For an eligible account with a delivery email, a single-use link valid for 30 minutes is sent, and repeated requests are limited.
- [ ] Given a valid recovery link, when a compliant new password is set, then the new password works and the old one does not. A used or expired link changes nothing and lets the person request a new one.
- [ ] Given a session past its limit (member: 7 days idle or 30 days total; staff: 30 minutes idle or 12 hours total), or a cookie-authenticated write with a missing or wrong CSRF token or a wrong `Origin`, when a request is made, then it is rejected and nothing changes.
- [ ] Given the sign-in and recovery pages in Spanish or Catalan, when they are used with a keyboard, a screen reader or enlarged text, then fields are labelled, errors are readable and not shown by colour alone, and the task can be completed. These pages are tested against WCAG 2.1 AA, with no conformity claim without that testing.

## Technical Notes
- Endpoints under `/api/v1`: `POST` and `DELETE /auth/session`, `POST /auth/recovery` and `GET /me`.
- Sessions are opaque and server-side. The `__Host-session` cookie is `Secure`, `HttpOnly` and `SameSite=Lax`, and rotates after sign-in. `AuthSession` stores only token and CSRF hashes.
- Pre-session POSTs check `Origin` and require JSON.
- `IdentityAccess` holds the deny-by-default policy module. Role and status are loaded on every request, and a resource that is not visible returns 404.
- `RateLimitBucket` keys are HMACs of the identifier or IP address.
- This is the first story that sends email, so it creates `Job` (claimed with `FOR UPDATE SKIP LOCKED`), `JobRunner` and the `EmailGateway` send and lookup adapter. Delivery is at least once, so handlers must be idempotent. Jobs hold references only, and recovery tokens are created at send time.
- An uncertain send is looked up before any retry. The common timeout, backoff and circuit-breaker policy applies. Delivery webhooks belong to E06.
- `Account.member_id` gets its foreign key to `Member` in the US-005 migration.
- Tests use seeded synthetic accounts until invitations (US-001) exist.
- Secrets come from managed, per-environment secret files. Sensitive responses use `Cache-Control: no-store`.

## Tasks
- [ ] Add `Account`, `AuthSession`, `AuthToken` and `RateLimitBucket` migrations and the `IdentityAccess` password service (Argon2id, length and common-password checks, limited concurrency).
- [ ] Add `POST` and `DELETE /auth/session` and `GET /me` in `ApiService`, with cookies, both expiry profiles, generic errors and rate limits.
- [ ] Add the `IdentityAccess` policy module, CSRF and `Origin` checks, security headers in `ApiService`, and the route role-matrix test harness.
- [ ] Add `Job` and the `JobRunner` worker with leases, bounded retries and visible dead jobs.
- [ ] Add the `EmailGateway` adapter with idempotency key, lookup, the resilience policy and a test adapter.
- [ ] Add `POST /auth/recovery` start and completion, with `AuthToken` handling and localised recovery email through `JobRunner` and `EmailGateway`.
- [ ] Build the sign-in, recovery and sign-out views in `WebClient`, with `Localisation` keys and a signed-in identity indicator.
- [ ] Add accessibility, phone browser, enumeration, expiry and log-scrubbing tests for `WebClient` and `IdentityAccess`.

## Open Questions
- This story exceeds 3 days. Suggested split before scheduling: (a) accounts, sessions, sign-in, sign-out, rate limits, CSRF and the policy module; (b) the job queue, worker and email adapter; (c) account recovery. The PRD story map would need new IDs.
- Assumption: as the earliest story that needs them, this one creates `IdentityAccess`, the account and session tables, rate limiting, the job queue and the email adapter. This puts it before US-001 in build order.
- Assumption: completing recovery revokes all existing sessions and other unused recovery links. The design does not say.
- Session limits are design values that still need confirmation for shared phones. `Account` has four roles; assumption: every role except `member` uses the staff limits.
- The per-IP limit, the delay curve and the recovery request limits have no values yet.
- Shared mailboxes can compromise recovery, and members may have no email. Both need an assisted recovery procedure with an identity check, which is not yet defined. Whether shared contact details are acceptable is a Discovery decision.
- Built-in authentication needs Gate A acceptance, and the design calls for an independent review before real data.
- Supported browsers (current and previous major Safari on iOS and Chrome on Android) are to be confirmed at Gate A.
- No email provider is selected. It must support send idempotency or lookup by caller-supplied reference.
