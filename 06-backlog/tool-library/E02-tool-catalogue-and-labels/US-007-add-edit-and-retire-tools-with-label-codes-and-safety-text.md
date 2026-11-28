---
id: US-007
title: Add, edit and retire tools with label codes and safety text
epic: E02
traces_to: [BR-003, NFR-004, NFR-005, NFR-013]
depends_on: [US-001, US-002]
components: [Web Client, API Application, Catalogue Module, Audit Module, PostgreSQL Database, Tool, ToolSafetyVersion, ToolStatusEvent, AuditEvent, IdempotencyKey, POST /api/tools, GET /api/tools, GET /api/tools/{id}, PATCH /api/tools/{id}]
creates: [Catalogue Module, Tool, ToolSafetyVersion, ToolStatusEvent, POST /api/tools, GET /api/tools, GET /api/tools/{id}, PATCH /api/tools/{id}]
priority: Must
estimate: XL
status: Draft
---

# US-007: Add, edit and retire tools with label codes and safety text

**As a** volunteer, **I want** to add, edit and retire a tool with a unique label code and safety text, **so that** the catalogue stays correct and keeps its history.

## Acceptance Criteria
- [ ] Given a signed-in volunteer, when they save a tool with a name, category and description, then it is created with a random, unique, typeable label code that contains no personal data and avoids easily confused characters. The creation is logged with who did it and when.
- [ ] Given a tool, when a volunteer saves safety instructions in Spanish and Catalan, with either warnings in both languages or an explicit "no specific warning" choice, then a new safety version is published and becomes current. Earlier versions stay unchanged.
- [ ] Given missing or invalid fields, such as safety text in only one language or neither warnings nor the "no specific warning" choice, when the volunteer saves, then nothing is changed, each invalid field is identified and the entered data stays in the form.
- [ ] Given an edit based on an out-of-date `version`, when it is submitted, then it is refused with `409 stale_version` and the newer data is not overwritten.
- [ ] Given an active tool with no open loan, when a volunteer retires it, then it is marked retired and keeps its record, label code, safety versions and history. The retirement is logged with who did it and when, and the code is never assigned again.
- [ ] Given a member or a signed-out user, when they try to add, edit or retire a tool, then the server refuses and nothing changes. A retried create with the same `Idempotency-Key` does not create a second tool.

## Technical Notes
- Components: Catalogue Module, Web Client, API Application and Audit Module.
- Endpoints: `POST /api/tools`, `GET /api/tools`, `GET /api/tools/{id}` and `PATCH /api/tools/{id}`. Retirement is a `PATCH` with `lifecycle: retired`.
- Entities: `Tool`, `ToolSafetyVersion` and `ToolStatusEvent` (event `retired`). `AuditEvent` and `IdempotencyKey` are used here and assumed to exist already.
- Label codes use 8 random characters from an unambiguous 31-character set (design proposal). A database uniqueness constraint enforces uniqueness, and tool rows are never deleted.
- `Tool.current_safety_version_id` needs its foreign key added by a later step in the migration because the two tables reference each other. The application database role cannot update or delete safety versions or status events.
- `ToolCreate.safety` is optional. A tool without complete safety text can be saved but must not be lendable. The Availability Engine enforces this.
- Retirement locks the tool row (`SELECT … FOR UPDATE`).
- Free-text fields warn against health details. Writes need CSRF protection.

## Tasks
- [ ] Add migrations for `Tool`, `ToolSafetyVersion` and `ToolStatusEvent` in the PostgreSQL Database, with constraints and role grants.
- [ ] Create the Catalogue Module with label code generation (including collision retry) and `POST /api/tools`, with authorisation, `IdempotencyKey` handling and an `AuditEvent`.
- [ ] Add `GET /api/tools/{id}` and a basic paginated `GET /api/tools` list, with role-appropriate response schemas.
- [ ] Add `PATCH /api/tools/{id}` for detail edits, with the `version` check and audit events.
- [ ] Add safety version publishing to the Catalogue Module, with the bilingual and warning rules.
- [ ] Add retirement to `PATCH /api/tools/{id}`, with the tool lock, `ToolStatusEvent` and `AuditEvent`.
- [ ] Build the Web Client list, add, edit and retire screens, keeping entered data after errors.
- [ ] Add tests for authorisation, validation, code uniqueness, stale writes, safe retries and safety version immutability.

## Open Questions
- Estimate is XL. Suggested split, subject to new story IDs in the PRD story map:
  - (a) Add a tool with a label code, plus view and list.
  - (b) Edit details and publish safety versions.
  - (c) Retire a tool.
- Assumption: retirement here covers only the catalogue state and history. The PRD also requires refusing retirement while a tool is on loan, flagging future reservations and blocking new allocations. Loans, reservations and the Availability Engine don't exist yet, and making this story depend on them would create a cycle. The stories that create them must add and test these rules. Name those stories, or add a follow-up story, before retirement is used with real loans.
- Assumption: this is the first story to need `ToolStatusEvent`, so it creates it. The story that creates `SafetyReport` must add the `report_id` foreign key.
- Assumption: this story creates the basic `GET /api/tools` list. Later browse and search stories extend it.
- Assumption: `AuditEvent`, `IdempotencyKey`, the Audit Module and the application foundation are created by E01 stories that US-001 or US-002 include or depend on. Confirm this across the backlog.
- NFR-013 sets a median under 2 minutes to add a tool "with a prepared label and any photo". The PRD flow assigns the code when the tool is saved and prints the label afterwards. Are labels prepared in advance, and if so, how is a code linked to a tool? This story assumes codes are assigned on save, so the timing excludes printing. Timed testing is still needed.
- Whether categories are free text or a fixed list is not settled. Assumption: free text of up to 60 characters.
- Only safety text is required to be bilingual. Assumption: name, category and description are entered once.
- Whether a retirement can be reversed, or needs a reason, is not settled. Assumption: it cannot be reversed in this story and needs no reason.
- NFR-004 was added to the traces because this story generates the random label identifiers.
