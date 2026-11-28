---
id: US-001
title: Invite a person to an individual account with a role
epic: E01
traces_to: [BR-001, NFR-002, NFR-005]
depends_on: [US-002, US-003, US-006]
components: [Identity Module, Audit Module, Notification Module, Email Provider, Job Worker, Job, Loan Text Module, Localisation Module, API Application, Web Client, PostgreSQL Database, /api/auth/invitations, /api/auth/invitations/accept, /api/privacy-notice, UserAccount, AccountToken, AuditEvent, IdempotencyKey]
creates: [Audit Module, AuditEvent, IdempotencyKey, /api/auth/invitations, /api/auth/invitations/accept]
priority: Must
estimate: XL
status: Draft
---

# US-001: Invite a person to an individual account with a role

**As a** lending-point administrator, **I want** to invite a person to an individual account with a role, **so that** each person has only the access they need.

## Acceptance Criteria
- [ ] Given an administrator with an MFA-verified session, when they invite an email address as member, volunteer or administrator, then one invited account with that role and no extra permissions is created, an invitation email is queued, and the audit log records who invited which account, with which role and when
- [ ] Given a valid invitation link, when the person opens it, then the privacy notice is linked before they enter anything, and setting a password that meets the password rules activates the account and uses up the token
- [ ] Given an expired or already used invitation token, when someone submits it, then no credentials are set, the screen explains how to get a new invitation, and an administrator can issue a new one without creating a second account
- [ ] Given a member, a volunteer, or an administrator session without a verified second factor, when it calls the invitation endpoint, then the server refuses it and creates no account, token or email
- [ ] Given an invitation request is retried with the same idempotency key, when the server receives it again, then it returns the first result without a second account or email, and a different request with that key gets `409`
- [ ] Given the email address already belongs to an active account, when an administrator invites it, then the request is refused and the existing account's role and credentials do not change

## Technical Notes
- **Endpoints:** `/api/auth/invitations` (POST; administrator with MFA, CSRF token and `Idempotency-Key`) and `/api/auth/invitations/accept` (POST; invitation token, JSON and an allowed `Origin`).
- **Entities:** `UserAccount` (`invited` to `active`), `AccountToken` (purpose `invitation`, hash only, single use, expires after 72 hours as a design proposal), `AuditEvent` and `IdempotencyKey`.
- The token goes in the URL fragment and is posted in the request body. The Job Worker creates it when sending, so the `Job` payload holds IDs only.
- Idempotency keys are unique per actor and operation, are inserted in the same transaction as the change, store record IDs only and expire after 24 hours (design proposal). The token endpoint stores no responses.
- The Audit Module writes in the same transaction as the change. The application database role cannot update or delete audit events. `details` accepts allow-listed keys only.
- Password hashing and rules, the Job Worker and the account email path come from US-002. The notice link comes from US-006.
- `member_id` on the invitation is added by US-005, which creates the `Member` table.

## Tasks
- [ ] Add the `AuditEvent` migration, with append-only role grants, and the Audit Module write interface with allow-listed detail keys
- [ ] Add the `IdempotencyKey` migration and reusable handling in the API Application for matching retries, conflicting requests and expiry
- [ ] Add `/api/auth/invitations` in the Identity Module with the administrator-with-MFA check, duplicate-account handling, re-invitation that invalidates earlier tokens, and audit events
- [ ] Add the Spanish and Catalan invitation email to the Notification Module, with the `AccountToken` created at send time by the Job Worker and sent through the Email Provider
- [ ] Add `/api/auth/invitations/accept` with single-use token consumption, password setting, account activation and an audit event
- [ ] Add the invite and accept-invitation screens to the Web Client, with Localisation Module strings and the privacy notice link
- [ ] Add a logged operator command in the Identity Module that creates the first administrator invitation
- [ ] Add tests for the role matrix, expired and reused tokens, idempotent retries, duplicate addresses and audit records

## Open Questions
- **Split (XL):** (a) the Audit Module and `IdempotencyKey` handling; (b) invitation creation, email and the first-administrator command; (c) invitation acceptance and its screens.
- **Assumption:** the PRD and design do not say which story creates the audit and safe-retry pieces. They are assigned here as the first E01 story that needs them. Later stories that use them must depend on US-001.
- **Assumption:** neither source says how the first administrator is created. A logged operator command is proposed and needs confirmation.
- **Assumption:** an administrator re-issues an expired or used invitation. The PRD says such links can be requested again, but the design gives the invitee no endpoint for this. The re-invitation rules also need confirmation, including what happens to an invitation for a removed account.
- **Assumption:** accepting an invitation does not sign the person in. They sign in through US-002, and administrators then complete US-003.
- **Assumption:** the invitation email and acceptance screen use a language chosen by the inviting administrator. `UserAccount` has no language field, and the invitation schema has none.
- **Assumption:** the 72-hour invitation expiry (design proposal) is acceptable.
- The invitation schema requires an email address. How a person whose contact channel is not email gets an account is unresolved.
- BR-001 is read as: a member record may exist without an account, and anyone with access has an individual account. The owner must confirm this.
- The email provider is not chosen. Its terms and send-idempotency support must be checked. Development uses made-up data only.
