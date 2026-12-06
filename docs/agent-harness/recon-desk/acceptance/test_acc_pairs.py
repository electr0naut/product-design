"""RCD-13: the agreeing pairs of a day are stored and counted (AC-011, AC-051; design section 17)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from test_acc_kit import DAY, VIEWER, api, database_url, error_of, make_api, record  # noqa: E402, F401

PAIR_KEYS = {"broker", "trade_date", "basis", "price_difference", "broker_execution", "internal_execution"}


def three_keys(api):
    api.load("broker", [record(exec_id="E1"), record(exec_id="E2"), record(exec_id="E3", quantity="5")])
    api.load("internal", [record(exec_id="E1"), record(exec_id="E2"), record(exec_id="E3")])
    api.match()


def test_the_agreeing_keys_of_a_day_are_its_pairs(api):
    three_keys(api)
    pairs = api.items("/api/v1/pairs")
    assert all(set(p) == PAIR_KEYS for p in pairs)
    assert [(p["broker_execution"]["exec_id"], p["internal_execution"]["exec_id"]) for p in pairs] == [
        ("E1", "E1"),
        ("E2", "E2"),
    ]
    first = pairs[0]
    assert (first["broker"], first["trade_date"], first["basis"], first["price_difference"]) == (
        "BRK1",
        DAY,
        "EXACT",
        "0",
    )
    b = api.execution("broker", "E1")
    assert first["broker_execution"] == b
    assert first["internal_execution"] == api.execution("internal", "E1")
    assert api.day()["counts"]["agree"] == 2


def test_the_pairs_follow_corrections_and_cancellations(api):
    three_keys(api)
    api.load("broker", [record(record_type="CORRECT", exec_id="C3", ref_exec_id="E3", quantity="100")])
    api.match()
    assert [p["broker_execution"]["exec_id"] for p in api.items("/api/v1/pairs")] == ["E1", "E2", "E3"]
    assert api.day()["counts"]["agree"] == 3
    api.load("internal", [record(record_type="CANCEL", exec_id="X1", ref_exec_id="E1")])
    api.match()
    assert [p["broker_execution"]["exec_id"] for p in api.items("/api/v1/pairs")] == ["E2", "E3"]
    assert api.day()["counts"]["agree"] == 2


def test_a_day_not_matched_yet_has_no_pairs(api):
    api.load("broker", [record(exec_id="E1")])
    api.load("internal", [record(exec_id="E1")])
    assert api.items("/api/v1/pairs") == []
    assert api.day()["counts"]["agree"] == 0


def test_the_pairs_are_ordered_and_filtered(api):
    rows = [
        record(exec_id="E2", broker="BRK2"),
        record(exec_id="E1", broker="BRK2"),
        record(exec_id="E9", broker="BRK1", trade_date="2026-12-02"),
        record(exec_id="E5", broker="BRK1"),
    ]
    api.load("broker", rows)
    api.load("internal", rows)
    api.match()
    pairs = api.items("/api/v1/pairs")
    assert [(p["trade_date"], p["broker"], p["broker_execution"]["exec_id"]) for p in pairs] == [
        (DAY, "BRK1", "E5"),
        (DAY, "BRK2", "E1"),
        (DAY, "BRK2", "E2"),
        ("2026-12-02", "BRK1", "E9"),
    ]
    assert [p["broker_execution"]["exec_id"] for p in api.items("/api/v1/pairs", broker="BRK2")] == [
        "E1",
        "E2",
    ]
    assert [
        p["broker_execution"]["exec_id"] for p in api.items("/api/v1/pairs", trade_date="2026-12-02")
    ] == ["E9"]
    assert len(api.items("/api/v1/pairs", basis="EXACT")) == 4
    assert api.items("/api/v1/pairs", basis="TOLERANCE") == []
    page = api.get("/api/v1/pairs", page_size=1, page=3).json()
    assert (page["total"], page["items"][0]["broker_execution"]["exec_id"]) == (4, "E2")


def test_the_pairs_route_checks_its_filters(api):
    for name, value in [("basis", "exact"), ("broker", "brk1"), ("trade_date", "2026-02-30")]:
        error = error_of(api.get("/api/v1/pairs", **{name: value}), 422, "PARAMETER_INVALID")
        assert error["details"]["parameter"] == name
    assert api.get("/api/v1/pairs", auth=VIEWER).status_code == 200
