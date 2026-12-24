+++
key = "RCD-13"
title = "Store the agreeing pairs and count them"
rank = 13
blocked_by = ["RCD-12"]
labels = []
+++
Technical design section 17 ("Pairs" and "Changes"), section 21 (the pairs route and object) and section 22 (`0007_pairs.sql`). PRD AC-011 and AC-051.

Each complete match deletes the day's rows of `pairs` and writes one row for each key that agrees, with basis
`EXACT` and `price_difference` the broker price minus the internal price, as section 3 writes a decimal. A
day's `counts.agree` is the number of its rows in `pairs`. `match_day` notes whether it changed anything (any
break event, or a different set of pairs). Nothing uses that note yet.

`GET /api/v1/pairs`: paged, ordered by trade date, broker, then the broker execution's exec id; filters
`broker`, `trade_date` and `basis` (`EXACT`, `TOLERANCE` or `OPERATOR`, else 422 `PARAMETER_INVALID`). A pair
is `{"broker", "trade_date", "basis", "price_difference", "broker_execution", "internal_execution"}`. The two
executions are in the shape of `GET /api/v1/executions/{id}`.

Acceptance criteria
- AC1: A day with two agreeing keys and one mismatch has two pairs with basis `EXACT`, `price_difference`
  `"0"`, and the right executions; `counts.agree` is 2.
- AC2: After a correction turns the mismatch into an agreement and the day is matched, the day has three pairs
  and `counts.agree` 3. After a cancel ends an agreement, it has one fewer.
- AC3: The filters narrow the list as named; `basis=exact` answers 422 naming `basis`.
- AC4: A day that has been loaded and not matched yet has no pairs.
- AC5: Every earlier test passes unchanged. A product test that lists the migrations or the API routes exactly may add
  the ones this ticket adds, and nothing else.

Files expected to change: `src/recondesk/matching.py`, `src/recondesk/api/days.py`, a new
`src/recondesk/api/pairs.py`, `src/recondesk/app.py`, new `src/recondesk/migrations/0007_pairs.sql`, and tests.
