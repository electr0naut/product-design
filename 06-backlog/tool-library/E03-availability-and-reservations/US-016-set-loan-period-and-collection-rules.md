---
id: US-016
title: Set loan period and collection rules
epic: E03
traces_to: [BR-005, NFR-005]
depends_on: [US-001, US-003]
components: [Reservation Module, Web Client, API Application, Identity Module, Audit Module, /api/lending-rules, LendingRules, AuditEvent]
creates: [Reservation Module, /api/lending-rules, LendingRules]
priority: Must
estimate: M
status: Draft
---

# US-016: Set loan period and collection rules

**As a** lending-point administrator, **I want** to set the agreed loan period, collection rule and missed-collection rule, **so that** reservations and due dates follow our practice.

## Acceptance Criteria
- [ ] Given an MFA-verified administrator, when they save a loan period, collection window, missed-collection rule, shorter walk-in setting and time zone, then a new LendingRules version is stored with who set it and when it takes effect
- [ ] Given no rules have been saved, when any signed-in user reads the rules, then the response and screen show that they are not set, reservations are reported as disabled and no default values are filled in
- [ ] Given a required value is missing or invalid (for example a loan period under 1 day, a negative collection window or an unknown time zone), when the administrator saves, then nothing is stored, the invalid fields are identified and the entered values stay on the form
- [ ] Given rules already exist, when the administrator changes them, then a new version is added and earlier versions stay unchanged, so records that reference an earlier version keep it
- [ ] Given a member, a volunteer or an administrator session without a verified second factor, when they try to write the rules, then the server refuses and the rules do not change
- [ ] Given a successful change, when it is committed, then an attributable, timestamped audit event is written in the same transaction

## Technical Notes
- `GET /api/lending-rules` is open to signed-in users. `PUT /api/lending-rules` requires an administrator with MFA and `X-CSRF-Token`.
- `LendingRules` is versioned and holds `loan_period_days`, `collection_window_days`, `missed_collection_rule`, `allow_shorter_walk_in`, `time_zone`, `effective_at` and `set_by`.
- The Reservation Module exposes the current rules, or a "not set" result, to other modules. US-020 enforces that reservations are disabled when rules are not set.
- Dates elsewhere in the application use the stored time zone.

## Tasks
- [ ] Add the `LendingRules` migration and model, with database role grants
- [ ] Create the Reservation Module service that reads the current rules and adds new versions, writing an `AuditEvent` through the Audit Module in the same transaction
- [ ] Add `GET` and `PUT /api/lending-rules` in the API Application with validation, role and MFA checks and CSRF protection
- [ ] Build the administrator rules screen in the Web Client, with a "not set" state and field-level errors
- [ ] Add tests for validation, versioning, audit and the role matrix

## Open Questions
- The pilot point's loan period, collection window and missed-collection rule are not agreed. Assumption: no values are seeded in production, and tests use made-up values.
- The allowed values of `missed_collection_rule` and the exact meaning of the collection window (including early and late collection) are undefined. Assumption: they must be settled before this story starts. If not, the field cannot be validated and US-023 cannot apply it.
- Whether a walk-in may take a shorter loan before a reservation is open. This story only stores the setting. US-030 applies it.
- The design does not say whether a rule version can take effect at a future date. Assumption: it takes effect when saved.
- `PUT /api/lending-rules` carries no `version` in the OpenAPI schema. Assumption: each save adds a version and the latest one applies. Confirm whether stale writes must be refused.
- Assumption: US-001 creates the shared foundation this story uses (API Application, Web Client, Identity Module, Audit Module and `AuditEvent`). Confirm this when E01 is expanded.
