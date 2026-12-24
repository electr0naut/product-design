"""RCD-1: the service starts on an empty database and reports its health."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

import psycopg
from fastapi.testclient import TestClient
from test_acc_kit import OPERATOR, VIEWER, api, database_url, make_api  # noqa: E402, F401


def test_health_needs_no_credentials_and_reports_ok(api):
    answer = api.client.get("/health")
    assert answer.status_code == 200
    assert answer.json() == {"status": "ok", "database": True, "worker": True}


def test_starting_the_app_migrates_an_empty_database(api):
    with psycopg.connect(api.database_url) as conn:
        versions = [r[0] for r in conn.execute("SELECT version FROM schema_migrations ORDER BY 1")]
    assert versions and versions[0] == 1
    assert versions == list(range(1, len(versions) + 1))


def test_starting_twice_on_the_same_database_changes_nothing(make_api):
    first = make_api()
    with psycopg.connect(first.database_url) as conn:
        before = conn.execute("SELECT version, applied_at FROM schema_migrations ORDER BY 1").fetchall()
    second = make_api()
    with psycopg.connect(second.database_url) as conn:
        after = conn.execute("SELECT version, applied_at FROM schema_migrations ORDER BY 1").fetchall()
    assert before == after
    assert second.client.get("/health").status_code == 200


def test_health_is_degraded_and_says_nothing_when_the_database_is_gone(api):
    with psycopg.connect(api.database_url, autocommit=True) as conn:
        name = conn.execute("SELECT current_database()").fetchone()[0]
    admin_url = api.database_url.replace(f"/{name}", "/postgres", 1)
    with psycopg.connect(admin_url, autocommit=True) as conn:
        conn.execute(f'ALTER DATABASE "{name}" ALLOW_CONNECTIONS false')
        conn.execute("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = %s", (name,))
    answer = api.client.get("/health")
    assert answer.status_code == 503
    body = answer.json()
    assert body["status"] == "degraded"
    assert body["database"] is False
    assert set(body) == {"status", "database", "worker"}
    assert name not in answer.text
    assert OPERATOR[1] not in answer.text and VIEWER[1] not in answer.text


def test_settings_text_never_shows_a_password(database_url):
    from recondesk.settings import Settings

    settings = Settings(
        database_url=database_url, operator_password="pw-operator-xyz", viewer_password="pw-viewer-xyz"
    )
    assert settings.worker_enabled is True
    assert settings.worker_poll_ms == 200
    for text in (repr(settings), str(settings)):
        assert "pw-operator-xyz" not in text
        assert "pw-viewer-xyz" not in text


def test_the_app_is_a_fastapi_app(database_url):
    import fastapi
    from recondesk.app import create_app
    from recondesk.settings import Settings

    app = create_app(Settings(database_url, "a-password", "b-password", worker_enabled=False))
    assert isinstance(app, fastapi.FastAPI)
    with TestClient(app) as client:
        assert client.get("/health").json()["status"] == "ok"
