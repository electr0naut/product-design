+++
key = "RCD-9"
title = "Read the breaks"
rank = 9
blocked_by = ["RCD-8"]
labels = []
+++
Technical design section 10: `GET /api/v1/breaks` and `GET /api/v1/breaks/{id}`. PRD AC-022 and AC-023.

A break is `{"id", "broker", "trade_date", "exec_id", "type", "state", "close_reason", "fields",
"broker_execution", "internal_execution", "opened_at", "closed_at"}`. `broker_execution` and
`internal_execution` are the executions of that key as stored now, in the shape of RCD-6, or `null`. `fields`
is `[]` unless the type is `MISMATCH`. `GET /api/v1/breaks/{id}` adds `"events"`: the break's events in the
order they happened, each `{"at", "actor", "event", "detail"}`.

`GET /api/v1/breaks` is paged, ordered by trade date, broker, then exec id, with optional filters `broker`,
`trade_date`, `type` and `state`. A filter value outside its set answers 422 `PARAMETER_INVALID` naming the
parameter. The list does not carry `events`.

Acceptance criteria
- AC1: For a day with one break of each type, the list has three items in exec id order with `total` 3; the
  `MISSING_INTERNAL` one has `broker_execution` filled and `internal_execution` null, the `MISSING_BROKER` one
  the opposite, and the `MISMATCH` one has both and its `fields`.
- AC2: Each filter alone, and all four together, give exactly the matching breaks. `state=CLOSED` lists a
  break closed by data with `close_reason` `RESOLVED_BY_DATA` and `closed_at` set.
- AC3: `type=OTHER`, `state=open`, `trade_date=2026-13-01` and `broker=x-1` each answer 422 naming the
  parameter.
- AC4: Breaks of two days and two brokers come in the stated order; `page_size=1` walks them one at a time
  in that order with the same `total` on every page.
- AC5: `GET /api/v1/breaks/{id}` for a break that was opened as missing, changed to a mismatch and then
  closed by data lists the events `OPENED`, `CHANGED`, `CLOSED` in that order, each with actor `service`, a
  time written as section 3 says, and its detail.
- AC6: An unknown id answers 404; `id` `abc` answers 422 naming `id`.
- AC7: A break's `id` is the same before and after further matching runs and further loads.
- AC8: The viewer can read both routes. Items in the list have no `events` key.

Files expected to change: new `src/recondesk/api/breaks.py`, `tests/test_breaks.py`; `src/recondesk/app.py`.
No existing test is expected to change.
