---
id: US-006
title: Record adult eligibility for a member
epic: E01
traces_to: [BR-007, NFR-010]
depends_on: [US-002, US-003, US-005, US-007]
components: [MemberPrivacy, IdentityAccess, ApiService, WebClient, Localisation, GET /members/{id}, PATCH /members/{id}, Member, AuditEvent]
creates: []
priority: Must
estimate: S
status: Draft
---

# US-006: Record adult eligibility for a member

**As a** volunteer, **I want** to record that a member is eligible as an adult before they book or borrow, **so that** the pilot is limited to adults.

## Acceptance Criteria
- [ ] Given a member not yet marked eligible, when a volunteer records eligibility with the method `declaration` or `membership_check`, then the flag, method, check time and recorder are saved and the change is audited.
- [ ] Given a request to mark a member eligible without a valid method, when it is submitted, then it is rejected with 400 and the member stays ineligible.
- [ ] Given a new or ineligible member, when the booking and borrowing eligibility check is evaluated, then it refuses with the specific reason `ineligible`. It passes only for a member currently marked eligible.
- [ ] Given an eligible member, when a volunteer withdraws eligibility, then the eligibility check refuses from that moment and the withdrawal is audited.
- [ ] Given the eligibility screen or request, when someone tries to submit a date of birth, ID number or document copy, then there is no field for it on screen, and the API rejects it with 400 without storing or logging it.
- [ ] Given a signed-in member or a stale `version`, when an eligibility change is attempted, then it is refused (403 or 409 respectively) and nothing changes.

## Technical Notes
- Uses `GET` and `PATCH /api/v1/members/{id}` with `adult_eligible`, `eligibility_method` and `version`.
- `Member` fields: `adult_eligible`, `eligibility_method`, `eligibility_checked_at` and `eligibility_checked_by`. The server sets the time and recorder.
- `MemberPrivacy` exposes the eligibility check as a service interface. `AllocationEngine` calls it under the `Member` row lock in the E03 and E04 stories, which must depend on this story and test refusal on reservation and check-out.
- The eligibility update takes the same `Member` row lock, so later allocation writes are serialised with it (lock order: `Member`, then `Tool`).

## Tasks
- [ ] Extend `PATCH /members/{id}` in `MemberPrivacy` and `ApiService` with eligibility validation, row locking, server-set check details and `AuditEvent` writes.
- [ ] Add the `MemberPrivacy` eligibility check interface with the `ineligible` reason, for later allocation callers.
- [ ] Add the eligibility status, record and withdraw controls to the member screen in `WebClient`, using `GET /members/{id}` and `Localisation` text, without relying on colour alone.
- [ ] Add `MemberPrivacy` and `IdentityAccess` tests for the default state, missing method, withdrawal, forbidden fields, permissions and stale versions.

## Open Questions
- How adult eligibility is checked proportionately, and whether a declaration is enough, needs qualified review.
- Reservations do not exist at this build stage. The PRD says future reservations must be flagged when eligibility is withdrawn. Assumption: an E03 story adds the `ReservationIssue` of kind `eligibility` through `AllocationEngine`, covers withdrawal from then on and tests it. That story needs to be named.
- Assumption: withdrawing eligibility records the time and recorder of the latest change. The previous method stays only as the audit allow-list permits. The design does not say whether a withdrawal reason is needed.
- May a volunteer who also borrows record their own eligibility? Assumption: this is not blocked in version 1; the actor is audited. The controller should confirm.
