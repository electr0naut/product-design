---
id: US-022
title: Resolve affected reservations from a queue
epic: E03
traces_to: [BR-011, BR-008, NFR-006]
depends_on: [US-002, US-003, US-005, US-006, US-007, US-008, US-017, US-018, US-019, US-020, US-021]
components: [AllocationEngine, Reminders, MemberPrivacy, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, GET /reservation-issues, "PATCH /reservations/{id}", POST /follow-ups, "PATCH /members/{id}", PUT /lending-rules, "GET /operations/{key}", Member, Tool, LendingRuleVersion, Reservation, ReservationIssue, Allocation, Loan, ToolBlock, FollowUp, IdempotencyRecord, AuditEvent]
creates: [Reminders, GET /reservation-issues, POST /follow-ups, FollowUp]
priority: Must
estimate: XL
status: Draft
---

# US-022: Resolve affected reservations from a queue

**As a** volunteer, **I want** a queue of reservations affected by late returns, blocks or missed collections, **so that** I can resolve each one and record any contact.

## Acceptance Criteria
- [ ] Given active reservations affected by an overdue loan, an open block or a collection past the configured missed-collection rule, when a volunteer or coordinator opens the queue, then each is listed with its reason, tool, dates and the member's recorded contact channel. Overdue and missed conditions are checked live, and no reservation is cancelled automatically.
- [ ] Given future active reservations, when eligibility is withdrawn or a rule change makes them non-conforming, then an open `eligibility` or `rule_change` issue is saved in the same transaction. The reservations stay, and the same open issue is not duplicated.
- [ ] Given a queue item, when staff record a contact attempt, then the method, outcome, actual time and recorder are saved. A request with both or neither of a loan and a reservation is rejected with 400, and recording contact alone does not resolve the issue.
- [ ] Given a queue item, when staff keep, change or cancel the reservation, or mark an eligible case missed, then the action, outcome, any contact and an audit event are saved together. Cancel and missed release the allocation.
- [ ] Given an overdue loan or open block, when staff try to move or extend an affected reservation, then the server returns 409 and nothing changes. Narrowing or cancelling it succeeds. A change that overlaps another allocation is also refused.
- [ ] Given a reservation whose blocking condition remains, when staff choose keep, then the outcome is recorded but the reservation stays flagged and does not authorise check-out.
- [ ] Given a stale `version`, a repeated request or a member session, when queue actions are attempted, then a stale action gets 409, a repeat with the same key is applied once, and a member cannot view the queue or record follow-up (403).

## Technical Notes
- Endpoints: `GET /api/v1/reservation-issues`, `PATCH /api/v1/reservations/{id}` (`keep`, `change`, `cancel`, `mark_missed`, `contact_method`, `outcome`, `version`) and `POST /api/v1/follow-ups`.
- Only `AllocationEngine` writes `ReservationIssue` and `Allocation`. It exposes one flagging operation for issue kinds `late_return`, `block`, `missed`, `retired`, `eligibility`, `rule_change` and `exception`. The block, retirement and reconciliation stories call it inside their own transactions.
- This story connects eligibility withdrawal through `PATCH /members/{id}` and rule changes through `PUT /lending-rules`. It is the E03 story that US-006 asks to be named.
- A date change locks `Member`, then `Tool`, and passes through the lending rules, constraint and guard.
- The `Reminders` module owns `FollowUp`. Contact entered with a resolution is saved through its service interface in the same transaction.
- Open issues are unique per reservation and kind. Tests create blocks and overdue loans with fixtures.

## Tasks
- [ ] Add the `AllocationEngine` flagging operation and the queue query with live overdue and missed checks, and expose it through `GET /reservation-issues`.
- [ ] Add the `FollowUp` migration, set up `Reminders`, and add `POST /follow-ups` with validation, idempotency and `AuditEvent`.
- [ ] Add `eligibility` flagging to the `PATCH /members/{id}` transaction between `MemberPrivacy` and `AllocationEngine`.
- [ ] Add `rule_change` flagging to the `PUT /lending-rules` transaction in `AllocationEngine`.
- [ ] Extend `PATCH /reservations/{id}` with `keep`, `change` and `mark_missed`, including contact recording, locks, versions and audit.
- [ ] Build the queue, contact entry and resolution actions in `WebClient`, with `Localisation` keys and no reliance on colour alone.
- [ ] Add PostgreSQL tests for `AllocationEngine` covering overdue chains, refused moves, narrowing, duplicate flags, retries and role access.

## Open Questions
- This is XL. Proposed split: (1) flagging, queue and live conditions; (2) contact recording and resolution actions; (3) eligibility and rule-change flagging. Add the new story IDs to the PRD story map before splitting.
- Assumption: `missed_collection_days` counts local days after the reservation's start date. `mark_missed` is refused before that point, and staff must mark it; nothing marks it automatically.
- Assumption: live `late_return` and `missed` items need no scheduled job and the queue read writes nothing. An issue row is saved when staff first act. A live item disappears if its condition ends before then.
- Assumption: which later reservations a late return affects includes all active ones for that tool, as the design describes flagging existing later reservations. Confirm the effects in Discovery.
- Assumption: `keep` closes an issue only when its blocking condition is gone, or for `rule_change`, where it records that the existing reservation stays. A kept `rule_change` still allows collection. A retired tool's reservation can only be cancelled. How a saved issue closes when its cause clears without staff action is not settled.
- Assumption: a changed reservation must meet the current rules, including when it is narrowed. Whether a non-conforming reservation may be narrowed and stay non-conforming needs a decision.
- The pilot's contact methods and outcome wording are not defined. Staff should be told not to enter health details or unnecessary personal data.
- `Reminder` does not exist yet. Assumption: `FollowUp.reminder_id` is nullable here and rejected if supplied. The E06 story that creates `Reminder` adds its foreign key and enables it. E06 stories, including US-038, must depend on this story and not recreate `Reminders`, `FollowUp` or `POST /follow-ups`.
- E05 block stories, including US-032, and the E08 exception stories must depend on this story and call its flagging operation. US-009 should add this story to `depends_on` and use the same operation for `retired`, without building a second one. Its note saying US-032 creates `ReservationIssue` needs updating; US-017 creates it.
- Flagged check-out refusal, including a live recheck of late and missed conditions, must be implemented and tested in US-023.
