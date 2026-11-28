---
id: US-063
title: Save a dated outage copy of loans, reservations and blocked tools
epic: E09
traces_to: [BR-014, NFR-005, NFR-006]
depends_on: [US-001, US-005, US-007, US-020, US-029, US-030, US-034, US-066]
components: [Fallback Module, Fallback API, /api/fallback-copy, Loan, Reservation, Tool, Member, Audit Module, AuditEvent, Localisation Module, Web Client]
creates: [Fallback Module, Fallback API, /api/fallback-copy]
priority: Must
estimate: M
status: Draft
---

# US-063: Save a dated outage copy of loans, reservations and blocked tools

**As a** volunteer, **I want** to save a dated copy of current loans, reservations and blocked tools with minimal personal data, **so that** I can work during an outage.

## Acceptance Criteria
- [ ] Given a signed-in volunteer or administrator, when they generate the fallback copy, then they get a self-contained HTML file that can be saved or printed and opened without a connection. It shows its generation date and time in the lending point's time zone.
- [ ] Given open loans (including overdue ones), reservations and blocked tools, when the copy is generated, then it lists them with tool codes, relevant dates and the minimum borrower identity. A tool that is both on loan and blocked is shown as both.
- [ ] Given members with contact details and past loans, when the copy is generated, then it contains no contact details and no history. This applies to the whole file, including hidden markup and embedded data.
- [ ] Given a successful generation, when the file is returned, then an attributable, timestamped AuditEvent records who generated it, without copying borrower data into the event. The response is not cached (`Cache-Control: no-store`).
- [ ] Given a member session, no session or a cookie-authenticated request without a valid CSRF token and allowed `Origin`, when `/api/fallback-copy` is called, then the request is refused and no copy is returned.
- [ ] Given that data retrieval, rendering or audit logging fails, when a volunteer generates the copy, then no file is returned or presented as a complete copy, and the volunteer is told that generation failed.

## Technical Notes
- Fallback Module and Fallback API: `POST /api/fallback-copy` returns a private file and requires `X-CSRF-Token`. The "Volunteer" role includes administrators.
- Reads Loan, Reservation, Tool (`label_code`, `block_status`) and Member. Overdue status is calculated at read time and does not depend on a job having run.
- Apply member privacy states through the shared query functions.
- Writes AuditEvent through the Audit Module. `details` may contain allow-listed keys only.
- No service worker may cache application data. Logs contain no names.
- All labels in the copy come from the Localisation Module (Spanish and Catalan).
- The paper procedure (task T-14), outside this story, controls refresh, new safety holds, secure storage and destruction.

## Tasks
- [ ] Add the Fallback Module query that collects open loans, reservations and blocked tools from Loan, Reservation, Tool and Member, with an allow-list of output fields and privacy-state filtering.
- [ ] Add the self-contained, printable HTML template in the Fallback Module, with generation time, escaped values and Spanish and Catalan text from the Localisation Module.
- [ ] Add `/api/fallback-copy` to the Fallback API, with role checks, CSRF, no-store headers and AuditEvent logging through the Audit Module. Fail without returning a file if any step fails.
- [ ] Add the Web Client action to generate, save and print the copy, show its generation time and report failures.
- [ ] Add tests for the role matrix, excluded fields, privacy states, overdue and blocked on-loan tools, audit logging and failure paths.

## Open Questions
- Assumption: "minimum borrower identity" means the member's name only. The PRD and design do not say whether the membership reference is also needed, for example to tell apart people with the same name.
- Contact details and history are excluded unless the privacy review approves them. Without contacts, the copy cannot be used to reach a borrower during an outage. The privacy review needs to decide this. Any approval would be a scope change to this story.
- Assumption: "current reservations" means all reservations with status `active`, including future, missed and flagged ones. No date horizon is set. The PRD and design also do not say whether flags or open conflicts appear in the copy. A tool with an open conflict cannot be allocated, so leaving conflicts out could mislead a volunteer during an outage.
- The controller has not decided how members in `restricted`, `blocked` or `erased` state appear. Assumption: their loan, reservation and tool entries stay listed so that tool availability stays accurate, with the name withheld. This needs confirmation before real data is used.
- How often the copy must be refreshed, how new safety holds are handled during an outage and when old copies are destroyed are open (PRD §10, T-14). A stale copy may omit a new block. This story adds no automatic refresh or reminder.
- Assumption: the copy uses the language selected by the person generating it. Languages are still to be confirmed after the city is chosen.
- Assumption: this is the first story to need the Fallback Module and Fallback API, so it creates them. The creators of shared items are inferred from the PRD story map: AuditEvent and Audit Module (US-001), Member (US-005), Tool (US-007), Reservation (US-020), Loan (US-029 or US-030), blocks (US-034) and Localisation Module (US-066). No creator is confirmed here for Web Client or any of these. Check them against the other epics' `creates` lists and correct `depends_on` where they differ.
