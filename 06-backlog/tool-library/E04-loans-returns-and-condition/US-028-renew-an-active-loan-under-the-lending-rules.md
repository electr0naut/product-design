---
id: US-028
title: Renew an active loan under the lending rules
epic: E04
traces_to: [BR-011, NFR-006]
depends_on: [US-002, US-003, US-006, US-007, US-017, US-018, US-019, US-022, US-023, US-024, US-025]
components: [Lending, AllocationEngine, MemberPrivacy, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, GET /loans, "POST /loans/{id}/renew", GET /lending-rules, "GET /operations/{key}", Member, Tool, LendingPoint, LendingRuleVersion, Reservation, ReservationIssue, Allocation, Loan, ToolBlock, LoanRenewal, IdempotencyRecord, AuditEvent]
creates: ["POST /loans/{id}/renew", LoanRenewal]
priority: Must
estimate: M
status: Draft
---

# US-028: Renew an active loan under the lending rules

**As a** volunteer, **I want** to renew an active loan when the lending rules allow it, **so that** the due date and availability stay correct.

## Acceptance Criteria
- [ ] Given an active loan within the renewal rules with no conflict, when a volunteer or coordinator confirms a new due date, then the new date, a renewal record (old and new dates, time, recorder), the extended allocation and an audit event are saved together. The original due date is unchanged and availability reflects the new date.
- [ ] Given a new due date that reaches another reservation's start or overlaps an exception, or a tool that is blocked or retired or has another open loan, when renewal is attempted, then nothing changes and the specific reason is shown.
- [ ] Given a loan that has used all renewals, a date that is not later than the current one or exceeds the allowed extension, a returned or lost loan, or an ineligible borrower, when renewal is attempted, then it is refused with the reason.
- [ ] Given a renewal sent at the same time as an overlapping reservation, a block or a return, when processed, then they run one after the other, with no conflicting allocation and no renewal of a returned loan.
- [ ] Given a lost response, stale `version` or member session, when renewal is sent, then a repeat with the same key applies once, a stale request gets 409 and a member gets 403. If the outcome cannot be checked, the app shows "Result unknown".

## Technical Notes
- Endpoint: `POST /api/v1/loans/{id}/renew` with the `Renew` schema (`version`, `new_due_date`) and `Idempotency-Key`. The loan is found through `GET /loans` from US-025.
- Lock `Member`, then `Tool`. `AllocationEngine` extends the upper bound of the loan's allocation. The `guard_allocation` trigger and exclusion constraint check the wider period.
- `Lending` updates `Loan.due_date` and adds a `LoanRenewal`. `original_due_date` is kept for on-time reporting.
- Rules come from `max_renewals` and `renewal_days` in `LendingRuleVersion`. Dates use the `LendingPoint` time zone.

## Tasks
- [ ] Add the `LoanRenewal` migration in `PrimaryDatabase`.
- [ ] Implement the `AllocationEngine` extend operation and the `Lending` renewal rules, with locks, versioning, `LoanRenewal` and `AuditEvent`.
- [ ] Add `POST /loans/{id}/renew` in `ApiService` with the staff-only `IdentityAccess` policy, `IdempotencyRecord` handling and reason codes.
- [ ] Build the renewal action in `WebClient`, with current and new due dates, refusal reasons, result states and `Localisation` keys.
- [ ] Add PostgreSQL tests for `AllocationEngine`: renewal conflicts, reservation, block and return races, limits, overdue loans, daylight-saving days and retries.

## Open Questions
- The site's renewal rule must be settled in Discovery. A rule type that cannot be expressed by `max_renewals` and `renewal_days` needs a design change.
- Assumption: the new date may be at most `renewal_days` after the current due date, and `max_loan_days` does not cap the total length of a renewed loan.
- Which rule version applies is not settled. `Loan` stores none, so the assumption is that the rules current at renewal apply.
- Whether an overdue loan may be renewed is a lending rule not yet defined. The database guard allows it if nothing else conflicts. Assumption: the service refuses it until the site decides.
- If overdue renewal is allowed, how live or saved `late_return` issues close must also be agreed.
- Assumption: a processing restriction refuses renewal, the borrower need not be present and no new acknowledgement is required, even if the loan rules or safety text have changed. These need confirmation.
- Member self-service renewal is not included, because the design allows only volunteers and coordinators to renew.
- Suppressing unsent reminders for the old due date belongs to the E06 story that creates `Reminder`, which must depend on this story or add the hook to it.
