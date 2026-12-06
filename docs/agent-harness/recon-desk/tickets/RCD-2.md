+++
key = "RCD-2"
title = "One error shape for every error, and the two accounts"
rank = 2
blocked_by = ["RCD-1"]
labels = []
+++
Technical design sections 9 and 10 (errors only). After this ticket every answer that is not a success has the
same body, and every route except the health check needs one of the two accounts.

Add `src/recondesk/errors.py`: `ApiError(status, code, message, details=None)`, an exception. Add
`src/recondesk/auth.py`. Register handlers in `create_app` so that the body of every error is
`{"error": {"code": ..., "message": ..., "details": {...}}}` with `details` an object, empty when there is
nothing to say.

- An `ApiError` raised anywhere answers with its status, code, message and details.
- An unknown path answers 404 `NOT_FOUND`. A known path with another method answers 405 `METHOD_NOT_ALLOWED`.
- FastAPI's own request validation answers 422 `PARAMETER_INVALID`, and `details.parameter` is the name of the
  first parameter at fault.
- Any other exception answers 500 `INTERNAL` with the message `Internal error.` and empty details. The
  exception's text never reaches the answer.

Accounts, exactly as section 9 says: HTTP Basic, user names `operator` and `viewer`, passwords from `Settings`.
The check runs before routing decides between 404 and 405 for paths under `/api/`: a request under `/api/`
without valid credentials is always 401, whatever the path or method. `GET /health` stays open.

So that this ticket can be tested before any real route exists, add `GET /api/v1/whoami`, which answers
`{"account": "operator"}` or `{"account": "viewer"}`. It stays in the product.

Acceptance criteria
- AC1: `GET /api/v1/whoami` with `operator` and its password answers 200 `{"account": "operator"}`; the same
  for `viewer`.
- AC2: With no `Authorization` header, with a header that is not Basic, with Basic content that is not valid
  base64 or has no `:`, with an unknown user, and with a wrong password, the answer is 401, code
  `UNAUTHENTICATED`, header `WWW-Authenticate: Basic realm="recondesk"`, and the five bodies are identical.
- AC3: A password that contains `:` or non-ASCII characters works when it is the configured one.
- AC4: The viewer sending `POST`, `PUT`, `PATCH` or `DELETE` to any path under `/api/` gets 403 `FORBIDDEN`,
  including a path that does not exist. The operator sending `POST` to a path that does not exist gets 404.
- AC5: `GET /api/v1/nothing-here` with valid credentials answers 404 `NOT_FOUND`; without credentials, 401.
- AC6: `DELETE /health` answers 405 `METHOD_NOT_ALLOWED`; `GET /nothing` (outside `/api/`) answers 404 with no
  credentials.
- AC7: A route that raises `ValueError("boom 123")` (registered by the test on the app) answers 500 with code
  `INTERNAL`, message `Internal error.`, and the text `boom` nowhere in the answer.
- AC8: Every error answer in AC2 to AC7 has exactly the keys `code`, `message` and `details` under `error`,
  and `Content-Type: application/json`.
- AC9: The source of `auth.py` compares passwords with `hmac.compare_digest` and compares against both
  accounts on every request (a test counts the calls with a wrapped `compare_digest`: two per request with a
  well-formed header, whichever user is named).

Files expected to change: new `src/recondesk/errors.py`, `auth.py`, `api/whoami.py`, `tests/test_errors.py`,
`tests/test_auth.py`; `src/recondesk/app.py`. No existing test is expected to change.
