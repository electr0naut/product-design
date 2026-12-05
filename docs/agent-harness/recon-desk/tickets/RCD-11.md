+++
key = "RCD-11"
title = "Apply corrections and cancellations whose reference is found"
rank = 11
blocked_by = ["RCD-10"]
labels = []
+++
Technical design sections 15, 16 (steps 1 and 2, without holding), 17 (first paragraph), 21, 22 (`0005_versions.sql`) and 23. PRD AC-024, AC-025, AC-040, AC-041, AC-043 and AC-044.

`CORRECT` and `CANCEL` records are no longer rejected `NOT_SUPPORTED_YET`. A `CORRECT` is checked as a `NEW`
record is, with `ref_exec_id` required. A `CANCEL` is checked on `record_type`, `broker`, `trade_date`,
`exec_id` and `ref_exec_id` only. Storing follows section 16 steps 1 and 2. In this ticket, a record whose
reference is not found is rejected with the code `REFERENCE_NOT_FOUND`, column `ref_exec_id`. RCD-12 replaces
that rejection with holding the record. This code is the only part of this ticket that a later ticket
removes.

Add migration `0005_versions.sql`: `executions.state` and `executions.version`; `execution_versions` and
`execution_ids`, filled for every execution already stored as version 1 under its own id. Earlier migrations
do not change.

An execution adds `"state"` (`LIVE` or `CANCELLED`) and `"version"`. `GET /api/v1/executions` lists cancelled
executions too and takes a filter `state` (`LIVE` or `CANCELLED`, else 422 `PARAMETER_INVALID`). New routes:
`GET /api/v1/executions/{id}` and `GET /api/v1/executions/{id}/versions` (oldest first, not paged: a JSON array, each
`{"version", "record_type", "exec_id", "order_id", "side", "symbol", "quantity", "price", "currency",
"executed_at", "load_id", "line"}`, with null values for a `CANCEL`). Matching and a day's `broker` and
`internal` counts use live executions only.

Acceptance criteria
- AC1: A `CORRECT` whose `ref_exec_id` is a stored live execution's id changes that execution's values,
  makes its `version` 2 and its `load_id` the new load; the load counts it in `accepted`.
- AC2: A second `CORRECT` may refer to the execution by its original id or by the first correction's id; both
  apply to the same execution.
- AC3: A `CANCEL` sets `state` to `CANCELLED` and adds one to `version`; the values stay as they were. Its
  columns other than the five above are ignored, even when they are not valid.
- AC4: A `CORRECT` or `CANCEL` of a cancelled execution is rejected `ALREADY_CANCELLED`, column
  `ref_exec_id`, and changes nothing.
- AC5: Loading the same `CORRECT` again is a repeat. A `CORRECT` with the same `exec_id` and different values
  is a `CONFLICT`. A `NEW` whose `exec_id` is another execution's correction id is a `CONFLICT`.
- AC6: `GET /api/v1/executions/{id}/versions` lists each version with its record type, `exec_id`, values,
  load and line, oldest first. An unknown id answers 404 on both routes; `abc` answers 422 naming `id`.
- AC7: A cancelled execution is not matched: a key whose broker execution is cancelled becomes
  `MISSING_BROKER` (or the break closes when both are cancelled), and the day's `broker` count drops by one.
  A corrected execution is matched with its new values.
- AC8: A `CORRECT` or `CANCEL` whose reference is unknown is rejected `REFERENCE_NOT_FOUND`, column
  `ref_exec_id`.
- AC9: Every phase 1 test still passes. The only changes allowed are those named in design section 23: whole
  objects or exact key sets accept the new keys, and the `NOT_SUPPORTED_YET` test goes. A product test that lists the migrations or the API routes exactly may add
  the ones this ticket adds, and nothing else.

Files expected to change: `src/recondesk/csvfile.py`, `src/recondesk/ingest.py`, `src/recondesk/matching.py`,
`src/recondesk/api/executions.py`, `src/recondesk/api/days.py`, new `src/recondesk/migrations/0005_versions.sql`, and tests.
