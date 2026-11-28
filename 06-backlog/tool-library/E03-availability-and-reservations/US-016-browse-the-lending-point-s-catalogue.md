---
id: US-016
title: Browse the lending point's catalogue
epic: E03
traces_to: [BR-009, NFR-001, NFR-011]
depends_on: [US-002, US-007, US-008, US-012, US-014]
components: [Catalogue, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, GET /tools, GET /tools/{id}, Tool]
creates: []
priority: Must
estimate: M
status: Draft
---

# US-016: Browse the lending point's catalogue

**As a** member, **I want** to browse the lending point's catalogue, **so that** I can find a suitable tool.

## Acceptance Criteria
- [ ] Given a signed-in member and more than 25 active tools, when they open the catalogue on a phone, then they see a page of 25 tools, can load the following pages by cursor, and can open a tool to see its details and the safety view from US-014.
- [ ] Given a search term, including one that differs only in case or accents, when the member searches, then matching tools are shown. If nothing matches, a clear empty result is shown and the search term is kept.
- [ ] Given any catalogue or tool response to a member, when it is inspected, then it contains no borrower, reserver or other person's identity.
- [ ] Given no session or an expired session, when the catalogue is requested, then the server returns 401 and no catalogue data.
- [ ] Given a weak or lost connection, when a page fails to load, then an error and a retry action are shown, and the page is not presented as an empty catalogue.
- [ ] Given the test network and data volume in the technical design, when catalogue pages are tested on first and repeat visits, then 95% are usable in under 2 s. The pages are tested against WCAG 2.1 AA, including keyboard use, screen readers, text enlargement and status shown without colour alone.

## Technical Notes
- Uses `GET /api/v1/tools` (`q`, `cursor`, `limit`) and `GET /api/v1/tools/{id}` from `Catalogue`, with separate member response models. Entity: `Tool`.
- Catalogue responses use `Cache-Control: no-store`. Search uses the normalised `search_text` and its trigram index.
- Availability by date and the `blocked` indicator are added by US-017, which creates the `ToolBlock` table. Until then, the catalogue must not label any tool "Available".

## Tasks
- [ ] Add the member response models and paging for `GET /tools` and `GET /tools/{id}` in `Catalogue` and `ApiService`, with role and identity-leak tests.
- [ ] Build the mobile catalogue list, search, paging, empty and error states in `WebClient`, with `Localisation` keys.
- [ ] Build the member tool page in `WebClient`, keeping the US-014 safety view and "Safety information not provided" wording.
- [ ] Seed the proposed load data in `PrimaryDatabase` and measure `GET /tools` and the `WebClient` pages against NFR-001, checking query plans.
- [ ] Add automated accessibility checks and record a manual keyboard and screen-reader check of the `WebClient` catalogue pages.

## Open Questions
- Assumption: members do not see retired tools in the catalogue. The PRD and design do not settle this.
- The PRD role table says members may browse "if eligible", while the design requires only a session for `GET /tools`. Assumption: any signed-in member can browse, and eligibility is enforced when booking. The controller should confirm.
- Category filters and result ordering are not specified. Assumption: results are ordered by name, with no category filter.
- Photos belong to US-010, a Should story. Assumption: this Must story does not depend on it, and browsing works without photos. If US-010 is built, it should add photos to these pages.
- The proposed browsers, test network and load profile still need confirmation at Gate A.
