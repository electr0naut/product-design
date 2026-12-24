"""RCD-2: the two accounts and the one error shape (US-004)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

import base64

import pytest
from test_acc_kit import OPERATOR, VIEWER, api, database_url, error_of, make_api  # noqa: E402, F401

WHO = "/api/v1/whoami"


def basic(text: bytes) -> dict[str, str]:
    return {"Authorization": "Basic " + base64.b64encode(text).decode()}


def test_each_account_is_recognised(api):
    assert api.client.get(WHO, auth=OPERATOR).json() == {"account": "operator"}
    assert api.client.get(WHO, auth=VIEWER).json() == {"account": "viewer"}


def test_every_refusal_of_credentials_is_the_same_answer(api):
    answers = [
        api.client.get(WHO),
        api.client.get(WHO, headers={"Authorization": "Bearer abc"}),
        api.client.get(WHO, headers={"Authorization": "Basic !!!not-base64!!!"}),
        api.client.get(WHO, headers=basic(b"operator-without-colon")),
        api.client.get(WHO, auth=("nobody", OPERATOR[1])),
        api.client.get(WHO, auth=("operator", "wrong")),
        api.client.get(WHO, auth=("viewer", OPERATOR[1])),
        api.client.get(WHO, auth=("operator", "")),
        api.client.get(WHO, auth=("Operator", OPERATOR[1])),
    ]
    for answer in answers:
        error_of(answer, 401, "UNAUTHENTICATED")
        assert answer.headers["www-authenticate"] == 'Basic realm="recondesk"'
    assert len({a.text for a in answers}) == 1


def test_a_refusal_never_repeats_what_was_sent(api):
    answer = api.client.get(WHO, auth=("operator", "guess-12345"))
    assert "guess-12345" not in answer.text
    assert OPERATOR[1] not in answer.text


@pytest.mark.parametrize("method", ["POST", "PUT", "PATCH", "DELETE"])
@pytest.mark.parametrize("path", [WHO, "/api/v1/loads", "/api/v1/nothing-here", "/api/other"])
def test_the_viewer_can_change_nothing(api, method, path):
    error_of(api.client.request(method, path, auth=VIEWER), 403, "FORBIDDEN")


def test_without_credentials_every_api_path_is_401(api):
    for method, path in [
        ("GET", "/api/v1/nothing-here"),
        ("POST", "/api/v1/nothing-here"),
        ("DELETE", WHO),
        ("GET", "/api/v1/loads"),
    ]:
        error_of(api.client.request(method, path), 401, "UNAUTHENTICATED")


def test_unknown_paths_and_methods(api):
    error_of(api.client.get("/api/v1/nothing-here", auth=VIEWER), 404, "NOT_FOUND")
    error_of(api.client.post("/api/v1/nothing-here", auth=OPERATOR), 404, "NOT_FOUND")
    error_of(api.client.delete(WHO, auth=OPERATOR), 405, "METHOD_NOT_ALLOWED")
    error_of(api.client.delete("/health"), 405, "METHOD_NOT_ALLOWED")
    error_of(api.client.get("/nothing"), 404, "NOT_FOUND")


def test_a_password_with_a_colon_and_other_alphabets_works(make_api, database_url):
    from fastapi.testclient import TestClient
    from recondesk.app import create_app
    from recondesk.settings import Settings

    assert api_ok(make_api().client, OPERATOR)
    settings = Settings(database_url, "contraseña:ñ€", "view", worker_enabled=False)
    with TestClient(create_app(settings)) as client:
        header = basic("operator:contraseña:ñ€".encode())
        assert client.get(WHO, headers=header).json() == {"account": "operator"}
        assert client.get(WHO, headers=basic(b"operator:contrasena:n")).status_code == 401


def api_ok(client, auth) -> bool:
    return client.get(WHO, auth=auth).status_code == 200
