---
id: US-045
title: Erase or anonymise data under retention rules
epic: E07
traces_to: [BR-026, BR-023, NFR-010]
depends_on: [US-004, US-026, US-033, US-038, US-041, US-043, US-044, US-049, US-066]
components: [RecordsDataControl, MemberPrivacy, IdentityAccess, OpsToolkit, JobRunner, ObjectStore, RecoveryLedger, PrimaryDatabase, WebClient, "GET /data-requests", "POST /data-requests", DataRequest, Member, Account, AuthSession, AuthToken, MfaCredential, ConditionRecord, Acknowledgement, SafetyReport, WarningRecord, FollowUp, Dispute, Correction, BackdatedEvent, PilotEvidence, ExportJob, AuditEvent, RecoveryLedgerEntry]
priority: Must
estimate: XL
status: Draft
---

# US-045: Erase or anonymise data under retention rules

**As a** coordinator, **I want** to erase or anonymise data under approved retention rules after any required blocking, **so that** data is not kept longer than permitted.

## Acceptance Criteria
- [ ] Given a decided erasure request and approved retention rules, when `rights-erase` runs as a dry run, then it reports the records, free text, objects and exports it would change and the items needing manual review, without changing data.
- [ ] Given a reviewed dry run with any required blocking applied, when the operator confirms the run, then the member is anonymised, linked sign-in data and sessions are removed, covered free text and documents are scrubbed or deleted, exports are expired, and only non-identifying loan facts and opaque IDs that the rules allow remain.
- [ ] Given a completed local erasure, when the recovery ledger write succeeds and no manual review item is open, then the request is marked completed with evidence that does not copy the erased data. If the ledger write fails, the request is not marked completed.
- [ ] Given a retention hold, or an open loan or dispute without a controller decision, when erasure is attempted, then it does not run, and the request records why it is on hold.
- [ ] Given a failure part way through, when the command stops, then the request stays visibly failed with the remaining work, and rerunning it finishes safely without damaging other members' records.
- [ ] Given missing approved retention configuration, when erasure or retention processing is attempted, then it refuses to run and applies no default period.

## Technical Notes
- The coordinator uses `/data-requests` (`request_erasure`, type `erasure`) to record the request and decision. The operator runs erasure with `OpsToolkit` `rights-erase`, which needs the installation name, a dry run, the recorded written instruction and confirmation.
- `Member` is anonymised (`anonymised_at`, nullable personal fields) and not deleted. DELETE on `Allocation`, `Loan`, `ToolBlock` and `SafetyReport` stays revoked from the application role. Erasure never releases a block or changes an allocation.
- The scrub covers condition notes, safety reports, disputes, corrections (including old and new values), follow-ups, warnings, backdated payloads and pilot evidence. Manual review covers free text that may name another person.
- `ObjectStore` removes all object versions covered by the approved rule.
- `RecoveryLedgerEntry` action `erasure` holds identifiers only. US-053 reapplies it after a restore. Backups keep erased data until they expire.
- `JobRunner` runs retention processing. Audit expiry uses the retention role only.

## Tasks
- [ ] Add the erasure request, hold and failure states to `/data-requests` and show unfinished and failed erasures in `WebClient`, with audit.
- [ ] Build an inventory of personal-data fields per entity, with a scrub or retain rule for each and a test that fails when a new field has no rule.
- [ ] Add the `rights-erase` dry run in `OpsToolkit`, with preconditions for blocking, holds, open loans and disputes, and configured retention.
- [ ] Anonymise `Member` and remove or scrub linked account, session, token and MFA data, using `IdentityAccess` to revoke access.
- [ ] Scrub free text in all covered entities and record manual review items.
- [ ] Delete covered documents and all their object versions and expire exports, with safe retry.
- [ ] Add the erasure ledger write, completion gate and evidence, with failure and rerun tests.
- [ ] Add retention jobs in `JobRunner` for each data type with an approved period, including the audit retention role.

## Open Questions
- Assumption: split this into (a) erasure request tracking, the data inventory, preconditions and dry run, (b) database anonymisation and scrubbing, (c) object and export deletion, ledger completion and evidence and (d) scheduled retention jobs. (d) may need to be split further once the data types and periods are known. The epic story map ID stays US-045 until the owner approves new IDs.
- Assumption: a controller decision, with qualified review, settles retention periods for each data type, blocking and its duration, whether pseudonymous loan facts may remain and what happens with open loans or disputes. None of this is settled, and it is needed before Gate B. Behaviour for data blocking depends on the open question in US-044.
- Assumption: accounts referenced by restricted foreign keys cannot be deleted (for example by acknowledgements, notice records, reservations or staff actions). Their identifiers, email, password hash and permissions are cleared instead. The design says "removes linked accounts" but does not settle this.
- Assumption: the inventory also covers fields the design's scrub list omits, such as loss outcome, reservation issue and reconciliation resolutions, reconciliation notes, block release reasons, acknowledgement equivalent notes, safety report reporter links, data request evidence and support log notes. A required block release reason is replaced with a non-empty placeholder.
- Assumption: manual review is recorded in the data request evidence. The design gives no screen or command for completing it.
- Assumption: only erasure by explicit request uses `rights-erase`. Whether scheduled retention deletions also need recovery ledger entries is not settled.
- Assumption: support logs held in a spreadsheet, paper sheets and copies at the email provider are handled by documented manual steps.
- Assumption: US-027, US-029 and US-063 may be cut or delivered separately. Any personal data they add must be given an inventory rule when they are delivered.
