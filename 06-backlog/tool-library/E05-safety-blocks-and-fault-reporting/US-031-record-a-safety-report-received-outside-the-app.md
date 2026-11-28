---
id: US-031
title: Record a safety report received outside the app
epic: E05
traces_to: [BR-013, BR-012]
depends_on: [US-005, US-030, US-032]
components: [WebClient, ApiService, SafetyControl, AllocationEngine, EG-Safety, POST /tools/{id}/blocks, GET /operations/{key}, SafetyReport, ToolBlock, Member, LendingPoint, AuditEvent, IdempotencyRecord, RecoveryLedger]
priority: Must
estimate: M
status: Draft
---

# US-031: Record a safety report received outside the app

**As a** volunteer, **I want** to record a safety report received outside the app, **so that** the tool is blocked immediately and receipt is documented.

## Acceptance Criteria
- [ ] Given a safety report received in person or by phone, email, paper or another route, when a volunteer or coordinator records its source, description and received time, then the `SafetyReport` and a `reported_unsafe` `ToolBlock` are saved in one transaction with no review step, and the tool shows as blocked.
- [ ] Given the report was received earlier than it is entered, when it is saved, then the block's effective time is the received time, and the time of entry is kept separately.
- [ ] Given the reporter has already been told the report was received, when the volunteer includes the confirmation time, then it is stored with the report. If none is entered, the app shows receipt as not confirmed and never fills in a time.
- [ ] Given the tool is already blocked or on loan, when another safety report is recorded, then a separate report and open block are saved, earlier ones are unchanged and the loan can still be returned.
- [ ] Given the save fails, when the volunteer sees the result, then the app says the block was not saved, keeps the entered data and instructs them to mark the physical tool and fallback list, withhold the tool and record the report on paper.
- [ ] Given the save result is unknown, when the volunteer checks or retries with the same idempotency key, then no duplicate report or block is created. Until it is confirmed, the app tells them to withhold the tool.

## Technical Notes
- `POST /api/v1/tools/{id}/blocks` with the optional `report` object (`ManualReport`): `source`, `reporter_member_id`, `description`, `received_at`, `receipt_confirmed_at`. Roles are volunteer and coordinator, with CSRF protection and an `Idempotency-Key`.
- `SafetyReport` also needs `tool_id`, `safety_concern` and `responsible_person`. `ToolBlock.safety_report_id` links the two records, `applied_at` is the entry time and `effective_at` is the receipt time.
- Reuses the US-032 block service. Warnings and ledger shipping follow, and their failure never undoes the block.
- `reporter_member_id` is optional. Audit detail holds references only, with no names or description text.
- `GET /api/v1/operations/{key}` supports the unknown-result check.

## Tasks
- [ ] Extend `POST /tools/{id}/blocks` and `SafetyControl` to validate the `ManualReport` and save it with the `ToolBlock` and `AuditEvent` atomically.
- [ ] Add tests for rollback, received and entry times, optional reporter, repeat reports, reused idempotency keys and role refusal.
- [ ] Build the `WebClient` manual report form, with free-text guidance, the not-emergency notice and reporter selection from member records.
- [ ] Add the saved, not-saved and unknown states with the physical-tool and paper instructions, in Spanish and Catalan.
- [ ] Draft the one-page procedure for receiving a report, confirming receipt and handling a failed save, including the fallback contact.

## Open Questions
- The design accepts `receipt_confirmed_at` only when the report is created and has no endpoint to add it later. The PRD flow confirms receipt after recording. Assumption: the volunteer confirms receipt to the reporter before saving only if this does not delay the save. Otherwise a later-confirmation action is needed, which requires a design change and must be settled before build. Recording the block must never wait for confirmation.
- Assumption: the server sets `responsible_person` from the configured safety contact. The API does not accept it, and the handover to the fallback contact is not defined.
- Assumption: recording through this route always uses `reported_unsafe` and `safety_concern = true`. A non-safety fault is handled as an ordinary block under US-032.
- The block starts in the system only when it is saved, even though `effective_at` is earlier. Assumption: any reservation or loan made between receipt and entry is reviewed as an incident when it concerns a blocked tool. The process for finding these is not defined.
- Reporters who are not members have no identity or contact field. Assumption: no extra personal data is collected, and any follow-up detail stays in the approved manual record.
- Assumption: `received_at` cannot be in the future, and `receipt_confirmed_at` cannot be before `received_at`.
- If the failure is a loss of service, the paper record is entered later under US-049.
