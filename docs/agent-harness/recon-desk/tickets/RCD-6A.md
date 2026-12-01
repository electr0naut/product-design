+++
key = "RCD-6A"
title = "Accept SELL_SHORT and underscores in brokers, and check the columns in the format's order"
rank = 6
blocked_by = ["RCD-6"]
labels = []
+++
RCD-4, RCD-5 and RCD-6 landed with three deviations from the file format (PRD section "File format", the
table of columns) and from technical design section 4 ("Record rejections"). Fix them, keeping every
existing test that still applies.

1. **`side`.** The format allows `BUY`, `SELL` and `SELL_SHORT`. `csvfile.py` rejects `SELL_SHORT`, and the
   `CHECK` on `executions.side` in migration `0002_loads.sql` refuses to store it. A migration is never edited
   after it has landed (design section 5), so add migration `0003_side_values.sql` that replaces that `CHECK`
   with one listing the three values. `0002_loads.sql` does not change.
2. **`broker`.** The format allows 1 to 16 characters from `A-Z`, `0-9` and `_`. `csvfile.py` and the `broker`
   filter of `GET /api/v1/executions` both refuse the underscore. Keep the rule in one place and use it in
   both.
3. **Order of the checks.** A record gets the first failing check with the columns taken in the order of the
   format table: `record_type`, `broker`, `trade_date`, `exec_id`, `ref_exec_id`, `order_id`, `side`,
   `symbol`, `quantity`, `price`, `currency`, `executed_at`. `csvfile.COLUMNS` has `ref_exec_id` last, so a
   `NEW` record that names another execution and also has a later fault is rejected for the later fault.
   Put `COLUMNS` in the format's order. `HEADER_MISSING_COLUMN` and `HEADER_DUPLICATE_COLUMN` list their
   columns in that order too.

Acceptance criteria
- AC1: A `NEW` record with `side` `SELL_SHORT` is accepted by `csvfile`, and loaded through
  `POST /api/v1/loads` it is stored and `GET /api/v1/executions` returns it with `"side": "SELL_SHORT"`.
  `side` `Buy` and `SHORT` are still `INVALID_VALUE`.
- AC2: A database that has migrations 1 and 2 applied and holds an execution with `side` `SELL` upgrades to
  version 3, keeps that row, then accepts an insert with `side` `SELL_SHORT` and refuses one with `side`
  `HOLD`. `upgrade` on an empty database applies 1, 2 and 3. The file `0002_loads.sql` is byte for byte what
  it was.
- AC3: A `NEW` record with `broker` `B_9` and one with a `broker` of 16 characters that contains `_` are
  accepted; `brk-1`, a lower-case letter and 17 characters are still `INVALID_VALUE`.
- AC4: `GET /api/v1/executions?broker=B_9` answers 200 and returns exactly the executions of that broker;
  `broker=b-1` still answers 422 `PARAMETER_INVALID` with `details.parameter` `broker`.
- AC5: A `NEW` record with `ref_exec_id` `E0` and an empty `quantity` gets one rejection, `MUST_BE_EMPTY` on
  `ref_exec_id`. One with `ref_exec_id` `E0` and `side` `Buy` gets the same. One with an empty `exec_id` and
  `ref_exec_id` `E0` gets `REQUIRED` on `exec_id`.
- AC6: A header without `ref_exec_id` and `side` gives `HEADER_MISSING_COLUMN` with
  `details.columns == ["ref_exec_id", "side"]`.
- AC7: The source of `csvfile.py` still imports neither `psycopg` nor `fastapi`.

Files expected to change: new `src/recondesk/migrations/0003_side_values.sql`; `src/recondesk/csvfile.py`,
`src/recondesk/api/executions.py`, `tests/test_csvfile.py`, `tests/test_loads_post.py`,
`tests/test_executions.py`. `tests/test_migrate.py` may change only where it asserts the list of versions
`upgrade` returns, and to add the test of AC2. An existing test may change only where it asserts the old
order of `COLUMNS`.
