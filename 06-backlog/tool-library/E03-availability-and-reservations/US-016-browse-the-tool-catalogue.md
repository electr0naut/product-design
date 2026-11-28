---
id: US-016
title: Browse the tool catalogue
epic: E03
traces_to: [BR-009, NFR-001, NFR-011]
depends_on: [US-002, US-008]
components: [WebClient, ApiService, Catalogue, IdentityAccess, EG-Tools, GET /tools, "GET /tools/{id}", GET /tools/{id}/photo, Tool, ToolBlock]
priority: Must
estimate: M
status: Draft
---

# US-016: Browse the tool catalogue

**As a** member, **I want** to browse the lending point's catalogue, **so that** I can find a suitable tool.

## Acceptance Criteria
- [ ] Given a signed-in member and active tools in the catalogue, when they open it on a phone, then they see a paginated list (25 by default, at most 100 per page) with each tool's name and category, and can open a tool to see its description and, if there is one, its photo.
- [ ] Given a tool has at least one open block, when a member views it in the list or on its page, then a text label shows it is blocked, without relying on colour. No view words or styles any tool as safe, inspected or certified, and no member response contains another person's identity.
- [ ] Given a visitor has no valid session, when they request `GET /tools` or `GET /tools/{id}`, then the API returns 401 and no catalogue data.
- [ ] Given the catalogue cannot be loaded, or a requested tool does not exist or is not visible, when the member opens the page, then they see a clear error or not-found message (404 for the tool). A failed load offers a retry and is not shown as an empty catalogue.
- [ ] Given the proposed test data and the design's test network (150 ms round trip, 1.6 Mbps down, 750 kbps up, mid-range Android phone), when first and repeat visits to catalogue pages are measured separately, then 95% are usable in under 2 s.
- [ ] Given a member uses only a keyboard or a screen reader, or enlarges the text, when they browse the list, change page and open a tool, then controls and states are labelled and readable, and the task can be completed. This is tested against WCAG 2.1 AA and makes no conformity claim.

## Technical Notes
- `Catalogue` serves `GET /tools` (`q`, `cursor`, `limit`) and `GET /tools/{id}` (EG-Tools). Member and staff response models are separate.
- `blocked` is derived from any open `ToolBlock` and is never stored as an editable field.
- Catalogue responses use `Cache-Control: no-store`. Photo thumbnails use `private, no-cache` with an ETag.
- The `Tool` response includes the safety text fields. US-014 covers how safety information is presented.
- Interface text uses `Localisation` message keys for `es` and `ca`. US-056 covers translation.

## Tasks
- [ ] Add member-filtered list and detail reads to `Catalogue` and `ApiService`, with cursor pagination, derived `blocked`, session checks and `no-store`. Add a minimal `ToolBlock` migration if the table does not exist yet.
- [ ] Build the mobile-first catalogue list in `WebClient`, with loading, empty and error states.
- [ ] Build the tool page in `WebClient`, with block status and the optional photo through `GET /tools/{id}/photo` when one exists.
- [ ] Add `ApiService` tests for role access, member identity leakage, retired tools and blocked tools.
- [ ] Run and record the NFR-001 page test and the accessibility checks (automated and manual) for `WebClient`.

## Open Questions
- Assumption: retired tools are hidden from members, and blocked tools stay listed with a label but without the block reason. Neither the PRD nor the technical design settles this.
- Assumption: this story provides browsing and uses the `q` search where it already exists. US-012 owns search behaviour. No category filter is included because none is specified.
- Assumption: US-010 (photos, Should) is not a dependency. The catalogue must work without photos.
- Assumption: `ToolBlock` is first needed here as a read. The Engineering Lead needs to confirm which story owns its migration. US-032 owns applying blocks.
- The technical design records that it found no PRD approval in `review/tool-library.json` on 2026-11-28. This applies to every E03 story. The owner should confirm the gate status before any build. Pilot build also requires Gate A.
