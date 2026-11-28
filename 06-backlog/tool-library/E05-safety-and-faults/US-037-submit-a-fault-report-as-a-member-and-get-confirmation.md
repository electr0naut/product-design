---
id: US-037
title: Submit a fault report as a member and get confirmation
epic: E05
traces_to: [BR-017, NFR-006, NFR-015]
depends_on: [US-001, US-002, US-006, US-007, US-034, US-066]
components: [Safety Module, Identity Module, Loan Text Module, Audit Module, Web Client, Localisation Module, Edge Proxy, /api/tools/{id}/reports, /api/privacy-notice, SafetyReport, Tool, UserAccount, AuditEvent, IdempotencyKey]
creates: []
priority: Should
estimate: M
status: Draft
---

# US-037: Submit a fault report as a member and get confirmation

**As a** member, **I want** to submit a fault report in the application and receive confirmation, **so that** I know it has been recorded.

## Acceptance Criteria
- [ ] Given a signed-in member is viewing a tool, when they submit a fault description, then a report is saved with kind `fault`, channel `application`, the member's account and the time, and a confirmation appears only after commit.
- [ ] Given the member is using Spanish or Catalan, when they open the form, submit it or see an error, then all interface text appears in that language with equivalent meaning. The form says it is not an emergency channel, asks for no health details and links to the privacy notice.
- [ ] Given the save fails or times out, when the member sees the result, then no confirmation is shown, the report is described as not confirmed and the entered text is kept. A retry with the same idempotency key creates no second report.
- [ ] Given a member submits a fault report, when it is saved, then no block is applied. A member request that supplies a block status or another channel cannot set either value.
- [ ] Given a member submits a report, when the response, logs and stored data are checked, then only the report data and required attribution and audit data are collected. The response contains no other person's identity, loan ID or reservation ID, and logs contain no description.
- [ ] Given a user is not signed in or is a member trying to read reports, when they call the reports endpoint, then access is refused.

## Technical Notes
- This extends `POST /api/tools/{id}/reports` to members. `GET` stays limited to volunteers and administrators.
- The server sets or checks the role-dependent fields. Idempotency and CSRF protection apply.
- The design calls for signed-in access, rate limits and attribution to limit misuse.
- The privacy notice comes from `/api/privacy-notice` through the Loan Text Module.
- Until this story ships, members report faults through the manual route (task T-12).
- Safety-kind submissions by members are covered by US-038 and stay refused until then.

## Tasks
- [ ] Add member authorisation to `POST /api/tools/{id}/reports` in the Safety Module, with server-controlled kind, channel and block fields and a member-safe response.
- [ ] Add rate limits for member report submissions in the API and Edge Proxy.
- [ ] Build the Web Client member form and confirmation, with the privacy notice link, warnings and unconfirmed-save handling.
- [ ] Add Spanish and Catalan text through the Localisation Module and check completeness.
- [ ] Add tests for role access, field tampering, retries, response and log privacy, and rate limits.

## Open Questions
- It is not settled which tools a member may report. Assumption: any tool the signed-in member can view, whether or not they have borrowed it.
- The confirmation channel is not specified. Assumption: an on-screen confirmation with the report ID, and no email.
- Rate-limit values are not set. They need confirmation.
- It is not settled how volunteers are told about new member fault reports before US-039 ships. They need a documented check or a view of reports. This is an assumption to resolve before release.
- `ReportCreate` requires `channel`. Assumption: the member client sends `application`, and the server rejects any other value.
- This story is Should and unfunded. Promotion needs an estimate.
