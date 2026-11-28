---
id: US-008
title: Add and edit a tool with a unique label code
epic: E02
traces_to: [BR-001, NFR-004]
depends_on: [US-002, US-003, US-007]
components: [Catalogue, ApiService, IdentityAccess, WebClient, Localisation, PrimaryDatabase, GET /tools, POST /tools, GET /tools/{id}, PATCH /tools/{id}, PUT /tools/{id}/label, Tool, Label, TextVersion, AuditEvent]
creates: [Catalogue, GET /tools, POST /tools, GET /tools/{id}, PATCH /tools/{id}, PUT /tools/{id}/label, Tool, Label]
priority: Must
estimate: L
status: Draft
---

# US-008: Add and edit a tool with a unique label code

**As a** volunteer, **I want** to add and edit a tool with a unique label code, **so that** the catalogue matches physical stock.

## Acceptance Criteria
- [ ] Given a signed-in volunteer or coordinator, when they save a new tool with a name, a category and an unassigned label code, then an active tool with a random identifier is created, the label is assigned to it, and a clear saved result is shown.
- [ ] Given an existing tool, when staff edit its name, category or description with the current `version`, then the change and an attributable, timestamped audit event are saved together.
- [ ] Given a label code that is unknown, already assigned or previously replaced, when staff try to link it, then the server refuses with a specific reason. No label changes, and the entered data stays on screen.
- [ ] Given a damaged or lost label, when staff assign an unassigned label with a replacement reason, then the old label becomes `replaced` and can never be reused. The new label is the tool's only assigned label, and the change is audited.
- [ ] Given a member session or a stale `version`, when a tool create, edit or label request is sent, then the server returns 403 for the member or 409 for the stale version, and nothing changes.
- [ ] Given a volunteer on the pilot's test phone with a prepared label, when timed adding of tools is observed, then the median time to save a tool with its label attached is recorded against the target of under 2 minutes. The check is repeated with a photo if US-010 is delivered.

## Technical Notes
- `Catalogue` owns `Tool` and `Label`. `Tool.id` is the random tool identifier. `Label` holds `scan_id`, a unique `short_code` and a status of `unassigned`, `assigned` or `replaced`. The partial unique index `uq_label_active` allows one assigned label per tool.
- This migration creates `Tool` and adds the foreign key on `TextVersion.tool_id`, as US-007 expects.
- `GET /tools` is a basic paginated list here. Search is added in US-012. `GET /tools/{id}` returns role-filtered details.
- `PATCH /tools/{id}` edits details only in this story. Retirement is added in US-009.
- `PUT /tools/{id}/label` takes `code` and an optional `replacement_reason`. `POST /tools` also accepts an optional `label_code`.
- Each change commits in one transaction with its `AuditEvent`. A failed save keeps the form data, and a retry must not create a duplicate.
- Label batches are generated in US-011. Tests here use seeded labels.

## Tasks
- [ ] Add `Tool` and `Label` migrations in `PrimaryDatabase`, with status checks, unique indexes and the `TextVersion.tool_id` foreign key.
- [ ] Create the `Catalogue` module with `GET /tools`, `GET /tools/{id}` and role-filtered response models in `ApiService`.
- [ ] Add `POST /tools` and `PATCH /tools/{id}` with the staff-only `IdentityAccess` policy, versioning, duplicate-safe retry and `AuditEvent` writes.
- [ ] Add `PUT /tools/{id}/label` for assignment and replacement, with tests for concurrent assignment and code reuse.
- [ ] Build the mobile add, edit and label-link screens in `WebClient` with `es` and `ca` keys in `Localisation`, keeping entered data after errors.
- [ ] Add role-matrix tests and record observed cataloguing timings on a test phone.

## Open Questions
- Assumption: as the earliest story that needs them, this one creates `Catalogue`, `Tool`, `Label`, `GET /tools` and `GET /tools/{id}`. US-011 creates label batches and therefore follows this story. Real cataloguing needs both.
- The PRD says each active tool has a unique short code, but the design makes `label_code` optional and `short_code` nullable. Assumption: a tool may be saved without a label and is shown as unlabelled. Whether an unlabelled tool may be lent is not settled.
- The design does not define how a retried `POST /tools` is recognised, because its idempotency key does not cover tool creation. Assumption: the web client blocks repeat submission, and a request with an already assigned label code is refused. A retry without a label code needs a decision from the tech lead.
- Assumption: a replacement reason is required when the tool already has a label. The design marks the field optional.
- Assumption: tool names need not be unique, because identical tools have separate records and codes.
- The `Tool` response includes `blocked`, but `ToolBlock` arrives in US-032. Assumption: US-032 adds the derived value. No real lending happens before then.
- The design does not say how `task_duration_ms` is captured for cataloguing. In-app timing is left to US-063. Timing through label attachment needs observation.
- The estimate is at the top of L. If it grows, split label assignment and replacement into a follow-up story. That would need a new story ID in the PRD.
