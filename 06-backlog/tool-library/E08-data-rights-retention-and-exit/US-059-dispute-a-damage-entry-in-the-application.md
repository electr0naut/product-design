---
id: US-059
title: Dispute a damage entry in the application
epic: E08
traces_to: [BR-020, BR-012, NFR-005]
depends_on: [US-002, US-006, US-031, US-034, US-044, US-054, US-058, US-066]
components: [Privacy Operations Module, Privacy API, /api/me/disputes, Records Module, "/api/records/{id}/corrections/{correctionId}", CorrectionOrDispute, ConditionRecord, SafetyReport, Loan, AuditEvent, IdempotencyKey, Loan Text Module, Localisation Module, Web Client]
creates: [/api/me/disputes]
priority: Should
estimate: M
status: Draft
---

# US-059: Dispute a damage entry in the application

**As a** member, **I want** to dispute a damage entry in the application, **so that** my account of it is recorded for human review.

## Acceptance Criteria
- [ ] Given a damage entry on my own loan, when I submit my account of it, then a dispute is saved with my reason and the time, the original entry is unchanged, an AuditEvent is written and I see confirmation only after the save.
- [ ] Given a saved dispute, when an authorised person with `view_records` reviews it, then they can record an outcome and reason through the US-044 flow, and no outcome is decided automatically.
- [ ] Given a target that is not mine, does not exist or is not a disputable entry, when I submit a dispute, then it is refused and nothing about another person's record is revealed.
- [ ] Given the save fails or times out, when I see the result, then it is not shown as confirmed, my text is kept and a retry with the same key creates only one dispute.
- [ ] Given I open the dispute form, when it is shown, then it links the privacy notice, warns me not to enter health details and uses my selected language.

## Technical Notes
- `POST /api/me/disputes` uses `CorrectionCreate` with `kind: dispute` and a required `target_id`. It requires a member session, CSRF protection and `Idempotency-Key`.
- The server checks that the target belongs to one of the member's own loans, applying privacy-state rules.
- CorrectionOrDispute stores `original_value`. Review uses `PATCH /api/records/{id}/corrections/{correctionId}` with a version check.
- The dispute changes no member standing, score, fault judgement or tool block.

## Tasks
- [ ] Add `POST /api/me/disputes` to the Privacy API, using the Records Module to create CorrectionOrDispute, with ownership checks, idempotency and audit.
- [ ] Check that disputes from `/api/me/disputes` can be reviewed through the Records Module and `/api/records/{id}/corrections/{correctionId}`.
- [ ] Add the Web Client dispute form and status on the loan history view, linking the privacy notice from the Loan Text Module.
- [ ] Add Spanish and Catalan form text and warnings to the Localisation Module.
- [ ] Add tests for ownership, target types, retries, immutability of the original and review.

## Open Questions
- "Damage entry" is not defined. Assumption: it means a condition record with result `issue` on the member's loan, or a damage-related fault report linked to that loan. SafetyReport has no loan link in the design, so the rule for matching a report to a member must be settled. Until then, assume only condition records can be disputed.
- US-058 may withhold condition notes. The controller must decide how much of the disputed entry a member can see.
- The design has no queue or notification for new disputes. Assumption: reviewers find them in the loan records. Confirm who reviews them, how they learn of them and any response time.
- It is not settled whether members see the review outcome and reason, can add to a dispute or can have several open disputes on one entry. Assumption: they see its open or decided status, and only one dispute per entry can be open.
- The reason limit of 1,000 characters comes from the design contract.
