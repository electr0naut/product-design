---
id: US-006
title: Record adult eligibility before booking or borrowing
epic: E01
traces_to: [BR-007, NFR-010]
depends_on: [US-005]
components: [MemberPrivacy, AllocationEngine, WebClient, Localisation, /api/v1/members/{id}, Member, AuditEvent]
priority: Must
estimate: S
status: Draft
---

# US-006: Record adult eligibility before booking or borrowing

**As a** volunteer, **I want** to record that a member is eligible as an adult before they book or borrow, **so that** the pilot is limited to adults.

## Acceptance Criteria
- [ ] Given a new member record, when no eligibility check has been recorded, then the member is shown as not eligible and the eligibility check used by booking and lending returns not eligible.
- [ ] Given an adult declaration or the association's membership check, when a volunteer records the member as eligible with method `declaration` or `membership_check`, then the flag, method, server time and recorder are saved and audited, without asking for a date of birth or ID.
- [ ] Given a request that sets eligibility to true without a valid method, or sends age, date of birth or ID data, when it is submitted, then it returns 400 and eligibility is unchanged.
- [ ] Given a stale `version` or a caller who is not a volunteer or coordinator, including a member trying to set their own flag through a member account, when eligibility is submitted, then it returns 409 or 403 respectively and nothing changes.
- [ ] Given an eligible member, when staff withdraw eligibility, then the change is saved and audited, and any later eligibility check returns not eligible.

## Technical Notes
- `PATCH /api/v1/members/{id}` with `version`, `adult_eligible` and `eligibility_method`. The server sets `eligibility_checked_at` and `eligibility_checked_by`; clients cannot supply them.
- Lock the `Member` row with `FOR NO KEY UPDATE`. Allocation writes lock `Member` and then `Tool`, so an eligibility change cannot race a booking.
- `MemberPrivacy` exposes the eligibility check through a service interface. `AllocationEngine` must call it when reserving and checking out (E03 and E04). The database allocation trigger does not check eligibility, so service tests are required.
- Only `AllocationEngine` writes `ReservationIssue`. Withdrawal with future reservations must flag them with kind `eligibility`, not cancel them.
- Audit detail holds allow-listed keys only.

## Tasks
- [ ] Add cross-field validation and server-set check fields to eligibility updates in `MemberPrivacy`, with row locking and audit events.
- [ ] Provide the eligibility service interface for `AllocationEngine`, including the withdrawal notification used for reservation flagging.
- [ ] Add the eligibility status and record or withdraw controls to the `WebClient` member view.
- [ ] Add tests for the default state, invalid input, role refusal, version conflict and withdrawal.

## Open Questions
- The proportionate way to check adult eligibility, and what a declaration must say or retain, need qualified review.
- Reservations do not exist when this story is built. **Assumption:** the E03 story that creates `Reservation` implements `eligibility` flagging behind this interface, with an integration test, and US-022 shows it in the queue. This PRD case must be assigned before Gate C. Booking and check-out refusal must likewise be tested in US-019, US-021, US-023 and US-024.
- **Assumption:** Withdrawal sets the flag to false and records the withdrawal time and recorder. The design does not say whether a method is required or what happens to the earlier method.
- Whether a volunteer may record their own eligibility on their member record, and who may withdraw it, are not settled. **Assumption:** any volunteer or coordinator may withdraw it.
- Effects on a loan already open when eligibility is withdrawn are not defined. **Assumption:** the loan stays recorded and can be returned.
