---
id: US-040
title: View own loan and condition records and dispute an entry
epic: E07
traces_to: [BR-019, BR-009]
depends_on: [US-002, US-005, US-007, US-019, US-023, US-025, US-026, US-028, US-039]
components: [RecordsDataControl, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, "GET /members/{id}/history", GET /me, GET /disputes, POST /disputes, "GET /operations/{key}", Account, Member, Tool, Loan, LoanRenewal, ConditionRecord, Acknowledgement, Dispute, IdempotencyRecord, AuditEvent]
creates: [GET /disputes, POST /disputes, Dispute]
priority: Must
estimate: L
status: Draft
---

# US-040: View own loan and condition records and dispute an entry

**As a** member, **I want** to view my own loan and condition records and dispute an entry, **so that** errors can be reviewed.

## Acceptance Criteria
- [ ] Given a signed-in person linked to a member record, when they open their history, then they see only their own loans, renewals and condition records, with no other person's identity in any field the system generates.
- [ ] Given one of their own loan or condition records, when they submit a dispute with a statement of up to 2,000 characters, then an open `Dispute` and an audit event are saved together. The record is unchanged, and the app clearly shows that the dispute was saved.
- [ ] Given a submitted dispute, when the member lists their disputes, then they see their own statement and status only.
- [ ] Given another member's ID, record ID or dispute, when a member requests its history, disputes it or lists it, then the server returns nothing about it. A direct request returns 404.
- [ ] Given an empty or too long statement, or a failed save, when the member submits, then no dispute is created, the entered text is kept and the app says it was not saved.
- [ ] Given a response was lost, when the same submission is retried with the same idempotency key, then only one dispute exists.

## Technical Notes
- Endpoints: `GET /api/v1/members/{id}/history` (own-member access), `GET /api/v1/disputes` and `POST /api/v1/disputes` with `DisputeCreate`.
- `record_type` is `loan`, `condition_record` or `acknowledgement`. The server derives `Dispute.member_id` from the disputed record and checks that it matches the signed-in member.
- Volunteers and coordinators use their own linked member record to dispute. Coordinators can list all disputes at this lending point.
- `AuditEvent` holds references only, never the statement. Cookie-authenticated writes need CSRF protection.
- Discourage health details and unnecessary personal data next to the statement field.

## Tasks
- [ ] Add the `Dispute` migration in `PrimaryDatabase`.
- [ ] Extend `GET /members/{id}/history` in `ApiService` and `RecordsDataControl` with own-member access and a member response model.
- [ ] Add `POST /disputes` with record ownership checks, validation, `IdempotencyRecord` handling and `AuditEvent`.
- [ ] Add `GET /disputes` with pagination, own-record filtering for members and full listing for coordinators.
- [ ] Build the member history, dispute form and dispute status screens in `WebClient`, with privacy guidance, saved-state handling and `Localisation` keys.
- [ ] Add ownership, identity-leakage, validation and retry tests for `RecordsDataControl` and `IdentityAccess`.

## Open Questions
- The design lists `Acknowledgement` as disputable, but basic history does not list acknowledgements. Assumption: the API accepts a member's own acknowledgement. The screens offer disputes only on loan and condition entries.
- The design does not require an idempotency key for disputes, but the PRD says a retry must not create a duplicate. Assumption: `POST /disputes` accepts `Idempotency-Key` and `WebClient` always sends it.
- How an assisted member without an account sees records or raises a dispute is not settled. `POST /disputes` has no on-behalf rule. Assumption: they use a documented manual process with the coordinator, which needs controller approval.
- Whether more than one open dispute per record is allowed is not settled. Assumption: it is allowed.
- Whether a coordinator is notified of a new dispute, and any response deadline, are not settled. Assumption: no notification is sent. The coordinator's list is built in US-041.
- Free-text condition notes may name another person. Whether members see notes unredacted needs a controller decision before Gate B. Assumption: notes are shown as recorded, and volunteers are told not to name others.
