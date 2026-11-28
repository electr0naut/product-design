---
id: US-057
title: See my reservations
epic: E08
traces_to: [BR-020, NFR-002]
depends_on: [US-002, US-005, US-020, US-021, US-022, US-053, US-054, US-066]
components: [Privacy Operations Module, Privacy API, /api/me/history, Reservation, Tool, Member, UserAccount, Localisation Module, Web Client]
creates: [/api/me/history]
priority: Should
estimate: M
status: Draft
---

# US-057: See my reservations

**As a** member, **I want** to see all my reservations, including past ones still retained, **so that** I can check my bookings.

## Acceptance Criteria
- [ ] Given I am signed in as a member, when I open my history, then I see all my retained reservations, including active, cancelled, collected and missed ones, with tool, collection date, due date and status.
- [ ] Given a volunteer made a reservation for me, when I view my history, then it appears with my other reservations.
- [ ] Given I have no retained reservations, when I open the list, then I see an empty state in my selected language that does not claim I never had one.
- [ ] Given I try to request another member's history by changing the request, when the server handles it, then no other member's data is returned.
- [ ] Given I am not signed in, or my data's privacy state does not allow this use, when I request my history, then the server withholds the data.

## Technical Notes
- `GET /api/me/history` is for members only. The server takes the member ID from the session, never from the client.
- The response schema contains no other person's identity. It uses cursor pagination (50 items by default, 100 at most) and `Cache-Control: no-store`.
- Reads go through the shared privacy-state query functions from US-054.
- Records removed by retention (US-056) or erasure no longer appear.

## Tasks
- [ ] Add the reservations section of `GET /api/me/history` to the Privacy API and Privacy Operations Module, with ownership, privacy-state filtering and pagination.
- [ ] Add the Web Client reservation list, designed for phones and WCAG 2.1 AA, with empty and error states.
- [ ] Add Spanish and Catalan text to the Localisation Module.
- [ ] Add tests for ownership, roles, privacy states, statuses and pagination.

## Open Questions
- Assumption: restricted or blocked data is hidden from self-service unless the controller approves this purpose. Access requests then go through US-053.
- Assumption: results are ordered with the newest collection date first.
- Assumption: past reservations link to no new action. Upcoming reservations are cancelled through the US-021 screen.
- Assumption: volunteers and administrators who are also members cannot use this member-only endpoint from their privileged account. How they see their own records is not settled.
