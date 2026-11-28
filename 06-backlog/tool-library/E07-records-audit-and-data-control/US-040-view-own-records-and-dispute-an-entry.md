---
id: US-040
title: View own records and dispute an entry
epic: E07
traces_to: [BR-019, BR-009, NFR-002]
depends_on: [US-002, US-026, US-039, US-042]
components: [WebClient, ApiService, IdentityAccess, RecordsDataControl, PrimaryDatabase, Localisation, "GET /me", "GET /members/{id}/history", "GET /disputes", "POST /disputes", Member, Loan, ConditionRecord, Acknowledgement, Dispute, AuditEvent]
priority: Must
estimate: M
status: Draft
---

# US-040: View own records and dispute an entry

**As a** member, **I want** to view my own loan and condition records and dispute an entry, **so that** errors can be reviewed.

## Acceptance Criteria
- [ ] Given a signed-in member, when they open their records, then they see their own loan, due date, return and condition facts, with no other person's identity, including that of the staff recorder.
- [ ] Given a member viewing their own loan, condition record or acknowledgement, when they submit a dispute with a statement of up to 2,000 characters, then an open `Dispute` and an `AuditEvent` are saved in one transaction, a saved result is shown and the original record is unchanged.
- [ ] Given a member with disputes, when they list them, then they see only their own, with each one's current status.
- [ ] Given a member who supplies another member's ID or record ID, when they request history or submit a dispute, then the server returns 404 and creates nothing.
- [ ] Given an empty or over-length statement, or a failed save, when the member submits, then no dispute is created, the entered text is kept and the screen shows that it was not saved. If the result is unknown, the screen says so and a retry does not create a duplicate.

## Technical Notes
- `GET /members/{id}/history` (own member), with the member's ID taken from `GET /me`. `GET /disputes` and `POST /disputes` follow `DisputeCreate`: `record_type` is `loan`, `condition_record` or `acknowledgement`.
- `RecordsDataControl` checks that the referenced record belongs to the member, because `Dispute.record_id` has no foreign key.
- A volunteer or coordinator who also borrows sees their own records through their linked member record.
- Member response models contain no other person's identity. `AuditEvent.detail` holds references only, never the statement.
- The form discourages health details and unnecessary personal data.

## Tasks
- [ ] Add the `Dispute` model and migration if not already present.
- [ ] Add `GET /disputes` and `POST /disputes` in `ApiService` and `RecordsDataControl`, with CSRF, record ownership checks, validation, an audit event and duplicate protection.
- [ ] Add the member response model for own history, including the member's disputable acknowledgements.
- [ ] Build the "My records" and dispute screens in `WebClient`, with saved, not-saved and result-unknown states, free-text guidance and `es` and `ca` keys.
- [ ] Add tests for ownership, identity leakage, a staff member as borrower, invalid input and retries.

## Open Questions
- Assumption: a repeat submission is deduplicated by allowing one open dispute per member and record. `POST /disputes` has no idempotency key, but the PRD requires that retries do not create duplicates.
- Assumption: an assisted member without an account raises a dispute with the coordinator, who records it on their behalf after checking identity. The design marks `POST /disputes` as session access but `DisputeCreate` has no `member_id` and does not settle staff-assisted submission. That path needs an agreed API change and is not in this estimate.
- Assumption: the member history response includes acknowledgements. The design allows disputing them but does not say how a member finds them.
- Assumption: there is no time limit for raising a dispute and no automatic notification to the coordinator. Open disputes are found through `GET /disputes`.
- Assumption: BR-009 is met here by giving members access to their own records only, without exposing other people.
