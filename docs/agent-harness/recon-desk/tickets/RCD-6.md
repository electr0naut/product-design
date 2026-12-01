+++
key = "RCD-6"
title = "Read loads, rejections and executions, a page at a time"
rank = 6
blocked_by = ["RCD-5"]
labels = []
+++
Technical design section 10: lists, and the routes `GET /api/v1/loads`, `GET /api/v1/loads/{id}`,
`GET /api/v1/loads/{id}/rejections` and `GET /api/v1/executions`.

Add `src/recondesk/api/paging.py` with what the list routes share: `page` (from 1, default 1) and `page_size`
(1 to 500, default 50), and the answer `{"items", "total", "page", "page_size"}`. A page past the end has
empty `items` and the right `total`.

- `GET /api/v1/loads`: newest id first; optional filter `source`.
- `GET /api/v1/loads/{id}`: a load, or 404 `NOT_FOUND`.
- `GET /api/v1/loads/{id}/rejections`: `{"line", "column", "code", "message"}` in line order; 404 when the load
  does not exist; an empty list when it has none.
- `GET /api/v1/executions`: ordered by trade date, broker, exec id, then source; optional filters `source`,
  `broker`, `trade_date`. An execution is `{"id", "source", "broker", "trade_date", "exec_id", "order_id",
  "side", "symbol", "quantity", "price", "currency", "executed_at", "load_id"}`, with decimals, the date and
  the time written as section 3 says.

A filter or paging value outside its set answers 422 `PARAMETER_INVALID` with `details.parameter` naming it:
a `source` that is not one of the two, a `trade_date` that is not a real date, a `broker` that breaks the
format's rule for brokers, `page` 0, `page_size` 0 or 501, a value that is not a whole number, an `id` in the
path that is not a whole number.

Acceptance criteria
- AC1: After three loads, `GET /api/v1/loads` lists them newest first with `total` 3; `source=internal` lists
  only those; each item equals what its `POST` answered.
- AC2: `GET /api/v1/loads/{id}` equals the `POST` answer; an unknown id answers 404 `NOT_FOUND`; `id` `abc`
  answers 422 `PARAMETER_INVALID` with `details.parameter` `id`.
- AC3: Rejections of a load with three come in line order with `total` 3; `page_size=2&page=2` gives the
  third alone; a load with none gives `items` `[]` and `total` 0.
- AC4: Executions come in the stated order across two days, two brokers and both sources, and each filter
  alone and all three together give exactly the matching ones.
- AC5: An execution loaded with `quantity` `100.00`, `price` `72.50` and `executed_at`
  `2026-12-01T09:30:00.500Z` is returned with `"100"`, `"72.5"` and `"2026-12-01T09:30:00.5Z"`, each a JSON
  string.
- AC6: Each invalid value listed above answers 422 `PARAMETER_INVALID` naming its parameter; a filter value
  that is valid and matches nothing answers 200 with an empty list.
- AC7: `page=3&page_size=50` on five items answers 200 with `items` `[]`, `total` 5, `page` 3, `page_size` 50.
- AC8: The viewer can read all four routes.

Files expected to change: new `src/recondesk/api/paging.py`, `src/recondesk/api/executions.py`,
`tests/test_loads_read.py`, `tests/test_executions.py`; `src/recondesk/api/loads.py`, `src/recondesk/app.py`.
No existing test is expected to change.
