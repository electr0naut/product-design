"""RCD-10: the API document names the product's routes and no other (TR-003)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from test_acc_kit import OPERATOR, VIEWER, api, database_url, error_of, make_api  # noqa: E402, F401

ROUTES = {
    ("get", "/health"),
    ("get", "/api/v1/whoami"),
    ("post", "/api/v1/loads"),
    ("get", "/api/v1/loads"),
    ("get", "/api/v1/loads/{id}"),
    ("get", "/api/v1/loads/{id}/rejections"),
    ("get", "/api/v1/days"),
    ("get", "/api/v1/days/{broker}/{trade_date}"),
    ("get", "/api/v1/executions"),
    ("get", "/api/v1/breaks"),
    ("get", "/api/v1/breaks/{id}"),
}
METHODS = {"get", "post", "put", "patch", "delete", "head", "options", "trace"}


def test_the_document_is_behind_the_accounts(api):
    error_of(api.client.get("/api/v1/openapi.json"), 401, "UNAUTHENTICATED")
    assert api.client.get("/api/v1/openapi.json", auth=VIEWER).status_code == 200
    assert api.client.get("/api/v1/openapi.json", auth=OPERATOR).status_code == 200


def test_the_document_names_exactly_the_routes_of_the_product(api):
    document = api.client.get("/api/v1/openapi.json", auth=VIEWER).json()
    named = {
        (method, path) for path, item in document["paths"].items() for method in item if method in METHODS
    }
    assert named == ROUTES


def test_the_default_document_pages_are_off(api):
    for path in ("/docs", "/redoc", "/openapi.json"):
        error_of(api.client.get(path), 404, "NOT_FOUND")
