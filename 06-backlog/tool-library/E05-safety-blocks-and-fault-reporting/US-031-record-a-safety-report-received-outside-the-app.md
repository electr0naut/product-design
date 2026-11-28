---
id: US-031
title: Record a safety report received outside the app
epic: E05
traces_to: [BR-013, BR-012]
depends_on: [US-002, US-003, US-004, US-005, US-007, US-008, US-012, US-017, US-019, US-022, US-025, US-030, US-032]
components: [SafetyControl, AllocationEngine, Catalogue, ApiService, IdentityAccess, JobRunner, RecoveryLedger, WebClient, Localisation, PrimaryDatabase, "POST /tools/{id}/blocks", "GET /tools/{id}/blocks", GET /members, GET /tools, "GET /operations/{key}", GET /support-info, LendingPoint, Member, Tool, Reservation, ReservationIssue, Allocation, Loan, ToolBlock, SafetyReport, WarningTarget, IdempotencyRecord, Job, AuditEvent]
creates: []
priority: Must
estimate: M
status: Draft
---

# US-031: Record a safety report received outside the app

**As a** volunteer, **I want** to record a safety report received outside the app, **so that** the tool is blocked immediately and receipt is documented.

## Acceptance Criteria
- [ ] Given a report received in person, by phone, email, paper or another route, when a volunteer or coordinator records its source, description and actual received time for a tool, then the report, a `reported_unsafe` block, warning targets, reservation flags and an audit event are saved in one transaction. The block applies without waiting for review.
- [ ] Given that receipt has been confirmed to the reporter, when staff record the report with the confirmation time, then that time is saved with it. If no confirmation time is entered, the report is shown as not confirmed and the app never fills one in.
- [ ] Given a report entered some time after it was received, when it is saved, then the block's effective time is the received time and its applied time is when the system recorded it.
- [ ] Given a tool that is on loan or already blocked, when another report is recorded, then it gets its own report and block. Earlier ones are unchanged, a current borrower is listed as needing a warning, and the tool can still be returned.
- [ ] Given a report that cannot be saved, or whose result cannot be checked, when staff see the outcome, then it clearly shows "Not saved" or "Result unknown" and keeps the entered data. It tells them to mark and withhold the physical tool, add it to the fallback list and record the report on paper.
- [ ] Given a member session, a missing source, description or received time, or a reused idempotency key with a different payload, when the request is sent, then it is refused (403, 400 or 409 respectively) and nothing is saved. A true repeat creates no second report.

## Technical Notes
- Endpoint: `POST /api/v1/tools/{id}/blocks` from US-032, with `BlockCreate.report` using the `ManualReport` schema (`source`, optional `reporter_member_id`, `description`, `received_at`, optional `receipt_confirmed_at`) and `Idempotency-Key`.
- `SafetyControl` saves `SafetyReport` and `ToolBlock` together, using the operation from US-025. `SafetyReport` comes from US-025.
- `SafetyReport.responsible_person` is taken from the `LendingPoint` safety contacts.
- Warnings and ledger shipping follow the commit. Their failure never undoes the block.
- `GET /tools/{id}/blocks` shows the linked report and receipt status to staff only.
- `AuditEvent` detail holds no report text or names.

## Tasks
- [ ] Extend `POST /tools/{id}/blocks` in `ApiService` and `SafetyControl` with `ManualReport` handling, effective time, responsible person and idempotency.
- [ ] Add the linked report and receipt status to the staff-only `GET /tools/{id}/blocks` response in `SafetyControl`.
- [ ] Build the manual report form in `WebClient`: tool selection by search or typed code, optional member lookup, received and confirmation times, and guidance against health details.
- [ ] Add the saved, not-saved and unknown-result screens in `WebClient`, with paper instructions and `Localisation` keys.
- [ ] Add `SafetyControl` PostgreSQL tests for atomic rollback, delayed entry, several reports, tools on loan, retries and role access.

## Open Questions
- The design has no endpoint to add `receipt_confirmed_at` after a report is saved, but the PRD flow confirms receipt after the block applies. Assumption: this story records it only at creation, and staff must not delay saving the block to confirm first. Later confirmation needs a design change and should be settled before Gate C.
- `ManualReport` has no field for the method of receipt confirmation, or for the contact details of a reporter who is not a member. Assumption: neither is stored.
- Assumption: a manual safety report always uses the `reported_unsafe` reason.
- Assumption: `received_at` cannot be in the future, and `receipt_confirmed_at` cannot be before it.
- The PRD says the responsible person records the report, but this story is for a volunteer. Assumption: any volunteer or coordinator can record it, and the responsible person field holds the configured contact. How a fallback receiving the report is recorded is not settled.
- A report cannot be edited here, and disputes and corrections in the design do not cover safety reports. Assumption: a mistaken report is kept and its block is released through US-034.
- The block cannot apply before the responsible person receives the report. The pilot site must set how quickly reports are checked.
- Injury incidents follow the assigned manual duty, which is not yet defined.
