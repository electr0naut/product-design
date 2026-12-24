"""RCD-7 and RCD-9: breaks, their life and their reading (US-003)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

import pytest
from test_acc_kit import VIEWER, api, database_url, error_of, make_api, record  # noqa: E402, F401

BREAK_KEYS = {
    "id",
    "broker",
    "trade_date",
    "exec_id",
    "type",
    "state",
    "close_reason",
    "fields",
    "broker_execution",
    "internal_execution",
    "opened_at",
    "closed_at",
}


def breaks(api, **params) -> list[dict]:
    return api.items("/api/v1/breaks", **params)


def detail(api, break_id: int) -> dict:
    answer = api.get(f"/api/v1/breaks/{break_id}")
    assert answer.status_code == 200, answer.text
    return answer.json()


def three_types(api) -> None:
    api.load("broker", [record(exec_id="A-MISSING"), record(exec_id="C-MISMATCH"), record(exec_id="D-AGREE")])
    api.load(
        "internal",
        [record(exec_id="B-EXTRA"), record(exec_id="C-MISMATCH", price="72.6"), record(exec_id="D-AGREE")],
    )
    api.match()


def test_one_break_of_each_type(api):
    three_types(api)
    page = api.get("/api/v1/breaks").json()
    assert (page["total"], page["page"], page["page_size"]) == (3, 1, 50)
    missing, extra, mismatch = page["items"]
    for item in page["items"]:
        assert set(item) >= BREAK_KEYS
        assert (item["broker"], item["trade_date"], item["state"]) == ("BRK1", "2026-12-01", "OPEN")
        assert item["close_reason"] is None and item["closed_at"] is None
        assert item["opened_at"].endswith("Z")
    assert (missing["exec_id"], missing["type"], missing["fields"]) == ("A-MISSING", "MISSING_INTERNAL", [])
    assert missing["broker_execution"]["source"] == "broker" and missing["internal_execution"] is None
    assert (extra["exec_id"], extra["type"], extra["fields"]) == ("B-EXTRA", "MISSING_BROKER", [])
    assert extra["broker_execution"] is None and extra["internal_execution"]["exec_id"] == "B-EXTRA"
    assert (mismatch["exec_id"], mismatch["type"]) == ("C-MISMATCH", "MISMATCH")
    assert mismatch["fields"] == [{"field": "price", "broker": "72.5", "internal": "72.6"}]
    assert mismatch["broker_execution"]["price"] == "72.5"
    assert mismatch["internal_execution"]["price"] == "72.6"
    executions = {(e["source"], e["exec_id"]): e for e in api.items("/api/v1/executions")}
    assert mismatch["broker_execution"] == executions[("broker", "C-MISMATCH")]
    assert mismatch["internal_execution"] == executions[("internal", "C-MISMATCH")]


def test_a_mismatch_names_every_field_that_differs_in_order(api):
    api.load("broker", [record(quantity="100.00", price="72.5")])
    api.load(
        "internal",
        [
            record(
                order_id="O9",
                side="SELL",
                symbol="vod.l",
                quantity="150.50",
                price="72.50",
                currency="EUR",
                executed_at="2026-12-01T10:00:00Z",
            )
        ],
    )
    api.match()
    (found,) = breaks(api)
    assert found["fields"] == [
        {"field": "order_id", "broker": "O1", "internal": "O9"},
        {"field": "side", "broker": "BUY", "internal": "SELL"},
        {"field": "symbol", "broker": "VOD.L", "internal": "vod.l"},
        {"field": "quantity", "broker": "100", "internal": "150.5"},
        {"field": "currency", "broker": "GBP", "internal": "EUR"},
    ]


def test_matching_again_changes_nothing(api):
    three_types(api)
    before = [detail(api, b["id"]) for b in breaks(api)]
    api.load("broker", [record(exec_id="D-AGREE")])
    assert api.match() == 0
    api.load("broker", [record(exec_id="E-NEW")])
    api.load("internal", [record(exec_id="E-NEW")])
    assert api.match() == 1
    assert [detail(api, b["id"]) for b in breaks(api)] == before


def test_a_break_closes_itself_when_the_other_side_arrives_and_agrees(api):
    api.load("broker", [record()])
    api.match()
    (opened,) = breaks(api)
    api.load("internal", [record(quantity="100.0")])
    api.match()
    assert breaks(api, state="OPEN") == []
    (closed,) = breaks(api, state="CLOSED")
    assert closed["id"] == opened["id"]
    assert (closed["state"], closed["close_reason"]) == ("CLOSED", "RESOLVED_BY_DATA")
    assert closed["closed_at"].endswith("Z") and closed["opened_at"] == opened["opened_at"]
    assert closed["broker_execution"] is not None and closed["internal_execution"] is not None
    events = detail(api, closed["id"])["events"]
    assert [(e["event"], e["actor"]) for e in events] == [("OPENED", "service"), ("CLOSED", "service")]
    assert events[0]["detail"] == {"type": "MISSING_INTERNAL"}
    assert events[1]["detail"] == {"reason": "RESOLVED_BY_DATA"}
    assert all(set(e) == {"at", "actor", "event", "detail"} and e["at"].endswith("Z") for e in events)
    assert events[0]["at"] <= events[1]["at"]
    assert api.day()["counts"]["agree"] == 1


def test_a_missing_break_becomes_a_mismatch_and_keeps_its_id(api):
    api.load("internal", [record()])
    api.match()
    (opened,) = breaks(api)
    assert opened["type"] == "MISSING_BROKER"
    api.load("broker", [record(quantity="150")])
    api.match()
    (changed,) = breaks(api)
    assert changed["id"] == opened["id"]
    assert (changed["type"], changed["state"]) == ("MISMATCH", "OPEN")
    assert changed["fields"] == [{"field": "quantity", "broker": "150", "internal": "100"}]
    events = detail(api, changed["id"])["events"]
    assert [e["event"] for e in events] == ["OPENED", "CHANGED"]
    assert events[1]["detail"] == {"from": "MISSING_BROKER", "to": "MISMATCH"}


def test_at_most_one_break_per_key_and_keys_do_not_cross_days_or_brokers(api):
    api.load("broker", [record(), record(trade_date="2026-12-02"), record(broker="BRK2")])
    api.load("internal", [record(trade_date="2026-12-03"), record(broker="BRK3")])
    api.match()
    found = breaks(api)
    assert [(b["trade_date"], b["broker"], b["type"]) for b in found] == [
        ("2026-12-01", "BRK1", "MISSING_INTERNAL"),
        ("2026-12-01", "BRK2", "MISSING_INTERNAL"),
        ("2026-12-01", "BRK3", "MISSING_BROKER"),
        ("2026-12-02", "BRK1", "MISSING_INTERNAL"),
        ("2026-12-03", "BRK1", "MISSING_BROKER"),
    ]
    assert len({b["id"] for b in found}) == 5
    walked = []
    for n in range(1, 6):
        page = api.get("/api/v1/breaks", page=n, page_size=1).json()
        assert page["total"] == 5
        walked += page["items"]
    assert walked == found


def test_filters(api):
    three_types(api)
    api.load("broker", [record(broker="BRK2", exec_id="Z1"), record(trade_date="2026-12-02", exec_id="Z2")])
    api.load("internal", [record(exec_id="A-MISSING")])
    api.match()
    assert len(breaks(api)) == 5
    assert [b["exec_id"] for b in breaks(api, broker="BRK2")] == ["Z1"]
    assert [b["exec_id"] for b in breaks(api, trade_date="2026-12-02")] == ["Z2"]
    assert [b["exec_id"] for b in breaks(api, type="MISMATCH")] == ["C-MISMATCH"]
    assert [b["exec_id"] for b in breaks(api, state="CLOSED")] == ["A-MISSING"]
    assert [b["exec_id"] for b in breaks(api, type="MISSING_INTERNAL", state="OPEN")] == ["Z1", "Z2"]
    both = breaks(api, broker="BRK1", trade_date="2026-12-01", type="MISSING_INTERNAL", state="CLOSED")
    assert [b["exec_id"] for b in both] == ["A-MISSING"]
    assert breaks(api, broker="BRK2", state="CLOSED") == []
    assert "events" not in breaks(api)[0]


@pytest.mark.parametrize(
    "parameter,value",
    [
        ("type", "OTHER"),
        ("type", "mismatch"),
        ("state", "open"),
        ("state", "ANY"),
        ("trade_date", "2026-13-01"),
        ("broker", "x-1"),
        ("page_size", "501"),
    ],
)
def test_break_filters_outside_their_set(api, parameter, value):
    error = error_of(api.get("/api/v1/breaks", **{parameter: value}), 422, "PARAMETER_INVALID")
    assert error["details"]["parameter"] == parameter


def test_unknown_and_malformed_break_ids(api):
    error_of(api.get("/api/v1/breaks/424242"), 404, "NOT_FOUND")
    assert error_of(api.get("/api/v1/breaks/abc"), 422, "PARAMETER_INVALID")["details"]["parameter"] == "id"


def test_the_viewer_reads_breaks_and_changes_none(api):
    three_types(api)
    found = api.items("/api/v1/breaks")
    assert api.get(f"/api/v1/breaks/{found[0]['id']}", auth=VIEWER).status_code == 200
    error_of(api.client.delete(f"/api/v1/breaks/{found[0]['id']}", auth=VIEWER), 403, "FORBIDDEN")
    assert api.items("/api/v1/breaks") == found
