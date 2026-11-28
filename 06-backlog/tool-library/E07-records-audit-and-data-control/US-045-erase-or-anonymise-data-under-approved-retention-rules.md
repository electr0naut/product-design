---
id: US-045
title: Erase or anonymise data under approved retention rules
epic: E07
traces_to: [BR-026, BR-023, NFR-010]
depends_on: [US-002, US-003, US-004, US-005, US-007, US-010, US-019, US-022, US-025, US-026, US-028, US-033, US-037, US-040, US-041, US-043, US-044]
components: [RecordsDataControl, MemberPrivacy, IdentityAccess, ApiService, JobRunner, ObjectStore, RecoveryLedger, OpsToolkit, rights-erase, WebClient, Localisation, PrimaryDatabase, GET /data-requests, POST /data-requests, LendingPoint, Member, Account, AuthSession, AuthToken, MfaCredential, PrivacyNoticeRecord, Reservation, ReservationIssue, Loan, ConditionRecord, Acknowledgement, SafetyReport, WarningTarget, WarningRecord, Reminder, ProviderEvent, FollowUp, Dispute, Correction, DataRequest, ExportJob, Job, IdempotencyRecord, AuditEvent]
creates: [rights-erase]
priority: Must
estimate: XL
status: Draft
---

# US-045: Erase or anonymise data under approved retention rules

**As a** coordinator, **I want** to erase or anonymise data under approved retention rules after any required blocking, **so that** data is not kept longer than permitted.

## Acceptance Criteria
- [ ] Given an erasure request with a controller decision and any required blocking applied, when the coordinator requests erasure and the operator runs `rights-erase` after a dry run and confirmation, then the member is anonymised, linked sign-in data, sessions and documents are removed, in-scope free text is scrubbed, that person's exports are expired and evidence of the action is recorded.
- [ ] Given a retention hold, missing required blocking, or an open loan or dispute without a recorded controller decision, when erasure is attempted, then nothing is erased and the request shows why it is on hold or refused.
- [ ] Given a partial failure, including a failed object deletion or recovery ledger write, when the run ends, then the request is not marked completed, the failure stays visible and a safe rerun finishes the remaining work.
- [ ] Given a completed erasure, when records and a new person export are inspected, then retained loan facts and audit events contain no direct identifiers in the covered fields. Free text that may name the person has a recorded manual review.
- [ ] Given controller-approved retention periods, when the retention job runs, then only expired data in the approved categories is removed or anonymised and the run is evidenced. A category with no configured period is not purged by default, and the gap is reported.

## Technical Notes
- `POST /api/v1/data-requests` with `request_erasure` records the request. The tested `rights-erase` command in `OpsToolkit` runs it through `RecordsDataControl`.
- The command needs the installation name, a dry run, the recorded written instruction and confirmation. Evidence is kept outside the data being deleted.
- Apply blocking first (US-044). Scrub free text in condition notes, safety reports, disputes, corrections, follow-ups and warnings, plus any other covered personal fields.
- Delete every object version covered by the approved rule through `ObjectStore`. The ledger `erasure` entry must be written before completion.
- The application role cannot delete `Loan`, `Allocation`, `ToolBlock` or `SafetyReport` rows, so anonymise or scrub them. Safety blocks stay. Only the retention role may remove audit events.
- Opaque IDs and retained loan facts may still be pseudonymous personal data. Do not describe them as anonymous without qualified review.
- Backups keep erased data until they expire. US-053 reapplies erasures after a restore.

## Tasks
- [ ] Add `request_erasure`, holds and visible status to `POST` and `GET /data-requests` in `ApiService`, `RecordsDataControl` and `WebClient`, with `Localisation` keys.
- [ ] Add the `rights-erase` command in `OpsToolkit` with dry run, safety checks, confirmation and external evidence.
- [ ] Add resumable `Member` anonymisation and account, session, token and MFA removal in `RecordsDataControl`, `MemberPrivacy` and `IdentityAccess`.
- [ ] Add structured and free-text scrubbing in `RecordsDataControl` and `PrimaryDatabase` for each listed entity, with a manual review record.
- [ ] Delete documents and expire exports through `ObjectStore` and `ExportJob`, keeping failures visible.
- [ ] Gate completion on a successful `erasure` write to `RecoveryLedger`, with retry through `JobRunner`.
- [ ] Add required, controller-approved retention configuration and the retention `JobRunner` handler, including the restricted audit retention role in `PrimaryDatabase`.
- [ ] Add hold, partial failure, rerun, erasure completeness, retention boundary and role tests for `rights-erase` and `RecordsDataControl`.

## Open Questions
- This is XL. Proposed split: (1) erasure request, holds and the `rights-erase` flow for database records; (2) object, export and ledger completion with failure recovery; (3) retention configuration and scheduled purging. Add the new IDs to the PRD story map before splitting.
- The PRD allows a controlled operator procedure, and the design chooses one. Privacy review must accept this.
- Retention periods, per-category actions, holds, erasure with an open loan or dispute, and backup retention (30 or 35 days, C-15) are not settled. They are needed before Gate B. No default is applied.
- Account rows are referenced by restricting foreign keys, such as reservation creator and loan recorder, so deleting a linked account can fail, especially for a former volunteer. Assumption: keep an opaque removed `Account` row with identifiers, email, password hash and permissions cleared. This needs design and privacy confirmation.
- Whether privacy notice records, acknowledgements, data request evidence and erasure evidence are kept, and for how long, needs a controller decision. Assumption: evidence holds references only.
- Where retention periods are stored is not defined. Assumption: they are required installation configuration, with no new data entity. The mechanism for placing and lifting a hold is also unsettled; assumption: it uses `DataRequest.status` and `hold_reason`, and the retention job skips held subjects.
- Assumption: this story adds the retention job for data that exists when it is built. Security logs and backups follow their own expiry in operations stories. Later stories that add personal data, such as backdated payloads, pilot evidence, support logs or grants, must extend erasure, retention and their tests.
- US-027 is Should and is not a prerequisite. If it is built, its documents must be covered and tested here or in US-027.
- `ObjectStore` comes from Should story US-010. See the note in US-043 if it is cut.
