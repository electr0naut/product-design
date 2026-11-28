---
id: US-048
title: Produce an offline fallback list for lending during an outage
epic: E08
traces_to: [BR-024, BR-012, NFR-010]
depends_on: [US-002, US-003, US-005, US-007, US-008, US-017, US-019, US-021, US-023, US-024, US-025, US-030, US-032]
components: [Continuity, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, GET /fallback-list, LendingPoint, Member, Tool, Label, Reservation, ReservationIssue, Allocation, Loan, ToolBlock, AuditEvent]
creates: [Continuity, GET /fallback-list]
priority: Must
estimate: L
status: Draft
---

# US-048: Produce an offline fallback list for lending during an outage

**As a** volunteer, **I want** a recent minimal-data list of loans, reservations and blocked tools that works without the service, **so that** I can lend safely during an outage.

## Acceptance Criteria
- [ ] Given a signed-in volunteer or coordinator, when they request the list in an available site language (`es` or `ca`), then they get a printable file that opens with no scripts or network. It shows current loans (including overdue ones), upcoming reservations with any open issue flags, blocked tools, a tool-code list with lending status, the creation time, a "do not use after" time and the safety contact. Times use the lending point's time zone.
- [ ] Given a list that includes borrowers or reservers, when it is generated, then each person is identified only by the name or membership reference needed at the desk. It contains no contact details, eligibility data, condition notes or safety report text.
- [ ] Given a tool with one or more open blocks, or a retired tool that still has an open loan, when the list is generated, then a blocked tool is clearly marked as not to be lent in words, not by colour alone. No tool is described as safe, inspected or certified, and the open loan still appears so the return can be recorded.
- [ ] Given a saved or printed list, when a volunteer reads it offline, then it tells them not to lend a tool whose safety status is unknown, gives space to write in blocks received after the creation time and says what to do once the "do not use after" time has passed.
- [ ] Given a user who is not signed in, is a member, is vendor support or has only a partial session awaiting a second factor, when they request the list, then the request is refused and no list data is returned.
- [ ] Given the list cannot be generated completely, when the request fails, then the app shows that no new list was produced and never returns a partial file that looks current.

## Technical Notes
- `Continuity` is introduced here and serves `GET /fallback-list?lang=es|ca` (V, C) through `ApiService`. `WebClient` offers download and print, and `Localisation` supplies the text.
- Sources are `Loan`, `Reservation`, `ReservationIssue`, `Allocation`, `ToolBlock`, `Tool`, `Label`, `Member` and `LendingPoint` (time zone and safety contacts) in `PrimaryDatabase`.
- "Blocked" and "overdue" are derived values. The list is read-only and does not write allocations.
- The response uses `Cache-Control: no-store`. The file fetches no remote resources, and all free text and names are escaped.
- Offline software synchronisation and a service worker are out of scope.
- The printed list must be checked for readability, with WCAG 2.1 AA as the design target. No conformity claim is made without testing.

## Tasks
- [ ] Set up the `Continuity` module and build its minimal-data list query, with tests for overdue loans, flagged reservations, multiple blocks, retired tools on loan and time zone changes.
- [ ] Add `GET /fallback-list` in `ApiService`, with `IdentityAccess` role checks, `no-store` and an `AuditEvent` for each generation that holds no personal data.
- [ ] Build the self-contained printable template with creation and expiry times, the safety contact, the tool-code list, offline instructions and write-in space.
- [ ] Add the Spanish and Catalan `Localisation` keys and check that the printed page is readable without colour.
- [ ] Add the `WebClient` download and print action, with a clear failure state.
- [ ] Add data-minimisation and escaping tests that fail if contact details or free text appear in the file.

## Open Questions
- The maximum list age that sets "do not use after" is undecided and must be fixed before Gate C. Assumption: it is a required installation setting with no silent default. The design names no field or entity for it.
- The design does not say how far ahead "upcoming reservations" goes. Assumption: include every active reservation that could start before the "do not use after" time, plus the next one for each tool so that a walk-in due date can be limited.
- The pilot site must decide what happens without a current list. Assumption, following the PRD proposal: the coordinator decides under the runbook, and a tool with unknown safety status is not lent.
- Assumption: the list shows the name, and adds the membership reference only when names are ambiguous. The controller must confirm this, including whether any contact detail is justified.
- Assumption: the list does not show who is eligible, so a walk-in to someone with no loan or reservation on the list needs a runbook rule. The design does not settle how eligibility is checked offline.
- The design says not to store member data persistently on the device, but the PRD asks volunteers to save or print this list. Assumption: this deliberate download is an exception. The controller must decide which devices may hold it and how old copies are destroyed (confirmation is recorded in US-050).
- Assumption: auditing list generation is useful for disposal tracking. The PRD's list of audited actions does not name it.
- Assumption: the `Continuity` module is created here because this is the earliest story that needs it.
