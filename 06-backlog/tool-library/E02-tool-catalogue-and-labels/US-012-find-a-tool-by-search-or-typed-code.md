---
id: US-012
title: Find a tool by search or typed code
epic: E02
traces_to: [BR-003, NFR-001, NFR-005]
depends_on: [US-002, US-007, US-008]
components: [Catalogue, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, GET /tools, GET /labels/{code}, Tool, Label]
creates: [GET /labels/{code}]
priority: Must
estimate: M
status: Draft
---

# US-012: Find a tool by search or typed code

**As a** volunteer, **I want** to find a tool by search or typed code, **so that** I can act on it without a camera.

## Acceptance Criteria
- [ ] Given catalogued tools, when a volunteer searches by part of a name with different letter case or without accents, then matching tools are returned in pages with enough detail to tell them apart, including short code and state.
- [ ] Given a tool with an assigned label, when staff enter its short code, then that tool opens without any camera access or permission prompt.
- [ ] Given an unknown, unassigned or replaced code, when it is entered, then a distinct, readable result explains that it identifies no current tool. The input is kept, search stays available, and nothing changes.
- [ ] Given a code belonging to a retired tool, when it is entered, then the tool is shown clearly as retired, without relying on colour alone.
- [ ] Given a member session, when it calls `GET /labels/{code}`, then the server refuses it. Knowing or scanning a code grants no access.
- [ ] Given 500 tools and the defined test network and phone, when search result pages are measured for first and repeat visits on supported Android and iOS browsers, then 95% are usable in under 2 seconds.

## Technical Notes
- `GET /tools?q=` searches the app-normalised `Tool.search_text` (lower case, accents folded), using `pg_trgm` and the `ix_tool_search` index. Pages default to 25 items, with a maximum of 100.
- `GET /labels/{code}` is limited to volunteers and coordinators. It resolves a typed short code or a scanned `scan_id`, so US-013 can reuse it.
- Catalogue responses use `no-store`.
- Test network: 150 ms round trip, 1.6 Mbps down and 750 kbps up, on a mid-range Android phone. Also test the site's connection.
- Supported browsers: the current and previous major versions of iOS Safari and Android Chrome.

## Tasks
- [ ] Add the `pg_trgm` extension and search index migration in `PrimaryDatabase`, and normalise `Tool.search_text` on create and edit in `Catalogue`, including a backfill.
- [ ] Add query search and pagination to `GET /tools` in `Catalogue` and `ApiService`, and check the query plan with 500 tools.
- [ ] Add `GET /labels/{code}` in `Catalogue` and `ApiService`, with role tests and cases for every label state.
- [ ] Build search and typed-code entry in `WebClient` with `Localisation` keys, keyboard and screen-reader support and kept input after errors.
- [ ] Measure page times and run typed-code checks on the supported browsers.

## Open Questions
- Assumption: search covers name, category and description. The design does not list the fields in `search_text`.
- Assumption: typed codes ignore letter case, spaces and hyphens.
- Assumption: retired tools appear in staff search results, marked as retired. Result ordering and member visibility of retired tools are not settled. Member browsing is US-016.
- The response format for unassigned and replaced codes is not defined. Assumption: staff get the label status, with no former tool offered for lending.
- Browser versions, test network and data volume still need confirmation at Gate A.
- Actions on a found tool, such as check-out and check-in, come from later stories.
