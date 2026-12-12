# Recon Desk - Technical Design

**Version:** 2.0, for PRD v1.0, phases 1 and 2 (US-001 to US-008).
**Status:** v1.0 (phase 1) approved by Ubay Gonzalez on 2026-12-01 ("yes"), with the ten decisions of section 14. Decision 11 added and approved by Ubay Gonzalez on 2026-12-01 ("yes").

**Sections 15 to 25 (phase 2) were written on 2026-12-05 and approved in advance by Ubay Gonzalez on 2026-12-05 ("preapproved, I dont want it stopped"), with the eleven decisions of section 25.**

Phases 3 and 4 get their sections when phase 2 has landed. Where a phase 1 choice was made with a later phase in mind, the section says so.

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

# Phase 2: corrections, tolerance, late data (US-005 to US-008)

Sections 15 to 24 were written on 2026-12-05 against the code as landed after RCD-10. They change sections 4
to 7 and 10 where they say so; everything else of phase 1 stands.

## 15. Versions of an execution (US-005, AC-040, AC-041, AC-044)

An execution keeps the key of the `NEW` record that created it: source, broker, trade date and the original
`exec_id`. `executions` holds it as it stands now. Two columns are added:

- `state`: `LIVE` or `CANCELLED`, default `LIVE`.
- `version`: 1 for the `NEW` record, then one more for every `CORRECT` or `CANCEL` applied to it.

`load_id` of `executions` becomes the load of the version in effect.

```
execution_versions  id BIGSERIAL PK, execution_id FK, version INT, record_type, exec_id,
                    order_id NULL, side NULL, symbol NULL, quantity NULL, price NULL,
                    currency NULL, executed_at NULL, load_id FK, line INT,
                    UNIQUE (execution_id, version)
execution_ids       source, broker, trade_date DATE, exec_id, execution_id FK,
                    PK (source, broker, trade_date, exec_id)
```

- Every record applied to an execution writes one row of `execution_versions`, with its own `exec_id` and the
  line it came from. A `CANCEL` row holds no values. The `NEW` record is version 1, so an execution loaded
  before this migration gets its version 1 row from the migration.
- `execution_ids` names every id by which an execution can be referred to: the original `exec_id` and the
  `exec_id` of each `CORRECT` and `CANCEL` applied to it (AC-040). A `ref_exec_id` is looked up there, in the
  record's own source, broker and trade date.
- **Applying a `CORRECT`** to a live execution: its order id, side, symbol, quantity, price, currency and
  executed-at replace the execution's; `version` goes up by one; `load_id` becomes the load's. A correction
  that changes nothing is still a version.
- **Applying a `CANCEL`** to a live execution: `state` becomes `CANCELLED`, `version` goes up by one; the
  values stay as they were.
- **A `CORRECT` or `CANCEL` of a cancelled execution** is rejected with the code `ALREADY_CANCELLED`, column
  `ref_exec_id` (AC-043).
- A cancelled execution is never live again. It is not matched (section 17) and not counted in a day's
  `broker` and `internal` counts, which from now count live executions (AC-025).

## 16. Loading corrections and cancellations (AC-040 to AC-043; changes sections 4 and 6)

**The file (section 4).** `NOT_SUPPORTED_YET` is gone. A `CORRECT` record is checked as a `NEW` record is,
except that `ref_exec_id` is required. A `CANCEL` record is checked on `record_type`, `broker`, `trade_date`,
`exec_id` and `ref_exec_id` only; its other columns are ignored, whatever they hold.

**Storing a load (section 6, step 4)** takes the accepted records in file order. For a `NEW` record nothing
changes, except that its `exec_id` is first looked up in `execution_ids`: when it names an execution under
another id (a correction's id), the record is rejected `CONFLICT`. For a `CORRECT` or `CANCEL` record:

1. **Its own id.** When its `exec_id` is in `execution_ids` for its source, broker and trade date: if the
   version written under that id has the same record type, the same `ref_exec_id` and, for a `CORRECT`, the
   same values (decimals by value, times as instants), the record is a **repeat**; otherwise `CONFLICT`. When
   a held record (below) of the same source and key has that `exec_id`, the same comparison makes it a repeat
   or a `CONFLICT`.
2. **Its reference.** Look `ref_exec_id` up in `execution_ids`.
   - Found and live: apply it (section 15) and add its `exec_id` to `execution_ids` for that execution.
   - Found and cancelled: rejection `ALREADY_CANCELLED`.
   - Not found: **hold** it (AC-042).
3. **Releasing held records.** After every record that adds an id to `execution_ids` (a `NEW` insert or an
   applied `CORRECT` or `CANCEL`), every held record of the same source, broker and trade date whose
   `ref_exec_id` is now found is taken up, oldest first (by load id, then line), and goes through steps 1 and
   2 as if it came now. This repeats until no held record can be taken up. A held record of an earlier load
   can be released by a later load; it is then applied in the later load's transaction.

```
held_records  id BIGSERIAL PK, source, broker, trade_date DATE, record_type, exec_id, ref_exec_id,
              order_id NULL, side NULL, symbol NULL, quantity NULL, price NULL, currency NULL,
              executed_at NULL, load_id FK, line INT,
              released_by_load NULL FK, outcome NULL, outcome_code NULL
```

`outcome` is null while the record is held, then `APPLIED`, `REPEAT` or `REJECTED` (with `outcome_code`
`CONFLICT` or `ALREADY_CANCELLED`).

**The counts of a load.** A fourth count, `held`, counts the load's records still held when the load ends.
`accepted + repeats + rejected + held` equals the records in the file. `accepted` counts `NEW` records
inserted and `CORRECT` and `CANCEL` records applied, including those held and released in the same load.
The counts of a load are fixed when it ends; a later release shows in the held record's `outcome` and
`released_by_load`, not in the earlier load's counts.

**Days.** A day is asked to be matched (`requested_seq` + 1) when the load inserted, corrected or cancelled
any of its executions, its own records or released ones. A load that only holds records changes no day.

## 17. Matching with tolerance, pairs and suggestions (US-006, US-007; changes section 7)

`match_day` reads the day's **live** executions only. A cancelled execution counts as absent, so a break whose
two executions are both cancelled closes with `RESOLVED_BY_DATA` (AC-024).

**Tolerance (AC-050 to AC-053).**

```
broker_settings     broker PK, price_tolerance NUMERIC(26,8)
tolerance_changes   id BIGSERIAL PK, broker, old_tolerance, new_tolerance, changed_by, changed_at
```

A broker with no row has tolerance 0. Prices agree when `abs(broker price - internal price) <= tolerance`.
Quantity, order id, side, symbol and currency are compared as in phase 1. A mismatch lists `price` among its
fields only when the difference is over the tolerance. `match_day` reads the tolerance once, at its start.

**Pairs (AC-011, AC-051).** Each complete match writes the day's agreeing pairs:

```
pairs   id BIGSERIAL PK, broker, trade_date DATE, broker_execution_id FK, internal_execution_id FK,
        basis, price_difference NUMERIC(26,8)
```

`basis` is `EXACT` (every compared field equal), `TOLERANCE` (equal except price, within the tolerance) or
`OPERATOR` (section 18). `price_difference` is the broker price minus the internal price. `match_day` deletes
the day's rows and writes them again in the same transaction; pair ids are not kept between runs. A day's
`counts.agree` is the number of its rows in `pairs`, which is what the last complete match left (this replaces
the phase 1 query in `api/days.py`).

**Suggestions (AC-060, AC-062).** After the outcomes are known, take the day's open `MISSING_INTERNAL` breaks
(each with its live broker execution) and open `MISSING_BROKER` breaks (each with its live internal
execution). A broker execution B and an internal execution I **fit** when order id, side, symbol and currency
are the same text, quantity is the same value and the prices agree within the tolerance. B and I are suggested
to each other only when I is the only one that fits B and B is the only one that fits I. Each break gets
`suggested_break_id`, the other break's id, or null. Setting or clearing it writes no event.

**Breaks** get three columns: `suggested_break_id BIGINT NULL`, `late BOOLEAN NOT NULL DEFAULT false`
(section 19), and `close_reason` may also be `PAIRED_BY_OPERATOR`.

**Changes.** `match_day` notes whether it changed anything: any break event written (section 7), or the day's
set of pairs (by the two execution ids and the basis) different from the one before. A suggestion set or
cleared is not a change. Section 19 uses this.

## 18. Confirming a suggestion (AC-061)

`POST /api/v1/breaks/{id}/pair` with `{"with": <break id>}`. Operator only.

- 404 `NOT_FOUND` when either break does not exist.
- 409 `NOT_SUGGESTED` unless the two breaks are open and each is the other's `suggested_break_id`.
- 409 `DAY_BEING_MATCHED` when the day is being matched (section 8).

In one transaction, with the day's row locked:

```
operator_pairs  id BIGSERIAL PK, broker, trade_date DATE,
                broker_execution_id FK, broker_version INT,
                internal_execution_id FK, internal_version INT,
                confirmed_by, confirmed_at, ended_at NULL, end_reason NULL
```

1. Insert the operator pair with the two executions' current versions.
2. Close both breaks with `PAIRED_BY_OPERATOR`, clear their suggestions, and write on each a `CLOSED` event
   with actor the operator's account and detail `{"reason": "PAIRED_BY_OPERATOR", "with": <other break id>}`.
3. Ask for the day to be matched (`requested_seq` + 1), so that `pairs` and the counts follow.

Answer 200 with the break of `{id}`.

**In `match_day`**, before the outcomes are computed, each operator pair of the day that has not ended is
checked. It **ends** (`ended_at` now, `end_reason`) when either execution is no longer live (`CANCELLED`), its
version differs from the one confirmed (`CHANGED`), or a live execution now exists on the other side under
either execution's key (`PAIRED_BY_KEY`). An operator pair that has not ended takes its two executions out of
the outcome by key: both keys are `AGREE`, and the pair is written to `pairs` with basis `OPERATOR`. Their
breaks stay closed. When an operator pair ends, its two keys are matched as usual, so a break that is no longer
agreed reopens (section 7, `CLOSED` and not `AGREE`).

## 19. Sign-off and late data (US-008)

```
signoffs   id BIGSERIAL PK, broker, trade_date DATE, signed_by, signed_at
days       + signoff_id NULL FK, + changed_by_load NULL FK, + last_load_id NULL FK
```

`days.signoff_id` is the sign-off in effect, or null. `days.last_load_id` is the last load that asked for the
day to be matched (set with `requested_seq` in section 6).

`POST /api/v1/days/{broker}/{trade_date}/signoff`, operator only, no body. In one transaction with the day's
row locked, the first that applies:

| Code | When | HTTP |
|---|---|---|
| `NOT_FOUND` | no such day | 404 |
| `DAY_BEING_MATCHED` | `requested_seq > matched_seq` | 409 |
| `ALREADY_SIGNED_OFF` | `signoff_id` is set | 409 |
| `DAY_HAS_OPEN_BREAKS` | the day has open breaks; `details.open_breaks` gives the count (AC-071) | 409 |

Otherwise insert a sign-off, set `signoff_id` to it and `changed_by_load` to null, and answer 201 with the
day. Every sign-off is kept and listed by `GET /api/v1/days/{broker}/{trade_date}/signoffs`, oldest first
(AC-073).

**Late data (AC-072).** A load for a signed-off day is stored and matched as any other. When `match_day` runs
on a day whose `signoff_id` is set and changes anything (section 17), it sets `signoff_id` to null and
`changed_by_load` to `last_load_id`, and every break it opens or reopens in that run gets `late = true`. A
break once late stays late. A run that changes nothing leaves the sign-off in effect.

**Tolerance changes and sign-off (AC-052).** Changing a broker's tolerance asks for every day of that broker
whose `signoff_id` is null to be matched again. A signed-off day is not matched again for it.

## 20. Brokers and their tolerance (AC-050, AC-052)

- `GET /api/v1/brokers`: every broker that has a day or a setting, sorted, each
  `{"broker", "price_tolerance"}`. Paged as other lists.
- `GET /api/v1/brokers/{broker}`: `{"broker", "price_tolerance", "changes": [...]}`, the changes oldest first,
  each `{"old_tolerance", "new_tolerance", "changed_by", "changed_at"}`. A broker name that breaks the file's
  rule is 422 `PARAMETER_INVALID`; a valid name with no day and no setting answers tolerance `"0"` and no
  changes.
- `PUT /api/v1/brokers/{broker}/tolerance` with `{"price_tolerance": "<decimal>"}`, operator only. The value
  follows section 3, zero allowed; anything else is 422 `TOLERANCE_INVALID`. In one transaction: write the
  setting, record the change (old is `"0"` when there was none), and ask for the broker's days that are not
  signed off to be matched again. Answer 200 with the broker. Setting the value it already has records nothing
  and matches nothing.

## 21. The API in phase 2 (changes section 10)

New routes:

| Route | Answers |
|---|---|
| `GET /api/v1/executions/{id}` | an execution |
| `GET /api/v1/executions/{id}/versions` | its versions, oldest first (not paged) |
| `GET /api/v1/days/{broker}/{trade_date}/held` | the day's held records, oldest first; filter `source` |
| `GET /api/v1/days/{broker}/{trade_date}/signoffs` | the day's sign-offs, oldest first (not paged) |
| `POST /api/v1/days/{broker}/{trade_date}/signoff` | 201, the day (section 19) |
| `GET /api/v1/pairs` | pairs by trade date, broker, broker exec id; filters `broker`, `trade_date`, `basis` |
| `POST /api/v1/breaks/{id}/pair` | 200, the break (section 18) |
| `GET /api/v1/brokers` | brokers (section 20) |
| `GET /api/v1/brokers/{broker}` | a broker (section 20) |
| `PUT /api/v1/brokers/{broker}/tolerance` | 200, a broker (section 20) |

Changed objects (new keys only; nothing is renamed or removed):

- **A load** adds `held`.
- **An execution** adds `state` and `version`. `GET /api/v1/executions` lists cancelled executions too and
  takes a filter `state`.
- **A version:** `{"version", "record_type", "exec_id", "order_id", "side", "symbol", "quantity", "price",
  "currency", "executed_at", "load_id", "line"}`; the values are null on a `CANCEL`.
- **A held record:** `{"id", "source", "record_type", "exec_id", "ref_exec_id", "load_id", "line"}`.
- **A day** adds `signed_off` (bool), `signed_off_at`, `signed_off_by` (the sign-off in effect, or null),
  `changed_after_signoff` (bool: `changed_by_load` is set) and `changed_by_load`.
- **A sign-off:** `{"id", "signed_by", "signed_at"}`.
- **A break** adds `suggested_pair` (the other break's id, or null) and `late`. `close_reason` may be
  `PAIRED_BY_OPERATOR`. An event's `actor` is `service` or the operator's account.
- **A pair:** `{"broker", "trade_date", "basis", "price_difference", "broker_execution",
  "internal_execution"}`.

New error codes: `ALREADY_CANCELLED` (a rejection), `NOT_SUGGESTED`, `DAY_BEING_MATCHED`,
`ALREADY_SIGNED_OFF`, `DAY_HAS_OPEN_BREAKS` (409), `TOLERANCE_INVALID` (422). The viewer is refused every new
`POST` and `PUT` with 403 before anything else (section 9). The OpenAPI document names the routes of sections
10 and 21 and no other.

## 22. Migrations

One migration per ticket of section 24, numbered on from phase 1 (the runner takes four-digit versions):

| Migration | Ticket | Adds |
|---|---|---|
| `0005_versions.sql` | RCD-11 | `executions.state` and `version`; `execution_versions` and `execution_ids`, filled for every stored execution as version 1 under its own id |
| `0006_held.sql` | RCD-12 | `held_records`; `loads.held` |
| `0007_pairs.sql` | RCD-13 | `pairs` |
| `0008_tolerance.sql` | RCD-14 | `broker_settings`; `tolerance_changes` |
| `0009_suggestions.sql` | RCD-15 | `breaks.suggested_break_id` |
| `0010_operator_pairs.sql` | RCD-16 | `operator_pairs`; `PAIRED_BY_OPERATOR` added to the `close_reason` check |
| `0011_signoff.sql` | RCD-17 | `signoffs`; `days.signoff_id`, `changed_by_load`, `last_load_id` |
| `0012_late.sql` | RCD-18 | `breaks.late` |

An upgrade from phase 1 data keeps every load, execution and break.

## 23. What changes in phase 1 behaviour

- `CORRECT` and `CANCEL` are no longer rejected `NOT_SUPPORTED_YET` (section 16).
- A load, an execution, a day and a break have new keys (section 21). Tests that compare a whole object
  exactly, or the exact key set, change only as far as needed to accept them.
- `counts.broker` and `counts.internal` count live executions; with no `CANCEL` loaded nothing changes.
- The OpenAPI test names the routes of sections 10 and 21.

## 24. Ticket order (phase 2)

| Ticket | What lands |
|---|---|
| RCD-11 | Migration 0005; `CORRECT` and `CANCEL` applied when their reference is found; `ALREADY_CANCELLED`; versions and ids; `state` and `version` on an execution; the two execution routes; matching and counts on live executions only |
| RCD-12 | Migration 0006; `held_records` and `loads.held`; holding and releasing (section 16, step 3); the held route |
| RCD-13 | Migration 0007; `pairs` written by `match_day`; `counts.agree` from `pairs`; the pairs route (basis `EXACT` only) |
| RCD-14 | Migration 0008; matching with tolerance; basis `TOLERANCE`; the three broker routes; a change matches the broker's days again |
| RCD-15 | Migration 0009; suggestions; `suggested_pair` on a break |
| RCD-16 | Migration 0010; `operator_pairs` and `PAIRED_BY_OPERATOR`; the pair route; operator pairs in `match_day` and their end |
| RCD-17 | Migration 0011; sign-off and its refusals; the sign-off routes and keys of a day; tolerance changes skip signed-off days |
| RCD-18 | Migration 0012; `breaks.late`; late data: the day changed after sign-off, `changed_by_load`, late breaks |

Each ticket depends on the one before it. Each keeps the OpenAPI test passing for the routes it adds.

## 25. Decisions taken in the phase 2 sections

1. Versions in their own table; `executions` holds the execution as it stands, under its original key, and every
   id a record used to refer to it is kept so later records can use any of them (AC-040).
2. A `CANCEL`'s columns other than the five it needs are ignored, not checked.
3. A `NEW` record whose `exec_id` is already a correction's id for another execution is a `CONFLICT`.
4. A held record counts as `held` in its own load; its later release shows on the record, not in that load's
   counts.
5. Agreeing pairs are stored by each complete match with their basis and price difference; `counts.agree` is
   their number.
6. A tolerance is an absolute price difference per broker, inclusive, zero by default; setting the same value
   again does nothing.
7. A suggestion needs a fit that is unique on both sides; an operator can confirm only a current suggestion.
8. An operator pair lasts while both executions are live at the versions confirmed and no execution appears
   on the other side of either key.
9. A day cannot be signed off while it is being matched, or twice without a change in between.
10. Late data: a match that changes a signed-off day lifts the sign-off and marks the breaks it opens or
    reopens as late, for good.
11. Hidden tests of phase 1 that pin whole objects, `NOT_SUPPORTED_YET` or the exact route list change only as
    far as section 23 needs.
