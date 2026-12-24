"""Shared fixtures and helpers of the Recon Desk hidden acceptance suite.

Only the HTTP API, the file format and the three fixed entry points of the technical design are used.
Not a conftest.py: the suite is copied into the product's tests/ folder, which has its own. Each test
file imports the fixtures it uses from here; they then take precedence over the product's.
"""

import atexit
import tempfile
import time
from collections.abc import Callable, Iterator

import pixeltable_pgserver
import psycopg
import pytest
from fastapi.testclient import TestClient

OPERATOR = ("operator", "op-s3cret:with-colon")
VIEWER = ("viewer", "view-s3cret")
COLUMNS = [
    "record_type",
    "broker",
    "trade_date",
    "exec_id",
    "ref_exec_id",
    "order_id",
    "side",
    "symbol",
    "quantity",
    "price",
    "currency",
    "executed_at",
]
DAY = "2026-12-01"
DEADLINE_S = 15.0


def record(**over: str) -> dict[str, str]:
    """Return one valid NEW record, with the given columns replaced."""
    base = {
        "record_type": "NEW",
        "broker": "BRK1",
        "trade_date": DAY,
        "exec_id": "E1",
        "ref_exec_id": "",
        "order_id": "O1",
        "side": "BUY",
        "symbol": "VOD.L",
        "quantity": "100",
        "price": "72.5",
        "currency": "GBP",
        "executed_at": "2026-12-01T09:30:00Z",
    }
    base.update(over)
    return base


def quote(value: str) -> str:
    if any(c in value for c in ',"\r\n'):
        return '"' + value.replace('"', '""') + '"'
    return value


def csv_bytes(records: list[dict[str, str]], columns: list[str] | None = None) -> bytes:
    """Build a file from records, in the given column order."""
    cols = columns or COLUMNS
    lines = [",".join(cols)]
    lines += [",".join(quote(r.get(c, "")) for c in cols) for r in records]
    return ("\n".join(lines) + "\n").encode()


class Api:
    """A client on one app, with the helpers the tests share."""

    def __init__(self, client: TestClient, database_url: str) -> None:
        self.client = client
        self.database_url = database_url

    def post(self, source: str, data: bytes, auth=OPERATOR, **params: str):
        return self.client.post("/api/v1/loads", params={"source": source, **params}, content=data, auth=auth)

    def load(self, source: str, records: list[dict[str, str]]) -> dict:
        answer = self.post(source, csv_bytes(records))
        assert answer.status_code == 201, answer.text
        return answer.json()

    def get(self, path: str, auth=VIEWER, **params):
        # an empty params mapping would make httpx drop a query already in the path
        return self.client.get(path, params=params or None, auth=auth)

    def items(self, path: str, **params) -> list[dict]:
        answer = self.get(path, **{"page_size": 500, **params})
        assert answer.status_code == 200, answer.text
        return answer.json()["items"]

    def match(self) -> int:
        from recondesk.matching import run_pending

        return run_pending(self.database_url)

    def day(self, broker: str = "BRK1", trade_date: str = DAY) -> dict:
        answer = self.get(f"/api/v1/days/{broker}/{trade_date}")
        assert answer.status_code == 200, answer.text
        return answer.json()

    def execution(self, source: str, exec_id: str, broker: str = "BRK1", trade_date: str = DAY) -> dict:
        """The one execution of that source and original key, cancelled or not."""
        found = [
            e
            for e in self.items("/api/v1/executions", source=source, broker=broker, trade_date=trade_date)
            if e["exec_id"] == exec_id
        ]
        assert len(found) == 1, found
        return found[0]

    def rejections(self, load: dict) -> list[tuple[int, str | None, str]]:
        found = self.items(f"/api/v1/loads/{load['id']}/rejections")
        return [(r["line"], r["column"], r["code"]) for r in found]

    def breaks(self, **params) -> dict[str, dict]:
        """The breaks of the filter, by exec id (one per key and day)."""
        return {b["exec_id"]: b for b in self.items("/api/v1/breaks", **params)}

    def wait_matched(self, broker: str = "BRK1", trade_date: str = DAY) -> dict:
        end = time.monotonic() + DEADLINE_S
        while time.monotonic() < end:
            day = self.day(broker, trade_date)
            if not day["matching"]:
                return day
            time.sleep(0.02)
        raise AssertionError(f"day {broker} {trade_date} still being matched after {DEADLINE_S}s")


def error_of(answer, status: int, code: str) -> dict:
    """Check the one error shape and return the error object."""
    assert answer.status_code == status, answer.text
    assert answer.headers["content-type"].startswith("application/json")
    body = answer.json()
    assert set(body) == {"error"}
    assert set(body["error"]) == {"code", "message", "details"}
    assert body["error"]["code"] == code
    assert isinstance(body["error"]["message"], str) and body["error"]["message"]
    assert isinstance(body["error"]["details"], dict)
    return body["error"]


_SERVER = None


def server_uri() -> str:
    """Start one PostgreSQL for the whole run, on first use, whatever file asks first."""
    global _SERVER
    if _SERVER is None:
        folder = tempfile.mkdtemp(prefix="acc-pg-")
        _SERVER = pixeltable_pgserver.get_server(folder, cleanup_mode="stop")
        atexit.register(_SERVER.cleanup)
    return _SERVER.get_uri()


@pytest.fixture
def database_url(request: pytest.FixtureRequest) -> str:
    pg = server_uri()
    name = f"acc_{abs(hash(request.node.nodeid)) % 10**12}_{time.monotonic_ns() % 10**9}"
    with psycopg.connect(pg, autocommit=True) as conn:
        conn.execute(f'CREATE DATABASE "{name}"')
    head, _, query = pg.partition("?")
    return f"{head.rsplit('/', 1)[0]}/{name}" + (f"?{query}" if query else "")


@pytest.fixture
def make_api(database_url: str) -> Iterator[Callable[..., Api]]:
    """Give a function that starts an app on this test's database and returns its Api."""
    from recondesk.app import create_app
    from recondesk.settings import Settings

    open_clients: list[TestClient] = []

    def make(worker_enabled: bool = False, worker_poll_ms: int = 50) -> Api:
        settings = Settings(
            database_url=database_url,
            operator_password=OPERATOR[1],
            viewer_password=VIEWER[1],
            worker_enabled=worker_enabled,
            worker_poll_ms=worker_poll_ms,
        )
        client = TestClient(create_app(settings), raise_server_exceptions=False)
        client.__enter__()
        open_clients.append(client)
        return Api(client, database_url)

    yield make
    for client in reversed(open_clients):
        client.__exit__(None, None, None)


@pytest.fixture
def api(make_api: Callable[..., Api]) -> Api:
    """An app with the worker off: tests call `api.match()` themselves."""
    return make_api()


def test_the_suite_can_start_its_database():
    with psycopg.connect(server_uri()) as conn:
        assert conn.execute("SELECT 1").fetchone() == (1,)
