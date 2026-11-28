---
id: US-012
title: Find a tool by search or typed code
epic: E02
traces_to: [BR-003, NFR-001, NFR-005]
depends_on: [US-008]
components: [Catalogue, WebClient, ApiService, PrimaryDatabase, GET /tools, GET /tools/{id}, GET /labels/{code}, Tool, Label]
priority: Must
estimate: M
status: Draft
---

# US-012: Find a tool by search or typed code

**As a** volunteer, **I want** to find a tool by search or typed code, **so that** I can act on it without a camera.

## Acceptance Criteria
- [ ] Given catalogued tools, when a volunteer searches with part of a tool's searchable text in any letter case, with or without accents, then matching tools are listed in pages with enough detail to choose between them, including the typed code and state.
- [ ] Given an assigned typed code, when a volunteer enters it on a device with no camera or with camera access denied, then the matching tool is selected without any camera prompt.
- [ ] Given an unknown, unassigned or replaced code, when it is entered, then no tool is selected, the screen says why as far as the user is allowed to know and the volunteer can correct it or search by text.
- [ ] Given a search with no matches or a failed request, when the result is shown, then "no matching tools" is clearly different from a loading failure, the search text is kept and the volunteer can retry.
- [ ] Given a signed-in member, when they call `GET /labels/{code}`, then the request is refused and no label details are returned.
- [ ] Given 500 tools and the technical design's test network and load profile, when search pages are measured on first and repeat visits, then 95% are usable in under 2 s.

## Technical Notes
- `GET /tools?q=` uses `Tool.search_text` with a `pg_trgm` GIN index. The extension must be created before the index.
- `q` is limited to 100 characters. Pagination is cursor-based, with 25 results by default and at most 100.
- `GET /labels/{code}` resolves a typed code or scanned identifier through unique indexes and requires volunteer or coordinator access. A scan or code grants no access.
- Catalogue responses use `Cache-Control: no-store`.
- Build a reusable tool selector in `WebClient` for the check-out and check-in flows. Typed entry is always visible, and US-013 adds scanning beside it.
- Test network: 150 ms round trip, 1.6 Mbps down and 750 kbps up, on a mid-range Android phone. Test supported Android and iOS browsers.

## Tasks
- [ ] Add the `pg_trgm` migration and trigram index on `Tool.search_text`.
- [ ] Add search and cursor pagination to `GET /tools` in `Catalogue`.
- [ ] Complete `GET /labels/{code}` results for assigned, unassigned, replaced and unknown codes, with role tests.
- [ ] Build the `WebClient` search and typed-code selector with empty, error and retry states.
- [ ] Add a performance test for `GET /tools` with 500 tools, check the query plans in `PrimaryDatabase` and record page timings.
- [ ] Test typed entry in `WebClient` on Android and iOS browsers, including with camera access denied.

## Open Questions
- Assumption: `search_text` covers name, category and description.
- Assumption: typed-code entry ignores letter case, spaces and hyphens.
- Assumption: staff search includes retired tools, clearly marked, so their codes can still be identified. Confirm any filtering or ordering.
- Assumption: entering the code of a retired tool shows the tool as retired and does not allow it to be selected for check-out.
- Supported browser versions need confirmation at Gate A.
- Block status in results depends on US-032 supplying `Tool.blocked`. It must be verified once blocks exist.
