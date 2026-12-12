+++
key = "RCD-5"
title = "Load a file: store executions, repeats and conflicts"
rank = 5
blocked_by = ["RCD-4"]
labels = []
+++
Technical design sections 5 and 6. PRD US-001.

Add migration `0002_loads.sql` with the tables `loads`, `load_rejections`, `executions` and `days` of section
5, with the `CHECK`s on `source` and `side`, the unique key on `executions`, and foreign keys from
`load_rejections.load_id` and `executions.load_id` to `loads`. `days.requested_seq` and `matched_seq` default
to 0.

Add `src/recondesk/ingest.py` with `store(conn, source, filename, loaded_by, result) -> dict`, which does step
4 of section 6 in the caller's transaction and returns the load as the API gives it. Add
`src/recondesk/api/loads.py` with `POST /api/v1/loads`, steps 1 to 5 of section 6, except waking the worker,
which RCD-8 adds. The body is read from the request stream and reading stops at `MAX_BYTES + 1` bytes.

The answer is 201 with `{"id", "source", "filename", "loaded_by", "loaded_at", "accepted", "repeats",
"rejected"}`; `filename` is `null` when none was given; `loaded_at` is written as section 3 writes a time.

Acceptance criteria
- AC1: The operator posting a valid broker file of three records gets 201 with `accepted` 3, `repeats` 0,
  `rejected` 0, `source` `broker`, `loaded_by` `operator` and the given `filename`; the three executions are
  in `executions` with `source` `broker`, their `load_id`, and `quantity` and `price` equal by value to the
  file's.
- AC2: `source` missing, empty, `Broker` or `other` answers 422 `SOURCE_INVALID`. A `filename` of 256
  characters answers 422 `FILENAME_INVALID`; one of 255 is accepted; a `filename` of `../../etc/passwd` is
  stored as that text and nothing else happens.
- AC3: A whole-file refusal (a missing header column) answers with its code and status, and no row is added
  to `loads`, `executions`, `load_rejections` or `days`.
- AC4: A file with one valid record and one record with `side` `Buy` answers 201 with `accepted` 1,
  `rejected` 1; `load_rejections` has one row with the line, `column_name` `side`, code `INVALID_VALUE` and
  the message.
- AC5: Posting the same file twice gives `accepted` 0 and `repeats` equal to its records the second time, and
  adds no execution. A record that differs from a stored one only in how a decimal is written (`100` and
  `100.00`) or in the fraction of `executed_at` (`.5Z` and `.500Z`) is a repeat.
- AC6: A `NEW` record with the source and key of a stored execution and a different `quantity` is rejected
  `CONFLICT` with `column` null, and the stored execution is unchanged. The same key in the other source is
  not a conflict.
- AC7: Within one file, a second identical record is a repeat and a second record with the same key and
  another `price` is a `CONFLICT`; the first is stored.
- AC8: `accepted + repeats + rejected` equals the number of records in the file, for a file that mixes all
  three.
- AC9: After a load that inserted executions for two days, each has a `days` row with `requested_seq` 1 and
  `matched_seq` 0. A second load that adds an execution to one of them makes its `requested_seq` 2 and leaves
  the other at 1. A load of repeats only changes no `days` row.
- AC10: When storing fails part of the way (the test makes the insert of the second execution raise), the
  answer is 500 `INTERNAL` and no row of that load remains in any table.
- AC11: The viewer posting a file gets 403 and nothing is stored. A body one byte over `MAX_BYTES` (lowered
  by the test) answers 413 `FILE_TOO_LARGE`.

Files expected to change: new `src/recondesk/migrations/0002_loads.sql`, `src/recondesk/ingest.py`,
`src/recondesk/api/loads.py`, `tests/test_loads_post.py`; `src/recondesk/app.py`. `tests/test_migrate.py` may
change only where it asserts the list of versions `upgrade` returns.
