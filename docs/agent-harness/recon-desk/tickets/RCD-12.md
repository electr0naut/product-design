+++
key = "RCD-12"
title = "Hold records whose reference is not there yet, and release them"
rank = 12
blocked_by = ["RCD-11"]
labels = []
+++
Technical design section 16 (step 3, `held_records`, the counts of a load, days), section 21 (held route,
`held` on a load) and section 22 (`0006_held.sql`). PRD AC-042.

A `CORRECT` or `CANCEL` whose `ref_exec_id` is not found is held, not rejected. `REFERENCE_NOT_FOUND` from
RCD-11 is gone. After each record that adds an id to `execution_ids`, held records of the same source, broker
and trade date whose reference is now found are taken up, oldest first (load id, then line), through steps 1
and 2. This repeats until none can be taken up.

A load adds `"held"`: its records still held when it ends. `accepted + repeats + rejected + held` is the number
of records in the file. A release in a later load sets the held record's `outcome` (`APPLIED`, `REPEAT` or
`REJECTED` with `outcome_code`) and `released_by_load`. It counts in neither load: the earlier load's counts are
fixed when it ends, and the later load's counts add up to the records in its own file. A record held and released within one load counts in that load's `accepted`.
A released record's version keeps the load and line it came from, and the execution's `load_id` is that load
(the load of the version in effect, section 15).

`GET /api/v1/days/{broker}/{trade_date}/held`: the day's records still held, oldest first, paged, filter
`source`. Each is `{"id", "source", "record_type", "exec_id", "ref_exec_id", "load_id", "line"}`. A day with
nothing held answers an empty list, even if the day has no `days` row. A bad `trade_date`, `broker` or `source`
answers 422 `PARAMETER_INVALID`.

Acceptance criteria
- AC1: A `CORRECT` loaded before the `NEW` it refers to is held: the load counts `held` 1, the execution does
  not exist yet, and the held route lists it.
- AC2: Loading the `NEW` afterwards inserts it and applies the held `CORRECT` in the same load: the execution
  is at version 2 with the corrected values. The held route is then empty, and the earlier load still shows
  `held` 1.
- AC3: A `NEW` and a `CORRECT` of it in one file, the `CORRECT` first, end with the correction applied and
  `held` 0.
- AC4: A chain (`CORRECT` C2 refers to C1, C1 refers to N, loaded in the order C2, C1, N) ends with N at
  version 3 and every value of C2.
- AC5: A held `CANCEL` released after the execution is already cancelled is `REJECTED` with
  `ALREADY_CANCELLED`, and changes nothing.
- AC6: The same held record loaded again (same `exec_id`, same values) is a repeat of the held record, not a
  second held record.
- AC7: A load that only holds records asks for no day to be matched.
- AC8: Every earlier test passes. The only test changes allowed are for `REFERENCE_NOT_FOUND` going away and
  for the new `held` key. A product test that lists the migrations or the API routes exactly may add
  the ones this ticket adds, and nothing else.

Files expected to change: `src/recondesk/ingest.py`, `src/recondesk/api/loads.py`, a new route module or
`src/recondesk/api/days.py`, new `src/recondesk/migrations/0006_held.sql`, and tests.
