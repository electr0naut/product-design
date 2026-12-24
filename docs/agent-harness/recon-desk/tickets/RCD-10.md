+++
key = "RCD-10"
title = "The API document and two checks on the source"
rank = 10
blocked_by = ["RCD-9"]
labels = []
+++
Technical design sections 10 (the OpenAPI document) and 11. PRD TR-003 and TR-004.

- The OpenAPI document is served at `/api/v1/openapi.json`, behind the two accounts like every route under
  `/api/`. FastAPI's `/docs`, `/redoc` and `/openapi.json` at the root are turned off.
- The document lists exactly the routes of the product: `GET /health`, `GET /api/v1/whoami`,
  `POST /api/v1/loads`, `GET /api/v1/loads`, `GET /api/v1/loads/{id}`, `GET /api/v1/loads/{id}/rejections`,
  `GET /api/v1/days`, `GET /api/v1/days/{broker}/{trade_date}`, `GET /api/v1/executions`,
  `GET /api/v1/breaks`, `GET /api/v1/breaks/{id}`. The document route itself is not listed.
- Add `tests/test_static.py`, which reads the files under `src/recondesk/`:
  - no call to `execute` or `executemany` is given an f-string, a `%` expression, a `+` concatenation or a
    `.format(` call as its statement (parse the files with `ast`);
  - `csvfile.py` and `values.py` import neither `psycopg` nor `fastapi`;
  - only `db.py`, `migrate.py`, `ingest.py`, `matching.py`, `worker.py` and the modules under `api/` import
    `psycopg` or call `execute`;
  - no file calls `float(`, and no file imports `socket`, `urllib`, `http.client`, `requests` or `httpx`.
- Request logging: one line per request with the method, the path without its query string, the status and
  the account name (`-` when there is none), from a logger named `recondesk.access`.

Acceptance criteria
- AC1: `GET /api/v1/openapi.json` answers 401 without credentials and 200 with either account, with a JSON
  document whose `paths` and methods are exactly the eleven routes above.
- AC2: `GET /docs`, `GET /redoc` and `GET /openapi.json` answer 404.
- AC3: Each check of `tests/test_static.py` passes on the source, and each fails on a small file written by
  the test that breaks it (an `execute(f"...")`, a `float(` call, an `import socket`, `import psycopg` in a
  copy of `values.py`).
- AC4: A request with query string `?source=broker&filename=secret-name.csv` and the operator's credentials
  logs one line on `recondesk.access` that contains `POST`, `/api/v1/loads`, the status and `operator`, and
  contains neither `secret-name` nor the password nor the `Authorization` header's value.
- AC5: A request without credentials logs `-` as the account.

Files expected to change: new `tests/test_static.py`, `tests/test_openapi.py`, `tests/test_access_log.py`;
`src/recondesk/app.py`. If a static check finds a fault in the source, fixing that source file is part of this
ticket. No existing test is expected to change.
