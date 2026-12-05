"""RCD-18: late data lifts a sign-off and marks breaks late (AC-072; design sections 17 and 19)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from test_acc_kit import DAY, OPERATOR, api, database_url, make_api, record  # noqa: E402, F401

SIGNOFF = f"/api/v1/days/BRK1/{DAY}/signoff"
SIGNOFFS = f"/api/v1/days/BRK1/{DAY}/signoffs"


def signed_off_day(api) -> None:
    api.load("broker", [record(exec_id="E1"), record(exec_id="E2"), record(exec_id="E3", price="1")])
    api.load("internal", [record(exec_id="E1"), record(exec_id="E2"), record(exec_id="E3")])
    api.match()
    api.load("broker", [record(record_type="CORRECT", exec_id="C3", ref_exec_id="E3")])
    api.match()
    answer = api.client.post(SIGNOFF, auth=OPERATOR)
    assert answer.status_code == 201, answer.text


def test_a_new_break_after_sign_off_lifts_it_and_is_late(api):
    signed_off_day(api)
    load = api.load("broker", [record(exec_id="E9")])
    api.match()
    day = api.day()
    assert (day["signed_off"], day["signed_off_at"], day["signed_off_by"]) == (False, None, None)
    assert (day["changed_after_signoff"], day["changed_by_load"]) == (True, load["id"])
    found = api.breaks()
    assert (found["E9"]["state"], found["E9"]["late"]) == ("OPEN", True)
    assert found["E3"]["late"] is False


def test_a_reopened_break_is_late(api):
    signed_off_day(api)
    load = api.load("internal", [record(record_type="CORRECT", exec_id="C3", ref_exec_id="E3", price="2")])
    api.match()
    e3 = api.breaks()["E3"]
    assert (e3["state"], e3["late"]) == ("OPEN", True)
    assert api.day()["changed_by_load"] == load["id"]


def test_repeats_leave_the_sign_off(api):
    signed_off_day(api)
    api.load("broker", [record(exec_id="E1")])
    api.match()
    day = api.day()
    assert (day["signed_off"], day["changed_after_signoff"]) == (True, False)


def test_a_change_that_matching_does_not_see_leaves_the_sign_off(api):
    signed_off_day(api)
    api.load(
        "broker",
        [record(record_type="CORRECT", exec_id="C1", ref_exec_id="E1", executed_at="2026-12-01T10:00:00Z")],
    )
    assert api.day()["matching"] is True
    api.match()
    day = api.day()
    assert (day["signed_off"], day["changed_after_signoff"], day["changed_by_load"]) == (True, False, None)


def test_a_pair_that_changes_basis_lifts_the_sign_off_without_late_breaks(api):
    api.client.put("/api/v1/brokers/BRK1/tolerance", json={"price_tolerance": "0.01"}, auth=OPERATOR)
    signed_off_day(api)
    load = api.load("broker", [record(record_type="CORRECT", exec_id="C1", ref_exec_id="E1", price="72.51")])
    api.match()
    day = api.day()
    assert (day["signed_off"], day["changed_after_signoff"], day["changed_by_load"]) == (
        False,
        True,
        load["id"],
    )
    assert sum(day["counts"]["open_breaks"].values()) == 0
    assert all(b["late"] is False for b in api.breaks().values())


def test_the_day_is_signed_off_again_and_the_break_stays_late(api):
    signed_off_day(api)
    api.load("broker", [record(exec_id="E9")])
    api.match()
    api.load("internal", [record(exec_id="E9")])
    api.match()
    e9 = api.breaks()["E9"]
    assert (e9["state"], e9["late"]) == ("CLOSED", True)
    answer = api.client.post(SIGNOFF, auth=OPERATOR)
    assert answer.status_code == 201, answer.text
    day = answer.json()
    assert (day["signed_off"], day["changed_after_signoff"], day["changed_by_load"]) == (True, False, None)
    assert len(api.get(SIGNOFFS).json()) == 2
    assert api.breaks()["E9"]["late"] is True


def test_breaks_of_a_day_never_signed_off_are_not_late(api):
    api.load("broker", [record(exec_id="E1")])
    api.match()
    api.load("internal", [record(exec_id="E2")])
    api.match()
    assert {k: b["late"] for k, b in api.breaks().items()} == {"E1": False, "E2": False}
    assert api.day()["changed_after_signoff"] is False
