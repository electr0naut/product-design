---
id: US-022
title: Resolve affected reservations queue
epic: E03
traces_to: [BR-011, BR-008, NFR-006]
depends_on: [US-018, US-019, US-020, US-021, US-023, US-025, US-032]
components: [WebClient, ApiService, AllocationEngine, Lending, SafetyControl, Reminders, JobRunner, EG-Reservations, EG-FollowUp, GET /reservation-issues, "PATCH /reservations/{id}", POST /follow-ups, ReservationIssue, Reservation, Allocation, Loan, ToolBlock, LendingRuleVersion, FollowUp, Job, AuditEvent, IdempotencyRecord]
priority: Must
estimate: XL
status: Draft
---

# US-022: Resolve affected reservations queue

**As a** volunteer, **I want** a queue of reservations affected by late returns, blocks or missed collections, **so that** I can resolve each one and record any contact.

## Acceptance Criteria
- [ ] Given a loan becomes overdue, a block is applied, or a reservation meets the configured missed-collection condition, when the flagging operation runs, then each affected active reservation appears in the volunteers' queue with its reason, tool, dates and member. There is at most one open issue per reservation and kind, and nothing is cancelled automatically. A block flags reservations in the same transaction that applies it.
- [ ] Given a queued reservation, when a volunteer records contact and then keeps or cancels it, or marks it missed, then the method, time, outcome and recorder are saved and audited. Cancel and mark missed release the allocation.
- [ ] Given a volunteer changes a queued reservation, when the new dates pass all booking checks, then the reservation and allocation are updated together. If the dates conflict, or would move or extend a claim on a blocked or overdue tool, the API returns 409 and the original reservation, allocation and issue stay unchanged. Narrowing the claim remains allowed.
- [ ] Given a reservation is kept while its tool is still blocked or the late return is unresolved, when anyone checks whether it can be collected, then it does not authorise check-out. The late-return condition is rechecked live, even if its issue was marked resolved or the flagging job has not run.
- [ ] Given two volunteers act on the same reservation, or a response is lost, when a stale `version` or the same idempotency key is sent, then the stale action gets 409, and the repeat returns the original result without a second change or contact record.
- [ ] Given a signed-in member, when they request the queue or try keep, change or mark missed, then the server refuses and shows no other person's data.

## Technical Notes
- `GET /reservation-issues` is for volunteers and coordinators. `PATCH /reservations/{id}` takes `keep`, `change`, `cancel` or `mark_missed`, with `version`.
- Only `AllocationEngine` writes `ReservationIssue` and `Allocation`. `SafetyControl` and `Lending` call its service interface.
- Booking safety does not depend on a scheduled job: the guard calculates overdue status at transaction time. The queue's rows do need something to create them.
- A change that gains a claim passes through the guard from US-019. Releasing or narrowing a claim always passes.
- `FollowUp` (`POST /follow-ups`) takes exactly one of `loan_id` or `reservation_id`.
- Resolving a queue entry never releases a block, and listing a person here does not count as a safety warning. US-033 covers warnings.

## Tasks
- [ ] Add an idempotent flag operation to `AllocationEngine`, and connect it to block application in `SafetyControl`, with rollback and duplicate tests.
- [ ] Add late-return and missed-collection flagging as a `JobRunner` job that calls `AllocationEngine`, with live rechecks and daylight-saving tests. Connect return handling in `Lending` so that changed conditions are reflected.
- [ ] Flag active reservations that a new `LendingRuleVersion` makes non-conforming (`rule_change`), without cancelling them or replacing their stored rule version.
- [ ] Add `GET /reservation-issues` to `ApiService`, with pagination, staff-only access and only the member data needed for contact.
- [ ] Implement `keep`, `change`, `cancel` and `mark_missed` in `AllocationEngine` and `ApiService`, with version, idempotency and audit.
- [ ] Add reservation contact recording through `Reminders` and `POST /follow-ups`, reusing it if it already exists.
- [ ] Build the queue, resolve actions and contact form in `WebClient`, with text labels for each reason and clear saved, not-saved and unknown states.
- [ ] Add end-to-end tests for overdue reservation chains, blocks racing changes, concurrent resolution and refusal to authorise check-out.

## Open Questions
- Too large for 3 days (XL). Assumption: split it into (a) the flag operation with block and rule-change triggers; (b) late-return and missed-collection jobs; (c) the queue API and screen; and (d) resolve actions, contact recording and end-to-end tests. Do (a) first, then (b) and (c), then (d), and re-estimate each. New story IDs need a PRD story map update.
- The missed-collection rule and the effects of late returns are for Discovery. Assumption: after `missed_collection_days` the job only flags the reservation, and a volunteer decides whether to mark it missed. How days and collection hours are counted is not settled.
- It is not settled whether `keep` closes an issue while its cause remains. Assumption: it records the contact and decision, and the entry stays open until the cause is gone. It is also not settled how each issue kind closes when a block is released, a late tool is returned or a rule changes again.
- Assumption: the design does not say what creates `late_return` and `missed` issues or how often. This story proposes the `JobRunner` job. The frequency needs agreement.
- It is not settled whether contact is stored in `FollowUp`, in the `contact_method` and `outcome` fields of `ReservationPatch`, or both. Assumption: `FollowUp` is the single contact record. If the contact and resolution must save together, the API needs a change. Whether contact is mandatory for every resolution is also unsettled; assumption: it is optional, because contact may not be possible.
- The design also has `retired`, `eligibility` and `exception` issue kinds. Assumption: the queue displays any kind, but the stories that own retirement, eligibility changes and reconciliation connect those triggers, using the flag operation. The backlog owner must confirm that US-006, US-009 and US-049 or US-050 cover this, and check their dependencies for cycles.
- US-023, US-025 and US-032 must not depend on this story. Their flows should work first, and this story then connects the flagging to them. The backlog owner should check this when E04 and E05 are expanded, including whether check-out in US-023 needs `ReservationIssue` from US-020.
- Assumption: NFR-006 was added to the PRD story map traces because changing a flagged reservation must not create a conflicting allocation.
