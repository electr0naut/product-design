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

## The OpenAI review (received 2026-12-08)

22 points in three parts (`reviews/openai.md`), each tried on the reviewed tree and on the first reference
build (`reviews/openai-verified.md`). One refuted (O1.5). What it adds to the table above:

| # | Finding | Severity | Reproduced |
|---|---|---|---|
| G6 (raised) | Resend matching with requests of differing ranges: 10,000 pasted messages hold the page 6.3 s; a 3.5 MB file of 40,000 crashes the tab after 157 s (O3.2) | **medium** (was low) | yes |
| G15 | The sources of average-price findings grow with every fill: a 5.8 MB file of 40,000 fills with a wrong AvgPx crashes the tab in 18 s; with a right AvgPx the time is quadratic (O3.1) | medium | yes |
| G16 | Session notes and pair rules are drawn for every session: 500,000 notes and 250,000 rules from a 35.8 MB file, about 30 s per draw (O1.3) | medium | yes |
| G2 (widened) | The limit per card does not bound a page: 200 messages of 2,000 fields draw 400,000 rows; the delimited reader reaches the same drawing (O1.3, O2.3) | medium | yes |
| G17 | All candidates of a line are made before their number is checked: a 500 MiB line of smallest messages (1.27 MB gzip) crashes the tab after 44 s (O1.2) | medium; low once lines over 256 MiB are refused | yes |
| G18 | Close file leaves the worker alive with the analysis of the closed file (O1.4) | low | yes |
| G19 | An over-limit paste is copied and split before it is refused (O2.1) | low | yes |
| G20 | With several gzip files, 4 MiB of each is kept before the scan: 1,000 files 4.4 GB (O2.2) | low | yes |
| G21 | The builder publishes any file under `src` (O3.4) | low | yes |
| G22 | Six wrong answers of the analysis: a quoted line end cuts a delimited record (O2.4); a second file of the same name, size and time is left out silently (O2.5); a GapFill starting before the request gets no credit (O3.5); a message that is not an order message joins two orders (O3.6); the trade summary applies a cancellation to a later fill (O3.7); a repeated ExecID gives the order its shown state (O3.8) | low | yes |
| G23 | Opening a file and changing the language fetch the worker's modules after the page has loaded; no data in them (O1.6) | note | yes |
| G24 | Both directions counted as one where both CompIDs are equal (O3.9) | note | yes |
| G25 | The entry files' integrity values do not cover the other modules; no referrer meta (O1.7, O3.3, O1.8) | note | read and tried |

## The fix round (second version, 2026-12-08)

PRD v3.2 (US-032, AC-171 to AC-205), technical design sections 80 to 87, tickets FXL-81 to FXL-86. A
reference build of the six tickets (not shown to the implementers) closes, in headless Chromium on its
release: G1 to G5, G7 to G9, G13, G15 to G18, G20, G21, G24, and of G22 all but O3.7. The three crash files
no longer crash (cards after 2.6 s and 1.6 s; the 500 MiB line refused after 2.1 s). Limits: 2,000 fields
and 2,000 findings per card, 10,000 field rows and 10,000 findings per page of cards, 1,000 characters per
text, 500 entries per filter list, the first 20 of a duplicate list, a line of at most 256 MiB.

Left open by the round, for the owner to accept or to have fixed:
- **O3.7** (trade summary and order book disagree on a cancellation that comes before its fill): not done;
  reading in log order contradicts AC-042 and AC-043 and breaks 14 existing tests. Needs its own decision.
- **G19**: an over-limit paste is no longer copied and is split only up to the limit, but there is no
  refusal on bytes alone (it needs a new text). The browser's own text box (G11) remains the larger cost.
- **G6**: many requests each with thousands of separate answered runs still grow as requests times runs.
- **G23**: no request on opening a file or changing the language; still 30 (the worker's modules, no data)
  after Close, Cancel, a second file during a read, a language change during a read. The page now starts
  its worker when it loads (61 requests at load, was 31).
- Known and unchanged: G11, G12, G14; one pasted message of 600,000 fields takes about 3 s; invisible
  characters outside the list are shown as they are; gzip members tried in Chromium only.

The hidden tests that change with each ticket wait in `staged-tests/` and are put in place when that ticket
is loaded, so the tickets are loaded one at a time. Edits to existing hidden tests: `hidden-test-edits.md`
(29 lines in 11 files). Edits the tickets permit to existing repository tests: `permitted-test-edits.md`
(40 lines in 13 files); permitted by Ubay Gonzalez on 2026-12-08. One more line, `test/filework.test.js:1008` in FXL-84,
was found by the implementer and permitted by him on 2026-12-09 (41 lines).

Open before the gate can pass: the reviews of Qwen and DeepSeek; the check of the one new Spanish text
(`main.repeatsLeftOut`) by another laboratory; the six
tickets landed; the whole run of hostile logs and two re-checks of each fix on the new release; the scans
against staging.

## The owner's answers of 2026-12-09

- The four findings left open by the fix round (O3.7, G19, the rest of G6, the rest of G23) are to be fixed
  before the release, not accepted. They need tickets after FXL-86; O3.7 reopens AC-042, AC-043 and design
  section 13, so its design change goes to him first.
- Staging goes behind Cloudflare Access: he will enter a payment method for the free Zero Trust plan.
- **G6, measured again on the reference build of FXL-86 (2026-12-09), is medium, not low.** N / 2
  ResendRequests for 1 to N + 10, then N / 2 PossDup Heartbeats of the other side numbered 2, 4, 6, ...
  (every answer a run of its own), in Node: N = 4,000 takes 2.1 s and 0.7 GB; N = 10,000 (868 KB, inside
  the paste limit) takes 34 s and 4.0 GB; N = 20,000 (1.7 MB) ends out of memory with a 4 GB heap. Every
  request lists every run, so the answer itself grows as requests times runs. It blocks the gate until fixed.

## The six tickets landed (2026-12-10)

FXL-81 to FXL-86 are on the trusted main (`2244938254`). The runner's hidden suite gives 1,184 of 1,184; the
reviewer's own run of the repository's tests and the whole hidden suite on the landed code gives 2,294 of
2,299, the 5 failures being the dictionary tests that fail in the reviewer's container only. Each ticket's
changed lines in existing tests are lines the owner permitted.

For the report:
- Mutation: FXL-82 18 survivors of 141; FXL-83 18 survivors and 4 timeouts; FXL-84 not measured (the tool
  hit its 900 s cap before it wrote a report); FXL-85 8 survivors of 76; FXL-86 14 survivors and 10 timeouts
  of 146.
- FXL-84's review card stopped once (its first attempt did not finish; cause not seen from here) and was
  unblocked once by D-20261209-3. Its implementer card was unblocked once by D-20261209-2 after the owner
  permitted one more test line.
- Review notes not acted on: FXL-84 F1 (the four-byte window of a gzip member's size; read by the reviewer
  of this gate and found correct: the window rolls over pieces shorter than four bytes); FXL-85 F1 (the
  builder's two refusal texts differ from the examples of design section 84; it refuses all the same);
  FXL-86 F1 (equal CompIDs are told apart by the whole sender end for the direction only, not in
  `sequenceBreaks`; the same holds for the reference build; to be looked at with the re-checks).
- Under Node 22.23.5 the landed gzip reader leaves unhandled rejections (`AbortError`, raised inside Node's
  own `DecompressionStream` when a member is stopped): 29 in a whole run, none in the reference build. Every
  test passes and a browser has no such path, but `vitest run` ends with an error status in the reviewer's
  container. Not confirmed on the runner's machine, whose gates passed.
- Still open before the gate can pass: G6 (medium), O3.7, G19, G23; the reviews of Qwen and DeepSeek; the
  Spanish check; the hostile logs and the two re-checks of each fix on the new release; staging and its scans.

## The owner's answers of 2026-12-10

- O3.7: the order list follows the trade summary; a fill whose cancellation stands earlier in the log is
  dropped there too. AC-042 and AC-043 stay as approved ("agreed on the first two").
- G23: the page asks the worker to drop the file and ends it only if it has not answered within 1 second.

- The Qwen and DeepSeek reviews are in (`reviews/qwen.md`, `reviews/deepseek.md`): all five model reviews
  are done. They add Q4 and Q6 (low), D1 and D2 (medium), D3 and DQ2 (low) to what is fixed before release.
- The owner agreed on 2026-12-10 ("yes", to the question naming them, with 10,000,000 as the recommended
  file limit) to six new limits: 100,000 fields in one message (above it the message is shown as malformed
  and the rest is read); 10,000,000 fields in a file and 500,000 in a pasted text (refused, the limit
  named); 1,000,000 cells in a delimited text; 10,000 gzip members in a file; 64 characters in a value
  read as a number (longer is not a number).

## The second fix round drafted (2026-12-10)

Six tickets, FXL-87 to FXL-92, are drafted with a reference change for each. None is filed, approved or
loaded. The drafts: `drafts/fix-round-2-draft.md` (PRD v3.3 and design sections 88 to 90),
`drafts/fix-round-2/` (the tickets), `validation/public-release/permitted-test-edits-2.md` (76 lines of
existing tests), `requests/spanish-new-texts-3.md` (eleven Spanish texts for the outside check).

- What was run by the reviewer on the six reference changes in a row (on the landed code of FXL-86):
  the whole suite of the repository on the last one, 1,330 of 1,331 tests, the one failure a test of the
  FXL-87 reference that FXL-92 made untrue (it expected the old splitting function to be called for an
  accepted paste). That expectation was taken out of the FXL-87 draft and its reference test; the
  changed files then pass (88 of 88). The catalogue check and the source audit pass. The whole suite was
  not run again after that two-line removal. The first four changes, before the last two were put on
  top: 1,249 of 1,254, the five failures being the dictionary tests that need the vendor files.
- The earlier measurements quoted in the tickets (requests at the server, times of Cancel, the resend
  log, the limits) were made by the drafting runs and are not repeated here.
- Q4, new evidence: the three vendor files were taken from github.com/FIXTradingCommunity/orchestrations
  at commit `ed111f1bd84bb4e7209e52f939aefe83b86cbc7f` (the commit `src/dictionary/SOURCE.md` names) and
  the dictionary was rebuilt from them with the landed builder: `fix42.js`, `fix44.js`, `LICENSE` and
  `SOURCE.md` come out byte for byte as committed. Their SHA-256 are in the FXL-91 draft. Whether the
  vendor files in the product repository are the same bytes is what FXL-91's check will show when it is
  built there.
- Q6, decided by the reviewer: `upgrade-insecure-requests` is left out of the page's own policy. Tried in
  headless Chromium on a release folder served without headers: with the directive in the `<meta>` the
  page starts on `http://127.0.0.1` and does not start on a plain-HTTP host name (it asks for its own
  files over HTTPS); without it the page starts on both, reads a paste and a file, and an inline script,
  a frame of the own origin, an image of another origin and a `fetch` are blocked. PRD line 39 allows
  plain HTTP. The response header keeps the directive.
- The audit keeps its policy text written out and a test compares it with the builder's; the first draft
  had the audit import it from the builder.

## The outside check of the eleven Spanish texts (2026-12-10)

Run by the owner on the VM with the Qwen profile (`requests/spanish-new-texts-3.md`): "Checked 11 entries,
1 with problems." The ten new texts of FXL-87 to FXL-92 have no remark. The one remark is on
`main.repeatsLeftOut` (landed with the first fix round): "el mismo archivo" is singular while `{names}` can
be several; proposed `No se han leído por haberse elegido más de una vez: {names}`. Not taken: the
Spanish follows the English ("the same file was chosen more than once: {names}"), which has the same
shape, and it is not a mistake of grammar or meaning. Changing it would move the catalogue pins once more
for a preference. The owner can overrule this.

## The second fix round approved and filed (2026-12-11)

Ubay Gonzalez approved the PRD v3.3 additions and design sections 88 to 90 ("Yes, approve") and permitted
the 76 existing test lines ("Yes, permit"), in answer to the two questions of that day. The additions are
in `prd.md` and `technical-design.md`; the six tickets are in `tickets/` (FXL-87 to FXL-92). None is
loaded yet: loading waits for the weekly Claude allowance, at 91% until 2026-12-11 19:00 CET, so that a
review is not cut off. The hidden files of each ticket are put into `acceptance/` when it is loaded.

## The second fix round landed (2026-12-12)

FXL-87 to FXL-92 landed one at a time, each with the whole hidden suite passing (1,400 of 1,400 after
FXL-92) and no fix pass. Each ticket's changed lines in existing tests are lines the owner permitted,
including the lines added on 2026-12-11 and 2026-12-12. The reviewer's run of the repository's tests on
the landed code after FXL-92 gives 1,205 of 1,205. The release rebuilt from it has 39 files, its
`SHA256SUMS` checks, and a second build is byte-identical.

For the report:
- Mutation: FXL-87 1 survivor (`limits.js` refusal's empty `candidates`, unused by callers); FXL-88 50 of
  167, almost all repeated `checkActive()` calls on the gzip path; FXL-91 1 survivor (the meta-count check
  of `build-release.mjs:95`). FXL-92 hit the runner's 900 s cap; the reviewer ran it uncapped on its changed
  lines: 385 mutants, 322 killed, 60 survived, 2 not covered, score 83.85%. The three gzip test files were
  left out of that run (Node's own unhandled rejections stop the tool's first pass), so the `filework.js:422`
  survivor is not meaningful.
- Of the 62 FXL-92 survivors, 46 change no result: early exits and caps that only save work
  (`framing.js` 122, 127, 142, 150, 168 and the size test of 125; `pieces.js` 93-95; `delimited.js`
  111, 123, 178, 241, 242), guards no caller reaches (`framing.js` 65, 70; `decimal.js` 5; `present.js`
  155, 176; `delimited.js` 173, 175, 239), and one equivalent value (`delimited.js:104`, where `+1` and
  `-1` give the same empty slice).
- 16 are real gaps in the tests, not in the code: (a) `framing.js:125`, a log over 64 KiB with `8=FIX`
  but no `10=` would be read as empty if the marker test were inverted, and no test has such a log (2);
  (b) `framing.js:154`, no test checks that a field without `=` or with a non-number tag is left out of a
  message's decoded fields (3); (c) `framing.js:236`, no test has a BodyLength such as `12x` (2);
  (d) `framing.js:32`, no test has a field beginning `10=` and longer than six characters under a written
  separator (1); (e) `groups.js:95`, no test has an empty group count (2); (f) `delimited.js:245`, the
  too-many-cells test does not check `reading.ok` (1); (g) `delimited.js:212`, blank continuation lines
  in the cell count (3); (h) the default `countPastMessages` with more than 10,001 headerless lines (2).
  None changes what the release does today; (a) and (b) are worth tests before later changes to framing.
- FXL-92's planner card fell back from the planned model to qwen3.7-plus; the write-up step took 42 to
  49 minutes and 83 to 107 calls per ticket; FXL-89 was blocked about 4 hours on tests that pinned the
  catalogue's size and hashes, after which the reviewer added a check of each landed ticket's new tests
  against the next tickets' reference builds.
- Hostile logs, second run (same 20,000 inputs, release after FXL-92): nothing ran, was injected, stored
  or sent off the page's origin in either language. Slow case-runs fell from 97 to 20, all in the browser's
  own paste box or in reading a 1 GiB file with progress shown; the long-value, missing-glyph and
  many-fields freezes are gone (the worst, 19.7 s, now 151 ms). Details in `reviews/hostile-logs-local.md`
  section 9.
