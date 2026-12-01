# Recon Desk - Technical Design

**Version:** 1.0, for PRD v1.0, phase 1 (US-001 to US-004).
**Status:** v1.0 (phase 1) approved by Ubay Gonzalez on 2026-12-01 ("yes"), with the ten decisions of section 14. Decision 11 added and approved by Ubay Gonzalez on 2026-12-01 ("yes").

Phases 2 to 4 get their sections when phase 1 has landed. Where a phase 1 choice was made with a later phase in mind, the section says so.

## 1. Shape

One Python package, `recondesk`, in `src/recondesk/`. It is built and tested on Python 3.14, the Python of the build container, and uses nothing newer than Python 3.12 (ruff target `py312`). One process serves the HTTP API and runs the matching worker in a background thread. All state is in PostgreSQL.

| Module | What it holds | May import |
|---|---|---|
| `settings.py` | `Settings`, read from the environment | standard library |
| `errors.py` | `ApiError` and the error codes | standard library |
| `values.py` | decimals, dates and times: parse and write | standard library |
| `csvfile.py` | reading and validating a file. Pure: no database | `values`, `errors` |
| `db.py` | connections and transactions | `psycopg`, `settings` |
| `migrate.py` | applying `migrations/*.sql` | `db` |
| `ingest.py` | storing a load | `db`, `csvfile`, `values` |
| `matching.py` | matching a day, opening and closing breaks | `db`, `values` |
| `worker.py` | the background thread | `matching`, `db` |
| `auth.py` | the two accounts | `settings`, `errors` |
| `api/` | one module per resource: `health`, `loads`, `days`, `breaks`, `executions` | all of the above |
| `app.py` | `create_app(settings)` | `api`, `worker`, `migrate` |

`csvfile.py` and `values.py` never import `psycopg` or `fastapi`. Only `db.py`, `migrate.py`, `ingest.py`, `matching.py` and `worker.py` run SQL.

### Dependencies

Runtime: `fastapi`, `uvicorn`, `psycopg[binary]` (version 3). Tests only: `pytest`, `httpx`, `pixeltable-pgserver` (PostgreSQL 16 as a Python package, so tests need no installed database). Lint and format: `ruff`. No ORM, no migration library, no task queue library. Adding a dependency is a change to this design.

### Fixed entry points

These are the only names tests outside the repository may rely on. They do not change without a design change.

- `recondesk.settings.Settings(database_url, operator_password, viewer_password, worker_enabled=True, worker_poll_ms=200)`
- `recondesk.app.create_app(settings) -> fastapi.FastAPI`. Starting the app applies pending migrations, then starts the worker when `worker_enabled`. Stopping the app stops the worker.
- `recondesk.matching.run_pending(database_url) -> int`: matches every day that is waiting, in the calling thread, and returns how many days it matched.

## 2. Settings (AC-032, AC-033)

Read from the environment by `Settings.from_env()`:

| Variable | Meaning |
|---|---|
| `RECONDESK_DATABASE_URL` | PostgreSQL connection string. Required. |
| `RECONDESK_OPERATOR_PASSWORD` | Required, not empty. |
| `RECONDESK_VIEWER_PASSWORD` | Required, not empty. |
| `RECONDESK_WORKER_POLL_MS` | Optional, default `200`, an integer from 10 to 60000. |

A missing or empty required variable stops the start with a message that names every variable at fault and nothing else. `Settings` never shows a password in its text form (`repr`), and no log line or error carries one or the database URL.

The user names are fixed: `operator` and `viewer`.

## 3. Values (AC-007, TR-002)

- **Decimal in:** matches `^[0-9]{1,18}(\.[0-9]{1,8})?$`. Held as `decimal.Decimal`; never converted to `float`.
- **Decimal out:** a JSON string. No exponent, no trailing zeros after the point, no point when nothing follows it: `100`, `72.5`, `0`.
- **Stored** as `NUMERIC(26,8)`. Two decimals are equal by value: `100` equals `100.00`.
- **Date:** `YYYY-MM-DD`, a real date.
- **Time in:** `YYYY-MM-DDTHH:MM:SS` then optionally `.` and 1 to 6 digits, then `Z`. A real time; no leap second.
- **Time out:** the same form in UTC, the fraction without trailing zeros and left out when zero. Stored as `TIMESTAMPTZ`.

## 4. The file (PRD "File Format", AC-002, AC-003)

Read as RFC 4180 CSV: comma, `"` quoting with `""` inside, lines ending in LF or CRLF. A UTF-8 byte order mark at the start is skipped. A line with nothing on it is skipped and is not a record. Values are not trimmed. Header names are matched exactly; a column the format does not name is ignored.

**Limits** are checked before anything else: more than 20,971,520 bytes, then (after decoding) more than 100,000 records.

**Whole-file refusals**, checked in this order; the first that applies is the answer:

| Code | When | HTTP |
|---|---|---|
| `FILE_TOO_LARGE` | over the byte limit | 413 |
| `FILE_NOT_UTF8` | not valid UTF-8 | 422 |
| `FILE_EMPTY` | no header line, or a header and no record | 422 |
| `HEADER_DUPLICATE_COLUMN` | a named column appears twice; `details.columns` lists them | 422 |
| `HEADER_MISSING_COLUMN` | any of the twelve columns is absent; `details.columns` lists them in format order | 422 |
| `FILE_TOO_MANY_RECORDS` | over 100,000 records | 422 |

All twelve columns must be in the header, including those that may be empty in a record.

**Record rejections.** A record gets at most one rejection: the first failing check in this order.

1. `FIELD_COUNT`: the line has a different number of fields than the header. No column.
2. Columns in the order of the format table. For each: `REQUIRED` when a value this record type needs is empty; `INVALID_VALUE` when a value breaks its rule; `MUST_BE_EMPTY` when `ref_exec_id` has a value on a `NEW` record.
3. `NOT_SUPPORTED_YET`: `record_type` is `CORRECT` or `CANCEL`. Column `record_type`. Phase 2 replaces this; nothing may depend on it.

For `CORRECT` and `CANCEL` only `record_type`, `broker`, `trade_date`, `exec_id` and `ref_exec_id` are checked before step 3.

A rejection holds `line` (the line the record starts on; the header is line 1), `column` (or null), `code` and `message`. The message is a sentence that names the column and the rule, and quotes the value cut to 40 characters.

`csvfile.read(data: bytes) -> FileResult` returns the accepted records in file order and the rejections, or raises `ApiError` for a whole-file refusal. It touches no database.

## 5. Data model

Migrations are files `migrations/NNNN_name.sql`, applied in number order, each in one transaction, and recorded in `schema_migrations(version INT PRIMARY KEY, applied_at TIMESTAMPTZ)`. A migration is never edited after it has landed. `migrate.upgrade(database_url)` takes an advisory lock so that two processes starting together do not both migrate.

```
loads            id BIGSERIAL PK, source, filename, loaded_by, loaded_at,
                 accepted INT, repeats INT, rejected INT
load_rejections  id BIGSERIAL PK, load_id FK, line INT, column_name NULL, code, message
executions       id BIGSERIAL PK, source, broker, trade_date DATE, exec_id,
                 order_id, side, symbol, quantity NUMERIC(26,8), price NUMERIC(26,8),
                 currency, executed_at TIMESTAMPTZ, load_id FK,
                 UNIQUE (source, broker, trade_date, exec_id)
days             broker, trade_date DATE, PK (broker, trade_date),
                 requested_seq BIGINT, matched_seq BIGINT, last_matched_at NULL
breaks           id BIGSERIAL PK, broker, trade_date DATE, exec_id,
                 UNIQUE (broker, trade_date, exec_id),
                 type, state, close_reason NULL, fields JSONB,
                 opened_at, closed_at NULL
break_events     id BIGSERIAL PK, break_id FK, at, actor, event, detail JSONB
```

`source`, `side`, `type`, `state`, `close_reason` and `event` are text with a `CHECK` that lists their values. Phase 2 adds versions of an execution in a new table; `executions` then holds the live one.

## 6. Loading (US-001)

`POST /api/v1/loads?source=<source>&filename=<name>` with the file as the request body. Operator only.

1. `source` must be `broker` or `internal`, else 422 `SOURCE_INVALID`. `filename` is optional text of at most 255 characters, else 422 `FILENAME_INVALID`; it is stored and never used as a path.
2. The body is read up to the byte limit plus one byte, never further.
3. `csvfile.read`. A whole-file refusal stores nothing, not even a load.
4. In **one transaction**: insert the load; then for each accepted record, in file order:
   - an execution with the same source and key exists and every stored column equals the record's (decimals by value, times as instants): a **repeat**;
   - one exists and differs: rejection `CONFLICT`, column null;
   - none exists: insert it.
   A record that repeats or conflicts with an earlier record **of the same file** is treated the same way. Then store the rejections and the three counts, and for every day (broker, trade date) that got at least one new execution, create its `days` row if needed and add 1 to `requested_seq`.
5. Wake the worker. Answer 201 with the load.

`accepted` counts executions inserted. `accepted + repeats + rejected` equals the records in the file. A load of repeats only changes no day.

## 7. Matching (US-002, US-003)

`matching.match_day(conn, broker, trade_date)` runs in one transaction:

1. Lock the `days` row and read `requested_seq` as S.
2. Full outer join of the day's `broker` and `internal` executions on `exec_id`.
3. For each key decide the outcome: `AGREE`, `MISSING_INTERNAL`, `MISSING_BROKER` or `MISMATCH`. A mismatch's `fields` is a list, in the order `order_id`, `side`, `symbol`, `quantity`, `price`, `currency`, of `{"field", "broker", "internal"}` for each field that differs; values are written as section 3 says. Text is compared exactly, case included. `executed_at` is not compared.
4. Bring `breaks` to that outcome, **never deleting a row**:

| Break for the key | Outcome | Action | Event |
|---|---|---|---|
| none | not `AGREE` | insert, state `OPEN` | `OPENED` |
| `OPEN` | same type and fields | nothing | none |
| `OPEN` | different type or fields | update type and fields | `CHANGED`, detail holds the old and new type |
| `OPEN` | `AGREE` | state `CLOSED`, reason `RESOLVED_BY_DATA` | `CLOSED` |
| `CLOSED` | not `AGREE` | state `OPEN`, new type and fields, reason cleared | `REOPENED` |
| `CLOSED` | `AGREE` | nothing | none |

5. Set `matched_seq = S` and `last_matched_at = now()`.

Events written by matching have actor `service`. Because rows are updated in place and nothing is written when nothing changed, matching twice gives the same ids and no new events (AC-013). Because it is one transaction, a reader sees the previous result or the new one (AC-014).

`run_pending` takes days with `requested_seq > matched_seq`, one at a time with `FOR UPDATE SKIP LOCKED`, until none is left.

## 8. The worker (AC-010, TR-005)

A daemon thread started by the app. It calls `run_pending`, then waits for a wake-up from a load in this process or for `worker_poll_ms`, whichever comes first. An exception in a run is logged with the day and without data values, and the loop continues; the day stays waiting and is tried again on the next pass. The thread records the time of its last completed pass; the health check calls the worker alive when that is less than 10 poll intervals or 5 seconds old, whichever is longer.

A day **is being matched** when `requested_seq > matched_seq`.

**Tests never sleep for a fixed time.** A test either creates the app with `worker_enabled=False` and calls `run_pending` itself, or polls the day until it is no longer being matched, with a deadline.

## 9. Accounts (US-004)

HTTP Basic. Every route except `GET /health` requires it.

- No header, a malformed one, an unknown user or a wrong password: 401 `UNAUTHENTICATED`, with `WWW-Authenticate: Basic realm="recondesk"`. The answer is the same in all four cases.
- Passwords are compared with `hmac.compare_digest` on their UTF-8 bytes. Both accounts are always compared, so the time does not tell which user exists.
- The viewer on any method other than `GET` or `HEAD`: 403 `FORBIDDEN`, decided before the request body is read and before any other check.
- The account name is available to handlers as `loaded_by` and, later, as the actor of events.

## 10. The API (TR-003)

JSON, UTF-8. Everything except the health check is under `/api/v1`.

**Errors** always have this body, whatever raised them, including FastAPI's own validation errors and unknown routes:

```json
{"error": {"code": "HEADER_MISSING_COLUMN", "message": "...", "details": {}}}
```

Codes beyond those of sections 4, 6 and 9: `NOT_FOUND` (404), `METHOD_NOT_ALLOWED` (405), `PARAMETER_INVALID` (422, `details.parameter` names it), `INTERNAL` (500, with no detail of the fault).

**Lists** take `page` (from 1, default 1) and `page_size` (1 to 500, default 50) and answer `{"items": [...], "total": n, "page": p, "page_size": s}`. A page past the end is an empty `items` with the right `total`.

| Route | Answers |
|---|---|
| `GET /health` | `{"status": "ok" or "degraded", "database": bool, "worker": bool}`; 200 when both are true, else 503 |
| `POST /api/v1/loads` | 201, a load (section 6) |
| `GET /api/v1/loads` | loads, newest id first; filter `source` |
| `GET /api/v1/loads/{id}` | a load |
| `GET /api/v1/loads/{id}/rejections` | rejections in line order |
| `GET /api/v1/days` | days, by trade date descending then broker; filter `broker` |
| `GET /api/v1/days/{broker}/{trade_date}` | a day |
| `GET /api/v1/executions` | executions by trade date, broker, exec id, source; filters `source`, `broker`, `trade_date` |
| `GET /api/v1/breaks` | breaks by trade date, broker, exec id; filters `broker`, `trade_date`, `type`, `state` |
| `GET /api/v1/breaks/{id}` | a break with its `events` in order |

**A load:** `{"id", "source", "filename", "loaded_by", "loaded_at", "accepted", "repeats", "rejected"}`.

**A rejection:** `{"line", "column", "code", "message"}`.

**An execution:** `{"id", "source", "broker", "trade_date", "exec_id", "order_id", "side", "symbol", "quantity", "price", "currency", "executed_at", "load_id"}`.

**A day:** `{"broker", "trade_date", "matching": bool, "last_matched_at", "counts": {"broker": n, "internal": n, "agree": n, "open_breaks": {"MISSING_INTERNAL": n, "MISSING_BROKER": n, "MISMATCH": n}}}`. `agree` and `open_breaks` describe the last complete match; `broker` and `internal` count what is stored now.

**A break:** `{"id", "broker", "trade_date", "exec_id", "type", "state", "close_reason", "fields", "broker_execution", "internal_execution", "opened_at", "closed_at"}`. The two executions are as stored now, or null. `fields` is an empty list unless the type is `MISMATCH`.

**An event:** `{"at", "actor", "event", "detail"}`.

A filter value outside its set (an unknown `type`, a `trade_date` that is not a date) is 422 `PARAMETER_INVALID`, not an empty list.

The service serves its OpenAPI document at `/api/v1/openapi.json`, behind the same accounts. A test checks that every route of the table is in it and that it names no other.

## 11. Security (TR-004)

- Every SQL statement passes values as parameters. No statement is built by joining text that came from a request or a file. A test reads the source for string formatting in calls to `execute`.
- No outbound connection: the only sockets the service opens are its listener and its database connections.
- Logs carry the method, path, status, account name, load id and counts. They never carry a password, the database URL, a file's content or a rejected value.

## 12. Tests and tooling (TR-006)

- `tests/` with pytest. `tests/conftest.py` starts one PostgreSQL per test session with `pixeltable_pgserver` in a temporary folder, and gives each test a new, empty database, so tests do not share state and can run in any order.
- API tests use FastAPI's `TestClient` on `create_app`, in process. No test opens a network port other than the database socket.
- `ruff check` and `ruff format --check` are clean. Configuration is in `pyproject.toml`: line length 100, target `py312`.
- Type hints on every public function. No type checker gate in phase 1.
- Mutation testing on the changed lines with mutmut, report only, as for FIX Lens.
- Test ids are pytest ids: `tests/test_csvfile.py::test_name`.

## 13. Ticket order

| Ticket | What lands |
|---|---|
| RCD-1 | Skeleton: package, `Settings`, `db`, `migrate` with migration 0001 (`schema_migrations` only), `create_app`, `GET /health` (worker reported true while there is none), test setup |
| RCD-2 | Error shape for every kind of error; the two accounts |
| RCD-3 | `values.py` |
| RCD-4 | `csvfile.py`: reading, whole-file refusals, record rejections |
| RCD-5 | Migration for loads, rejections, executions, days; `POST /api/v1/loads` with repeats and conflicts |
| RCD-6 | Reading loads, rejections and executions; paging |
| RCD-7 | Migration for breaks and events; `match_day` and `run_pending` |
| RCD-8 | The worker; `GET` days; health reports the real worker |
| RCD-9 | Reading breaks, with filters, executions and events |
| RCD-10 | The OpenAPI document and its test; the SQL source check |

Each ticket depends on the one before it.

## 14. Decisions taken in this draft

Approving the design approves these. Each can be changed.

1. FastAPI, psycopg 3 and plain SQL files for migrations; no ORM.
2. PostgreSQL for tests comes as a Python package (`pixeltable-pgserver`, PostgreSQL 16), so nothing is installed on the machine or in the container image. I ran it here: it starts in about one second.
3. HTTP Basic for the two accounts, with fixed user names `operator` and `viewer`.
4. One process: the worker is a thread of the service, woken by loads and by a timer. Phase 4 keeps this unless the full-day target fails.
5. All twelve columns must be in the header. Unknown columns are ignored.
6. A record gets one rejection, the first that applies. A file with rejected records still loads the rest.
7. `CORRECT` and `CANCEL` records are rejected as not supported yet until phase 2.
8. A repeat is judged by value, so `100` and `100.00` in otherwise equal records are the same record.
9. A break keeps its id for life: matching updates it, closes it and reopens it, and never deletes it.
10. Decimals and times travel as JSON strings.
11. Built and tested on the build container's Python 3.14 instead of installing Python 3.12 there; the code stays compatible with 3.12. Approved by Ubay Gonzalez on 2026-12-01 ("yes").
