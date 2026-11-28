---
id: US-028
title: Renew an active loan
epic: E04
traces_to: [BR-011, NFR-006]
depends_on: [US-018, US-023]
components: [WebClient, ApiService, Lending, AllocationEngine, PrimaryDatabase, Localisation, POST /api/v1/loans/{id}/renew, GET /api/v1/loans, GET /api/v1/lending-rules, GET /api/v1/operations/{key}, Loan, LoanRenewal, Allocation, ReservationIssue, LendingRuleVersion, ToolBlock, AuditEvent, IdempotencyRecord]
priority: Must
estimate: M
status: Draft
---

# US-028: Renew an active loan

**As a** volunteer, **I want** to renew an active loan when the lending rules allow it, **so that** the due date and availability stay correct.

## Acceptance Criteria
- [ ] Given an active loan eligible under the lending rules, with no block or conflicting allocation, when the volunteer saves an allowed new due date, then the loan's due date and allocation end are updated and a `LoanRenewal` (old date, new date, time, recorder) and audit event are saved in one transaction. The original due date is unchanged and availability reflects the new date.
- [ ] Given a renewal that would exceed the allowed number or length of renewals, when it is submitted, then it is refused with a specific reason and the loan, allocation and renewal history are unchanged.
- [ ] Given a new due date that reaches a later reservation or overlaps an exception allocation, or a tool that is blocked or retired, when renewal is attempted, then it is refused and no reservation is cancelled or changed to make room.
- [ ] Given a returned or lost loan, or a stale loan version, when renewal is submitted, then it returns 409 and nothing changes.
- [ ] Given a renewal submitted at the same time as an overlapping reservation or a block, when both are processed, then the committed state never has overlapping enforced allocations, and no renewal is accepted after the block has committed.
- [ ] Given a lost response, when the volunteer checks the operation or retries with the same idempotency key, then the loan is renewed only once and the original result is returned. An unknown result is never shown as saved.

## Technical Notes
- `POST /api/v1/loans/{id}/renew` (Volunteer, Coordinator) takes `Renew`: `version` and `new_due_date`.
- `AllocationEngine` extends the upper bound of the same `Allocation` after locking `Member` and then `Tool`. A wider period counts as gaining a claim, so the trigger and exclusion constraint check it.
- The service must check `max_renewals` and `renewal_days` from the lending rules. The database does not check them.
- The trigger's overdue check excludes the loan being renewed, so the database alone does not refuse renewing an overdue loan. The service must apply the agreed rule explicitly.
- `Loan.original_due_date` is kept so on-time results can be reported against both dates.

## Tasks
- [ ] Add the `LoanRenewal` migration and model in `Lending`.
- [ ] Add the `AllocationEngine` renewal operation with lock order, lending-rule, block, retirement and conflict checks.
- [ ] Implement `POST /api/v1/loans/{id}/renew` in `Lending` and `ApiService` with version check, history, audit and idempotency.
- [ ] Add `AllocationEngine` integration tests for rule limits, later reservations, exceptions, concurrent reservation and block, overdue renewal, daylight-saving days and repeated requests.
- [ ] Build the `WebClient` renewal action with the current and new due dates, specific refusal reasons, save states and Spanish and Catalan `Localisation` keys.

## Open Questions
- Assumption: the renewal rule is not settled. This includes whether `renewal_days` is a maximum or fixed extension, whether it counts from the current due date or today, and whether `max_loan_days` limits the total loan.
- Assumption: it is not settled whether an overdue loan can be renewed. Until the site decides, refuse it. This is a conservative placeholder, not an agreed business rule. It must be confirmed in Discovery, including what happens to reservation flags if renewal is allowed.
- Assumption: it is not settled whether a rule change affects renewal of existing loans under the old or the current rule version.
- Assumption: it is not settled whether withdrawn eligibility, a processing restriction or a newer loan rules or safety text version prevents renewal or requires a new acknowledgement.
- Assumption: whether the borrower must be present or may ask remotely is not settled. Member self-renewal is not included, because the endpoint is for volunteers and coordinators only.
- Assumption: suppressing unsent reminders for the old due date belongs to the reminder work (US-037), which must use the new due date and test renewal after scheduling.
- Assumption: BR-011 may need rule types that US-018 cannot configure. Any new type found in Discovery needs a revised estimate.
