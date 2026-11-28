---
id: US-018
title: Set the lending rules
epic: E03
traces_to: [BR-011]
depends_on: [US-002, US-003, US-007]
components: [AllocationEngine, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, GET /lending-rules, PUT /lending-rules, LendingRuleVersion, LendingPoint, AuditEvent]
creates: [AllocationEngine, GET /lending-rules, PUT /lending-rules, LendingRuleVersion]
priority: Must
estimate: M
status: Draft
---

# US-018: Set the lending rules

**As a** coordinator, **I want** to set the loan period, collection hours and booking limits, **so that** the system applies our agreed lending rules.

## Acceptance Criteria
- [ ] Given an MFA-verified coordinator, when they save a complete and valid set of rules, then a new numbered rule version is saved with its creator and an audit event. Earlier versions remain unchanged.
- [ ] Given saved rules, when any signed-in user reads them, then the current values and version are returned.
- [ ] Given a missing field, a value below the design's minimum, an invalid weekday or reminder hour, or no choice for `missing_safety_text_blocks`, when the rules are saved, then the server returns 400 and the current version stays in force. The setting has no default.
- [ ] Given two coordinators editing the same version, when the second saves with the stale `version`, then the server returns 409, nothing changes, and the entered values stay on screen.
- [ ] Given a member or volunteer, when they try to change the rules, then the server returns 403 and nothing changes.
- [ ] Given no rules have been configured, when the rules are read, then the response says they are not configured and the system does not supply default values.

## Technical Notes
- Endpoints: `GET` and `PUT /api/v1/lending-rules`. Writes need the session, CSRF token and coordinator role.
- `LendingRuleVersion` holds `number`, `rules` and `created_by`. The fields are those in the `LendingRules` schema: `max_loan_days`, `max_advance_days`, `max_active_reservations`, `max_renewals`, `renewal_days`, `collection_hours`, `missed_collection_days`, `reminder_hour`, `overdue_repeat_limit` and `missing_safety_text_blocks`.
- `LendingPoint` supplies the time zone. The new version and `AuditEvent` commit together.
- This story stores the rules. US-019 applies the booking limits, and US-022 flags reservations that no longer conform after a change. Renewal, safety text and reminder rules are applied by their own stories.

## Tasks
- [ ] Add the `LendingRuleVersion` migration in `PrimaryDatabase` and set up the `AllocationEngine` module with rule read and publish operations.
- [ ] Add `GET /lending-rules` and `PUT /lending-rules` in `ApiService` with validation, version checks, role checks and `AuditEvent`.
- [ ] Build the coordinator rules form and the read-only rules view in `WebClient`, with `Localisation` keys and input kept after errors.
- [ ] Add `AllocationEngine` and `IdentityAccess` tests for validation, stale versions, the role matrix and version history.

## Open Questions
- The pilot values for the loan period, collection hours, booking limits, missed-collection rule, renewals and late-return effects must come from Discovery. Rule types that Discovery has not defined are not covered.
- Whether missing safety text blocks lending must be chosen by the site before Gate C.
- Assumption: before the first version is saved, `GET` returns 404, the first `PUT` sends `version: 0`, and booking is refused. The design settles none of these.
- Assumption: closing time must be later than opening time. Holidays, one-off closures and several opening periods in one day have no settled behaviour.
- Backlog ownership assumption: this is the earliest story that needs `AllocationEngine`, so it creates the module. The US-009 note naming US-019 needs updating.
