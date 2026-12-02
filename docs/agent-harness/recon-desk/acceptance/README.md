# Recon Desk hidden acceptance suite

Written by the reviewer from PRD v1.0 and technical design v1.0 (phase 1). **Never shown to the implementing
agents.** The tests use only the HTTP API, the file format and the three fixed entry points of the design
(`Settings`, `create_app`, `run_pending`); two tests in `test_acc_health.py` also read `schema_migrations`.

`test_acc_kit.py` holds the shared fixtures (not a `conftest.py`: the harness copies this folder into the
product's `tests/`, which has its own). It starts its own PostgreSQL with `pixeltable_pgserver` in a temporary folder and gives each test
a new database. No test sleeps for a fixed time; worker tests poll a day with a 15 second deadline.

Files for features not built yet fail; that is expected. A test that passed once must never fail later.

| File | Passes from | Tests |
|---|---|---|
| `test_acc_kit.py` | RCD-1 | 1 |
| `test_acc_health.py` | RCD-1 | 6 |
| `test_acc_accounts.py` | RCD-2 | 22 |
| `test_acc_load.py` | RCD-5 | 27 |
| `test_acc_file.py` | RCD-6 | 70 |
| `test_acc_read.py` | RCD-6 | 20 |
| `test_acc_days.py` | RCD-8 | 14 |
| `test_acc_worker.py` | RCD-8 | 5 |
| `test_acc_breaks.py` | RCD-9 | 16 |
| `test_acc_openapi.py` | RCD-10 | 3 |

Status 2026-12-02: 184 tests (the table above; pytest collects the same). A second agent built phase 1 from
the design and tickets alone, without this folder, and the suite passed against that build on Python 3.12 in
a throwaway container. On the VM all 184 pass on the trusted main after RCD-10 (`runs/RCD-10.md`). An earlier
version of this line said 185; that was a miscount, the suite then held 183. Not yet run on Python 3.14.
