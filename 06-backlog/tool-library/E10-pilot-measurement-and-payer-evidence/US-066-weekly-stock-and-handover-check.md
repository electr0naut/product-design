---
id: US-066
title: Weekly stock and handover check
epic: E10
traces_to: [BR-028, NFR-010]
depends_on: [US-001, US-008, US-023, US-024, US-025]
components: [PilotEvidence, WebClient, ApiService, PrimaryDatabase, EG-Pilot, GET /api/v1/stock-checks, POST /api/v1/stock-checks, AuditEvent]
priority: Must
estimate: M
status: Draft
---

# US-066: Weekly stock and handover check

**As a** volunteer, **I want** to record a weekly check of physical stock and handovers against the system, **so that** unrecorded loans are found.

## Acceptance Criteria
- [ ] Given a signed-in volunteer or coordinator has compared stock and handovers with system records, when they save the check, then its time, physical loans found, how many were recorded, completion state and discrepancies are stored, with an attributed audit event.
- [ ] Given a check finds an unrecorded loan, when it is saved, then the found and recorded counts show the gap and the discrepancy is listed, and the check does not create or change any loan, allocation or block.
- [ ] Given only part of the check was done, when it is saved as not completed, then it is stored and shown as incomplete, not as a completed check.
- [ ] Given a save fails or its result is unknown, when the volunteer sees the result and retries, then entered data is kept, the screen shows "Not saved" or "Result unknown" as appropriate, and the retry does not create a duplicate check.
- [ ] Given negative counts or other invalid input, when it is submitted, then it is rejected with 400 and nothing is stored.
- [ ] Given a signed-out user, member or vendor support account, when they try to list or create checks, then access is refused and no check data is shown.

## Technical Notes
- `EG-Pilot`: `GET` and `POST /api/v1/stock-checks`, for volunteers and coordinators, using the `StockCheck` schema (`checked_at`, `physical_loans_found`, `loans_recorded`, `completed`, `discrepancies`). Writes need the session cookie and CSRF token.
- Store as `PilotEvidence` kind `stock_check`, with `completed` mapped to `complete`. This story creates the `PilotEvidence` entity and migration used by US-062 to US-065.
- The record and its `AuditEvent` commit in one transaction. `AuditEvent` holds no free text.
- `WebClient` provides a mobile-first form with Spanish and Catalan message keys, labelled fields and readable errors.
- NFR-010 is added to the traces because `discrepancies` is free text. `PilotEvidence` must hold no member names, and erasure covers its free text.
- US-062 calculates loan recording completeness from these records. This story stays in the application and is not replaced by an operator query.

## Tasks
- [ ] Add the `PilotEvidence` model and migration with its kind and time index, and typed validation for `stock_check`.
- [ ] Add `GET` and `POST /api/v1/stock-checks` in `ApiService` and `PilotEvidence`, with the audit event and tests for validation and the role matrix.
- [ ] Add retry protection to `POST /api/v1/stock-checks`, with tests for a lost response, a repeated key and a changed payload.
- [ ] Add the `WebClient` form and list, with incomplete status, saved-state messages, guidance not to enter names or health details, and Spanish and Catalan keys.

## Open Questions
- The technical design does not list `Idempotency-Key` for stock checks, although the PRD says a retry must not create a duplicate. Assumption: this endpoint uses the same optional key and `WebClient` always sends it. The tech lead should confirm the API change.
- What counts as a "physical loan found" is not defined, including loans both made and returned during the week and loans still open from earlier weeks. Assumption: the method and counting period are fixed before launch so completeness does not count a loan inconsistently.
- Assumption: `loans_recorded` counts only the found loans that have system records, so it cannot exceed `physical_loans_found`. The schema does not state this limit.
- The check day, who performs it and when a week counts as missed are not settled. Assumption: the pilot site fixes a weekly schedule, which US-062 uses to mark missed checks.
- How an unrecorded loan found outside an outage is added to the system is not settled; backdated entry requires an outage. Assumption: the volunteer reports it to the coordinator, and the process must be agreed before Gate C.
- Assumption: a check that finds a blocked tool physically lent is passed immediately to the manual incident process. The check itself does not suspend lending automatically.
- Assumption: records with a loan open in the system for a tool that is physically present are listed as discrepancies and do not change the completeness counts.
- Correcting a mistaken check is not designed. Assumption: no editing or deletion in the application; a correction needs an agreed process so that a replacement check is not counted twice.
