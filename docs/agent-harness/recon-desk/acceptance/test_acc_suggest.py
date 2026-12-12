"""RCD-15: two missing breaks that fit only each other are suggested as a pair (AC-060, AC-062; section 17)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from test_acc_kit import OPERATOR, api, database_url, make_api, record  # noqa: E402, F401


def events(api, break_id: int) -> list[dict]:
    return api.get(f"/api/v1/breaks/{break_id}").json()["events"]


def test_two_breaks_that_fit_each_other_are_suggested(api):
    api.load("broker", [record(exec_id="B7", order_id="O7", quantity="250", price="10")])
    api.load("internal", [record(exec_id="I7", order_id="O7", quantity="250.0", price="10.00")])
    api.match()
    found = api.breaks()
    b, i = found["B7"], found["I7"]
    assert (b["type"], i["type"]) == ("MISSING_INTERNAL", "MISSING_BROKER")
    assert (b["suggested_pair"], i["suggested_pair"]) == (i["id"], b["id"])
    one = api.get(f"/api/v1/breaks/{b['id']}").json()
    assert one["suggested_pair"] == i["id"]
    assert [e["event"] for e in one["events"]] == ["OPENED"]


def test_a_fit_that_is_not_unique_is_not_suggested(api):
    api.load("broker", [record(exec_id="B7", order_id="O7")])
    api.load("internal", [record(exec_id="I7", order_id="O7"), record(exec_id="I8", order_id="O7")])
    api.match()
    assert {k: b["suggested_pair"] for k, b in api.breaks().items()} == {"B7": None, "I7": None, "I8": None}


def test_each_field_must_fit(api):
    base = {
        "order_id": "O7",
        "side": "BUY",
        "symbol": "VOD.L",
        "quantity": "100",
        "price": "72.5",
        "currency": "GBP",
    }
    others = {
        "order_id": "o7",
        "side": "SELL",
        "symbol": "VOD",
        "quantity": "101",
        "price": "72.6",
        "currency": "EUR",
    }
    for n, (field, value) in enumerate(others.items()):
        api.load("broker", [record(exec_id=f"B{n}", **{**base, "order_id": f"P{n}"})])
        changed = {**base, "order_id": f"P{n}", field: value if field != "order_id" else f"p{n}"}
        api.load("internal", [record(exec_id=f"I{n}", **changed)])
    api.match()
    assert all(b["suggested_pair"] is None for b in api.breaks().values())


def test_a_price_within_the_tolerance_fits(api):
    api.client.put("/api/v1/brokers/BRK1/tolerance", json={"price_tolerance": "0.02"}, auth=OPERATOR)
    api.load(
        "broker", [record(exec_id="B1", order_id="O1", price="10.02"), record(exec_id="B2", order_id="O2")]
    )
    api.load(
        "internal",
        [record(exec_id="I1", order_id="O1", price="10"), record(exec_id="I2", order_id="O2", price="73")],
    )
    api.match()
    found = api.breaks()
    assert found["B1"]["suggested_pair"] == found["I1"]["id"]
    assert (found["B2"]["suggested_pair"], found["I2"]["suggested_pair"]) == (None, None)


def test_a_suggestion_is_cleared_without_an_event_when_the_fit_goes(api):
    api.load("broker", [record(exec_id="B7", order_id="O7")])
    api.load("internal", [record(exec_id="I7", order_id="O7")])
    api.match()
    before = api.breaks()
    api.load("internal", [record(exec_id="I8", order_id="O7")])
    api.match()
    after = api.breaks()
    assert (after["B7"]["suggested_pair"], after["I7"]["suggested_pair"]) == (None, None)
    for key in ("B7", "I7"):
        assert events(api, after[key]["id"]) == events(api, before[key]["id"])
        assert [e["event"] for e in events(api, after[key]["id"])] == ["OPENED"]
    api.load("internal", [record(record_type="CANCEL", exec_id="X8", ref_exec_id="I8")])
    api.match()
    again = api.breaks()
    assert (again["B7"]["suggested_pair"], again["I7"]["suggested_pair"]) == (
        again["I7"]["id"],
        again["B7"]["id"],
    )


def test_a_suggestion_goes_when_one_break_closes(api):
    api.load("broker", [record(exec_id="B7", order_id="O7")])
    api.load("internal", [record(exec_id="I7", order_id="O7")])
    api.match()
    api.load("internal", [record(exec_id="B7", order_id="O7")])
    api.match()
    found = api.breaks()
    assert found["B7"]["state"] == "CLOSED"
    assert (found["B7"]["suggested_pair"], found["I7"]["suggested_pair"]) == (None, None)


def test_a_mismatch_is_never_suggested(api):
    api.load(
        "broker", [record(exec_id="E1", order_id="O7", quantity="5"), record(exec_id="B7", order_id="O7")]
    )
    api.load("internal", [record(exec_id="E1", order_id="O7")])
    api.match()
    found = api.breaks()
    assert found["E1"]["type"] == "MISMATCH"
    assert (found["E1"]["suggested_pair"], found["B7"]["suggested_pair"]) == (None, None)
