"""RCD-8: the worker matches by itself (AC-010). No fixed sleeps: days are polled with a deadline."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from test_acc_kit import api, database_url, make_api, record  # noqa: E402, F401


def test_a_load_is_matched_with_no_request(make_api):
    api = make_api(worker_enabled=True, worker_poll_ms=50)
    api.load("broker", [record(exec_id="E1"), record(exec_id="E2")])
    day = api.wait_matched()
    assert day["last_matched_at"] is not None
    assert day["counts"]["open_breaks"]["MISSING_INTERNAL"] == 2
    api.load("internal", [record(exec_id="E1"), record(exec_id="E2", price="1")])
    day = api.wait_matched()
    assert day["counts"]["agree"] == 1
    assert day["counts"]["open_breaks"] == {"MISSING_INTERNAL": 0, "MISSING_BROKER": 0, "MISMATCH": 1}


def test_a_load_wakes_the_worker_long_before_its_timer(make_api):
    api = make_api(worker_enabled=True, worker_poll_ms=60000)
    api.load("broker", [record()])
    assert api.wait_matched()["matching"] is False


def test_the_worker_picks_up_days_left_waiting_by_an_earlier_run(make_api):
    quiet = make_api(worker_enabled=False)
    quiet.load("broker", [record(), record(trade_date="2026-12-02")])
    assert quiet.day()["matching"] is True
    live = make_api(worker_enabled=True, worker_poll_ms=50)
    assert live.wait_matched()["matching"] is False
    assert live.wait_matched(trade_date="2026-12-02")["matching"] is False


def test_health_reports_a_running_worker(make_api):
    api = make_api(worker_enabled=True, worker_poll_ms=50)
    answer = api.client.get("/health")
    assert answer.status_code == 200
    assert answer.json() == {"status": "ok", "database": True, "worker": True}


def test_several_days_and_brokers_are_all_matched(make_api):
    api = make_api(worker_enabled=True, worker_poll_ms=50)
    records = [
        record(broker=broker, trade_date=day, exec_id=f"E{n}")
        for broker in ("AAA", "BBB", "CCC")
        for day in ("2026-12-01", "2026-12-02")
        for n in range(20)
    ]
    api.load("broker", records)
    api.load("internal", records[::2])
    for broker in ("AAA", "BBB", "CCC"):
        for day in ("2026-12-01", "2026-12-02"):
            counts = api.wait_matched(broker, day)["counts"]
            assert (counts["broker"], counts["internal"], counts["agree"]) == (20, 10, 10)
            assert counts["open_breaks"]["MISSING_INTERNAL"] == 10
