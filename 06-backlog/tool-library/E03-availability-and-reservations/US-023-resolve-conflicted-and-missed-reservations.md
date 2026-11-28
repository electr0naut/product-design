---
id: US-023
title: Resolve conflicted and missed reservations
epic: E03
traces_to: [BR-005, BR-006]
depends_on: [US-001, US-016, US-019, US-020, US-021, US-029]
components: [Reservation Module, Availability Engine, Web Client, API Application, Job Worker, Audit Module, /api/reservations/flags, /api/reservations, /api/reservations/{id}/cancel, ReservationFlag, Reservation, Allocation, LendingRules, Loan, Tool, Job, AuditEvent]
creates: [/api/reservations/flags]
priority: Must
estimate: XL
status: Draft
---

# US-023: Resolve conflicted and missed reservations

**As a** volunteer, **I want** to resolve reservations flagged as conflicted or missed, **so that** affected bookings are handled before they cause a failed collection.

## Acceptance Criteria
- [ ] Given a reservation affected by an overdue or blocked tool, or by another recorded flag reason, when a volunteer opens the flag list, then it shows the reservation, member, tool, dates and reason, and the reservation has not been cancelled automatically
- [ ] Given a reservation that is missed under the rules applied to it, or one affected by a newly overdue loan, when the flag job runs, then one open flag per reservation and reason exists, even if the job runs again
- [ ] Given the flag job is delayed or has failed, when a volunteer reads the reservations or flags, then overdue and missed states are still calculated and shown
- [ ] Given an open flag, when a volunteer records a permitted outcome and reason, then the resolution, resolver and time are saved with an audit event, any resulting reservation or allocation change commits with it, and a missed reservation keeps its allocation until the configured rule releases it
- [ ] Given a block or overdue state has cleared, when the list is read, then the flag stays open until a volunteer resolves it
- [ ] Given a stale version, a failed save or a user without the volunteer role, when a resolution is submitted, then it is refused or reported as unconfirmed, nothing is partly applied and a stale write gets `409 stale_version`

## Technical Notes
- `GET` and `PATCH /api/reservations/flags`. The `Resolution` body has `id`, `outcome`, `reason` and `version`.
- Flag reasons are `blocked`, `overdue`, `missed`, `retired`, `ineligible` and `conflict`. `uq_open_flag` prevents duplicate open flags.
- Any allocation change goes through the Availability Engine under the tool lock.
- A missed reservation applies the `LendingRules` version it references. `missed_closed` is the closing status.
- The Job Worker runs the flag job. Job payloads hold IDs only.

## Tasks
- [ ] Add overdue and missed state calculation to the Reservation Module, using `Loan`, `Reservation` and the applied `LendingRules` in the lending point's time zone
- [ ] Add a Job Worker job that safely reruns and opens `overdue` and `missed` flags
- [ ] Add `GET /api/reservations/flags` and include calculated states in volunteer reservation reads
- [ ] Add flag resolution in the Reservation Module, with allocation changes through the Availability Engine and an `AuditEvent`
- [ ] Add `PATCH /api/reservations/flags` with role, CSRF and version checks
- [ ] Build the flag list and resolution screen in the Web Client
- [ ] Add tests for time boundaries, job reruns, delayed jobs, persistent flags, stale writes and allocation outcomes

## Open Questions
- This is estimated XL. Assumption: split it into (a) detection, covering calculated states, the flag job and the read-only list, and (b) resolution, covering outcomes, allocation changes and the resolution screen. Each part needs its own ID agreed in the PRD story map.
- The missed-collection rule and the collection window are undefined. They block missed detection and release.
- The permitted resolution outcomes are undefined (`outcome` is a free string). Assumption: they must be agreed before build, including whether a reservation can be kept, cancelled or given new dates. Rescheduling is not assumed.
- Warning members and recording the warning (`/api/reservations/{id}/warnings`, `WarningRecord`) belong to US-035. Assumption: resolving a flag here does not require a recorded warning.
- Assumption: the E05, E01 and E02 stories that block or retire tools or remove eligibility open their own flags. If E01 or E02 stories come before US-019, those flag actions need a follow-up task and an owning story.
- "Conflicted" is taken to mean a reservation with any open flag. Backdated `ConflictRecord` resolution belongs to US-065.
- The design does not say which reservations an overdue loan affects, given that it has no assumed return date. Assumption: flag active reservations of that tool whose collection date has been reached or falls within a lead time still to be agreed.
- Assumption: US-029 creates `Loan` and marks collected reservations, so that collected bookings are not treated as missed.
- Assumption: an earlier story, taken here to be US-001, creates the minimal Job Worker and `Job`.
