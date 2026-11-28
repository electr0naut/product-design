---
id: US-002
title: Sign in and recover access securely from a phone
epic: E01
traces_to: [BR-006, NFR-002, NFR-011]
depends_on: [US-001]
components: [IdentityAccess, WebClient, EdgeProxy, JobRunner, EmailGateway, Localisation, /api/v1/auth/session, /api/v1/auth/recovery, /api/v1/me, Account, AuthSession, AuthToken, RateLimitBucket, AuditEvent, Job]
priority: Must
estimate: L
status: Draft
---

# US-002: Sign in and recover access securely from a phone

**As a** member, **I want** to sign in and recover access securely from my phone, **so that** only I can use my account.

## Acceptance Criteria
- [ ] Given an active account that needs no second factor, when the member enters the correct identifier and password, then a new server-side session starts in a secure cookie and the app shows who is signed in, with an easy sign-out control.
- [ ] Given a wrong password, an unknown identifier or a removed account, when someone tries to sign in or start recovery, then the response does not reveal whether the account exists: sign-in gives the same generic failure, recovery gives the same 202, and timing is comparable.
- [ ] Given 5 failed sign-ins for one identifier within 15 minutes, when another attempt is made, then it is delayed with a 429 response without permanently locking the account. Recovery requests and the higher per-IP limit are also enforced.
- [ ] Given a recovery link less than 30 minutes old and unused, when the member sets a valid new password, then the password changes and the link cannot be used again. An expired or used link changes nothing and a new one can be requested.
- [ ] Given a signed-in session, when it is signed out, passes its idle or absolute limit, or a cookie-authenticated write has a missing or wrong CSRF token or `Origin`, then the write is refused. After sign-out, client state is cleared.
- [ ] Given a phone using only a keyboard or a screen reader, or with enlarged text, when the member signs in or recovers access, then fields are labelled, errors are readable and do not rely on colour alone, and the flow can be completed.

## Technical Notes
- `POST` and `DELETE /api/v1/auth/session`, `POST /api/v1/auth/recovery` (start or complete) and `GET /api/v1/me`.
- Use opaque `AuthSession` records, not JWTs. The `__Host-session` cookie is `Secure`, `HttpOnly` and `SameSite=Lax`, one hostname per installation. Rotate it after sign-in and store only token hashes.
- Writes need `X-CSRF-Token` and an `Origin` check. Pre-session POSTs check `Origin` and require JSON.
- Starting expiry values (design): staff 30 minutes idle and 12 hours absolute; members 7 days idle and 30 days absolute.
- Load account role and status on every request. `RateLimitBucket` keys are HMACs of the identifier or IP. `EdgeProxy` adds coarse limits.
- Recovery email follows the invitation rules from US-001: token created at send time, hash only, URL fragment, no tracking, and retries revoke the earlier token.
- Sensitive responses use `Cache-Control: no-store`. Logs hold no passwords, tokens or contact data. Require TLS 1.2+ (1.3 preferred) and HSTS.
- Design and test to WCAG 2.1 AA without claiming conformity. Spanish and Catalan strings go in message files.

## Tasks
- [ ] Add `AuthSession` and `RateLimitBucket` migrations and implement session creation, rotation, revocation and role-based expiry.
- [ ] Implement `/api/v1/auth/session` and `/api/v1/me` with cookie, CSRF and `Origin` protection.
- [ ] Implement per-identifier and per-IP limits in `IdentityAccess` and coarse limits in `EdgeProxy`.
- [ ] Implement both steps of `/api/v1/auth/recovery`, with the email `Job` and localised `EmailGateway` message.
- [ ] Build mobile-first sign-in, recovery, signed-in identity and sign-out views in `WebClient`.
- [ ] Add security tests (enumeration, limits, expiry, CSRF, token reuse, log scrubbing) and automated and manual accessibility checks.

## Open Questions
- **Assumption:** Completing recovery revokes all the account's existing sessions. The design does not say.
- **Assumption:** Recovery does not sign the person in or bypass or reset a second factor.
- Whether shared email or phone is acceptable needs a Discovery decision. Identifiers must stay unique. Accounts using shared mailboxes need assisted recovery, but how they are identified and the recovery procedure are not defined.
- Members without email have no defined self-service recovery route.
- Confirm the session limits for shared phones. The per-IP limit, recovery limits and delay length have no set values.
- Confirm the supported browser versions and test devices (Gate A).
