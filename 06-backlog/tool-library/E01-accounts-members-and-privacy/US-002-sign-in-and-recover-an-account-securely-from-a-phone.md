---
id: US-002
title: Sign in and recover an account securely from a phone
epic: E01
traces_to: [BR-001, NFR-002, NFR-004, NFR-015]
depends_on: []
components: [Identity Module, Notification Module, Email Provider, Job Worker, Job, Localisation Module, Edge Proxy, API Application, Web Client, PostgreSQL Database, /api/auth/session, /api/auth/recovery, UserAccount, Session, AccountToken]
creates: [Identity Module, Notification Module, Email Provider, Job Worker, Job, Localisation Module, Edge Proxy, API Application, Web Client, PostgreSQL Database, /api/auth/session, /api/auth/recovery, UserAccount, Session, AccountToken]
priority: Must
estimate: XL
status: Draft
---

# US-002: Sign in and recover an account securely from a phone

**As a** member, **I want** to sign in and recover my account securely from my phone, **so that** I can get back in without sharing a login.

## Acceptance Criteria
- [ ] Given an active account, when its owner enters the correct credentials in a current Android or iOS browser over TLS, then a new server-side session starts in a secure, HTTP-only cookie, and signing out revokes it on the server
- [ ] Given wrong credentials, an unknown address or a removed account, when someone tries to sign in or requests recovery, then the response does not reveal whether an account exists
- [ ] Given five failed sign-in attempts, when another is made within the next 15 minutes, then it is delayed as configured, even with the correct password, and source-address rate limits also apply
- [ ] Given a valid recovery link, when the owner sets a new password that meets the password rules, then the token is used up, all existing sessions are revoked, and any enrolled second factor stays in place
- [ ] Given an expired or used recovery token, when it is submitted, then the password does not change and the person can request a new link
- [ ] Given a session past its role's idle limit or the 7-day maximum, when it makes a request, then the server refuses it and asks the person to sign in again, with screens and recovery email available in Spanish and Catalan

## Technical Notes
- **Endpoints:** `/api/auth/session` (GET, POST, DELETE) and `/api/auth/recovery` (POST to request or complete). Pre-session requests require JSON and an allowed `Origin`. Cookie-authenticated changes also require `X-CSRF-Token`.
- **Entities:** `UserAccount` (`failed_attempts`, `delayed_until`), `Session`, `AccountToken` (purpose `recovery`) and `Job`.
- Passwords use Argon2id, need at least 12 characters and are checked against known common passwords. Limit concurrent password hashing.
- Only token hashes are stored. The cookie is `__Host-`, `Secure`, `HttpOnly` and `SameSite=Lax`. Sessions rotate after sign-in, and account state is checked on every request.
- Authorisation is deny by default and enforced on the server.
- Recovery email is sent asynchronously by the Job Worker, which creates the token at send time. The link carries the token in the URL fragment.
- Follow the design's email rules: timeouts, bounded retries, no automatic retry of an unclear result without provider idempotency, tracking off, and SPF, DKIM and DMARC.
- TLS is 1.2 or later. Logs hold no bodies, cookies, query strings, names or email addresses. Personal responses use `Cache-Control: no-store`.
- `UserAccount.member_id` and its foreign key are added by US-005 with the `Member` table.
- Second-factor enrolment and verification are in US-003.

## Tasks
- [ ] Set up the Edge Proxy, API Application, Web Client and PostgreSQL Database with migrations, separate database roles, TLS, security headers, secret files, scrubbed logs and CI checks, including dependency and secret scans
- [ ] Add the Localisation Module with Spanish and Catalan catalogues and a build check for missing keys and placeholders
- [ ] Add the `UserAccount` and `Session` migrations and the Identity Module's password hashing, cookie sessions, expiry, revocation and deny-by-default authorisation
- [ ] Add `/api/auth/session` with CSRF and `Origin` checks, uniform errors, the account delay and source rate limits in the API Application and Edge Proxy
- [ ] Add the `Job` table and a minimal Job Worker that claims jobs with `FOR UPDATE SKIP LOCKED`
- [ ] Add the Notification Module's Email Provider interface and the bilingual recovery email
- [ ] Add the `AccountToken` migration and `/api/auth/recovery` with single-use tokens and session revocation
- [ ] Add the mobile sign-in, sign-out and recovery screens to the Web Client, with tests for expiry, delays, uniform responses and token reuse

## Open Questions
- **Split (XL):** (a) the application foundation, Localisation Module and CI; (b) accounts, sign-in and sessions; (c) the Job Worker, account email and recovery.
- **Assumption:** this story has no dependencies, so it creates the shared foundation, including the Localisation Module. US-066 must depend on US-002 and must not create that module again. NFR-015 is added to this story's traces for its screens and recovery email.
- **Assumption:** development and tests use seeded, made-up accounts until US-001 provides invitations.
- **Assumption:** these proposed values are acceptable: idle expiry of 12 hours for members, 8 hours for volunteers and 30 minutes for administrators; a 7-day maximum; a 15-minute delay after five failures; 30-minute recovery links; and a 12-character password minimum. The source address limits and the common-password list are not set.
- **Assumption:** while the notice from US-006 is not yet built, these screens are used with made-up data only.
- The account delay can be abused to lock someone out. It needs testing and monitoring.
- How a person whose only contact channel is not email signs in or recovers an account is unresolved.
- The PRD does not say how the language is chosen before sign-in. The selector behaviour must be agreed with US-066.
- The hosting and email providers are not chosen. Any source IP security log needs an approved purpose and retention period.
