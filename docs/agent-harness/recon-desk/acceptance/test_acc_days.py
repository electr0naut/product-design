"""RCD-7 and RCD-8: matching a day and its counts (US-002, AC-025), with the worker off."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

import pytest
from test_acc_kit import (  # noqa: E402, F401
    COLUMNS,
    VIEWER,
    api,
    csv_bytes,
    database_url,
    error_of,
    make_api,
    record,
)

ZERO = {"MISSING_INTERNAL": 0, "MISSING_BROKER": 0, "MISMATCH": 0}


def test_a_day_waits_until_it_is_matched(api):
    api.load("broker", [record(exec_id="E1"), record(exec_id="E2")])
    day = api.day()
    assert {k: day[k] for k in ("broker", "trade_date", "matching", "last_matched_at", "counts")} == {
        "broker": "BRK1",
        "trade_date": "2026-12-01",
        "matching": True,
        "last_matched_at": None,
        "counts": {"broker": 2, "internal": 0, "agree": 0, "open_breaks": ZERO},
    }
    assert api.match() == 1
    day = api.day()
    assert day["matching"] is False
    assert day["last_matched_at"].endswith("Z")
    assert day["counts"] == {
        "broker": 2,
        "internal": 0,
        "agree": 0,
        "open_breaks": {**ZERO, "MISSING_INTERNAL": 2},
    }
    assert api.match() == 0


def test_counts_of_a_mixed_day(api):
    agree = [record(exec_id=f"A{n}") for n in range(3)]
    api.load("broker", [*agree, record(exec_id="M1"), record(exec_id="B1"), record(exec_id="B2")])
    api.load("internal", [*agree, record(exec_id="M1", quantity="101"), record(exec_id="I1")])
    assert api.match() == 1
    assert api.day()["counts"] == {
        "broker": 6,
        "internal": 5,
        "agree": 3,
        "open_breaks": {"MISSING_INTERNAL": 2, "MISSING_BROKER": 1, "MISMATCH": 1},
    }


def test_values_equal_by_value_agree_and_times_are_not_compared(api):
    api.load("broker", [record(quantity="100", price="72.5", executed_at="2026-12-01T09:30:00Z")])
    api.load("internal", [record(quantity="100.000", price="72.50", executed_at="2026-12-01T17:00:00.25Z")])
    api.match()
    assert api.day()["counts"] == {"broker": 1, "internal": 1, "agree": 1, "open_breaks": ZERO}


def test_only_days_that_got_new_executions_wait_again(api):
    api.load("broker", [record(), record(broker="BRK2"), record(trade_date="2026-12-02")])
    assert api.match() == 3
    stamps = {(d["broker"], d["trade_date"]): d["last_matched_at"] for d in api.items("/api/v1/days")}
    api.load("broker", [record(), record(broker="BRK2", exec_id="E2"), record(exec_id="X", side="Buy")])
    waiting = {(d["broker"], d["trade_date"]) for d in api.items("/api/v1/days") if d["matching"]}
    assert waiting == {("BRK2", "2026-12-01")}
    assert api.match() == 1
    after = {(d["broker"], d["trade_date"]): d["last_matched_at"] for d in api.items("/api/v1/days")}
    assert after[("BRK1", "2026-12-01")] == stamps[("BRK1", "2026-12-01")]
    assert after[("BRK1", "2026-12-02")] == stamps[("BRK1", "2026-12-02")]


def test_stored_counts_move_at_once_and_match_counts_wait(api):
    api.load("broker", [record()])
    api.match()
    api.load("internal", [record()])
    day = api.day()
    assert day["matching"] is True
    assert day["counts"]["internal"] == 1
    assert day["counts"]["open_breaks"]["MISSING_INTERNAL"] == 1
    api.match()
    assert api.day()["counts"] == {"broker": 1, "internal": 1, "agree": 1, "open_breaks": ZERO}


def test_days_are_listed_newest_date_first_then_by_broker(api):
    api.load(
        "internal",
        [
            record(broker="B2", trade_date="2026-11-30"),
            record(broker="A1", trade_date="2026-12-02"),
            record(broker="B2", trade_date="2026-12-02"),
            record(broker="A1", trade_date="2026-11-30"),
        ],
    )
    listed = [(d["trade_date"], d["broker"]) for d in api.items("/api/v1/days")]
    assert listed == [
        ("2026-12-02", "A1"),
        ("2026-12-02", "B2"),
        ("2026-11-30", "A1"),
        ("2026-11-30", "B2"),
    ]
    assert [d["trade_date"] for d in api.items("/api/v1/days", broker="B2")] == ["2026-12-02", "2026-11-30"]
    page = api.get("/api/v1/days", page=2, page_size=3, auth=VIEWER).json()
    assert (len(page["items"]), page["total"], page["page"], page["page_size"]) == (1, 4, 2, 3)
    assert api.day("A1", "2026-11-30") == api.items("/api/v1/days")[2]


@pytest.mark.parametrize(
    "path,parameter",
    [
        ("/api/v1/days/BRK1/2026-02-30", "trade_date"),
        ("/api/v1/days/BRK1/today", "trade_date"),
        ("/api/v1/days/x-1/2026-12-01", "broker"),
        ("/api/v1/days?broker=x-1", "broker"),
        ("/api/v1/days?page=0", "page"),
    ],
)
def test_day_parameters_outside_their_set(api, path, parameter):
    assert error_of(api.get(path), 422, "PARAMETER_INVALID")["details"]["parameter"] == parameter


def test_an_unknown_day(api):
    api.load("broker", [record()])
    error_of(api.get("/api/v1/days/BRK1/2026-12-02"), 404, "NOT_FOUND")
    error_of(api.get("/api/v1/days/BRK9/2026-12-01"), 404, "NOT_FOUND")


def test_a_load_of_repeats_or_rejections_only_wakes_no_day(api):
    api.load("broker", [record()])
    api.match()
    api.load("broker", [record(), record(price="5"), record(exec_id="E9", trade_date="2026-12-05", side="x")])
    assert api.day()["matching"] is False
    assert api.match() == 0
    assert api.get("/api/v1/days").json()["total"] == 1


def test_a_refused_file_wakes_no_day(api):
    error_of(api.post("broker", csv_bytes([record()], COLUMNS[:-1])), 422, "HEADER_MISSING_COLUMN")
    error_of(api.post("other", csv_bytes([record()])), 422, "SOURCE_INVALID")
    assert api.get("/api/v1/days").json()["total"] == 0
