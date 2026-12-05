"""RCD-11: corrections and cancellations whose reference is found (US-005; design sections 15, 16, 17)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from test_acc_kit import VIEWER, api, database_url, error_of, make_api, record  # noqa: E402, F401

VERSION_KEYS = {
    "version",
    "record_type",
    "exec_id",
    "order_id",
    "side",
    "symbol",
    "quantity",
    "price",
    "currency",
    "executed_at",
    "load_id",
    "line",
}
VALUES = ("order_id", "side", "symbol", "quantity", "price", "currency", "executed_at")


def correct(exec_id: str, ref: str, **over: str) -> dict[str, str]:
    return record(record_type="CORRECT", exec_id=exec_id, ref_exec_id=ref, **over)


def cancel(exec_id: str, ref: str, **over: str) -> dict[str, str]:
    return record(record_type="CANCEL", exec_id=exec_id, ref_exec_id=ref, **over)


def test_a_correction_replaces_the_values_of_the_execution(api):
    api.load("broker", [record(exec_id="E1")])
    load = api.load("broker", [correct("C1", "E1", quantity="200", price="73", order_id="O9")])
    assert (load["accepted"], load["repeats"], load["rejected"]) == (1, 0, 0)
    e = api.execution("broker", "E1")
    assert (e["quantity"], e["price"], e["order_id"]) == ("200", "73", "O9")
    assert (e["state"], e["version"], e["load_id"]) == ("LIVE", 2, load["id"])
    assert api.get("/api/v1/executions").json()["total"] == 1


def test_a_later_record_may_name_the_execution_by_any_of_its_ids(api):
    api.load("broker", [record(exec_id="E1")])
    api.load("broker", [correct("C1", "E1", price="73")])
    api.load("broker", [correct("C2", "C1", price="74")])
    api.load("broker", [correct("C3", "E1", price="75", side="SELL")])
    e = api.execution("broker", "E1")
    assert (e["version"], e["price"], e["side"]) == (4, "75", "SELL")
    assert api.get("/api/v1/executions").json()["total"] == 1


def test_a_cancel_keeps_the_values_and_ignores_its_other_columns(api):
    api.load("broker", [record(exec_id="E1")])
    junk = {"order_id": "", "side": "Buy", "symbol": "", "quantity": "-1", "price": "abc", "currency": "eur"}
    load = api.load("broker", [cancel("X1", "E1", executed_at="never", **junk)])
    assert (load["accepted"], load["rejected"]) == (1, 0)
    e = api.execution("broker", "E1")
    assert (e["state"], e["version"]) == ("CANCELLED", 2)
    assert (e["quantity"], e["price"], e["side"], e["order_id"]) == ("100", "72.5", "BUY", "O1")


def test_nothing_applies_to_a_cancelled_execution(api):
    api.load("broker", [record(exec_id="E1")])
    api.load("broker", [cancel("X1", "E1")])
    load = api.load("broker", [correct("C1", "E1", price="80"), cancel("X2", "X1"), correct("C2", "X1")])
    assert (load["accepted"], load["rejected"]) == (0, 3)
    assert api.rejections(load) == [
        (2, "ref_exec_id", "ALREADY_CANCELLED"),
        (3, "ref_exec_id", "ALREADY_CANCELLED"),
        (4, "ref_exec_id", "ALREADY_CANCELLED"),
    ]
    e = api.execution("broker", "E1")
    assert (e["state"], e["version"], e["price"]) == ("CANCELLED", 2, "72.5")


def test_a_correction_loaded_again_is_a_repeat_and_a_different_one_a_conflict(api):
    api.load("broker", [record(exec_id="E1")])
    api.load("broker", [correct("C1", "E1", price="73")])
    again = api.load("broker", [correct("C1", "E1", price="73.000")])
    assert (again["accepted"], again["repeats"], again["rejected"]) == (0, 1, 0)
    other = api.load("broker", [correct("C1", "E1", price="74")])
    assert api.rejections(other) == [(2, None, "CONFLICT")]
    e = api.execution("broker", "E1")
    assert (e["version"], e["price"]) == (2, "73")


def test_a_cancel_loaded_again_is_a_repeat(api):
    api.load("broker", [record(exec_id="E1")])
    api.load("broker", [cancel("X1", "E1")])
    again = api.load("broker", [cancel("X1", "E1", price="999")])
    assert (again["accepted"], again["repeats"], again["rejected"]) == (0, 1, 0)
    assert api.execution("broker", "E1")["version"] == 2


def test_a_new_record_under_a_correction_id_is_a_conflict(api):
    api.load("broker", [record(exec_id="E1")])
    api.load("broker", [correct("C1", "E1", price="73")])
    load = api.load("broker", [record(exec_id="C1", price="73")])
    assert api.rejections(load) == [(2, None, "CONFLICT")]
    assert api.get("/api/v1/executions").json()["total"] == 1


def test_the_same_ids_in_the_other_source_are_another_execution(api):
    api.load("broker", [record(exec_id="E1")])
    api.load("internal", [record(exec_id="E1")])
    api.load("broker", [correct("C1", "E1", price="73")])
    assert api.execution("internal", "E1")["version"] == 1
    assert api.execution("broker", "E1")["version"] == 2


def test_corrections_and_cancellations_are_checked(api):
    api.load("broker", [record(exec_id="E1")])
    load = api.load(
        "broker",
        [
            correct("C3", ""),
            cancel("C4", "E1", trade_date="nope"),
            cancel("C5", "E 1"),
            correct("C6", "E1", side="Buy", quantity="-1"),
            correct("C9", "E1", order_id=""),
            cancel("C7", "E1", side="Buy", price="x", order_id=""),
            correct("C8", "E1"),
        ],
    )
    assert api.rejections(load) == [
        (2, "ref_exec_id", "REQUIRED"),
        (3, "trade_date", "INVALID_VALUE"),
        (4, "ref_exec_id", "INVALID_VALUE"),
        (5, "side", "INVALID_VALUE"),
        (6, "order_id", "REQUIRED"),
        (8, "ref_exec_id", "ALREADY_CANCELLED"),
    ]
    assert (load["accepted"], load["rejected"]) == (1, 6)
    assert api.execution("broker", "E1")["state"] == "CANCELLED"


def test_the_versions_of_an_execution(api):
    first = api.load("broker", [record(exec_id="E1")])
    second = api.load("broker", [record(exec_id="E2"), correct("C1", "E1", price="73", quantity="0.50")])
    third = api.load("broker", [cancel("X1", "C1")])
    e = api.execution("broker", "E1")
    answer = api.get(f"/api/v1/executions/{e['id']}/versions")
    assert answer.status_code == 200, answer.text
    versions = answer.json()
    assert isinstance(versions, list) and all(set(v) == VERSION_KEYS for v in versions)
    assert [(v["version"], v["record_type"], v["exec_id"], v["load_id"], v["line"]) for v in versions] == [
        (1, "NEW", "E1", first["id"], 2),
        (2, "CORRECT", "C1", second["id"], 3),
        (3, "CANCEL", "X1", third["id"], 2),
    ]
    assert (versions[0]["price"], versions[0]["quantity"]) == ("72.5", "100")
    assert (versions[1]["price"], versions[1]["quantity"]) == ("73", "0.5")
    assert versions[1]["executed_at"] == "2026-12-01T09:30:00Z"
    assert all(versions[2][k] is None for k in VALUES)


def test_one_execution_is_read_by_id(api):
    api.load("broker", [record(exec_id="E1"), record(exec_id="E2")])
    listed = api.execution("broker", "E2")
    answer = api.get(f"/api/v1/executions/{listed['id']}")
    assert answer.status_code == 200, answer.text
    assert answer.json() == listed
    assert (listed["state"], listed["version"]) == ("LIVE", 1)


def test_unknown_and_malformed_execution_ids(api):
    api.load("broker", [record(exec_id="E1")])
    for suffix in ("", "/versions"):
        error_of(api.get(f"/api/v1/executions/987654321{suffix}"), 404, "NOT_FOUND")
        error = error_of(api.get(f"/api/v1/executions/abc{suffix}"), 422, "PARAMETER_INVALID")
        assert error["details"]["parameter"] == "id"


def test_the_list_shows_cancelled_executions_and_filters_by_state(api):
    api.load("broker", [record(exec_id="E1"), record(exec_id="E2"), record(exec_id="E3")])
    api.load("broker", [cancel("X1", "E2")])
    assert [e["exec_id"] for e in api.items("/api/v1/executions")] == ["E1", "E2", "E3"]
    assert [e["exec_id"] for e in api.items("/api/v1/executions", state="CANCELLED")] == ["E2"]
    assert [e["exec_id"] for e in api.items("/api/v1/executions", state="LIVE")] == ["E1", "E3"]
    error = error_of(api.get("/api/v1/executions", state="live"), 422, "PARAMETER_INVALID")
    assert error["details"]["parameter"] == "state"


def test_a_cancelled_execution_is_not_matched_nor_counted(api):
    api.load("broker", [record(exec_id="E1"), record(exec_id="E2")])
    api.load("internal", [record(exec_id="E1"), record(exec_id="E2")])
    api.match()
    api.load("broker", [cancel("X1", "E1")])
    assert api.day()["matching"] is True
    api.match()
    counts = api.day()["counts"]
    assert (counts["broker"], counts["internal"], counts["agree"]) == (1, 2, 1)
    assert counts["open_breaks"] == {"MISSING_INTERNAL": 0, "MISSING_BROKER": 1, "MISMATCH": 0}
    assert api.breaks()["E1"]["type"] == "MISSING_BROKER"
    api.load("internal", [cancel("X9", "E1")])
    api.match()
    gone = api.breaks()["E1"]
    assert (gone["state"], gone["close_reason"]) == ("CLOSED", "RESOLVED_BY_DATA")
    counts = api.day()["counts"]
    assert (counts["broker"], counts["internal"], counts["agree"]) == (1, 1, 1)
    assert sum(counts["open_breaks"].values()) == 0


def test_a_corrected_execution_is_matched_with_its_new_values(api):
    api.load("broker", [record(exec_id="E1", price="72.5")])
    api.load("internal", [record(exec_id="E1", price="73")])
    api.match()
    assert api.breaks()["E1"]["type"] == "MISMATCH"
    api.load("broker", [correct("C1", "E1", price="73")])
    api.match()
    b = api.breaks()["E1"]
    assert (b["state"], b["close_reason"]) == ("CLOSED", "RESOLVED_BY_DATA")
    assert api.day()["counts"]["agree"] == 1


def test_the_viewer_reads_the_execution_routes(api):
    api.load("broker", [record(exec_id="E1")])
    e = api.execution("broker", "E1")
    assert api.get(f"/api/v1/executions/{e['id']}", auth=VIEWER).status_code == 200
    assert api.get(f"/api/v1/executions/{e['id']}/versions", auth=VIEWER).status_code == 200
