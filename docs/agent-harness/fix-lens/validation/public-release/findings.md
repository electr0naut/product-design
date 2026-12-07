# FIX Lens public release: findings of the security gate (in progress)

Release under review: the landed tree at FXL-80 (trusted main `df6139ad5f`), release folder of 39 files,
`SHA256SUMS` beside this file. Reports: `reviews/`. State on 2026-12-07 17:40 UTC: Claude Opus, Claude Sonnet,
the local run of 20,000 hostile logs, Semgrep and the dependency scan are in. OpenAI, Qwen and DeepSeek are
not in yet. The scans against staging (ZAP, testssl.sh, headers, hostile logs) have not run.

**No reviewer and no case of the run found a way to run script, add an element, send a request, store
anything or leak the log,** in either language, with or without the response headers.

"Reproduced" is by the reviewing session, on the release served with its headers, unless it says otherwise.

| # | Finding | Severity | Sources | Reproduced | Proposed fix |
|---|---|---|---|---|---|
| G1 | Bidi overrides and control characters in a file name or a value are shown raw: `ok<U+202E>gnp.log` reads as ending `.png`; the page's own counts on that line are reversed; ids and the sender arrow read differently from their value | medium | Sonnet F1 | yes: U+202E is in the timeline text as given | every string from the input passes one function before display that shows these characters as visible codes; `unicode-bidi: isolate` as a second layer |
| G2 | A card draws every field of its message: 200,000 fields (800 KB) block the page 2.9 s; 600,000 (2.4 MB) about 10 s and then out of memory | medium | Sonnet F2, Opus F3, run D | yes: 2,932 ms, 200,013 rows | draw the first N fields and say how many are not shown |
| G3 | Each filter list has one entry per distinct value with no cap, redrawn on every draw: 200,000 messages with distinct values (20 MB) give 1,000,008 entries and about 30 s per click | medium | Opus F1 | partly: 40,000 messages give 200,008 entries and 6.3 s to the first result; the cost per click was not measured again | cap the entries per list with a note; draw the lists only when they change |
| G4 | Reports sharing one ExecID build a list of the others for each one: quadratic. 60,000 in an 8 MB file crash the tab; 10,000 pasted (1.4 MB) take about 6 s and 925 MB | medium | Opus F2 | yes in Node: analyse 4.3 s, present 2.3 s, 925 MB at 10,000; the crash at 60,000 was not run again | one shared list per key; show the first few and the count |
| G5 | One long unbroken value in a slot that wraps anywhere (sender, target, sequence, time, ids, version, the error line) makes layout slow: 30,000 characters about 6 s, 120,000 more than 20 s. Long runs of characters with no glyph do the same in any slot | medium | run A and C | yes: 30,000 characters in tag 49, layout 6.4 s | show the first N characters of a value and its length |
| G6 | Resend requests stay pending and each PossDup or GapFill message is compared with all of them: quadratic in the worker (about 13 minutes at 500,000 messages by extrapolation). The page answers and Cancel works | low | Opus F4 | yes in Node: 5.9 s at 40,000 | index the pending requests |
| G7 | A gzip expanding to one line of about 1 GiB ends after about 50 s with the engine's `Invalid string length`, in English on the Spanish page too | low | Sonnet F3, Opus N1 | yes, by the fix round: 40.2 s English, 38.7 s Spanish | refuse a line longer than a set length with a text of the catalogue; show unexpected errors with a text of the catalogue |
| G8 | A gzip file of two members (`cat a.gz b.gz`, valid) is refused as damaged | low (not security) | run | yes | read every member |
| G9 | The refusal note of an earlier file stays on the page while a later paste is shown | low | run | yes | clear it |
| G10 | ~~The repository's own tests do not pin the values of the response headers~~ **Refuted.** The repository's test compares all nine values with a written copy and fails when one is changed by hand (tried on `nosniff`). The 42 surviving mutants of FXL-80 come from the mutation tool: it runs a change only against the tests that executed its line, and the table is executed once, when the builder is first loaded | none | reviewing session | refuted with evidence (fix round report) | none |
| G11 | Millions of line breaks pasted freeze the browser's own text box before any FIX Lens code runs (1,600,000 line feeds: 12 s) | note | run B | not yet | none in the page's code is known; to be decided |
| G12 | A file expanding to 256 MiB to 1 GiB reads for 15 to 50 s in the worker, with progress and Cancel | note | run E | no | product decision; nothing proposed |
| G13 | The fallback policy in `index.html` (meta) has no `object-src` and `base-uri`; the header policy has them | note | Sonnet N2 | read | add them to the meta policy |
| G14 | Five moderate advisories in the mutation-testing tool and what it depends on (`@stryker-mutator`, `minimatch`, `qs`, `typed-rest-client`); nothing of it is shipped. Scanned on the reviewing session's copy of the tools, not the VM's | note | `npm audit`, OSV (241 packages) | - | update when a fixed version exists; weekly scan |

Semgrep (`p/javascript`, `p/xss`, `p/security-audit`, `p/owasp-top-ten`, 96 rules, 39 files): 0 findings.

Questions for the owner, from Opus: second factor on the Cloudflare account; no other members or tokens; keep
the Pages project once made (a deleted name can be claimed by someone else); every upload stays reachable at
its own `<hash>.<name>.pages.dev` until that deployment is deleted; Web Analytics off.

Pass condition (plan, section 4): no critical, high or medium finding open; each low fixed or accepted in
writing by the owner; two reviewers from different laboratories re-check every fix. **Not met: G1 to G5 are open.**

## The fix round (2026-12-07)

PRD v3.2 (US-032, AC-171 on), technical design sections 80 to 86, tickets FXL-81 to FXL-85. Limits: 2,000
fields and 2,000 findings shown per card, 1,000 characters shown per text, 500 entries per filter list, the
first 20 of a duplicate list and its count, a line of at most 256 MiB, direction and control characters shown
as codes. A reference build of the five tickets (not shown to the implementers) closes G1 to G9 and G13 in
headless Chromium; its numbers are in the design sections. Known after the fixes: one pasted message of
600,000 fields still takes about 3 s before it is drawn; a page change with 200,000 messages about 4.7 s; a
gzip expanding to one line of up to 256 MiB is still read (about 13 s in the worker, the tab answers);
invisible characters outside the list (U+200B, U+00AD, U+2060) are shown as they are; gzip members were tried
in Chromium only. G6 has no hidden test (none was found that does not measure time); the reviewer measures it
after FXL-83 lands. The hidden tests that change with FXL-84 and FXL-85 wait in `staged-tests/` and are put
in place before each of those tickets is loaded.

Open before the gate can pass: the reviews of OpenAI, Qwen and DeepSeek; the check of the ten new Spanish
texts by another laboratory; the tickets landed; the whole run of hostile logs and two re-checks of each fix
on the new release; the scans against staging.
