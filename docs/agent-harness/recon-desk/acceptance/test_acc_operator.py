"""RCD-16: the operator confirms a suggested pair (AC-061; design section 18)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from test_acc_kit import OPERATOR, VIEWER, api, database_url, error_of, make_api, record  # noqa: E402, F401


def suggested(api) -> tuple[dict, dict]:
    api.load("broker", [record(exec_id="B7", order_id="O7"), record(exec_id="E1")])
    api.load("internal", [record(exec_id="I7", order_id="O7"), record(exec_id="E1")])
    api.match()
    found = api.breaks()
    assert found["B7"]["suggested_pair"] == found["I7"]["id"]
    return found["B7"], found["I7"]


def pair(api, one: int, other, auth=OPERATOR):
    return api.client.post(f"/api/v1/breaks/{one}/pair", json={"with": other}, auth=auth)


def names(api, break_id: int) -> list[str]:
    return [e["event"] for e in api.get(f"/api/v1/breaks/{break_id}").json()["events"]]


def test_confirming_a_suggestion_closes_both_breaks(api):
    b, i = suggested(api)
    answer = pair(api, b["id"], i["id"])
    assert answer.status_code == 200, answer.text
    body = answer.json()
    assert (body["id"], body["state"], body["close_reason"], body["suggested_pair"]) == (
        b["id"],
        "CLOSED",
        "PAIRED_BY_OPERATOR",
        None,
    )
    for this, other in ((b, i), (i, b)):
        got = api.get(f"/api/v1/breaks/{this['id']}").json()
        assert (got["state"], got["close_reason"]) == ("CLOSED", "PAIRED_BY_OPERATOR")
        last = got["events"][-1]
        assert (last["event"], last["actor"]) == ("CLOSED", "operator")
        assert last["detail"] == {"reason": "PAIRED_BY_OPERATOR", "with": other["id"]}
    assert api.day()["matching"] is True
    api.match()
    pairs = api.items("/api/v1/pairs")
    assert [
        (p["basis"], p["broker_execution"]["exec_id"], p["internal_execution"]["exec_id"]) for p in pairs
    ] == [
        ("OPERATOR", "B7", "I7"),
        ("EXACT", "E1", "E1"),
    ]
    day = api.day()
    assert day["counts"]["agree"] == 2
    assert sum(day["counts"]["open_breaks"].values()) == 0
    assert api.items("/api/v1/pairs", basis="OPERATOR")[0]["internal_execution"]["exec_id"] == "I7"


def test_matching_again_keeps_the_operator_pair(api):
    b, i = suggested(api)
    pair(api, b["id"], i["id"])
    api.match()
    before = (names(api, b["id"]), names(api, i["id"]))
    api.load("broker", [record(exec_id="E2")])
    api.load("internal", [record(exec_id="E2")])
    api.match()
    assert (names(api, b["id"]), names(api, i["id"])) == before
    assert api.breaks()["B7"]["state"] == "CLOSED"
    assert len(api.items("/api/v1/pairs", basis="OPERATOR")) == 1


def test_only_a_current_suggestion_can_be_confirmed(api):
    b, i = suggested(api)
    error_of(pair(api, b["id"], b["id"]), 409, "NOT_SUGGESTED")
    error_of(pair(api, b["id"], 987654321), 404, "NOT_FOUND")
    error_of(pair(api, 987654321, b["id"]), 404, "NOT_FOUND")
    error_of(pair(api, b["id"], i["id"], auth=VIEWER), 403, "FORBIDDEN")
    assert api.breaks()["B7"]["state"] == "OPEN"
    assert pair(api, i["id"], b["id"]).status_code == 200
    error_of(pair(api, b["id"], i["id"]), 409, "DAY_BEING_MATCHED")
    api.match()
    error_of(pair(api, b["id"], i["id"]), 409, "NOT_SUGGESTED")
    assert len(api.get(f"/api/v1/breaks/{b['id']}").json()["events"]) == 2


def test_breaks_not_suggested_to_each_other_are_refused(api):
    api.load("broker", [record(exec_id="B7", order_id="O7"), record(exec_id="B8", order_id="O8")])
    api.load("internal", [record(exec_id="I9", order_id="O9", side="SELL")])
    api.match()
    found = api.breaks()
    error_of(pair(api, found["B7"]["id"], found["I9"]["id"]), 409, "NOT_SUGGESTED")
    assert all(b["state"] == "OPEN" for b in api.breaks().values())


def test_a_body_without_an_integer_with_is_refused(api):
    b, _ = suggested(api)
    for body in ({}, {"with": "x"}, {"with": None}):
        answer = api.client.post(f"/api/v1/breaks/{b['id']}/pair", json=body, auth=OPERATOR)
        assert error_of(answer, 422, "PARAMETER_INVALID")["details"]["parameter"] == "with"


def test_a_day_being_matched_cannot_be_paired(api):
    b, i = suggested(api)
    api.load("broker", [record(exec_id="E5")])
    error_of(pair(api, b["id"], i["id"]), 409, "DAY_BEING_MATCHED")
    assert api.breaks()["B7"]["state"] == "OPEN"


def test_a_correction_ends_the_operator_pair_and_reopens_both(api):
    b, i = suggested(api)
    pair(api, b["id"], i["id"])
    api.match()
    api.load("broker", [record(record_type="CORRECT", exec_id="C7", ref_exec_id="B7", order_id="O7")])
    api.match()
    found = api.breaks()
    assert (found["B7"]["state"], found["I7"]["state"]) == ("OPEN", "OPEN")
    assert names(api, b["id"])[-1] == "REOPENED"
    assert names(api, i["id"])[-1] == "REOPENED"
    assert api.items("/api/v1/pairs", basis="OPERATOR") == []
    assert api.day()["counts"]["agree"] == 1


def test_a_cancel_ends_the_operator_pair(api):
    b, i = suggested(api)
    assert pair(api, b["id"], i["id"]).status_code == 200
    api.match()
    api.load("broker", [record(record_type="CANCEL", exec_id="X7", ref_exec_id="B7")])
    api.match()
    found = api.breaks()
    assert found["B7"]["state"] == "CLOSED"
    assert (found["I7"]["state"], found["I7"]["type"]) == ("OPEN", "MISSING_BROKER")
    assert api.items("/api/v1/pairs", basis="OPERATOR") == []


def test_an_execution_under_the_same_key_ends_the_operator_pair(api):
    b, i = suggested(api)
    assert pair(api, b["id"], i["id"]).status_code == 200
    api.match()
    api.load("internal", [record(exec_id="B7", order_id="O7")])
    api.match()
    found = api.breaks()
    assert found["B7"]["state"] == "CLOSED"
    assert (found["I7"]["state"], found["I7"]["type"]) == ("OPEN", "MISSING_BROKER")
    assert [p["basis"] for p in api.items("/api/v1/pairs")] == ["EXACT", "EXACT"]
