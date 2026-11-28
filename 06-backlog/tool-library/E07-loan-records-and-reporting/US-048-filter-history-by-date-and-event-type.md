---
id: US-048
title: Filter history by date and event type
epic: E07
traces_to: [BR-022]
depends_on: [US-016, US-046, US-047]
components: [Web Client, API Application, Records Module, Localisation Module, /api/records, LendingRules]
creates: []
priority: Could
estimate: S
status: Draft
---

# US-048: Filter history by date and event type

**As a** volunteer authorised to view records, **I want** to filter history by date and event type, **so that** I can find a record quickly.

## Acceptance Criteria
- [ ] Given a tool or member history, when I choose a date range, then only events in that range are shown, using the lending point's time zone.
- [ ] Given a history, when I choose an event type, alone or with a date range, then only entries matching all selected filters are shown, and pagination keeps the filters.
- [ ] Given no matching entries, when I apply filters, then I see a clear empty result and can clear the filters.
- [ ] Given an end date before the start date, or an unknown event type, when I apply the filter, then it is rejected with an explanation and the entered values are kept.
- [ ] Given a filtered request, when it is processed, then the same permission and privacy-state rules apply as for unfiltered history.

## Technical Notes
- The Records Module adds filters to `GET /api/records`, alongside the single `tool_id` or `member_id` and the cursor.
- Date boundaries use the time zone in `LendingRules`.
- The OpenAPI baseline does not yet define the filter parameters.

## Tasks
- [ ] Define the filter parameters and add validation to the contract (API Application, /api/records).
- [ ] Apply date and event-type filters before pagination, with time-zone boundary and privacy tests (Records Module, LendingRules).
- [ ] Add filter, clear and empty-result controls in both languages (Web Client, Localisation Module).

## Open Questions
- Could stories are not funded or scheduled.
- The event types are not defined. Assumption: they are the event categories shown by US-046 and US-047, which differ between tool and member history.
- Assumption: both ends of the date range are inclusive, either may be omitted, and filtering uses event time rather than entry time.
- Assumption: one event type can be selected at a time. The PRD does not say whether several can be combined.
