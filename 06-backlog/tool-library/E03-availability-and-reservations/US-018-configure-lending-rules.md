---
id: US-018
title: Configure lending rules
epic: E03
traces_to: [BR-011]
depends_on: [US-001, US-002, US-003]
components: [WebClient, ApiService, AllocationEngine, IdentityAccess, EG-Rules, GET /lending-rules, PUT /lending-rules, LendingRuleVersion, AuditEvent]
priority: Must
estimate: M
status: Draft
---

# US-018: Configure lending rules

**As a** coordinator, **I want** to set the loan period, collection hours and booking limits, **so that** the system applies our agreed lending rules.

## Acceptance Criteria
- [ ] Given a coordinator signed in with a second factor, when they save a complete, valid set of lending rules, then a new numbered `LendingRuleVersion` is stored with who created it and when, an audit event is recorded, and `GET /lending-rules` returns the new values. Earlier versions are unchanged.
- [ ] Given a member or volunteer is signed in, when they read the rules, then they can see them. When they try `PUT /lending-rules`, the API returns 403 and nothing changes.
- [ ] Given a required value is missing or outside the schema limits (for example a maximum loan of 0 days), when the coordinator saves, then the API returns 400, no version is created, and the form keeps the entered values and shows "Not saved".
- [ ] Given someone else has saved the rules since the coordinator opened the form, when the coordinator saves with the old `version`, then the API returns 409 and the newer rules are not overwritten.
- [ ] Given no rules have been saved yet, when the coordinator opens the form, then the screen says the rules are not configured. `missing_safety_text_blocks` is not preselected, and it must be chosen before saving.

## Technical Notes
- The `LendingRules` schema has: `max_loan_days`, `max_advance_days`, `max_active_reservations`, `max_renewals`, `renewal_days`, `collection_hours`, `missed_collection_days`, `reminder_hour`, `overdue_repeat_limit` and `missing_safety_text_blocks`.
- `PUT /lending-rules` is coordinator only and requires the CSRF token. The change and its `AuditEvent` commit in one transaction.
- `AllocationEngine` provides the current rule version to booking, renewal and later reminder logic. Each `Reservation` keeps its `rule_version_id`.
- This story stores the rules. US-019 enforces the booking limits. US-022 flags existing reservations that a rule change makes non-conforming. Other stories apply the remaining values.

## Tasks
- [ ] Add the `LendingRuleVersion` migration and the `AllocationEngine` service that reads the current version and publishes a new one, with a stale-version check.
- [ ] Add `GET` and `PUT /lending-rules` in `ApiService`, with schema validation, role and MFA checks, CSRF and audit.
- [ ] Build the coordinator rules form and a read-only rules view in `WebClient`, with the not-configured state and clear saved or not-saved results.
- [ ] Add tests for the role matrix, validation, version conflicts and preservation of earlier versions.

## Open Questions
- The actual loan period, collection hours, booking limits, missed-collection rule, renewal rule and late-return effects are for the pilot site to settle in Discovery. Assumption: no values are preloaded.
- Configuration cannot support a rule type that Discovery has not defined. A new type would need extra scope and an estimate.
- Assumption: opening hours must close after they open on the same day. The design does not specify the time format, validation of overlapping hours or upper limits for the numeric values.
- Assumption: the shared `AuditEvent` write mechanism may not exist yet. If so, this story needs a minimal version, and the Engineering Lead should confirm which story owns it.
