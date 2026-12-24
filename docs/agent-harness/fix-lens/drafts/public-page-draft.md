# FIX Lens on the internet: plan (drafted 2026-12-05, decisions 2026-12-06)

Asked for by Ubay Gonzalez on 2026-12-05: "serve the page publicly, offer english and spanish options, but
with the focus of SAFETY ... the page can only go online after a THOROUGH security assessment from all models
and labs we have available, independently, from every angle". Ubay answered the five decisions on 2026-12-06
(see the end of this file). Nothing goes online until the gate of section 4 is passed and Ubay approves the
release in writing.

## 1. What is put online

The static page as it is: HTML, JS, CSS, the FIX dictionary and the vendored files. There is no server code,
no account, no form that sends anything, no analytics, no cookies, no storage. Logs never leave the browser
(AC-098). That design is the main safety measure: there is no backend to break into and no data to steal.
What can still go wrong is listed in section 3.

## 2. Hosting (decision 1)

| Option | Headers we control | Who can change the site | Recommendation |
|---|---|---|---|
| Cloudflare Pages, direct upload of a built folder | Yes (`_headers`) | The Cloudflare account only | **Recommended** |
| GitHub Pages | No custom headers (CSP only by `<meta>`, no `frame-ancestors`, no HSTS control) | Anyone with push to the branch | No |
| The home VM behind a tunnel | Yes | Opens a path to the VM | No: puts the home machine on the internet |

- A new Cloudflare account used for this site only, with a hardware key or authenticator 2FA, owned by Ubay.
  No deploy token is stored in the harness or any CI. Ubay uploads the release folder himself, with a
  command I give him, after the gate.
- The address (decision 2): the free `<project>.pages.dev` name that Cloudflare gives the Pages project. With no
  domain of our own there is no registrar account, DNS zone or certificate to take over, which removes most of
  threat 3; Cloudflare runs the DNS and certificates, and `.dev` is HSTS-preloaded, so the page is HTTPS only
  from the first visit. A custom domain can come later (then DNSSEC on, registrar lock on, a CAA record).
- Response headers: `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self';
  img-src 'self'; connect-src 'none'; worker-src 'self'; object-src 'none'; base-uri 'none';
  form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests`, plus HSTS (preload after a month),
  `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` denying every
  feature, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`.
- Release files carry Subresource Integrity hashes; the release is built from a tagged commit and its hash
  list is published next to it, so anyone can check that the site serves what was reviewed.

## 3. Threats the assessment covers (every angle)

1. **Hostile log content:** script or markup in any field, file name, JSON or capture (XSS, TR-006); huge or
   crafted inputs that freeze or crash the tab (denial of service in the parser, gzip bombs, regex backtracking).
2. **Supply chain:** the vendored libraries and the build tools; a changed file between review and upload.
3. **Hosting and domain:** account takeover, DNS hijack, a certificate issued to someone else, subdomain
   takeover, defacement.
4. **Browser hardening:** headers, CSP with no `unsafe-*`, framing (clickjacking), mixed content, referrer leaks.
5. **Privacy:** no request after load, no storage, no third-party fonts, nothing in the URL.
6. **The Spanish version:** the same checks on every language, and no translation string treated as markup.
7. **The repository and harness:** who can change what reaches the release.

## 4. The security gate

All run independently: no reviewer sees another's findings until all have reported.

`spec-security-review` (Trackmind, community plugin, v0.1.0, installed 2026-12-05) was read in full before
use: Markdown instructions only, with no hooks, scripts or network calls, and read-only unless asked to fix.
It is written for backends, so it has no checks for headers, CSP, parser denial of service or hosting; the
other rows of this table cover those.

| Reviewer | How it runs | Angle |
|---|---|---|
| Claude (Opus) | this cloud session, read-only on the release commit, following the `spec-security-review` skill (frontend XSS and supply-chain tracks, its finding format and validation summary) | whole scope, threat model first |
| Claude (Sonnet) | `claude -p` on the VM, read-only job | hostile inputs and the renderer |
| OpenAI (gpt-6-sol, Codex) | VM read-only job | whole scope, blind to the others |
| Qwen 3.7 plus | VM read-only job | supply chain, build and headers |
| DeepSeek | VM read-only job | parsers: DoS, gzip, regex, memory |
| Tools | VM or this session, no network target except the staging URL | Semgrep, osv-scanner and `npm audit`, ZAP baseline and active scan against staging, testssl.sh, header and CSP check, a browser fuzz run of 10,000 hostile logs in both languages watching for script execution, requests and crashes |

- **Staging first:** the release goes to a staging address protected by Cloudflare Access (Ubay's login
  only) for the active scans. Production is a second, separate upload of the same bytes.
- **Pass condition:** every finding is triaged with evidence. No critical, high or medium finding is open.
  Each low finding is fixed or accepted in writing by Ubay. Two reviewers from different labs each re-check
  every fix.
- **Report:** one assessment report with every finding, its source, verdict and fix; sent to Ubay before he
  decides.
- **After launch:** every later release passes the same gate before upload; the dependency scan runs weekly.

## 5. English and Spanish (decision 3)

- A switch `English | Español` at the top of the page. The first visit follows the browser's language. The
  choice is kept in the URL (`#lang=es`), not in storage, so the page still stores nothing.
- Every text of the page is translated: labels, buttons, notices, errors, findings, the summary and story
  sentences. FIX tag names, message type names and enum names from the specification stay in English, as the
  specification names them, with the Spanish meaning beside the value where today the meaning is shown.
- Text lives in two catalogues (`src/i18n/en.js`, `src/i18n/es.js`). A test fails when a key is missing from
  either one, or when the page has text outside the catalogues. Translations are inserted as text nodes only.
- The Spanish text is written by me (decision 4: Ubay leaves its review to me). A model from another lab checks
  it independently against the English catalogue for meaning, register and missing text, and every difference
  is settled before release.
- The existing hidden tests keep running in English; new tests check that every screen has the same structure
  in Spanish and that no English text is left on it.

## 6. Where it goes in the plan (decision 5)

Recommended: after step 3 (search, in the queue now) and before step 4. The order: (a) the language catalogues
and Spanish, as tickets FXL-76 onwards (FXL-75 is a step 3 test clean-up); (b) the release build with SRI and `_headers`; (c) the gate; (d) Ubay
uploads. Estimate: 4 to 6 tickets, then the gate.

## Decisions (Ubay, 2026-12-06)

1. Hosting: Cloudflare Pages, account owned by Ubay, uploads done by Ubay. **Agreed.**
2. Address: Ubay asked for a suggestion. **Suggested: the free `*.pages.dev` name** (section 2), with a custom
   domain only if wanted later.
3. Language switch as in section 5, the choice kept in the URL, FIX names in English. **Agreed.**
4. Spanish text: **left to me**, with an independent check by a model from another lab (section 5).
5. Order: after step 3, before step 4. **Agreed.**
