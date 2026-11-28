---
id: US-046
title: Browse a tool's detailed history
epic: E07
traces_to: [BR-022]
depends_on: [US-007, US-034, US-036, US-043, US-044]
components: [Web Client, API Application, Records Module, Localisation Module, /api/records, Tool, Loan, ConditionRecord, SafetyReport, ToolStatusEvent, CorrectionOrDispute]
creates: []
priority: Could
estimate: M
status: Draft
---

# US-046: Browse a tool's detailed history

**As a** volunteer authorised to view records, **I want** to browse a tool's detailed history, **so that** I can follow its loans and status changes over time.

## Acceptance Criteria
- [ ] Given I have `view_records` and a tool with past activity, when I open its history, then loans, returns, conditions and status changes appear in a consistent time order with their times.
- [ ] Given a history entry with a correction or dispute, when I view it, then current and original values are distinguishable and the reason and any outcome are visible.
- [ ] Given a retired tool, when I open its history, then its earlier records and retirement are still available.
- [ ] Given a history that includes a blocked or erased person, when I view it, then no identifying data or identifying free text about them is exposed.
- [ ] Given I lack `view_records`, when I request the tool's history, then the request is refused and logged.

## Technical Notes
- This extends the Records Module and `GET /api/records?tool_id=` from US-043, keeping cursor pagination and privacy-state filtering.
- Status changes come from `ToolStatusEvent`, with related `SafetyReport` entries. Corrections come from `CorrectionOrDispute`.
- These records are read-only in this view.
- Date and event-type filters belong to US-048.

## Tasks
- [ ] Add a combined, stably ordered and paginated tool timeline query with privacy filtering (Records Module, Loan, ConditionRecord, SafetyReport, ToolStatusEvent, CorrectionOrDispute, Tool).
- [ ] Extend the response contract for detailed tool history (API Application, /api/records).
- [ ] Build the tool history screen with both languages and text labels for blocked states (Web Client, Localisation Module).
- [ ] Add tests for ordering across pages, retired tools, corrections, privacy states and refused access (Records Module, /api/records).

## Open Questions
- Could stories are not funded or scheduled.
- Which events count as detailed history is not defined. Assumption: loans, returns, conditions, safety reports, status events and their corrections. Reservations, warnings and acknowledgements are excluded.
- Assumption: entries are ordered newest first by event time, with entry time also shown where it differs. `ToolStatusEvent` has only one time field.
- The design does not say how the response separates this detailed history from the basic records view in US-043.
