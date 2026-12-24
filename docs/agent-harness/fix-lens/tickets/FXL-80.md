+++
key = "FXL-80"
title = "The release folder"
rank = 80
blocked_by = ["FXL-79"]
labels = []
+++
Technical design section 76. PRD AC-164, AC-165.

Add `tools/build-release.mjs`. `node tools/build-release.mjs <new folder>` makes the folder that is uploaded
to the web host. It uses Node's standard library only (no dependency, no network, no date, no random value)
and reads nothing but the repository it is in, so two runs give the same bytes. It also exports
`buildRelease(out)` (which returns the number of files written) and `HEADERS` (the list of header names and
values below, in this order). Run as a script it prints `<count> files written to <folder>`.

It refuses, with a non-zero exit and nothing written, when no folder is given or when the folder exists.

The folder holds exactly these files and nothing else (no test, no tool, no `node_modules`, no package file):

| File | What |
|---|---|
| `styles.css` and every file under `src/`, at the same paths | copied byte for byte, `src/dictionary/LICENSE` and `src/dictionary/SOURCE.md` among them |
| `index.html` | the repository's `index.html` with ` integrity="sha384-<base64 of the SHA-384 of the file>"` added as the last attribute of `<link rel="stylesheet" href="styles.css">` and of `<script type="module" src="src/main.js">`, and not one other byte changed. If the page does not have exactly those two tags, the script throws |
| `404.html` | a fixed small page whose body says `Not found.`, with no script, style, link or image |
| `_headers` | the first line is `/*`; then one line per header, two spaces, `Name: value`; the file ends with a newline |
| `SHA256SUMS` | one line per other file, `<64 hex digits of its SHA-256><two spaces><path>`, sorted by path as JavaScript sorts strings, ending with a newline. It does not list itself |

The headers, each once, in this order:

| Name | Value |
|---|---|
| `Content-Security-Policy` | `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `no-referrer` |
| `Permissions-Policy` | `accelerometer=(), autoplay=(), camera=(), clipboard-read=(), clipboard-write=(), display-capture=(), encrypted-media=(), fullscreen=(), geolocation=(), gyroscope=(), hid=(), idle-detection=(), interest-cohort=(), magnetometer=(), microphone=(), midi=(), payment=(), picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), serial=(), usb=(), xr-spatial-tracking=()` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Cross-Origin-Embedder-Policy` | `require-corp` |
| `Cross-Origin-Resource-Policy` | `same-origin` |

The page itself does not change: `index.html` in the repository gets no `integrity` attribute.

Acceptance criteria
- AC1: The folder holds exactly the files of the table; `styles.css` and the files under `src/` equal the
  repository's byte for byte.
- AC2: `index.html` in the folder, with the two ` integrity="..."` attributes removed, equals the
  repository's `index.html`, and each value is the SHA-384 of the file its tag names.
- AC3: `SHA256SUMS` names every other file of the folder once, sorted, with its SHA-256.
- AC4: `_headers` has the form and the nine headers above.
- AC5: A second run into another folder gives the same files with the same bytes.
- AC6: An existing folder is refused with a non-zero exit and is left as it was; so is a run with no folder.
- AC7: Every existing test passes unchanged.

Files expected to change: new `tools/build-release.mjs`, and tests.
