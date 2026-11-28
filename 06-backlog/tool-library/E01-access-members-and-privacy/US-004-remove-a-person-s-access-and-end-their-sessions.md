---
id: US-004
title: Remove a person's access and end their sessions
epic: E01
traces_to: [BR-006, NFR-002]
depends_on: [US-001, US-002]
components: [IdentityAccess, WebClient, JobRunner, RecoveryLedger, /api/v1/accounts/{id}, Account, AuthSession, AuthToken, AuditEvent, Job, RecoveryLedgerEntry]
priority: Must
estimate: L
status: Draft
---

# US-004: Remove a person's access and end their sessions

**As a** coordinator, **I want** to remove a person's access and end their sessions, **so that** former volunteers or members cannot keep using the system.

## Acceptance Criteria
- [ ] Given an active account with sessions on several devices, when a coordinator removes access, then the status becomes `removed`, all sessions and unused tokens are revoked immediately, and the next request, sign-in or recovery attempt gains no access.
- [ ] Given a removed person with a linked member record, when removal is saved, then the member record and any records referring to it, including loans and follow-ups, are not deleted or changed.
- [ ] Given only one active coordinator, when anyone tries to remove that account or change its role, including through two simultaneous requests against the last two coordinators, then at least one active coordinator remains and the refused request shows why.
- [ ] Given a coordinator changing an account's role or permissions, when the change is saved, then the new access applies from the next request and the change is audited.
- [ ] Given a stale `version` or a caller who is not a coordinator, when `PATCH /api/v1/accounts/{id}` is called, then it returns 409 or 403 respectively and changes nothing.
- [ ] Given the recovery ledger is unavailable, when access is removed, then local removal still commits immediately and the queued ledger entry is retried until shipped.

## Technical Notes
- `PATCH /api/v1/accounts/{id}` takes `AccountPatch`: `version`, `role`, `permissions` and `status`.
- For the last-coordinator guard, lock all active coordinator accounts and count them in the same transaction.
- Account change, session and token revocation, `AuditEvent` and the ledger `Job` commit together. No external call happens inside the transaction.
- The `access_removed` `RecoveryLedgerEntry` holds identifiers only and is stored off-host with a write-only application credential. The ledger job runs immediately. US-053 reapplies entries on restore.
- Alerting for entries unshipped after 5 minutes uses the monitoring delivered by US-054. This story exposes the lag.
- Role and status are loaded on every request.

## Tasks
- [ ] Implement `PATCH /api/v1/accounts/{id}` with version checks, role and permission validation and audit events.
- [ ] Revoke sessions and unused tokens atomically on removal, and stop queued invitation or recovery jobs from issuing new tokens.
- [ ] Add the transactional last-coordinator guard, with concurrency tests on real PostgreSQL.
- [ ] Add the `RecoveryLedger` write adapter (or extend it if already built) and an idempotent `access_removed` job that exposes unshipped lag.
- [ ] Build the coordinator account change and removal views in `WebClient`, with confirmation and a clear saved or not-saved result.
- [ ] Add regression tests for immediate revocation, preserved linked records, refusals and ledger failure.

## Open Questions
- **Assumption:** Role and permission changes belong to this story because they share the endpoint and last-coordinator guard. The story title covers only removal.
- Loan and follow-up tables arrive in E04 and E06. **Assumption:** those epics add integration tests showing removal leaves their records intact.
- Removal does not settle what happens to the person's eligibility or future reservations, or whether volunteers may still book or lend to them as an assisted member.
- Restoring a removed account is not defined.
- Whether role or permission changes should rotate or end sessions is not set. **Assumption:** per-request checks are enough, with MFA enforced by US-003.
- The ledger has an `access_removed` action but no action for other role or permission reductions. Confirm how a restore avoids bringing back reduced permissions.
