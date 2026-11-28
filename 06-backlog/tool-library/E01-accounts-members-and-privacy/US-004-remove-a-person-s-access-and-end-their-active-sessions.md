---
id: US-004
title: Remove a person's access and end their active sessions
epic: E01
traces_to: [BR-001, NFR-002, NFR-005]
depends_on: [US-001, US-002, US-003]
components: [Identity Module, Audit Module, API Application, Web Client, Localisation Module, PostgreSQL Database, Job Worker, Job, Restore Ledger Store, /api/users, /api/users/{id}/access, UserAccount, Session, AccountToken, AuditEvent, LedgerEntry]
creates: [/api/users, /api/users/{id}/access, LedgerEntry, Restore Ledger Store]
priority: Must
estimate: XL
status: Draft
---

# US-004: Remove a person's access and end their active sessions

**As a** lending-point administrator, **I want** to remove a person's access and end their active sessions, **so that** former users lose access at once.

## Acceptance Criteria
- [ ] Given an account with sessions on several devices and unused account tokens, when an MFA-verified administrator removes its access, then the account is marked removed, its next request on every device is refused, its tokens no longer work, and linked records are kept
- [ ] Given only one active administrator, when anyone tries to remove or demote that account, including through two simultaneous requests against the last two administrators, then at least one active administrator remains and the refused request explains why
- [ ] Given an administrator changes an account's role or a volunteer's release or records permission, when the change is saved with the current version, then the account's sessions are revoked and the new access applies at the next sign-in, while a stale version gets `409 stale_version`
- [ ] Given a member, a volunteer or an administrator session without MFA, when it lists users or changes or removes access, then the server refuses it and nothing changes
- [ ] Given any access change or removal, when it is saved, then the audit log records the actor, target account, action, old and new access and time
- [ ] Given the Restore Ledger Store is unavailable, when access is removed, then removal takes effect at once, the ledger entry stays marked as not stored off-host, and the write is retried until confirmed

## Technical Notes
- **Endpoints:** `/api/users` (GET; paginated) and `/api/users/{id}/access` (PATCH, DELETE). All need an administrator with MFA. Changes need a CSRF token.
- **Entities:** `UserAccount`, `Session` (`revoked_at`), `AccountToken`, `AuditEvent`, `LedgerEntry` (action `access_revoke`) and `Job`.
- Lock the administrator set while checking the last-administrator rule.
- The state change, revocations, audit event, ledger entry and ledger job commit together.
- The Restore Ledger Store is off-host, versioned and separate from database backups. The application credential is write-only. Entries hold pseudonymous IDs, action, scope and sequence, with no direct identifiers.
- Administrators hold both explicit permissions. An administrator can grant `release_blocked_tool` and `view_records` to volunteers.
- Replaying the ledger during a restore belongs to US-067. The alert for entries not stored off-host belongs to US-068.

## Tasks
- [ ] Add `/api/users` and an access list screen to the Web Client, showing role, permissions and status in Spanish and Catalan
- [ ] Add PATCH on `/api/users/{id}/access` in the Identity Module with version checks, permission rules, session revocation and audit events
- [ ] Add DELETE on `/api/users/{id}/access`, revoking `Session` and `AccountToken` records and keeping linked records
- [ ] Enforce the last-administrator rule with locking in the Identity Module, with concurrency tests on the PostgreSQL Database
- [ ] Add the `LedgerEntry` migration, with its sequence, and write an entry in the same transaction as a removal
- [ ] Add the Restore Ledger Store write adapter and a retried Job Worker job that sets `stored_off_host_at` only after confirmation
- [ ] Add change and removal actions with confirmation to the Web Client, plus tests for the role matrix, immediate revocation and store outages

## Open Questions
- **Split (XL):** (a) the user list and role and permission changes; (b) removal, revocation and the last-administrator rule; (c) `LedgerEntry` and the Restore Ledger Store write path.
- **Assumption:** role and permission changes are built here, because no other E01 story covers `/api/users/{id}/access`.
- **Assumption:** this is the earliest story that needs the ledger, because the design records access revocations in it. US-055, US-067 and other stories that use `LedgerEntry` or the Restore Ledger Store must depend on US-004. The suggested build order places the ledger later, so confirm this choice.
- **Assumption:** only full removals are written to the ledger. The design does not say whether role or permission reductions count as access revocations. At restore, access is also reconciled against the administrator's current list.
- **Assumption:** repeating a removal has no further effect.
- **Assumption:** an administrator may remove or demote their own account if another active administrator remains.
- The PRD requires a removed person with an open loan to stay visible to authorised volunteers. Loans do not exist yet, so an E04 or E07 story must own and test this.
- Which volunteers receive the release and records permissions is for the lending point to decide.
- Whether a removed account can be restored or invited again is not settled.
- The storage provider for the ledger is not chosen.
