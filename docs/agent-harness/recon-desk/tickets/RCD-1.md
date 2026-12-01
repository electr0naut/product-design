+++
key = "RCD-1"
title = "Skeleton: settings, database, migrations, the app and its health check"
rank = 1
blocked_by = []
labels = []
+++
Set up the service, following the technical design sections 1, 2, 5 (migrations only) and 12. Nothing of the
product is built yet: this ticket proves that the package, the database and the tests work.

`pyproject.toml` (with the dependencies and the ruff and pytest configuration) and `.gitignore` are already in
the repository from the operator's initial commit; don't change `pyproject.toml`. The package is installed in
the test environment from `src/`, so `import recondesk` works without changing any path.

Add:
- `src/recondesk/__init__.py`.
- `src/recondesk/settings.py`: the frozen dataclass `Settings(database_url, operator_password, viewer_password,
  worker_enabled=True, worker_poll_ms=200)` and `Settings.from_env(environ=None)`, which reads the four variables
  of section 2 from `environ` (default `os.environ`). `from_env` does not read `worker_enabled`; it is `True`.
  A fault raises `SettingsError`, whose message names every variable at fault, in the order of the table, and
  nothing else of the environment.
- `src/recondesk/db.py`: `connect(database_url)` returns a `psycopg` connection with `autocommit` off.
- `src/recondesk/migrate.py` and `src/recondesk/migrations/0001_schema_migrations.sql`: `upgrade(database_url)`
  applies the pending files in number order, each in its own transaction with its row in `schema_migrations`,
  under a PostgreSQL advisory lock, and returns the list of version numbers it applied. `current(database_url)`
  returns the highest applied version, or 0 when the table does not exist.
- `src/recondesk/app.py`: `create_app(settings)` returns a FastAPI app. Starting it (its lifespan) calls
  `migrate.upgrade`. No worker yet.
- `src/recondesk/api/health.py`: `GET /health`, no credentials. It answers
  `{"status": "ok", "database": true, "worker": true}` with 200 when `SELECT 1` works on a new connection, and
  `{"status": "degraded", "database": false, "worker": true}` with 503 when it does not. Until RCD-8 `worker`
  is always `true`.
- `tests/conftest.py`: a session fixture that starts one PostgreSQL with `pixeltable_pgserver.get_server` in a
  temporary folder and cleans it up at the end; a fixture `database_url` that creates a new, empty database
  for each test and gives its connection string; a fixture `settings` that gives a `Settings` on that database
  with the passwords `op-secret` and `view-secret` and `worker_enabled=False`; a fixture `client` that gives a
  `fastapi.testclient.TestClient` on `create_app(settings)`, used as a context manager so that the lifespan
  runs.

Acceptance criteria
- AC1: `Settings.from_env` with the three required variables returns their values and `worker_poll_ms == 200`.
  With `RECONDESK_WORKER_POLL_MS` set to `50` it is `50`.
- AC2: `Settings.from_env` raises `SettingsError` when a required variable is missing or empty; with two
  missing, the message names both and names no variable that was given. `RECONDESK_WORKER_POLL_MS` set to `9`,
  `60001`, `abc` or `1.5` raises `SettingsError` naming it.
- AC3: `repr(settings)` and `str(settings)` contain neither password. A `SettingsError` message never contains
  the value of a variable.
- AC4: On an empty database `migrate.current` is 0, `migrate.upgrade` returns `[1]` and creates
  `schema_migrations` with one row of version 1, and a second `upgrade` returns `[]` and changes nothing.
- AC5: A migration whose SQL fails leaves no trace: its tables are not created, its row is not written, and
  the versions applied before it stay. (Test it by pointing `upgrade` at a folder of test migrations; give
  `upgrade` an optional second argument, the folder, for that.)
- AC6: Migration files are applied in number order whatever order the folder lists them in, and a file whose
  name is not `NNNN_name.sql` (four digits) makes `upgrade` raise before it applies anything.
- AC7: With `client`, `GET /health` answers 200 and the body above, with no credentials, and the database has
  been migrated.
- AC8: When the database cannot be reached at request time, `GET /health` answers 503 with `status` `degraded`
  and `database` `false`. The answer contains no part of the database URL and no error text.

Files expected to change: new `src/recondesk/__init__.py`, `settings.py`, `db.py`, `migrate.py`, `app.py`,
`api/__init__.py`, `api/health.py`, `migrations/0001_schema_migrations.sql`, `tests/conftest.py`,
`tests/test_settings.py`, `tests/test_migrate.py`, `tests/test_health.py`. No existing file is expected to
change.
