"""RCD-14: a price tolerance per broker (AC-050 to AC-053; design sections 17 and 20)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from test_acc_kit import OPERATOR, VIEWER, api, database_url, error_of, make_api, record  # noqa: E402, F401


def set_tolerance(api, value, broker: str = "BRK1", auth=OPERATOR):
    return api.client.put(f"/api/v1/brokers/{broker}/tolerance", json={"price_tolerance": value}, auth=auth)


def prices(api, pairs: dict[str, tuple[str, str]]) -> None:
    api.load("broker", [record(exec_id=k, price=b) for k, (b, _) in pairs.items()])
    api.load("internal", [record(exec_id=k, price=i) for k, (_, i) in pairs.items()])


def test_prices_within_the_tolerance_agree(api):
    assert set_tolerance(api, "0.01").status_code == 200
    prices(
        api,
        {
            "E1": ("72.51", "72.50"),
            "E2": ("72.50", "72.51"),
            "E3": ("72.52", "72.50"),
            "E4": ("72.5", "72.5"),
        },
    )
    api.match()
    pairs = {p["broker_execution"]["exec_id"]: p for p in api.items("/api/v1/pairs")}
    assert {k: (p["basis"], p["price_difference"]) for k, p in pairs.items()} == {
        "E1": ("TOLERANCE", "0.01"),
        "E2": ("TOLERANCE", "-0.01"),
        "E4": ("EXACT", "0"),
    }
    e3 = api.breaks()["E3"]
    assert e3["type"] == "MISMATCH"
    assert [f["field"] for f in e3["fields"]] == ["price"]
    assert api.day()["counts"]["agree"] == 3


def test_a_price_within_tolerance_is_not_listed_in_a_mismatch(api):
    set_tolerance(api, "0.05")
    api.load("broker", [record(exec_id="E1", price="10.02", quantity="100")])
    api.load("internal", [record(exec_id="E1", price="10.00", quantity="90")])
    api.match()
    assert [f["field"] for f in api.breaks()["E1"]["fields"]] == ["quantity"]


def test_with_no_setting_the_tolerance_is_zero(api):
    prices(api, {"E1": ("72.51", "72.50")})
    api.match()
    assert api.breaks()["E1"]["type"] == "MISMATCH"
    broker = api.get("/api/v1/brokers/BRK1").json()
    assert broker == {"broker": "BRK1", "price_tolerance": "0", "changes": []}


def test_a_change_matches_the_brokers_days_again(api):
    prices(api, {"E1": ("72.51", "72.50")})
    api.load("broker", [record(exec_id="F1", price="5.01", trade_date="2026-12-02")])
    api.load("internal", [record(exec_id="F1", price="5", trade_date="2026-12-02")])
    api.load("broker", [record(exec_id="G1", price="5.01", broker="BRK2")])
    api.load("internal", [record(exec_id="G1", price="5", broker="BRK2")])
    api.match()
    answer = set_tolerance(api, "0.01")
    assert answer.status_code == 200, answer.text
    assert answer.json()["price_tolerance"] == "0.01"
    assert api.day()["matching"] is True
    api.match()
    for exec_id in ("E1", "F1"):
        b = api.breaks(broker="BRK1")[exec_id]
        assert (b["state"], b["close_reason"]) == ("CLOSED", "RESOLVED_BY_DATA")
    assert api.breaks(broker="BRK2")["G1"]["state"] == "OPEN"
    set_tolerance(api, "0.005")
    api.match()
    reopened = api.breaks(broker="BRK1")["E1"]
    assert (reopened["state"], reopened["type"]) == ("OPEN", "MISMATCH")


def test_the_changes_of_a_broker_are_kept(api):
    set_tolerance(api, "0.01")
    set_tolerance(api, "0.010")
    set_tolerance(api, "0")
    broker = api.get("/api/v1/brokers/BRK1", auth=VIEWER).json()
    assert broker["price_tolerance"] == "0"
    changes = broker["changes"]
    assert all(set(c) == {"old_tolerance", "new_tolerance", "changed_by", "changed_at"} for c in changes)
    assert [(c["old_tolerance"], c["new_tolerance"], c["changed_by"]) for c in changes] == [
        ("0", "0.01", "operator"),
        ("0.01", "0", "operator"),
    ]
    assert all(c["changed_at"].endswith("Z") for c in changes)


def test_setting_the_same_value_matches_nothing(api):
    set_tolerance(api, "0.01")
    prices(api, {"E1": ("72.5", "72.5")})
    api.match()
    assert set_tolerance(api, "0.01").status_code == 200
    assert api.day()["matching"] is False
    assert len(api.get("/api/v1/brokers/BRK1").json()["changes"]) == 1


def test_a_tolerance_that_is_not_a_decimal_is_refused(api):
    for value in ["-1", "abc", "1e3", "", " 1", 0.5, 1, None]:
        error_of(set_tolerance(api, value), 422, "TOLERANCE_INVALID")
    error_of(
        api.client.put("/api/v1/brokers/BRK1/tolerance", json={}, auth=OPERATOR), 422, "TOLERANCE_INVALID"
    )
    assert api.get("/api/v1/brokers/BRK1").json()["changes"] == []
    error = error_of(set_tolerance(api, "1", broker="brk1"), 422, "PARAMETER_INVALID")
    assert error["details"]["parameter"] == "broker"
    error = error_of(api.get("/api/v1/brokers/BR-1"), 422, "PARAMETER_INVALID")
    assert error["details"]["parameter"] == "broker"


def test_the_viewer_cannot_change_a_tolerance(api):
    error_of(set_tolerance(api, "0.01", auth=VIEWER), 403, "FORBIDDEN")
    assert api.get("/api/v1/brokers/BRK1").json()["price_tolerance"] == "0"


def test_the_brokers_are_listed(api):
    api.load("broker", [record(broker="BRK2"), record(broker="A_1")])
    set_tolerance(api, "0.25", broker="ZED")
    page = api.get("/api/v1/brokers").json()
    assert page["total"] == 3
    assert page["items"] == [
        {"broker": "A_1", "price_tolerance": "0"},
        {"broker": "BRK2", "price_tolerance": "0"},
        {"broker": "ZED", "price_tolerance": "0.25"},
    ]
