---
id: US-004
title: Remove a person's access and end their sessions
epic: E01
traces_to: [BR-006, NFR-002]
depends_on: [US-001, US-002, US-003, US-007]
components: [IdentityAccess, ApiService, WebClient, Localisation, PrimaryDatabase, JobRunner, RecoveryLedger, PATCH /accounts/{id}, Account, AuthSession, AuthToken, Job, AuditEvent]
creates: [PATCH /accounts/{id}, RecoveryLedger]
priority: Must
estimate: L
status: Draft
---

# US-004: Remove a person's access and end their sessions

**As a** coordinator, **I want** to remove a person's access and end their sessions, **so that** former volunteers or members cannot keep using the system.

## Acceptance Criteria
- [ ] Given an active person signed in on one or more devices, when a coordinator removes their access, then the account becomes `removed` and all sessions and unused tokens are revoked. Their next request, sign-in, recovery or invitation acceptance gives no access.
- [ ] Given a removed account linked to a member, when removal completes, then the member record and its linked records are kept for loan history and follow-up.
- [ ] Given only one active coordinator, when anyone tries to remove or demote that account, including through two simultaneous requests against the last two coordinators, then at least one active coordinator remains and the refused request returns 409 with a clear reason.
- [ ] Given a coordinator changing a person's role or permissions, when the change is saved, then it is audited and applies from that person's next request, including any second-factor requirement.
- [ ] Given a non-coordinator, or a stale account `version`, when `PATCH /accounts/{id}` is called, then it is refused (403 or 409 respectively) and nothing changes.
- [ ] Given recovery ledger storage is unavailable, when access is removed, then removal still takes effect at once, and the queued ledger entry is retried until shipped, with its unshipped state visible to the operator.

## Technical Notes
- Endpoint: `PATCH /api/v1/accounts/{id}` with `version`, and optionally `role`, `permissions` (`release_block`, `support_owner`, `pilot_metrics`) and `status` (`active`, `removed`).
- For the last-coordinator rule, lock all active coordinator accounts and count them within the transaction.
- The account change, `AuthSession` and `AuthToken` revocation, `AuditEvent` and ledger `Job` commit together. No external call is made inside that transaction.
- Queued invitation and recovery jobs must recheck account status, so they cannot issue a token for a removed account.
- A `RecoveryLedgerEntry` with action `access_removed` holds identifiers only. It is stored off-host with a write-only application credential, using object retention if available. The restore procedure that replays it belongs to US-053.

## Tasks
- [ ] Add `PATCH /accounts/{id}` in `IdentityAccess` and `ApiService`, with coordinator-only policy, versioning, role and permission changes and `AuditEvent` writes.
- [ ] Add atomic removal in `IdentityAccess`: revoke `AuthSession` and `AuthToken` rows, and make queued email jobs recheck status.
- [ ] Add last-coordinator locking in `IdentityAccess`, with concurrency tests on real `PrimaryDatabase`.
- [ ] Add the `RecoveryLedger` entry format and off-host writer for identifier-only entries.
- [ ] Add the ledger shipping `Job` handler to `JobRunner`, with retry, idempotency and an unshipped-age signal and log.
- [ ] Build the coordinator account management and removal confirmation screens in `WebClient`, with `Localisation` text and a clear saved or not-saved result.

## Open Questions
- Assumption: as the earliest story that needs it, this one creates `RecoveryLedger` and its shipping job. Later block, restriction and erasure stories that use it must depend on this story. Ledger storage is not yet selected.
- The design requires an alert if an entry is unshipped after 5 minutes. Assumption: this story exposes the signal and US-054 delivers the alert.
- A person with an open loan can lose access while the loan and follow-up remain. Loans do not exist at this build stage, so E04 must test this case. What happens to their future reservations is not settled.
- Assumption: demoting the last coordinator is blocked in the same way as removal. The PRD mentions removal only.
- Can a coordinator remove or demote their own account when another coordinator remains? Assumption: yes.
- `AccountPatch` allows `status: active`, but reactivation is not described. Assumption: reactivating a removed account is refused until it is defined.
- `PATCH /accounts/{id}` covers role and permission changes, and the story map has no separate story for them. Assumption: they belong here.
