"""RCD-5: loading a file (US-001), seen through the answer of POST alone."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

import pytest
from test_acc_kit import (  # noqa: E402, F401
    COLUMNS,
    OPERATOR,
    VIEWER,
    api,
    csv_bytes,
    database_url,
    error_of,
    make_api,
    record,
)


def test_a_valid_file_is_accepted_and_described(api):
    data = csv_bytes([record(exec_id="E1"), record(exec_id="E2"), record(exec_id="E3")])
    answer = api.post("broker", data, filename="morning.csv")
    assert answer.status_code == 201
    load = answer.json()
    assert set(load) >= {
        "id",
        "source",
        "filename",
        "loaded_by",
        "loaded_at",
        "accepted",
        "repeats",
        "rejected",
    }
    assert (load["accepted"], load["repeats"], load["rejected"]) == (3, 0, 0)
    assert load["source"] == "broker"
    assert load["filename"] == "morning.csv"
    assert load["loaded_by"] == "operator"
    assert isinstance(load["id"], int)
    assert load["loaded_at"].endswith("Z") and "T" in load["loaded_at"]


def test_filename_is_optional_and_null_when_absent(api):
    assert api.load("internal", [record()])["filename"] is None


@pytest.mark.parametrize("source", ["", "Broker", "BROKER", "other", "broker "])
def test_a_source_outside_the_two_is_refused(api, source):
    error_of(api.post(source, csv_bytes([record()])), 422, "SOURCE_INVALID")


def test_a_missing_source_is_refused(api):
    answer = api.client.post("/api/v1/loads", content=csv_bytes([record()]), auth=OPERATOR)
    error_of(answer, 422, "SOURCE_INVALID")


def test_filename_length_limit(api):
    ok = api.post("broker", csv_bytes([record()]), filename="n" * 255)
    assert ok.status_code == 201
    error_of(
        api.post("broker", csv_bytes([record(exec_id="E2")]), filename="n" * 256), 422, "FILENAME_INVALID"
    )


def test_a_filename_that_looks_like_a_path_is_only_text(api):
    answer = api.post("broker", csv_bytes([record()]), filename="../../etc/passwd")
    assert answer.status_code == 201
    assert answer.json()["filename"] == "../../etc/passwd"


def test_the_same_file_twice_is_all_repeats(api):
    records = [record(exec_id="E1"), record(exec_id="E2")]
    assert api.load("broker", records)["accepted"] == 2
    again = api.load("broker", records)
    assert (again["accepted"], again["repeats"], again["rejected"]) == (0, 2, 0)


def test_a_repeat_is_judged_by_value(api):
    api.load("broker", [record(quantity="100", price="72.5", executed_at="2026-12-01T09:30:00.5Z")])
    again = api.load(
        "broker", [record(quantity="100.00", price="72.50000000", executed_at="2026-12-01T09:30:00.500Z")]
    )
    assert (again["accepted"], again["repeats"], again["rejected"]) == (0, 1, 0)


@pytest.mark.parametrize(
    "column,value",
    [
        ("order_id", "O2"),
        ("side", "SELL"),
        ("symbol", "vod.l"),
        ("quantity", "100.00000001"),
        ("price", "72.6"),
        ("currency", "EUR"),
        ("executed_at", "2026-12-01T09:30:01Z"),
    ],
)
def test_the_same_key_with_other_content_is_a_conflict(api, column, value):
    api.load("broker", [record()])
    again = api.load("broker", [record(**{column: value})])
    assert (again["accepted"], again["repeats"], again["rejected"]) == (0, 0, 1)


def test_the_same_key_in_the_other_source_or_day_or_broker_is_not_a_conflict(api):
    api.load("broker", [record()])
    assert api.load("internal", [record(price="1")])["accepted"] == 1
    assert api.load("broker", [record(price="1", trade_date="2026-12-02")])["accepted"] == 1
    assert api.load("broker", [record(price="1", broker="BRK2")])["accepted"] == 1


def test_repeats_and_conflicts_inside_one_file(api):
    load = api.load("broker", [record(), record(), record(price="99"), record(exec_id="E2")])
    assert (load["accepted"], load["repeats"], load["rejected"]) == (2, 1, 1)


def test_the_three_counts_add_up_to_the_records(api):
    api.load("broker", [record(exec_id="E1")])
    records = [
        record(exec_id="E1"),
        record(exec_id="E1", price="1"),
        record(exec_id="E2"),
        record(exec_id="E3", side="Buy"),
        record(exec_id="E4", record_type="CANCEL", ref_exec_id=""),
        record(exec_id="E5"),
    ]
    load = api.load("broker", records)
    assert (load["accepted"], load["repeats"], load["rejected"]) == (2, 1, 3)


def test_the_viewer_cannot_load(api):
    error_of(api.post("broker", csv_bytes([record()]), auth=VIEWER), 403, "FORBIDDEN")
    assert api.load("broker", [record()])["accepted"] == 1


def test_whole_file_refusals_and_their_order(api):
    header = ",".join(COLUMNS)
    error_of(api.post("broker", b""), 422, "FILE_EMPTY")
    error_of(api.post("broker", b"\n\n\r\n"), 422, "FILE_EMPTY")
    error_of(api.post("broker", b"\xef\xbb\xbf"), 422, "FILE_EMPTY")
    error_of(api.post("broker", (header + "\n").encode()), 422, "FILE_EMPTY")
    error_of(api.post("broker", (header + "\n").encode() + b"\xff\xfe\n"), 422, "FILE_NOT_UTF8")
    error_of(api.post("broker", b"symbol,symbol\n\xff"), 422, "FILE_NOT_UTF8")

    twice = api.post("broker", (header + ",symbol,side\nx\n").encode())
    assert sorted(error_of(twice, 422, "HEADER_DUPLICATE_COLUMN")["details"]["columns"]) == ["side", "symbol"]

    cols = [c for c in COLUMNS if c not in ("currency", "side")]
    missing = api.post("broker", csv_bytes([record()], cols))
    assert error_of(missing, 422, "HEADER_MISSING_COLUMN")["details"]["columns"] == ["side", "currency"]

    both = api.post("broker", csv_bytes([record()], [*cols, "symbol"]))
    error_of(both, 422, "HEADER_DUPLICATE_COLUMN")

    cased = api.post("broker", csv_bytes([record()], [c if c != "symbol" else "Symbol" for c in COLUMNS]))
    assert error_of(cased, 422, "HEADER_MISSING_COLUMN")["details"]["columns"] == ["symbol"]


def test_header_freedoms(api):
    shuffled = list(reversed(COLUMNS))
    assert api.post("broker", csv_bytes([record()], shuffled)).json()["repeats"] == 0
    extra = csv_bytes(
        [{**record(), "note": "hello, world", "note2": ""}], [*COLUMNS, "note", "note", "note2"]
    )
    assert api.post("broker", extra).json()["repeats"] == 1
    crlf = csv_bytes([record()]).replace(b"\n", b"\r\n")
    assert api.post("broker", crlf).json()["repeats"] == 1
    assert api.post("broker", b"\xef\xbb\xbf" + csv_bytes([record()])).json()["repeats"] == 1
    no_final_newline = csv_bytes([record()]).rstrip(b"\n")
    assert api.post("broker", no_final_newline).json()["repeats"] == 1
    blank_lines = csv_bytes([record()]).replace(b"\n", b"\n\n")
    blank = api.post("broker", blank_lines).json()
    assert {k: blank[k] for k in ("source", "filename", "loaded_by", "accepted", "repeats", "rejected")} == {
        "source": "broker",
        "filename": None,
        "loaded_by": "operator",
        "accepted": 0,
        "repeats": 1,
        "rejected": 0,
    }


def test_the_byte_limit(api):
    row = csv_bytes([record(exec_id="X")]).split(b"\n")[1] + b"\n"
    head = (",".join(COLUMNS) + ",pad\n").encode()
    limit = 20_971_520
    body = head + row.rstrip(b"\n") + b"," + b"p" * (limit - len(head) - len(row) - 1) + b"\n"
    assert len(body) == limit
    assert api.post("broker", body).status_code == 201
    error_of(api.post("broker", body + b"\n"), 413, "FILE_TOO_LARGE")
    error_of(api.post("broker", b"\xff" * (limit + 1)), 413, "FILE_TOO_LARGE")


def test_the_record_limit(api):
    line = ",".join(["x"] * len(COLUMNS))
    body = (",".join(COLUMNS) + "\n" + (line + "\n") * 100_001).encode()
    error_of(api.post("broker", body), 422, "FILE_TOO_MANY_RECORDS")
    at_limit = (",".join(COLUMNS) + "\n" + (line + "\n") * 100_000).encode()
    answer = api.post("broker", at_limit)
    assert answer.status_code == 201
    assert answer.json()["rejected"] == 100_000
