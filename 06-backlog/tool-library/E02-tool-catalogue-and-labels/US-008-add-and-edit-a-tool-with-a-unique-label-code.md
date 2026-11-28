---
id: US-008
title: Add and edit a tool with a unique label code
epic: E02
traces_to: [BR-001, NFR-004]
depends_on: [US-001, US-002, US-011]
components: [Catalogue, WebClient, ApiService, PrimaryDatabase, POST /tools, GET /tools/{id}, PATCH /tools/{id}, PUT /tools/{id}/label, GET /labels/{code}, Tool, Label, AuditEvent]
priority: Must
estimate: L
status: Draft
---

# US-008: Add and edit a tool with a unique label code

**As a** volunteer, **I want** to add and edit a tool with a unique label code, **so that** the catalogue matches physical stock.

## Acceptance Criteria
- [ ] Given a signed-in volunteer or coordinator and an unassigned label, when they save a new tool with a name, a category and that label's code, then an active tool with a random identifier is created, the label becomes assigned to it and the screen shows "Saved" with the typed code.
- [ ] Given an existing tool, when a volunteer edits its name, category or description using the current `version`, then the change is saved. A stale `version` returns 409, nothing is overwritten and the entered values stay on screen.
- [ ] Given a code that is unknown, already linked to another tool or replaced, when a volunteer tries to link it, then the link is refused with a specific reason, no label or tool link changes and the form keeps the entered data. This includes two simultaneous requests for one label, of which only one can succeed.
- [ ] Given a tool whose label is damaged or lost, when a volunteer assigns a new unassigned label, then the old label becomes replaced and cannot be reused, the tool has exactly one assigned label and the replacement is audited.
- [ ] Given a signed-in member, when they call a tool create, edit or label assignment endpoint, then the server refuses the request and nothing changes.
- [ ] Given prepared labels and the agreed timed test, when volunteers add tools, then the median time from starting a tool to a saved record with its label attached is under 2 minutes, including any photo where US-010 is delivered.

## Technical Notes
- `Catalogue` owns `Tool` and `Label`. `Tool.id` is the random tool identifier. Two identical physical tools have separate records and labels.
- Endpoints: `POST /tools` (`ToolCreate`, optional `label_code`), `GET /tools/{id}`, `PATCH /tools/{id}` (`ToolPatch` with `version`), `PUT /tools/{id}/label` (`LabelAssign`) and `GET /labels/{code}`. This story resolves codes for linking; US-012 adds the lookup used to find tools.
- The partial unique index `uq_label_active` allows one assigned label per tool. `Label.scan_id` and `Label.short_code` are unique.
- This story maintains the normalised `Tool.search_text` (lower case, accents folded). US-012 adds search and the trigram index.
- Each change commits in one transaction with its `AuditEvent`. Audit detail holds allow-listed references only, with no names or free text.
- State changes in this story do not include retirement (US-009). The photo is covered by US-010 and safety text by US-014.
- `Tool.blocked` is derived from open `ToolBlock` rows and is never an editable field.
- `Tool.is_test` marks test records so pilot measures can exclude them.

## Tasks
- [ ] Add the `Tool` model and migration, including `version`, `state`, `search_text` and `is_test` in `PrimaryDatabase`, and add the `Label.tool_id` foreign key and `uq_label_active` index.
- [ ] Add `Catalogue` create, read and edit services with `POST /tools`, `GET /tools/{id}` and `PATCH /tools/{id}`, including role checks, version conflicts and `AuditEvent` writes.
- [ ] Add label linking and replacement in `Catalogue` with `PUT /tools/{id}/label` and `GET /labels/{code}`, locking so concurrent requests cannot link one label twice.
- [ ] Build the `WebClient` add and edit screens with typed code entry, clear saved, not saved and unknown results, and form data kept after errors.
- [ ] Add integration tests on PostgreSQL for the role matrix, stale versions, invalid and replaced codes and concurrent label assignment.
- [ ] Run and record a timed `WebClient` cataloguing test with prepared labels against the 2-minute target.

## Open Questions
- Assumption: a tool can be saved without a label, because `label_code` is optional in the technical design, and is shown as "No label". The PRD says each active tool has a unique typed code. Confirm whether an unlabelled tool may be reserved or lent.
- Assumption: `label_code` and `LabelAssign.code` accept either the typed code or the scanned identifier.
- Assumption: name and category are the only required fields. Category is free text, since no category list is defined.
- The PRD says a retry must not create a duplicate, but the technical design defines no idempotency key for `POST /tools`. A linked `label_code` makes a retry conflict instead of duplicating, but a tool saved without a label is not protected. Decide whether to add `Idempotency-Key`.
- Assumption: `replacement_reason` is required when a tool already has a label.
- No story is named as the creator of the `AuditEvent` table and write service. Assumption: it exists from the E01 foundation work; otherwise add it to this story and re-estimate.
- `Tool.blocked` needs `ToolBlock`, which E05 creates. Assumption: it returns false until then, no real lending happens before blocks are delivered, and US-032 connects it.
