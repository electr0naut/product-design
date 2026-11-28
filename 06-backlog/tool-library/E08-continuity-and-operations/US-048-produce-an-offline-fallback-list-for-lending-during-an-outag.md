---
id: US-048
title: Produce an offline fallback list for lending during an outage
epic: E08
traces_to: [BR-024, BR-012, NFR-010, NFR-011]
depends_on: [US-019, US-023, US-024, US-030, US-032]
components: [Continuity, WebClient, ApiService, IdentityAccess, Localisation, EG-Continuity, "GET /fallback-list", LendingPoint, Loan, Reservation, ReservationIssue, ToolBlock, Tool, Label, Member]
priority: Must
estimate: M
status: Draft
---

# US-048: Produce an offline fallback list for lending during an outage

**As a** volunteer, **I want** a recent minimal-data list of loans, reservations and blocked tools that works without the service, **so that** I can lend safely during an outage.

## Acceptance Criteria
- [ ] Given current loans, upcoming reservations and blocked tools, when a volunteer or coordinator requests the list in `es` or `ca`, then they get a file showing all three, its creation time, a "do not use after" time in lending-point local time, the safety contact and a tool-code list with each tool's lending status.
- [ ] Given a generated file, when it is saved or printed and opened without a network, then it is readable with no scripts or remote resources. Blocked tools are marked in words as well as any colour, no status is worded as safe or certified, and there is space to add new blocks by hand.
- [ ] Given members with contact details, when the list is generated, then each person is shown only by the name or membership reference needed at the desk. It has no contact details, report text or condition notes.
- [ ] Given a signed-out user, a member or a vendor support account, when they request the list, then it is refused and no file or personal data is returned.
- [ ] Given the list cannot be generated completely, when it is requested, then an error is shown and no partial file is offered as a current list.
- [ ] Given an outage, when a volunteer follows the outage instructions on or with the list, then they are told not to lend a blocked tool, or a tool of unknown safety status when there is no current list, and to add new blocks to the list at once.

## Technical Notes
- `Continuity` serves `GET /fallback-list?lang=es|ca` (`EG-Continuity`) to volunteers and coordinators. `ApiService` streams the file with `Cache-Control: no-store`.
- It reads open `Loan` rows, active `Reservation` rows with any open `ReservationIssue`, open `ToolBlock` rows, `Tool` and `Label` codes, and safety contacts from `LendingPoint`.
- "Blocked" means any open block. Contacts on this file are for signed-in staff, so public-display flags need checking against that use.
- `Localisation` supplies the printable text. Printable output must not fetch remote resources.
- There is no offline service worker or software synchronisation. The member data stays on the device only if the volunteer saves the file.

## Tasks
- [ ] Add the `Continuity` fallback query and `GET /fallback-list`, with role, data-minimisation and complete-or-fail tests.
- [ ] Add the self-contained printable template with creation time, "do not use after" time, safety contact, tool-code status and space for new blocks, using `Localisation` keys in `es` and `ca`.
- [ ] Add a printable paper recording sheet for outage events, covering the fields needed by US-049, including actual time.
- [ ] Add the list download action in `WebClient`, with a reminder to save or print before each lending session.
- [ ] Write the outage and lost-paper-sheet runbook steps, covering list age, new blocks, missing lists, storage of sheets and possible data incidents.
- [ ] Check keyboard and screen-reader use, contrast, enlarged text and black-and-white printing, and record the results.

## Open Questions
- Assumption: the maximum list age is a required installation setting with no default, and generation fails with a clear message until it is set. The value must be decided before Gate C. The design does not say where it is stored; `LendingRules` has no field for it.
- Assumption: "upcoming reservations" means every active reservation that has not been collected. The documents set no time window. Flagged reservations must be visibly marked so the list does not appear to authorise check-out.
- Who may decide to lend without a recent list? The PRD says the coordinator decides under the runbook, but a tool of unknown safety status is not lent (proposed).
- Assumption: a membership reference is used where it is enough to identify the person at the desk, and otherwise the name. The controller must confirm this and justify any contact details.
- Which file format will the pilot's phones and printer handle accessibly? It needs testing on the actual devices. This story claims no WCAG conformity without testing.
- The design does not say whether generating the list is audited.
