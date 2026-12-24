"""RCD-12: records whose reference is not there yet are held, then released (AC-042; design section 16)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from test_acc_kit import DAY, VIEWER, api, database_url, error_of, make_api, record  # noqa: E402, F401

HELD = f"/api/v1/days/BRK1/{DAY}/held"
HELD_KEYS = {"id", "source", "record_type", "exec_id", "ref_exec_id", "load_id", "line"}


def correct(exec_id: str, ref: str, **over: str) -> dict[str, str]:
    return record(record_type="CORRECT", exec_id=exec_id, ref_exec_id=ref, **over)


def cancel(exec_id: str, ref: str, **over: str) -> dict[str, str]:
    return record(record_type="CANCEL", exec_id=exec_id, ref_exec_id=ref, **over)


def counts(load: dict) -> tuple[int, int, int, int]:
    return (load["accepted"], load["repeats"], load["rejected"], load["held"])


def test_a_correction_before_its_execution_is_held(api):
    load = api.load("broker", [record(exec_id="E2"), correct("C1", "E1", price="73")])
    assert counts(load) == (1, 0, 0, 1)
    assert api.get(f"/api/v1/loads/{load['id']}").json()["held"] == 1
    assert [e["exec_id"] for e in api.items("/api/v1/executions")] == ["E2"]
    held = api.items(HELD)
    assert all(set(h) == HELD_KEYS for h in held)
    assert [
        (h["source"], h["record_type"], h["exec_id"], h["ref_exec_id"], h["load_id"], h["line"]) for h in held
    ] == [("broker", "CORRECT", "C1", "E1", load["id"], 3)]


def test_the_execution_arriving_later_releases_the_held_correction(api):
    early = api.load("broker", [correct("C1", "E1", price="73")])
    late = api.load("broker", [record(exec_id="E1")])
    assert counts(late) == (1, 0, 0, 0)
    e = api.execution("broker", "E1")
    assert (e["version"], e["price"], e["load_id"]) == (2, "73", early["id"])
    assert api.items(HELD) == []
    assert api.get(f"/api/v1/loads/{early['id']}").json()["held"] == 1
    versions = api.get(f"/api/v1/executions/{e['id']}/versions").json()
    assert [(v["record_type"], v["load_id"], v["line"]) for v in versions] == [
        ("NEW", late["id"], 2),
        ("CORRECT", early["id"], 2),
    ]


def test_a_correction_before_its_execution_in_one_file(api):
    load = api.load("broker", [correct("C1", "E1", price="73"), record(exec_id="E1")])
    assert counts(load) == (2, 0, 0, 0)
    assert api.execution("broker", "E1")["price"] == "73"


def test_a_chain_loaded_backwards_ends_at_the_last_values(api):
    api.load("broker", [correct("C2", "C1", price="75", quantity="300")])
    api.load("broker", [correct("C1", "E1", price="74")])
    assert len(api.items(HELD)) == 2
    load = api.load("broker", [record(exec_id="E1")])
    assert counts(load) == (1, 0, 0, 0)
    e = api.execution("broker", "E1")
    assert (e["version"], e["price"], e["quantity"]) == (3, "75", "300")
    assert api.items(HELD) == []


def test_a_held_cancel_of_an_execution_already_cancelled_is_rejected_on_release(api):
    api.load("broker", [cancel("X2", "X1")])
    load = api.load("broker", [record(exec_id="E1"), cancel("X1", "E1")])
    assert counts(load) == (2, 0, 0, 0)
    assert api.rejections(load) == []
    e = api.execution("broker", "E1")
    assert (e["state"], e["version"]) == ("CANCELLED", 2)
    assert api.items(HELD) == []


def test_the_same_held_record_loaded_again_is_a_repeat(api):
    api.load("broker", [correct("C1", "E1", price="73")])
    again = api.load("broker", [correct("C1", "E1", price="73.0")])
    assert counts(again) == (0, 1, 0, 0)
    other = api.load("broker", [correct("C1", "E1", price="74")])
    assert api.rejections(other) == [(2, None, "CONFLICT")]
    assert len(api.items(HELD)) == 1


def test_a_load_that_only_holds_asks_for_no_matching(api):
    api.load("broker", [record(exec_id="E1")])
    api.match()
    assert api.load("broker", [correct("C1", "E9", price="73")])["held"] == 1
    assert api.day()["matching"] is False
    assert api.match() == 0


def test_the_counts_add_up_with_held_records(api):
    api.load("broker", [record(exec_id="E1")])
    load = api.load(
        "broker",
        [
            record(exec_id="E1"),
            record(exec_id="E2", side="Buy"),
            correct("C1", "E7"),
            cancel("X1", "E8"),
            record(),
        ],
    )
    assert counts(load) == (0, 2, 1, 2)
    assert sum(counts(load)) == 5


def test_held_records_are_per_day_source_and_ordered(api):
    a = api.load("broker", [correct("C1", "E1"), cancel("X1", "E9")])
    b = api.load("internal", [correct("C1", "E1"), correct("D1", "E1", trade_date="2026-12-02")])
    held = api.items(HELD)
    assert [(h["source"], h["exec_id"], h["load_id"], h["line"]) for h in held] == [
        ("broker", "C1", a["id"], 2),
        ("broker", "X1", a["id"], 3),
        ("internal", "C1", b["id"], 2),
    ]
    assert [h["exec_id"] for h in api.items(HELD, source="internal")] == ["C1"]
    assert [h["exec_id"] for h in api.items("/api/v1/days/BRK1/2026-12-02/held")] == ["D1"]
    api.load("broker", [record(exec_id="E1")])
    assert [(h["source"], h["exec_id"]) for h in api.items(HELD)] == [("broker", "X1"), ("internal", "C1")]
    page = api.get(HELD, page_size=1, page=2).json()
    assert (page["total"], [h["exec_id"] for h in page["items"]]) == (2, ["C1"])


def test_the_held_route_checks_its_parameters(api):
    assert api.items("/api/v1/days/BRK9/2026-12-03/held") == []
    for path, params, name in [
        ("/api/v1/days/BRK1/2026-13-01/held", {}, "trade_date"),
        ("/api/v1/days/brk1/2026-12-01/held", {}, "broker"),
        (HELD, {"source": "bank"}, "source"),
    ]:
        error = error_of(api.get(path, **params), 422, "PARAMETER_INVALID")
        assert error["details"]["parameter"] == name
    assert api.get(HELD, auth=VIEWER).status_code == 200
