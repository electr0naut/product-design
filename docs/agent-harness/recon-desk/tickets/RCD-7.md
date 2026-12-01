+++
key = "RCD-7"
title = "Match a day and keep its breaks"
rank = 7
blocked_by = ["RCD-6"]
labels = []
+++
Technical design sections 5 and 7. PRD US-002 and US-003 (AC-011 to AC-014, AC-020 to AC-022, AC-024).

Add migration `0003_breaks.sql` with the tables `breaks` and `break_events` of section 5: the unique key on
`breaks (broker, trade_date, exec_id)`, the `CHECK`s on `type` (`MISSING_INTERNAL`, `MISSING_BROKER`,
`MISMATCH`), `state` (`OPEN`, `CLOSED`), `close_reason` (null or `RESOLVED_BY_DATA`) and `event` (`OPENED`,
`CHANGED`, `CLOSED`, `REOPENED`), and the foreign key from `break_events.break_id`.

Add `src/recondesk/matching.py`:
- `compare(broker_execution, internal_execution) -> list[dict]`: pure. The fields that differ, in the order
  `order_id`, `side`, `symbol`, `quantity`, `price`, `currency`, each `{"field", "broker", "internal"}` with
  the two values as text (decimals as section 3 writes them). Text is compared exactly; decimals by value;
  `executed_at` is not compared.
- `match_day(conn, broker, trade_date) -> None`: steps 1 to 5 of section 7, in the caller's transaction.
- `run_pending(database_url) -> int`: matches every day with `requested_seq > matched_seq`, one transaction
  per day, taking each with `FOR UPDATE SKIP LOCKED`, and returns how many it matched.

Events carry `actor` `service` and a `detail` object: `{"type": ...}` for `OPENED` and `REOPENED`,
`{"from": old type, "to": new type}` for `CHANGED`, `{"reason": "RESOLVED_BY_DATA"}` for `CLOSED`.

Acceptance criteria
- AC1: `compare` returns `[]` for two executions that differ only in `executed_at`, in `id`, and in how a
  decimal is written (`100` and `100.00`). It returns the differing fields in the stated order when
  `currency`, `quantity` and `order_id` all differ, with `quantity` written `100` and `150.5`. `symbol`
  `VOD.L` and `vod.l` differ.
- AC2: A day with a broker execution and no internal one of the same `exec_id` gets one break, type
  `MISSING_INTERNAL`, state `OPEN`, `fields` `[]`, and one event `OPENED`. The opposite gives
  `MISSING_BROKER`.
- AC3: A pair that agrees gets no break. A pair whose `price` differs gets one break of type `MISMATCH` whose
  `fields` is `[{"field": "price", "broker": "72.5", "internal": "72.6"}]`.
- AC4: Running `match_day` twice with no new data leaves the same rows with the same ids in `breaks` and adds
  no row to `break_events`.
- AC5: A `MISSING_INTERNAL` break, after the internal execution is loaded and agrees, is `CLOSED` with
  `close_reason` `RESOLVED_BY_DATA` and a `closed_at`, keeps its id, and has the events `OPENED`, `CLOSED` in
  that order.
- AC6: A `MISSING_INTERNAL` break, after an internal execution is loaded that differs in `quantity`, is still
  `OPEN` with the same id, type `MISMATCH`, the differing field in `fields`, and a `CHANGED` event whose
  detail is `{"from": "MISSING_INTERNAL", "to": "MISMATCH"}`.
- AC7: A closed break whose key disagrees again (the test changes a stored execution directly) is `OPEN`
  again with the same id, `close_reason` and `closed_at` null, and a `REOPENED` event.
- AC8: The same `exec_id` under another broker or another trade date is another key: two days never share a
  pair or a break.
- AC9: After `match_day`, the day's `matched_seq` equals the `requested_seq` it read and `last_matched_at` is
  set. `run_pending` on two waiting days returns 2 and leaves none waiting; called again it returns 0.
- AC10: When `match_day` fails part of the way (the test makes the second break insert raise), the
  transaction is rolled back by `run_pending`: no break of that day is written, its `matched_seq` is
  unchanged, the other waiting day is still matched, and `run_pending` does not raise.
- AC11: A load that arrives between the read of `requested_seq` and the commit is not lost: after that
  commit the day is still waiting (`requested_seq > matched_seq`). (Test with two connections.)

Files expected to change: new `src/recondesk/migrations/0003_breaks.sql`, `src/recondesk/matching.py`,
`tests/test_matching.py`. `tests/test_migrate.py` may change only where it asserts the list of versions
`upgrade` returns.
