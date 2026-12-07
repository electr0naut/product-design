# Recon Desk hidden acceptance suite

Written by the reviewer from PRD v1.0 and technical design v1.0 (phase 1) and v2.0 (phase 2, sections 15 to
25). **Never shown to the implementing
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
| `test_acc_versions.py` | RCD-11 | 16 |
| `test_acc_held.py` | RCD-12 | 10 |
| `test_acc_pairs.py` | RCD-13 | 5 |
| `test_acc_tolerance.py` | RCD-14 | 9 |
| `test_acc_suggest.py` | RCD-15 | 7 |
| `test_acc_operator.py` | RCD-16 | 9 |
| `test_acc_signoff.py` | RCD-17 | 8 |
| `test_acc_late.py` | RCD-18 | 7 |

Status 2026-12-02: 184 tests (the table above; pytest collects the same). A second agent built phase 1 from
the design and tickets alone, without this folder, and the suite passed against that build on Python 3.12 in
a throwaway container. On the VM all 184 pass on the trusted main after RCD-10 (`runs/RCD-10.md`). An earlier
version of this line said 185; that was a miscount, the suite then held 183. Not yet run on Python 3.14.

Phase 2, 2026-12-05: 71 new tests in the eight files from `test_acc_versions.py` on, 254 in all. One phase 1 test
is retired (`test_acc_file.py::test_corrections_and_cancellations_are_not_supported_yet`, replaced by
`test_acc_versions.py::test_corrections_and_cancellations_are_checked`). Six phase 1 tests changed only as
design section 23 allows: exact key sets and whole objects of a load, a day, a break and an execution now accept
new keys; `test_the_three_counts_add_up_to_the_records` uses a `CANCEL` with no `ref_exec_id`, still rejected;
the OpenAPI test allows the phase 2 routes, and `test_acc_signoff.py` checks the full set. On the landed RCD-10
code the 183 phase 1 tests pass and the 71 new ones fail. Each phase 2 test is written to keep passing at every
later ticket (no exact key sets on objects that grow, no test of the interim `REFERENCE_NOT_FOUND`).

Checked 2026-12-05 against a reference build of RCD-11 to RCD-18 made by a second agent from the design and
tickets alone: at each of the eight commits every test of that ticket and the ones before passes, and no test
that passed at one commit fails at a later one. Two tests of `test_acc_late.py` (a load of repeats, and a change
matching does not see, leave the sign-off) pass from RCD-17, since they check that nothing changes; they must
keep passing at RCD-18.

Known gaps after phase 2, 2026-12-07 (from the surviving mutants in `runs/RCD-14.md` and `runs/RCD-16.md`):
no test tells an exclusive broker lock from a shared one in the tolerance route
(`matching.lock_broker_tolerance(conn, broker, shared=False)` in `src/recondesk/api/brokers.py`), and no test
reads the message of a 404 on a break (`"Not found."` in `src/recondesk/api/breaks.py`). Neither can be a ticket
of its own: a ticket that only adds tests has no test that fails before and passes after, so it cannot land.
The message check is to be added to `test_acc_breaks.py` with the first phase 3 ticket that touches breaks,
after a run against the landed code. The lock is left untested on purpose: a test of it has to time two
connections against each other, and timing tests have held four landings on the busy VM.
