+++
key = "FXL-91"
title = "The page's own policy as strict as the header's; vendor files checked by their hashes"
rank = 91
blocked_by = ["FXL-90"]
labels = []
+++
PRD v3.3, AC-210 and AC-211. Technical design section 88.5. Approved by the owner on 2026-12-11.

Findings Q6 and Q4 of `validation/public-release/reviews/qwen.md`. Technical design section 84 (the
page's own policy), section 76 (the response headers), section 5 (the dictionary). PRD AC-020, AC-187,
AC-023 and TR-001, of which AC-020 and AC-187 are changed by this ticket (listed at the end). No
catalogue file changes.

**1. The policy the page carries itself is weaker than the one of the response header**
(`index.html`, `tools/build-release.mjs`, `tools/audit-source.mjs`). The release is served with the
header policy of `_headers`:

```
default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests
```

but the `<meta>` of `index.html` says
`default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`, and
`cspValue` of the audit pins that weaker text. Where the folder is served without `_headers` (a mirror,
a copy on a local server) only the weaker one applies: measured in headless Chromium on such a copy, a
frame of the page's own origin loads, and fonts, media and manifests of the own origin would be allowed.

From this ticket on the `<meta>` policy is the header policy without four directives: the three a
browser ignores in a `<meta>` (Content Security Policy Level 3, "The meta element": `frame-ancestors`,
`report-uri`, `sandbox`), and `upgrade-insecure-requests`. Of those four the header policy has
`frame-ancestors` and `upgrade-insecure-requests`, so the policy of the page is exactly:

```
default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'
```

Framing can still only be stopped by the header (`frame-ancestors` and `X-Frame-Options`); the `<meta>`
cannot do it, as section 76 already says. `upgrade-insecure-requests` is left out on purpose: in a
`<meta>` it makes the browser ask for the stylesheet and the script over `https` also when the page
itself came over plain `http`. Measured with it in the `<meta>`: on `http://127.0.0.1` the page works
(browsers leave that address alone), on any other host served over plain `http` the page does not start
and shows the text of AC-024, where it started before. The PRD says the page is "served over HTTP or
HTTPS" (line 39), and every source the policy allows is the page's own origin, so over `https` the
directive adds nothing to the `<meta>`. The header keeps it.

So that the two cannot drift apart:

- `tools/build-release.mjs` exports `META_POLICY`, made from the `Content-Security-Policy` entry of its
  `HEADERS`: the directives in their order, without those whose name is `frame-ancestors`, `report-uri`,
  `sandbox` or `upgrade-insecure-requests`, joined with `; `. The builder does not write it out a
  second time.
- The builder refuses to build unless `index.html` holds
  `<meta http-equiv="Content-Security-Policy" content="<META_POLICY>">` exactly once, with the error
  `Expected exactly one <that tag> in index.html`. (It already refuses a page without its one script
  tag in the same way.) The builder still imports nothing from `tools/` or `src/`: tests copy it alone.
- `tools/audit-source.mjs` keeps `cspValue` written out, as today, with the new text, and a test
  compares it with `META_POLICY`. Nothing else in the audit changes; it fails, as today, on a page
  whose one policy is not `cspValue`, so the page of before this ticket fails it.

Checked with the reference in headless Chromium, on a release folder served by a plain static server
that sends no policy header, on `http://127.0.0.1` and on a host name over plain `http`: the page
starts, its one module worker starts, a pasted log and a file are shown, and no policy violation is
reported. An inline script, an image of another origin, a `fetch` of the own origin and a frame of the
own origin are each blocked and reported.

**2. The dictionary is built from vendor files nobody checks** (`tools/build-dictionary.mjs`,
`vendor/orchestra/SOURCE.md`, `src/dictionary/SOURCE.md`). `vendor/orchestra/SOURCE.md` names the commit
the files were taken from, and the build copies that commit into `src/dictionary/SOURCE.md`, but
nothing ties the bytes of `OrchestraFIX42.xml`, `OrchestraFIX44.xml` and `LICENSE` to it. A vendor file
that was changed and rebuilt shows only as a changed dictionary.

From this ticket on `vendor/orchestra/SOURCE.md` holds, besides the `Commit:` line, one line for each
of the three files:

```
SHA-256 OrchestraFIX42.xml: <64 lowercase hexadecimal digits>
SHA-256 OrchestraFIX44.xml: <64 lowercase hexadecimal digits>
SHA-256 LICENSE: <64 lowercase hexadecimal digits>
```

A record is a whole line: optionally `- ` or `* ` first, then `SHA-256 `, the file name, `: `, exactly 64
digits `0-9a-f`, and nothing after them but spaces, tabs or a carriage return. Anything else on the
line (65 digits, capitals, text after the hash) is no record. When a file has several records the
first one counts.

`tools/build-dictionary.mjs`, before it parses anything and before it writes anything, does this for
the three files in the order above: find the record, read the file once, take the SHA-256 of its bytes.
It stops with an `Error` whose message is

- `vendor/orchestra/SOURCE.md records no SHA-256 for <name>` when there is no record;
- `vendor/orchestra/<name> is not the file recorded in vendor/orchestra/SOURCE.md: its SHA-256 is
  <actual>, recorded is <recorded>` when they differ.

The dictionary is then parsed from the bytes that were checked, and the `LICENSE` written to
`src/dictionary/` is those bytes too; the files are not read from disk a second time. The built
`src/dictionary/SOURCE.md` carries the hashes, after the two lines it has today:

```
- Commit: <commit>
- Source: vendor/orchestra/SOURCE.md
- SHA-256 OrchestraFIX42.xml: <hash>
- SHA-256 OrchestraFIX44.xml: <hash>
- SHA-256 LICENSE: <hash>
```

The three lines to add at the end of `vendor/orchestra/SOURCE.md` are these. The reviewer took the
three files from github.com/FIXTradingCommunity/orchestrations at the commit `SOURCE.md` names
(`ed111f1bd84bb4e7209e52f939aefe83b86cbc7f`; the two XML files from the folder `FIX Standard`, `LICENSE`
from the root) on 2026-12-10, and the dictionary built from them is byte for byte the committed one:

```
- SHA-256 OrchestraFIX42.xml: a64db207c0510eb98b7e4950a055abeb9acb372ce0e847695428bfee2e499091
- SHA-256 OrchestraFIX44.xml: a36262895e90bbcad2948e0c98072173a571a253ba63107a89617441c67a9f86
- SHA-256 LICENSE: b40930bbcf80744c86c46a12bc9da056641d722716c378f5659b9e555ef833e1
```

After the lines are in, `node tools/build-dictionary.mjs` is run once and the changed
`src/dictionary/SOURCE.md` is committed with them; `fix42.js`, `fix44.js` and `LICENSE` must come out
byte for byte as they are committed. If the build stops because a vendor file of the repository has
another hash, that file is not the one of the commit: stop and say so in the hand-over. Do not change
the three lines, the vendor files or the committed dictionary to make it pass.

Acceptance criteria
- AC1: `index.html` has, as the first element of `<head>` and only once, the `<meta>` with exactly the
  policy written above; `test/page.test.js` and the audit agree.
- AC2: `META_POLICY` of `tools/build-release.mjs` equals that text; every directive of the header
  policy except `frame-ancestors` and `upgrade-insecure-requests` is in it, in the same order and with
  the same sources; it has no `frame-ancestors`, `report-uri`, `sandbox` or
  `upgrade-insecure-requests`. `cspValue` of `tools/audit-source.mjs` is the same string. The builder's
  source holds `default-src 'none'` once.
- AC3: `auditPage` is false for a page with the policy of before this ticket
  (`default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`),
  false for the first policy of the project (`default-src 'self'; connect-src 'none'; form-action
  'none'`), false for the whole header policy put into the `<meta>`, and true for the page of the
  repository.
- AC4: The builder, run on a copy of the tree, writes an `index.html` with the policy and a `_headers`
  with the header policy as today. Run as a command it ends with status 1, the one line `Expected
  exactly one <meta http-equiv="Content-Security-Policy" content="<the policy>"> in index.html` on the
  error output and no output folder, when the page has the old policy, one source more (`img-src 'self'
  data:`), a directive less, no policy, or the policy twice.
- AC5: With fixture vendor files and their three records, the build writes the dictionary, and
  `src/dictionary/SOURCE.md` of the output ends with the commit line, the source line and the three
  hash lines in the order above. Records written as list items, or with a carriage return at the line
  end, are read.
- AC6: For each of the three files: with one byte of the file changed the build stops with the second
  message, naming the file and both hashes, and writes nothing (no `fix42.js`, no `SOURCE.md`); with
  its record removed it stops with the first message. A record with 63 or 65 digits, with a capital
  letter, with text after the hash, with text before `SHA-256`, or for a name that differs only where the dot is (`OrchestraFIX42xxml`), is no
  record. A changed file builds again once its new hash is recorded.
- AC7: The check comes before the parsing: a vendor XML that is not XML at all, with a wrong record,
  stops with the hash message, not with a parse error.
- AC8: In the repository itself, `vendor/orchestra/SOURCE.md` ends with the three lines given above,
  `src/dictionary/SOURCE.md` ends with the same three lines, and `test/dictionary.test.js` passes
  unchanged (the rebuilt dictionary is the committed one).
- AC9: Every existing test passes; the only changes to existing tests are the four lines named below.

**What this changed in the documents** (written into PRD v3.3 and design section 88 on 2026-12-11; not work of the implementer).

- PRD AC-020 (line 137: "Its Content-Security-Policy is `default-src 'self'; connect-src 'none';
  form-action 'none'`") and AC-187 (lines 772 to 773: "The policy the page carries itself names
  `object-src 'none'` and `base-uri 'none'`, as the response header does."): the policy is the one of
  this ticket.
- Technical design section 8.1 (lines 278 to 279: "`<meta http-equiv="Content-Security-Policy"
  content="default-src 'self'; connect-src 'none'; form-action 'none'">` (AC-020)"), line 1788 ("The
  Content Security Policy stays `default-src 'self'`, which already allows a worker of the page's own
  origin": the worker is now allowed by `worker-src 'self'`), section 84 (lines 2476 to 2479: "The
  `<meta>` policy of `index.html` becomes `default-src 'self'; connect-src 'none'; object-src 'none';
  base-uri 'none'; form-action 'none'`. ... `cspValue` of `tools/audit-source.mjs` is the same text.").
- Technical design section 76 (line 2179: "The page keeps its own `<meta>` policy (section 8); a
  browser applies both, so the header can only tighten it."): still true, but the header now adds only
  `frame-ancestors` and `upgrade-insecure-requests`. Line 2180 ("`frame-ancestors` has no effect in a
  `<meta>`") is the reason for the first; PRD line 39 ("served over HTTP or HTTPS") for the second.
- Technical design section 5 (lines 195 to 196: "**vendored** into `vendor/orchestra/` at one pinned
  commit, recorded in `SOURCE.md` and as a constant in the build script"): the build script holds no
  such constant, today or after this ticket; it reads the commit, and now the hashes, from `SOURCE.md`.
  Line 198 ("with a `SOURCE.md` naming the pinned commit"): and the three hashes.

**Existing tests.** Four tests of the repository hold the text of the page's policy. This ticket
changes exactly these four lines, and no other line of an existing test. The owner permitted these lines on 2026-12-11.

`test/page.test.js`, line 14 (the policy of the page):

```
-  expect(csp[0].getAttribute('content')).toBe("default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
+  expect(csp[0].getAttribute('content')).toBe("default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
```

`test/fxl85-policy.test.js`, line 8 (the same text, as the constant of the test):

```
-const policy = "default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
+const policy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
```

`test/fxl85-release.test.js`, line 16 (the policy the built page must carry):

```
-const policy = "default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
+const policy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
```

`test/static-checks.test.js`, line 273 (the fourth line of `index.html`):

```
-  expect(html.split('\n')[3]).toBe(`  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">`);
+  expect(html.split('\n')[3]).toBe(`  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">`);
```

**Added on 2026-12-12.** New tests do not repeat the number of catalogue entries or the catalogue
hashes; existing tests already hold them. The owner approved this sentence on 2026-12-12.

Files expected to change: `index.html`, `tools/build-release.mjs`, `tools/audit-source.mjs`,
`tools/build-dictionary.mjs`, `vendor/orchestra/SOURCE.md` (the three lines),
`src/dictionary/SOURCE.md` (rebuilt); the four existing test files named above (one line each); new
tests.
