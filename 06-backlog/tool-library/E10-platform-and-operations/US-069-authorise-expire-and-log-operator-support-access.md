---
id: US-069
title: Authorise, expire and log operator support access
epic: E10
traces_to: [NFR-002, NFR-005]
depends_on: [US-001, US-002, US-003, US-054, US-066]
components: [Support Access Module, Platform API, /api/support-access, SupportGrant, UserAccount, Session, AuditEvent, Audit Module, IdempotencyKey, API Application, Web Client, Identity Module, PostgreSQL Database, Localisation Module]
creates: [Support Access Module, /api/support-access, SupportGrant]
priority: Must
estimate: L
status: Draft
---

# US-069: Authorise, expire and log operator support access

**As a** lending-point administrator, **I want** operator support access to require authorisation, expire and be logged, **so that** outside access to our data is controlled.

## Acceptance Criteria
- [ ] Given I am an administrator with a verified second factor, when I grant an operator account support access with a reason and an expiry at most 24 hours ahead, then a `SupportGrant` records the operator, me, the reason, start and expiry, and the action is audited.
- [ ] Given a grant request with no reason, a past expiry, an expiry more than 24 hours ahead or a target that is not an operator account, or from a caller who is not an MFA-verified administrator, when it is submitted, then it is refused, no grant is created and an unauthorised attempt is logged.
- [ ] Given an operator with a verified second factor and an active grant, when they read data within the permitted support scope, then access is read-only and each access is logged with the operator, action, target, time and grant ID, with minimal personal data.
- [ ] Given an operator with no grant, or an expired or revoked one, when they request installation data, including through an existing session, then the request is refused and logged. Expiry and revocation take effect on the next request without waiting for a job.
- [ ] Given an active grant, when the operator attempts any write, a safety release, a read outside the permitted scope or a read of data hidden by its privacy state, then it is refused and logged.
- [ ] Given grants exist, when I view them in Spanish or Catalan and revoke an active one, then I see who authorised each, its reason, expiry and status, and the revocation is audited. The screen says that application grants do not control access through the host, database or hosting provider.

## Technical Notes
- `/api/support-access`: GET, POST and DELETE (`grant_id`), administrator with MFA. POST needs `Idempotency-Key`, and state changes need CSRF protection.
- `SupportGrant` has a database constraint limiting its length to 24 hours.
- The API Application enforces deny by default and checks the grant on every operator request.
- `UserAccount.role = operator`. Operator accounts must use MFA (US-003).
- Privacy states are enforced through the shared query functions (US-054).
- `AuditEvent.support_grant_id` links each access to its grant. The application database role cannot change or delete audit events.
- Infrastructure access needs separate controls: named accounts, MFA, least privilege, provider logging and the controller-approved procedure (T-05, T-15).

## Tasks
- [ ] Add the `SupportGrant` migration and the Support Access Module's grant, expiry and revocation rules.
- [ ] Add GET, POST and DELETE on `/api/support-access` in the Platform API, with MFA, CSRF, idempotency and audit events.
- [ ] Enforce active grants, read-only access, permitted scope and privacy state for operator requests in the API Application and Identity Module.
- [ ] Log permitted and refused operator requests through the Audit Module, linked by `support_grant_id`.
- [ ] Add the administrator grant and revoke screen to the Web Client, with Spanish and Catalan text in the Localisation Module.
- [ ] Add tests for every endpoint against the operator role: no grant, active, expired and revoked grant, writes, privacy states and another installation's session cookie.

## Open Questions
- The 24-hour maximum is a PRD proposal.
- The design limits access to "what the support case needs", but `SupportGrant` has no scope field. Assumption: operators get a fixed, deny-by-default list of read endpoints. The design's role table names catalogue and availability reads under a grant. Any access to member, loan or record data needs owner and controller approval, as does adding per-grant scope.
- It is not settled how an operator account is created, enrolled or removed. The invitation API offers only the member, volunteer and administrator roles. Assumption: a separate, logged operator procedure provisions the account. It must exist before this story can be accepted outside test data. If it needs application code, it must be added and estimated.
- Assumption: an operator can have a grant only for a stated period starting immediately, because the request has no start time.
- It is not settled who can view the access log, or how. No screen or endpoint for it is defined, so this story only records the events.
- The retention period for audit events and grant records is not decided.
