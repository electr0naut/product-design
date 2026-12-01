+++
key = "RCD-8"
title = "The worker, the days, and a health check that knows the worker"
rank = 8
blocked_by = ["RCD-7"]
labels = []
+++
Technical design section 8, and the routes `GET /api/v1/days` and `GET /api/v1/days/{broker}/{trade_date}` of
section 10. PRD AC-010 and AC-025.

Add `src/recondesk/worker.py`: a class `Worker(settings)` with `start()`, `stop()`, `wake()` and `alive()`.
`start` runs a daemon thread that calls `matching.run_pending`, then waits for `wake()` or for
`worker_poll_ms`, whichever comes first, and repeats. `stop` ends the loop and joins the thread within 5
seconds. An exception in a pass is logged (the exception's class only, no values) and the loop goes on.
`alive()` is true when the last completed pass ended less than `max(10 * worker_poll_ms, 5000)` milliseconds
ago.

`create_app` starts a `Worker` in its lifespan when `settings.worker_enabled`, after the migrations, and
stops it on shutdown. `POST /api/v1/loads` calls `wake()` after its transaction commits. `GET /health`
reports `worker` from `alive()`; with `worker_enabled=False` it reports `true`. `status` is `ok` only when
`database` and `worker` are both true, else `degraded` with 503.

A day is `{"broker", "trade_date", "matching", "last_matched_at", "counts": {"broker", "internal", "agree",
"open_breaks": {"MISSING_INTERNAL", "MISSING_BROKER", "MISMATCH"}}}`. `matching` is
`requested_seq > matched_seq`. `counts.broker` and `counts.internal` count the executions stored now.
`counts.agree` is the number of keys present in both sources that have no open break, and `open_breaks`
counts the open breaks per type, all three keys always present; both describe the breaks as the last complete
match left them. `GET /api/v1/days` is paged, ordered by trade date descending then broker, with an optional
filter `broker`. A day that does not exist answers 404 `NOT_FOUND`; a `broker` or `trade_date` that breaks its
format answers 422 `PARAMETER_INVALID`.

No test sleeps for a fixed time. A test that needs the worker polls the day with a deadline of 10 seconds.

Acceptance criteria
- AC1: With `worker_enabled=True` and `worker_poll_ms=50`, after posting a broker file the day stops being
  `matching` within the deadline, with no call to `run_pending` by the test, and has `last_matched_at`.
- AC2: With `worker_enabled=False`, after a load the day is `matching: true`, `last_matched_at: null`, with
  `counts.broker` right and `agree` 0; after `run_pending` it is `matching: false`.
- AC3: For a day with 3 pairs that agree, 1 mismatch, 2 executions missing internally and 1 missing at the
  broker, the counts are `broker` 6, `internal` 5, `agree` 3 and `open_breaks`
  `{"MISSING_INTERNAL": 2, "MISSING_BROKER": 1, "MISMATCH": 1}`.
- AC4: `GET /api/v1/days` lists days by trade date descending then broker; `broker=` filters; paging works as
  in RCD-6.
- AC5: An unknown day answers 404; `trade_date` `2026-02-30` answers 422 naming `trade_date`; `broker` `x-1`
  answers 422 naming `broker`.
- AC6: A pass that raises (the test replaces `run_pending` with one that raises once) does not stop the
  worker: a later load is matched.
- AC7: After `stop()`, the thread has ended and no further pass runs. Leaving the `TestClient` context stops
  the worker.
- AC8: `GET /health` reports `worker: true` while the worker runs. When its passes stop completing (the test
  replaces `run_pending` with one that blocks, and sets the last-pass time back), it reports
  `worker: false`, `status: degraded` and 503.
- AC9: The viewer can read both routes.

Files expected to change: new `src/recondesk/worker.py`, `src/recondesk/api/days.py`, `tests/test_worker.py`,
`tests/test_days.py`; `src/recondesk/app.py`, `src/recondesk/api/loads.py`, `src/recondesk/api/health.py`.
`tests/test_health.py` may gain tests; its existing tests are not expected to change.
