---
id: US-038
title: Block a tool immediately from a member's safety report
epic: E05
traces_to: [BR-017, BR-008, NFR-015]
depends_on: [US-034, US-037]
components: [Safety Module, Availability Engine, Reservation Module, Audit Module, Web Client, Localisation Module, /api/tools/{id}/reports, SafetyReport, ToolStatusEvent, ReservationFlag, Tool, AuditEvent, IdempotencyKey]
creates: []
priority: Should
estimate: S
status: Draft
---

# US-038: Block a tool immediately from a member's safety report

**As a** member, **I want** my safety report to block the tool immediately, **so that** nobody else can borrow it while it is checked.

## Acceptance Criteria
- [ ] Given a signed-in member submits a safety report, when it is saved, then the report, an `unsafe` block, the status event, reservation flags and audit event commit together before confirmation is shown, with no volunteer approval needed.
- [ ] Given a member request supplies a block status other than `unsafe`, or none, when it is processed, then the tool is never saved with a weaker or missing block. The request is either refused with nothing saved or applied as `unsafe`.
- [ ] Given the save fails or times out, when the member sees the result, then no confirmation is shown, they are told in their language to treat the tool as not blocked and to contact the lending point, and a retry with the same idempotency key creates no second report.
- [ ] Given another user is reserving or checking out the tool at the same time, when the safety report is processed, then no allocation or loan commits after the block, and affected reservations that committed before it are flagged.
- [ ] Given the tool has future reservations or is on loan, when the member receives confirmation, then no other person's identity, loan ID or reservation ID is shown, and an on-loan tool stays recorded as on loan.
- [ ] Given a member's safety report has blocked a tool, when the member tries to release it, then the request is refused.

## Technical Notes
- This reuses the atomic block from US-034 through `POST /api/tools/{id}/reports`, with `kind=safety`. The server sets `unsafe`.
- The Availability Engine tool lock and `ReservationFlag` handling stay the same. Release stays under US-036.
- The form keeps the not-an-emergency-channel warning, health-detail warning, privacy notice link and member rate limits from US-037.
- A member-facing failure message must not claim that a block or paper hold exists.

## Tasks
- [ ] Allow member safety reports in the Safety Module, with the server setting `unsafe` and using the existing atomic block.
- [ ] Add the safety option, confirmation and failure message to the Web Client member form, in Spanish and Catalan.
- [ ] Add tests for block-status tampering, rollback, retries, response privacy and refused release.
- [ ] Add PostgreSQL race tests for member safety reports against reservations and check-outs.

## Open Questions
- It is not settled how volunteers are promptly told about a member's report, affected reservations or the need to warn a current borrower. Assumption: they appear in volunteer views, with a documented manual check until US-039 ships. A volunteer must see the borrower prompt, which must not be shown to the reporting member.
- The wording and contact route shown to a member after a failed save are not set. They depend on the T-12 runbook.
- It is not settled how misuse is handled beyond signed-in access, attribution, rate limits and authorised release. Assumption: no automated action is taken against a member.
- The rate limit must not silently stop a real safety report. Assumption: a limited request clearly says nothing was recorded and gives the manual contact route.
- This story is Should and unfunded. Promotion needs an estimate.
