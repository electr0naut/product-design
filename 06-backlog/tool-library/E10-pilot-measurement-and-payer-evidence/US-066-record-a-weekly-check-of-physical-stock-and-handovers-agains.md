---
id: US-066
title: Record a weekly check of physical stock and handovers against the system
epic: E10
traces_to: [BR-028, NFR-010]
depends_on: [US-002, US-003, US-007, US-008, US-017, US-023, US-024, US-025, US-039, US-045]
components: [PilotEvidence, WebClient, ApiService, IdentityAccess, Localisation, RecordsDataControl, rights-erase, GET /stock-checks, POST /stock-checks, GET /tools, GET /loans, Tool, Loan, PrimaryDatabase]
creates: [PilotEvidence, GET /stock-checks, POST /stock-checks]
priority: Must
estimate: M
status: Draft
---

# US-066: Record a weekly check of physical stock and handovers against the system

**As a** volunteer, **I want** to record a weekly check of physical stock and handovers against the system, **so that** unrecorded loans are found.

## Acceptance Criteria
- [ ] Given a signed-in volunteer or coordinator who has compared physical stock and handovers with system records, when they save the time, physical loans found, loans recorded, completion state and any discrepancies, then one stock check is stored and appears in the list with who recorded it.
- [ ] Given a physical loan missing from the system, when the check is saved, then the found and recorded counts keep the difference and the discrepancy is visible. Saving the check does not create or change any loan or tool.
- [ ] Given a check that could not be finished, when it is saved with `completed` false, then it is shown as incomplete, in text and not colour alone, and is never presented as a complete weekly check.
- [ ] Given negative counts or missing required fields, when the check is submitted, then it is refused with 400, the entered data is kept and the screen shows it was not saved.
- [ ] Given a member, a signed-out user or a vendor support account, when they try to read or record stock checks, then access is refused. A coordinator must have completed MFA.
- [ ] Given the entry screen and a later erasure, when discrepancies are entered or `rights-erase` runs, then guidance discourages names, health details and other personal data, and any free text covered by the erasure is scrubbed under the approved rule while the counts remain.

## Technical Notes
- `GET` and `POST /api/v1/stock-checks` (EG-Pilot) use the `StockCheck` schema: `checked_at`, `physical_loans_found`, `loans_recorded`, `completed` and `discrepancies`. Writes need CSRF protection. `IdentityAccess` enforces the volunteer and coordinator roles.
- Records are `PilotEvidence` entities (`stock_check`, `occurred_at`, typed `data`, `complete`) in `PrimaryDatabase`, with no member names.
- The volunteer can use `GET /tools` and `GET /loans` to compare `Tool` and `Loan` records with what they find.
- Missing loans are entered through the existing paper or backdated process, not through the stock check.
- `rights-erase` and `RecordsDataControl` retention are extended to cover pilot evidence free text.
- `WebClient` text is in Spanish and Catalan through `Localisation`. The screen follows the WCAG 2.1 AA design target, with no conformity claim before testing.

## Tasks
- [ ] Add the `PilotEvidence` module, entity, migration and index in `PrimaryDatabase`, with typed validation for `stock_check`.
- [ ] Add `POST /stock-checks` and `GET /stock-checks` in `ApiService` and `PilotEvidence`, with `IdentityAccess` role, MFA and CSRF tests and pagination.
- [ ] Build the stock check entry and list screen in `WebClient`, using `GET /tools` and `GET /loans` to compare `Tool` and `Loan` records, with clear saved, not-saved and incomplete states.
- [ ] Add Spanish and Catalan text and free-text privacy guidance through `Localisation`, with accessibility checks in `WebClient`.
- [ ] Extend `rights-erase` and retention handling in `RecordsDataControl` to cover `PilotEvidence` discrepancy text, including manual review and tests.

## Open Questions
- Assumption: this story creates `PilotEvidence` (the design uses one name for the module and the entity) because it is the first E10 story to be built that needs it. US-062 to US-065 reuse it.
- `StockCheck` does not define the period a check covers, the day it is due, or how handovers are observed and counted. Assumption: each check covers the time since the previous one, and the product owner and site fix the method before launch so that no loan is counted twice or left out.
- Assumption: `loans_recorded` means how many of the physical loans found are in the system, so a value above `physical_loans_found` is refused. The schema does not state this rule. System records with no matching physical loan are listed as discrepancies.
- Whether a count changes after a missing loan is entered later is not settled. Assumption: it keeps what was found at the time of the check, so completeness is not raised afterwards.
- No endpoint edits or deletes a stock check, and `POST /stock-checks` has no idempotency key in the design, although the PRD says retries must not create duplicates. Assumption: `WebClient` prevents double submission and checks the list after an unknown result. The tech lead should decide whether to add an idempotency key, which would add a dependency on US-019, and how mistaken checks are marked.
- Discrepancy length and count limits are not defined. The tech lead must set them before build.
- `StockCheck` has no field linking text to a person, so erasure cannot reliably find it. Assumption: it relies on the design's manual review of free text.
- US-045 comes first because this story extends its erasure and retention handling. If stock checks are needed before then, they can be recorded manually. That is a planning decision, and retention must still be approved before real data.
