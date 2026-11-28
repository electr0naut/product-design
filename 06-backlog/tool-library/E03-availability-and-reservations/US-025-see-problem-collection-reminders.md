---
id: US-025
title: See problem collection reminders
epic: E03
traces_to: [BR-016, NFR-011]
depends_on: [US-024, US-042, US-068]
components: [Notification Module, Web Client, API Application, Job Worker, /api/reminders/problems, ReminderDelivery, Reservation, Member]
creates: []
priority: Should
estimate: M
status: Draft
---

# US-025: See problem collection reminders

**As a** volunteer, **I want** to see collection reminders that failed or could not be sent, **so that** I can contact those members another way.

## Acceptance Criteria
- [ ] Given a collection reminder that failed, bounced, has an unknown result or has no email address, when a volunteer opens the problem list, then it shows the member, tool, collection date, problem type and any recorded contact channel
- [ ] Given a reminder that the provider accepted and that has not bounced, when the list is read, then it is not listed, and accepted is never described as delivered
- [ ] Given a bounce arrives after acceptance, when the volunteer next loads the list, then the reminder appears as bounced
- [ ] Given a member or unauthenticated user, when they request the problem list, then the server refuses and returns no data
- [ ] Given the list cannot be loaded, when the volunteer opens it, then an error and retry are shown, never an empty "no problems" state
- [ ] Given the collection reminder job fails or misses its run, or a result is `unknown`, when monitoring checks it, then the operator gets an alert that contains no personal data

## Technical Notes
- `GET /api/reminders/problems` is for volunteers. It is shared with the loan reminder view from US-042.
- Privacy-state checks are applied through the shared query functions.
- Alerts reuse the monitoring from US-068: heartbeats, the oldest due item over 45 minutes and any `unknown` result.

## Tasks
- [ ] Add collection reminder cases to the Notification Module's problem query and the `/api/reminders/problems` response, with pagination and privacy checks
- [ ] Show collection reminder cases in the Web Client problem view, distinct from loan reminders, with error and retry states
- [ ] Add collection reminders to the Job Worker heartbeat and overdue or `unknown` alert checks
- [ ] Add tests for each problem status, late bounces, role access, privacy states and alert content

## Open Questions
- The PRD does not say how a volunteer marks a manual contact as done. Assumption: the list is read-only.
- Assumption: a case leaves the active list when the reservation is cancelled, collected or closed, or its collection date has passed. The delivery record is kept under the retention rules.
- Assumption: `suppressed` reminders, for example after a restore, are listed for manual follow-up. Reminders cancelled normally, or excluded by privacy state, are not. Confirm how restricted members are handled with the controller.
- Assumption: US-042 creates `/api/reminders/problems` and its screen, and US-068 creates the alerting. This story only extends them.
