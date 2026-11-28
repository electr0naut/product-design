---
id: US-039
title: View basic loan and condition history by tool or member
epic: E07
traces_to: [BR-019, NFR-002, NFR-010]
depends_on: [US-002, US-003, US-005, US-007, US-008, US-017, US-023, US-025, US-028]
components: [RecordsDataControl, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, "GET /members/{id}/history", "GET /tools/{id}/history", GET /members, "GET /members/{id}", GET /tools, "GET /tools/{id}", LendingPoint, Member, Tool, Loan, LoanRenewal, ConditionRecord]
creates: [RecordsDataControl, "GET /members/{id}/history", "GET /tools/{id}/history"]
priority: Must
estimate: L
status: Draft
---

# US-039: View basic loan and condition history by tool or member

**As a** coordinator, **I want** to view basic loan and condition history by tool or member, **so that** I can check facts without automated judgements.

## Acceptance Criteria
- [ ] Given a signed-in coordinator who has passed MFA, when they open a member's or a tool's history, then they see a paginated list of recorded loans. Each entry shows the tool, borrower, time out, original and current due dates, renewals, return time, any recorded loss outcome, and the check-out and check-in condition results and notes, with times in the lending point's time zone.
- [ ] Given any history view, when it is shown, then it contains only recorded facts. It has no score, ranking, fault finding, penalty or ban suggestion. A missing return or condition record is shown as not recorded, never as "no issue".
- [ ] Given a retired tool or a member whose access was removed, when a coordinator opens its history, then the earlier loans and condition records are still shown.
- [ ] Given a volunteer, when they open a tool's history, then they see its condition history, with borrower identity limited by the server's role policy. When they request a member's history other than their own, then the request is refused and returns no records.
- [ ] Given a signed-out caller, or a member calling a tool's history, when the request is made, then the server returns 401 or 403 respectively and no history data. A coordinator requesting an unknown ID gets 404.

## Technical Notes
- Endpoints: `GET /api/v1/members/{id}/history` and `GET /api/v1/tools/{id}/history`, cursor-paginated (default 25, maximum 100), with `Cache-Control: no-store`.
- `RecordsDataControl` reads `Loan`, `LoanRenewal` and `ConditionRecord`. It does not write loan or allocation data.
- Use separate response models by role, so restricted fields are never serialised. Ownership and role checks are part of each query and join the CI role matrix.
- The member history endpoint is built for coordinator access here. US-040 adds own-member access.
- Add `(member_id, checked_out_at)` and `(tool_id, checked_out_at)` indexes only if query plans need them.
- NFR-010: show only the member data needed for the factual check, with no contact values. Logs hold no names or notes.

## Tasks
- [ ] Set up the `RecordsDataControl` module with history read queries over `Loan`, `LoanRenewal` and `ConditionRecord` in `PrimaryDatabase`, checking query plans.
- [ ] Add `GET /members/{id}/history` in `ApiService` and `RecordsDataControl` with coordinator policy, pagination and its response model.
- [ ] Add `GET /tools/{id}/history` in `ApiService` and `RecordsDataControl` with separate coordinator and volunteer response models.
- [ ] Build the member and tool history views in `WebClient`, reached from the member and tool screens, with `Localisation` keys and accessible lists.
- [ ] Add role-matrix, identity-leakage, retired-tool, missing-data and pagination tests for `RecordsDataControl` and `IdentityAccess` policies.

## Open Questions
- Assumption: as the earliest E07 story, this one creates the `RecordsDataControl` module. Later E07 stories depend on it directly or indirectly.
- Which borrower identity a volunteer may see in tool history is not settled. The PRD gives volunteers "active loans, reservations and tool condition history". Assumption: the borrower is shown only for an open loan and omitted from past entries. Free-text condition notes may still name people.
- Assumption: volunteers see active loans and reservations through the existing desk screens. This story adds no volunteer view of member history.
- Assumption: "basic history" means loans, renewals and condition records. Acknowledgements, safety reports, blocks and reservations that never became loans are not listed. US-027 suggested history might be how a coordinator finds an older acknowledgement, which still needs a design decision.
- Richer browsing and filtering (BR-020) is out of scope.
- Whether viewing history must be audited is not settled. Assumption: staff reads are not audited. Vendor support reads under a grant belong to US-055.
- No story owns lost-tool closure (`POST /loans/{id}/loss`). Assumption: the loss outcome is tested with fixtures until it has an owner.
