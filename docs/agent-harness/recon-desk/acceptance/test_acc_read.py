"""RCD-6: reading loads and executions, paging, exact values (AC-006, AC-007)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

import json

import pytest
from test_acc_kit import (  # noqa: E402, F401
    COLUMNS,
    VIEWER,
    api,
    csv_bytes,
    database_url,
    error_of,
    make_api,
    record,
)

EXECUTION_KEYS = {
    "id",
    "source",
    "broker",
    "trade_date",
    "exec_id",
    "order_id",
    "side",
    "symbol",
    "quantity",
    "price",
    "currency",
    "executed_at",
    "load_id",
}


def test_loads_are_kept_and_listed_newest_first(api):
    first = api.post("broker", csv_bytes([record()]), filename="a.csv").json()
    second = api.load("internal", [record(), record(exec_id="E2", side="Buy")])
    third = api.load("broker", [record()])
    page = api.get("/api/v1/loads").json()
    assert page == {"items": [third, second, first], "total": 3, "page": 1, "page_size": 50}
    assert api.items("/api/v1/loads", source="internal") == [second]
    assert api.get(f"/api/v1/loads/{second['id']}").json() == second
    assert api.get(f"/api/v1/loads/{first['id']}", auth=VIEWER).json()["filename"] == "a.csv"


def test_a_refused_file_leaves_nothing_behind(api):
    error_of(api.post("broker", csv_bytes([record()], COLUMNS[:-1])), 422, "HEADER_MISSING_COLUMN")
    error_of(api.post("other", csv_bytes([record()])), 422, "SOURCE_INVALID")
    assert api.get("/api/v1/loads").json()["total"] == 0
    assert api.get("/api/v1/executions").json()["total"] == 0
    assert api.get("/api/v1/days").json()["total"] == 0


def test_unknown_and_malformed_load_ids(api):
    error_of(api.get("/api/v1/loads/424242"), 404, "NOT_FOUND")
    assert error_of(api.get("/api/v1/loads/abc"), 422, "PARAMETER_INVALID")["details"]["parameter"] == "id"
    assert (
        error_of(api.get("/api/v1/loads/abc/rejections"), 422, "PARAMETER_INVALID")["details"]["parameter"]
        == "id"
    )


def test_decimals_and_times_come_back_exact_and_as_strings(api):
    api.load(
        "broker",
        [
            record(exec_id="E1", quantity="100.00", price="72.50", executed_at="2026-12-01T09:30:00.500Z"),
            record(
                exec_id="E2",
                quantity="123456789012345678.12345678",
                price="0.00000001",
                executed_at="2026-12-01T09:30:00.123456Z",
            ),
            record(exec_id="E3", quantity="0.1", price="0", executed_at="2026-12-01T00:00:00.000Z"),
            record(exec_id="E4", quantity="000.300", price="1000000", executed_at="2026-12-01T23:59:59Z"),
        ],
    )
    answer = api.get("/api/v1/executions")
    got = {e["exec_id"]: (e["quantity"], e["price"], e["executed_at"]) for e in answer.json()["items"]}
    assert got == {
        "E1": ("100", "72.5", "2026-12-01T09:30:00.5Z"),
        "E2": ("123456789012345678.12345678", "0.00000001", "2026-12-01T09:30:00.123456Z"),
        "E3": ("0.1", "0", "2026-12-01T00:00:00Z"),
        "E4": ("0.3", "1000000", "2026-12-01T23:59:59Z"),
    }
    raw = json.loads(answer.text, parse_float=lambda text: pytest.fail(f"a JSON number {text}"))
    assert set(raw["items"][0]) == EXECUTION_KEYS
    assert raw["items"][0]["trade_date"] == "2026-12-01"


def test_executions_order_and_filters(api):
    a = api.load(
        "broker",
        [
            record(exec_id="E2", trade_date="2026-12-02"),
            record(exec_id="E1", trade_date="2026-12-02"),
            record(exec_id="E1", broker="ZED"),
            record(exec_id="E1"),
        ],
    )
    b = api.load("internal", [record(exec_id="E1"), record(exec_id="E1", broker="ZED")])
    listed = [
        (e["trade_date"], e["broker"], e["exec_id"], e["source"]) for e in api.items("/api/v1/executions")
    ]
    assert listed == [
        ("2026-12-01", "BRK1", "E1", "broker"),
        ("2026-12-01", "BRK1", "E1", "internal"),
        ("2026-12-01", "ZED", "E1", "broker"),
        ("2026-12-01", "ZED", "E1", "internal"),
        ("2026-12-02", "BRK1", "E1", "broker"),
        ("2026-12-02", "BRK1", "E2", "broker"),
    ]
    assert len(api.items("/api/v1/executions", source="internal")) == 2
    assert len(api.items("/api/v1/executions", broker="ZED")) == 2
    assert len(api.items("/api/v1/executions", trade_date="2026-12-02")) == 2
    only = api.items("/api/v1/executions", source="internal", broker="ZED", trade_date="2026-12-01")
    assert [(e["source"], e["broker"], e["load_id"]) for e in only] == [("internal", "ZED", b["id"])]
    assert {e["load_id"] for e in api.items("/api/v1/executions", source="broker")} == {a["id"]}
    assert api.get("/api/v1/executions", broker="NOBODY").json() == {
        "items": [],
        "total": 0,
        "page": 1,
        "page_size": 50,
    }


def test_paging(api):
    api.load("broker", [record(exec_id=f"E{n}") for n in range(1, 6)])
    page = api.get("/api/v1/executions", page=2, page_size=2).json()
    assert [e["exec_id"] for e in page["items"]] == ["E3", "E4"]
    assert (page["total"], page["page"], page["page_size"]) == (5, 2, 2)
    past = api.get("/api/v1/executions", page=3, page_size=50).json()
    assert past == {"items": [], "total": 5, "page": 3, "page_size": 50}
    assert len(api.get("/api/v1/executions", page_size=500).json()["items"]) == 5
    walked = []
    for n in range(1, 6):
        walked += api.get("/api/v1/executions", page=n, page_size=1).json()["items"]
    assert [e["exec_id"] for e in walked] == ["E1", "E2", "E3", "E4", "E5"]


@pytest.mark.parametrize(
    "path,parameter,value",
    [
        ("/api/v1/executions", "page", "0"),
        ("/api/v1/executions", "page", "-1"),
        ("/api/v1/executions", "page", "one"),
        ("/api/v1/executions", "page", "1.5"),
        ("/api/v1/executions", "page_size", "0"),
        ("/api/v1/executions", "page_size", "501"),
        ("/api/v1/loads", "page_size", "many"),
        ("/api/v1/loads", "source", "Broker"),
        ("/api/v1/executions", "source", "both"),
        ("/api/v1/executions", "trade_date", "2026-02-30"),
        ("/api/v1/executions", "trade_date", "yesterday"),
        ("/api/v1/executions", "broker", "x-1"),
        ("/api/v1/executions", "broker", "B" * 17),
    ],
)
def test_a_value_outside_its_set_is_refused_by_name(api, path, parameter, value):
    error = error_of(api.get(path, **{parameter: value}), 422, "PARAMETER_INVALID")
    assert error["details"]["parameter"] == parameter


def test_text_that_looks_like_sql_is_only_text(api):
    nasty = "x';DROP/**/TABLE/**/executions;--"
    api.load("broker", [record(exec_id=nasty, order_id="1'OR'1'='1", symbol='";--')])
    api.post("broker", csv_bytes([record(exec_id="E2")]), filename="'; DROP TABLE loads; --")
    listed = api.items("/api/v1/executions")
    assert [e["exec_id"] for e in listed] == ["E2", nasty]
    assert listed[1]["order_id"] == "1'OR'1'='1"
    assert api.get("/api/v1/loads").json()["items"][0]["filename"] == "'; DROP TABLE loads; --"
