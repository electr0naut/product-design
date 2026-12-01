"""RCD-4 seen through RCD-6: which records are rejected, where and why (AC-002, AC-006)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

import pytest
from test_acc_kit import (  # noqa: E402, F401
    COLUMNS,
    DAY,
    api,
    csv_bytes,
    database_url,
    error_of,
    make_api,
    record,
)

LONG = "A" * 65


def rejections(api, records, columns=None) -> list[dict]:
    answer = api.post("broker", csv_bytes(records, columns))
    assert answer.status_code == 201, answer.text
    load = answer.json()
    found = api.items(f"/api/v1/loads/{load['id']}/rejections")
    assert len(found) == load["rejected"]
    for item in found:
        assert set(item) == {"line", "column", "code", "message"}
    return found


def one(api, **over) -> tuple:
    found = rejections(api, [record(exec_id="GOOD1"), record(**over), record(exec_id="GOOD2")])
    assert len(found) == 1
    assert found[0]["line"] == 3
    assert api.get("/api/v1/executions").json()["total"] == 2
    return found[0]["column"], found[0]["code"]


@pytest.mark.parametrize(
    "column,value",
    [
        ("record_type", "new"),
        ("record_type", "AMEND"),
        ("broker", "brk-1"),
        ("broker", "brk1"),
        ("broker", "B" * 17),
        ("trade_date", "2026-02-30"),
        ("trade_date", "2026-1-01"),
        ("trade_date", "01/12/2026"),
        ("exec_id", "E 1"),
        ("exec_id", LONG),
        ("exec_id", "Eñ"),
        ("order_id", "O\t1"),
        ("order_id", LONG),
        ("side", "Buy"),
        ("side", "SHORT"),
        ("symbol", "S" * 33),
        ("symbol", "VOD L"),
        ("quantity", "0"),
        ("quantity", "0.0"),
        ("quantity", "-5"),
        ("quantity", "1e3"),
        ("quantity", "1,000"),
        ("quantity", ".5"),
        ("quantity", "5."),
        ("quantity", "1234567890123456789"),
        ("price", "-1"),
        ("price", "1.123456789"),
        ("price", "+1"),
        ("price", "NaN"),
        ("currency", "eur"),
        ("currency", "EURO"),
        ("currency", "EU"),
        ("executed_at", "2026-12-01T09:30:00"),
        ("executed_at", "2026-12-01T09:30:00+00:00"),
        ("executed_at", "2026-12-01 09:30:00Z"),
        ("executed_at", "2026-12-01T24:00:00Z"),
        ("executed_at", "2026-12-01T09:30:60Z"),
        ("executed_at", "2026-12-01T09:30:00.Z"),
        ("executed_at", "2026-12-01T09:30:00.1234567Z"),
        ("executed_at", " 2026-12-01T09:30:00Z"),
        ("side", " BUY"),
        ("quantity", "100 "),
    ],
)
def test_a_value_that_breaks_its_rule_is_rejected_on_its_column(api, column, value):
    assert one(api, **{column: value}) == (column, "INVALID_VALUE")


@pytest.mark.parametrize(
    "column",
    [
        "record_type",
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
    ],
)
def test_an_empty_required_value_is_rejected_on_its_column(api, column):
    assert one(api, **{column: ""}) == (column, "REQUIRED")


def test_a_new_record_must_not_name_another_execution(api):
    assert one(api, ref_exec_id="E0") == ("ref_exec_id", "MUST_BE_EMPTY")


@pytest.mark.parametrize(
    "over",
    [
        {"exec_id": "A" * 64, "order_id": "B" * 64, "symbol": "S" * 32, "broker": "B_9" + "Z" * 13},
        {"price": "0"},
        {"price": "0.00"},
        {"quantity": "0.00000001"},
        {"quantity": "123456789012345678.12345678"},
        {"quantity": "000.100"},
        {"side": "SELL_SHORT"},
        {"trade_date": "2028-02-29", "executed_at": "2028-02-29T23:59:59.999999Z"},
        {"exec_id": "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~"},
    ],
)
def test_values_at_the_edge_of_their_rule_are_accepted(api, over):
    assert rejections(api, [record(**over)]) == []
    assert api.get("/api/v1/executions").json()["total"] == 1


def test_a_record_gets_only_its_first_rejection(api):
    assert one(api, side="Buy", currency="eur", price="-1") == ("side", "INVALID_VALUE")
    assert one(api, exec_id="X2", broker="bad", trade_date="nope", record_type="NEW") == (
        "broker",
        "INVALID_VALUE",
    )
    assert one(api, exec_id="X3", order_id="", side="Buy") == ("order_id", "REQUIRED")
    assert one(api, exec_id="X4", ref_exec_id="E0", quantity="") == ("ref_exec_id", "MUST_BE_EMPTY")


def test_a_line_with_the_wrong_number_of_fields(api):
    good = csv_bytes([record(exec_id="G1")])
    short = b",".join(good.split(b"\n")[1].split(b",")[:-1])
    extra = good.split(b"\n")[1].replace(b"G1", b"G9") + b",surplus"
    bad_and_short = b"NEW,bad broker,x"
    body = (
        good
        + short
        + b"\n"
        + extra
        + b"\n"
        + bad_and_short
        + b"\n"
        + csv_bytes([record(exec_id="G2")]).split(b"\n", 1)[1]
    )
    load = api.post("broker", body).json()
    assert (load["accepted"], load["rejected"]) == (2, 3)
    found = api.items(f"/api/v1/loads/{load['id']}/rejections")
    assert [(r["line"], r["column"], r["code"]) for r in found] == [
        (3, None, "FIELD_COUNT"),
        (4, None, "FIELD_COUNT"),
        (5, None, "FIELD_COUNT"),
    ]


def test_corrections_and_cancellations_are_not_supported_yet(api):
    empty = dict.fromkeys(["order_id", "side", "symbol", "quantity", "price", "currency", "executed_at"], "")
    found = rejections(
        api,
        [
            record(exec_id="C1", record_type="CANCEL", ref_exec_id="E1", **empty),
            record(exec_id="C2", record_type="CORRECT", ref_exec_id="E1"),
            record(exec_id="C3", record_type="CORRECT", ref_exec_id=""),
            record(exec_id="C4", record_type="CANCEL", ref_exec_id="E1", trade_date="nope"),
            record(exec_id="C5", record_type="CANCEL", ref_exec_id="E 1"),
            record(exec_id="C6", record_type="CORRECT", ref_exec_id="E1", side="Buy", quantity="-1"),
        ],
    )
    assert [(r["line"], r["column"], r["code"]) for r in found] == [
        (2, "record_type", "NOT_SUPPORTED_YET"),
        (3, "record_type", "NOT_SUPPORTED_YET"),
        (4, "ref_exec_id", "REQUIRED"),
        (5, "trade_date", "INVALID_VALUE"),
        (6, "ref_exec_id", "INVALID_VALUE"),
        (7, "record_type", "NOT_SUPPORTED_YET"),
    ]
    assert api.get("/api/v1/executions").json()["total"] == 0


def test_quoted_values_and_line_numbers(api):
    header = ",".join([*COLUMNS, "note"])
    row = "NEW,BRK1,{d},{e},,O1,{side},VOD.L,100,72.5,GBP,2026-12-01T09:30:00Z,{note}"
    body = (
        "\n".join(
            [
                header,
                row.format(d=DAY, e="Q1", side="BUY", note='"two\nlines, and ""quotes"""'),
                "",
                row.format(d=DAY, e="Q2", side="Buy", note="x"),
                row.format(d=DAY, e='"Q3"', side='"SELL"', note='"a\r\nb\nc"'),
                row.format(d=DAY, e="Q4", side="", note=""),
            ]
        )
        + "\n"
    )
    load = api.post("broker", body.encode()).json()
    assert (load["accepted"], load["rejected"]) == (2, 2)
    found = api.items(f"/api/v1/loads/{load['id']}/rejections")
    assert [(r["line"], r["column"], r["code"]) for r in found] == [
        (5, "side", "INVALID_VALUE"),
        (9, "side", "REQUIRED"),
    ]
    assert [e["exec_id"] for e in api.items("/api/v1/executions")] == ["Q1", "Q3"]


def test_a_message_names_the_column_and_quotes_at_most_forty_characters(api):
    value = "x" * 40 + "y" * 20
    found = rejections(api, [record(symbol=value)])
    message = found[0]["message"]
    assert "symbol" in message
    assert "x" * 40 in message
    assert "yy" not in message


def test_conflicts_are_listed_with_no_column(api):
    api.load("broker", [record()])
    found = rejections(api, [record(exec_id="E0"), record(price="1")])
    assert [(r["line"], r["column"], r["code"]) for r in found] == [(3, None, "CONFLICT")]


def test_rejections_of_an_unknown_load(api):
    error_of(api.get("/api/v1/loads/999999/rejections"), 404, "NOT_FOUND")
