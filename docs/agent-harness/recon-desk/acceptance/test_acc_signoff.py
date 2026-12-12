"""RCD-17: signing off a day (AC-070, AC-071, AC-073, AC-052; design sections 19 and 21)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from test_acc_kit import DAY, OPERATOR, VIEWER, api, database_url, error_of, make_api, record  # noqa: E402, F401
from test_acc_openapi import METHODS, PHASE_2_ROUTES, ROUTES  # noqa: E402

SIGNOFF = f"/api/v1/days/BRK1/{DAY}/signoff"
SIGNOFFS = f"/api/v1/days/BRK1/{DAY}/signoffs"


def sign(api, path: str = SIGNOFF, auth=OPERATOR):
    return api.client.post(path, auth=auth)


def agreeing_day(api, **over: str) -> None:
    api.load("broker", [record(exec_id="E1", **over), record(exec_id="E2", **over)])
    api.load("internal", [record(exec_id="E1", **over), record(exec_id="E2", **over)])
    api.match()


def test_a_day_without_open_breaks_is_signed_off(api):
    agreeing_day(api)
    answer = sign(api)
    assert answer.status_code == 201, answer.text
    day = answer.json()
    assert (day["broker"], day["trade_date"], day["signed_off"], day["signed_off_by"]) == (
        "BRK1",
        DAY,
        True,
        "operator",
    )
    assert day["signed_off_at"].endswith("Z")
    assert (day["changed_after_signoff"], day["changed_by_load"]) == (False, None)
    assert api.day() == day
    signoffs = api.get(SIGNOFFS).json()
    assert [set(s) for s in signoffs] == [{"id", "signed_by", "signed_at"}]
    assert (signoffs[0]["signed_by"], signoffs[0]["signed_at"]) == ("operator", day["signed_off_at"])


def test_a_day_not_signed_off(api):
    agreeing_day(api)
    day = api.day()
    assert (day["signed_off"], day["signed_off_at"], day["signed_off_by"]) == (False, None, None)
    assert (day["changed_after_signoff"], day["changed_by_load"]) == (False, None)
    assert api.get(SIGNOFFS).json() == []


def test_a_day_with_open_breaks_is_refused(api):
    api.load("broker", [record(exec_id="E1"), record(exec_id="E2", price="1")])
    api.load("internal", [record(exec_id="E2"), record(exec_id="E3")])
    api.match()
    error = error_of(sign(api), 409, "DAY_HAS_OPEN_BREAKS")
    assert error["details"]["open_breaks"] == 3
    assert api.day()["signed_off"] is False
    assert api.get(SIGNOFFS).json() == []


def test_a_day_is_signed_off_once(api):
    agreeing_day(api)
    sign(api)
    error_of(sign(api), 409, "ALREADY_SIGNED_OFF")
    assert len(api.get(SIGNOFFS).json()) == 1


def test_a_day_being_matched_is_refused_first(api):
    agreeing_day(api)
    sign(api)
    api.load("broker", [record(exec_id="E3")])
    error_of(sign(api), 409, "DAY_BEING_MATCHED")
    api.load("broker", [record(exec_id="E4", trade_date="2026-12-02")])
    error_of(sign(api, "/api/v1/days/BRK1/2026-12-02/signoff"), 409, "DAY_BEING_MATCHED")


def test_an_unknown_day_and_the_viewer_are_refused(api):
    agreeing_day(api)
    error_of(sign(api, "/api/v1/days/BRK1/2026-11-30/signoff"), 404, "NOT_FOUND")
    error_of(api.get("/api/v1/days/BRK1/2026-11-30/signoffs"), 404, "NOT_FOUND")
    error_of(sign(api, auth=VIEWER), 403, "FORBIDDEN")
    assert api.day()["signed_off"] is False
    assert api.get(SIGNOFFS, auth=VIEWER).status_code == 200


def test_a_tolerance_change_skips_signed_off_days(api):
    agreeing_day(api)
    sign(api)
    api.load("broker", [record(exec_id="F1", price="5.01", trade_date="2026-12-02")])
    api.load("internal", [record(exec_id="F1", price="5", trade_date="2026-12-02")])
    api.match()
    before = api.day()
    answer = api.client.put("/api/v1/brokers/BRK1/tolerance", json={"price_tolerance": "0.01"}, auth=OPERATOR)
    assert answer.status_code == 200, answer.text
    assert api.day()["matching"] is False
    assert api.day("BRK1", "2026-12-02")["matching"] is True
    api.match()
    assert api.day() == before
    assert api.breaks(trade_date="2026-12-02")["F1"]["state"] == "CLOSED"


def test_the_document_names_exactly_the_routes_of_both_phases(api):
    document = api.client.get("/api/v1/openapi.json", auth=VIEWER).json()
    named = {
        (method, path) for path, item in document["paths"].items() for method in item if method in METHODS
    }
    assert named == ROUTES | PHASE_2_ROUTES
