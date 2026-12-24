# FIX Lens hidden acceptance suite

Written by the reviewer from the PRD v1.1 and technical design v1.1, with FIX reference values computed
independently (Python, CheckSum and BodyLength over SOH). **Never shown to the implementing agents.** Copied to
host-only state and run with `harness.score` against the trusted `main` after every ticket (see `D10-review.md`).

Files for features not built yet fail at import; that is expected. A test that passed once must never fail later.
Each file carries its own small message builder (`fixmsg`), computed over SOH, independent of the product's
helper.

## Baseline (reviewer, 2026-11-26, against FXL-3 + FXL-1 + FXL-2 rebuilt from their patches)

- `acc-framing`: 4 of 9 pass. The failures are the FXL-1 deviations FXL-1b fixes: no `end`, `offset` instead of
  `position`, a prefix with `=` hiding the message, and a candidate without CheckSum dropped.
- `acc-check`: 4 of 9 pass. The failures: CheckSum over pipe bytes (FXL-2b), UTF-8 BodyLength on a pipe line (the
  same CheckSum cause), and a missing or malformed CheckSum not reaching `checkMessage` (FXL-1b).
- `acc-dictionary`: 1 of 4 pass. The argument order is reversed (FXL-3b). Calling it with the current order
  instead, every expected value is right (`SenderCompID`, `Buy`, `ExecutionReport`, `Trade` in 4.4 only,
  `Logon`), which confirms the suite's values against the real Orchestra data.
- `acc-decode`, `acc-timeline`, `acc-limits`, `acc-analyse`: not built yet.

After FXL-1b, FXL-2b and FXL-3b land, `acc-framing`, `acc-check` and `acc-dictionary` should pass in full.

`acc-page.test.js` (added before FXL-7 landed) checks the page independently: one exact CSP meta first in
<head>, the textarea attributes, no inline script/style/handlers, and no network, storage, logging or unsafe-markup
API in `src/`. It expects to run from the repo root with `index.html` at the root.

## v1.2 (reviewer, 2026-11-27, for tickets FXL-9 to FXL-16)

Written from PRD v1.2 and technical design v1.2. The fixed messages and the trading-summary figures were computed
in Python, independently of the product code.

| File | Ticket | Tests |
|---|---|---|
| `acc-delimiters.test.js` | FXL-9 | 14 |
| `acc-framing-rules.test.js` | FXL-9 (added after it landed) | 11 |
| `acc-events.test.js` | FXL-10 | 11 |
| `acc-orders.test.js` | FXL-11 | 10 |
| `acc-summary.test.js` | FXL-12 | 18 |
| `acc-filters.test.js` | FXL-13 | 8 |
| `acc-presentation.test.js` | FXL-14 | 21 |
| `acc-order-story.test.js` | FXL-15 | 12 |
| `acc-trades.test.js` | FXL-16 | 14 |

**Checked before use.** A second agent built v1.2 from the design alone, without seeing this folder. Against that
build, 99 of the 102 new tests passed at once. The other three were places where the design is silent and the
tickets pin the behaviour (no empty `span.order-state`, the size warning as `p.warning`, a net that rounds to
zero written `0`); with those three behaviours added, all 102 pass. Five more tests were then added for points that
agent's report showed were open (the hidden `<main>`, banner parts, and four trading-summary rules), 107 in all;
with those behaviours added to the build as well, all 107 pass, together with the 54 v1.1 tests that stay. The page files (`acc-presentation`,
`acc-order-story`, `acc-trades`) run in jsdom from the repo root and also drive `src/main.js` through the page.

**v1.1 tests that v1.2 changes on purpose.** Run against the v1.2 build, 54 of the 59 v1.1 tests still pass. The
five that do not are retired with the harness's `retire_hidden` decision, never by editing host state by hand:

| Retire before | Test | Why | Replaced by |
|---|---|---|---|
| FXL-9 is loaded | `acc-check.test.js` > `bad tags` | with a pipe, `\|ab=x` is no longer a field boundary | the test with the longer title in the same file |
| FXL-9 is loaded | `acc-timeline.test.js` > `event keys` | events gain `origClOrdId` and `execRefId` | `acc-events.test.js` > `event keys include origClOrdId and execRefId` |
| FXL-14 is loaded | all five tests of `acc-render.test.js` | they describe the v1.1 page; three fail on the v1.2 page and two depend on its old structure | `acc-presentation.test.js`; the file is then deleted from this folder |

**Order of operations.** Refresh the host copy and retire the first two tests, then load FXL-9 to FXL-13. After
FXL-13 lands: retire the five `acc-render` tests, delete the file here, refresh, then load FXL-14 to FXL-16. The
two replaced tests in `acc-check` and `acc-timeline` already pass on the v1.1 code, as do all 59 tests of the
folder as it stands.

## Added after FXL-9 landed: `acc-framing-rules.test.js`

Mutation testing of FXL-9 left 70 mutants of `src/framing.js` alive. Applied one by one and compared on generated
pastes, 44 change behaviour, and the suite as it was caught 5 of them (`reports/FXL-9-survivors-classified.md`).
This file holds the rules the design pins and nothing was holding: a delimiter followed by digits without `=`,
or by `=` without digits, a delimiter at the end of the text, `8=FIX` after a digit, a tag with a letter after
its digits, a CheckSum of the wrong length, the header order and where its error points, a BodyLength that is
not a number, the position of a missing CheckSum, and the shape of every error text. It passes on the landed
code and on the independent build, and with it 23 of the 44 are caught. Of the other 21, 12 are in places the
design does not pin, 1 changes only a wording, and 8 are edge cases of detecting `^A` and `<SOH>`.

It reaches the host copy with the next `refresh_copies`, in the commit that retires the `acc-render` tests.

## Added with design v1.2.2: one test in `acc-summary.test.js`

`a report that names an unmatched report which made no execution is unmatched too (design v1.2.2)` pins the
reading Ubay Gonzalez chose on 2026-11-27 ("A"). Its figures were worked by hand from section 13. It passes on
the landed FXL-12 code and fails, as it should, on the independent build's first reading. It reaches the host
copy, together with the design copy, with a `refresh_copies` sent when no card is running.

## v1.3 (reviewer, 2026-11-27, for tickets FXL-19 to FXL-21)

Written from PRD v1.3 and technical design v1.3 (sections 4, 9 and 16). Every expected number follows from how
each test builds its log.

| File | Ticket | Tests |
|---|---|---|
| `acc-limits.test.js` | FXL-19 | 4 (three new, replacing two) |
| `acc-analyse.test.js` | FXL-19 | 4 (one replaced) |
| `acc-presentation.test.js` | FXL-19 | 21 (one replaced) |
| `acc-performance.test.js` | FXL-19 | 2 |
| `acc-paging.test.js` | FXL-20 | 14 |
| `acc-pager.test.js` | FXL-21 | 24 |

The folder now holds 20 files and 214 tests.

**Checked before use.**
- **Two builds.** The reviewer's own build of v1.3 and a second build made by another agent from the three
  tickets and the design alone, without seeing this folder. All 214 tests pass on both, first time on the
  second build. Its report named four loose points in the tickets (which old-limit lines move, the size of the
  padding, the sequence numbers of AC8, where a SequenceGap row goes); the tickets were tightened.
- **v1.2 as landed.** 171 tests pass. The 43 that fail are new: 3 in `acc-limits`, 1 in `acc-analyse`, 2 in
  `acc-performance`, the 14 of `acc-paging` (the module is not there) and 23 of the 24 in `acc-pager` (the one
  that passes says a log of 200 messages has no pager).
- **Deliberate breaks.** 33 single changes to the reviewer's build (the timeline not paged, the trading summary
  or the filter lists following the page, a missing or misplaced pager, each of the four returns to page 1, the
  scroll missing or unguarded, off-by-one buttons, the limits one off, bytes counted as characters, a bare
  `toLocaleString()`, and others). Each makes at least one test fail.
- **A real browser** (Chromium, both themes, 1280 and 375 pixels wide), on the reviewer's build with 10,000
  messages, plain and padded to 10.4 MB: the first page is painted 0.7 to 1.3 seconds after Decode, a page
  change takes 0.2 to 0.4 seconds, a filter change under 0.4 seconds, and the page never scrolls sideways.

**v1.2 tests that v1.3 changes on purpose.** Four tests pinned the old limits. They are retired with a
`retire_hidden` decision before FXL-19 is loaded, and replaced in the same files:

| Test | Replaced by |
|---|---|
| `acc-limits.test.js` > `byte limit is UTF-8 and inclusive at 1,048,576` | `byte limit is UTF-8 and inclusive at 10,485,760 (v1.3)` |
| `acc-limits.test.js` > `message limit: 1,000 accepted, 1,001 refused, warning names both numbers` | `message limit: 10,000 accepted, 10,001 refused, warning names both numbers (v1.3)` |
| `acc-analyse.test.js` > `over a limit nothing is decoded` | `at the v1.3 limit everything is decoded, over it nothing is` |
| `acc-presentation.test.js` > `empty states and the size warning` | `empty states and the size warning at the v1.3 limit` |

**Expected files** (`[expected_hidden.fix-lens]` in the kit's `harness.host.toml`, D24): FXL-19 `acc-limits`,
`acc-analyse`, `acc-presentation` and `acc-performance`; FXL-20 `acc-paging`; FXL-21 `acc-pager`.

**Order of operations.** Retire the four tests and refresh the host copy; deploy the kit commit that adds the
three lines to the table; then load FXL-19 to FXL-21.

## v1.4 (reviewer, 2026-11-27, for tickets FXL-22 to FXL-26)

Written from the PRD v1.4 and technical design v1.4 drafts (sections 3, 7, 8.2, 12 and 13), for the seven
findings of the validation of 2026-11-27 that Ubay Gonzalez put into phase 1 ("as recommended", 2026-11-27).
He approved the wording of both on 2026-11-27 ("v1.4 approved"). Every expected
value follows from who sends each message and from the rules of the design, never from the product.

| File | Ticket | Tests | Finding |
|---|---|---|---|
| `acc-parties.test.js` | FXL-22 | 17 | FL-01, FL-02 (ids within their parties), `findOrder` by message |
| `acc-executions.test.js` | FXL-23 | 15 | FL-01 (two venues, same OrderID and ExecID), FL-04 (cancel before its fill) |
| `acc-restart.test.js` | FXL-24 | 11 | FL-05 (a Logon numbered 1 restarts the count) |
| `acc-single-byte.test.js` | FXL-25 | 9 | FL-13 (single-byte text outside ASCII) |
| `acc-pick.test.js` | FXL-26 | 11 | FL-03 (the button opens the order of its message), FL-15 (a half rounds away from zero) |

The folder now holds 25 files and 277 tests.

**Checked before use.**
- **The reviewer's build of v1.4.** All 277 pass.
- **A second build, made from the tickets and the design alone** (another agent, which saw neither the
  reviewer's build nor these tests). All 277 pass. The points it found loose in the tickets are now written
  into FXL-22, FXL-23, FXL-24, FXL-26 and the design; on each of them the two builds already agreed.
- **v1.3 (the reviewer's build).** 236 pass. The 41 that fail are all in the five new files: 13 in
  `acc-parties`, 10 in `acc-executions`, 4 in `acc-restart`, 5 in `acc-single-byte` and 9 in `acc-pick`.
- **One ticket at a time.** On v1.3, adding the v1.4 `src/orders.js` makes `acc-parties` pass and nothing else
  fail; `src/summary.js`, `src/timeline.js` and `src/framing.js` each make exactly their own file pass, in any
  order; `acc-pick` needs FXL-22 and FXL-26.
- **The validation's own corpus,** on the reviewer's build: of its 106 hand cases 86 pass (78 on v1.3), and the
  8 that changed are the cases of the seven findings; its 88 dataset checks give the same verdicts as on v1.3;
  its property tests PB-01 to PB-07 pass (PB-06 failed on v1.3). Its page check needed one line of its own
  handler changed to pass the message number on; that was done in a scratch copy.
- **Deliberate breaks.** 55 single changes to the reviewer's build (the client or the executing party read
  from the wrong tag, a cancel reject read as sent by the client, an id without its party, the two parts of a
  key run together, `findOrder` ignoring the number or giving up without it, executions keyed without their
  sender, one pass instead of two, a correction taking its own number, any message numbered 1 restarting, both
  directions restarting, the length or the checksum alone accepting single-byte text, characters above U+00FF
  let in, a button without its number, the old rounding, a half rounded down or to even, the sign lost, and
  others). 53 make at least one test fail; two tests were added for breaks missed at first (a missing party
  written as a word, 12 significant digits instead of 15). The other two change nothing that can be seen: the
  list of executions is already in log order when it is sorted, and a view that kept the number of an earlier
  click can't be reached, because a selected order shows only its own buttons.

**Existing tests changed, none retired.** The fixtures of `acc-orders.test.js` sent every report in the
direction of its order, and those of `acc-performance.test.js` spread one order over two pairs of CompIDs,
which no real log does and which the party rule reads as different parties. The fixtures now send types 8 and 9
from the executing party, and choose the pair per order. Test names and expected values are unchanged, and both
files pass on v1.3 and on v1.4, so no `retire_hidden` is needed.

**Expected files** (to add to `[expected_hidden.fix-lens]` in the kit's `harness.host.toml`, D24): FXL-22
`acc-parties`; FXL-23 `acc-executions`; FXL-24 `acc-restart`; FXL-25 `acc-single-byte`; FXL-26 `acc-pick`.

**Order of operations.** After the approval of the v1.4 wording, and once FXL-19 to FXL-21 have landed and no
card is running: refresh the host copy; deploy the kit commit that adds the five lines to the table; then load
FXL-22 to FXL-26.

## v2.0, step 1 (reviewer, 2026-11-28, for tickets FXL-27 to FXL-32)

Field-level validation, the first theme of phase 2 (PRD v2.0 US-011 and US-013, AC-068; design v2.0
sections 17, 18, 20, 21 and 22). Six files, 147 tests:

| File | Ticket | Tests | What it pins |
|---|---|---|---|
| `acc-structure.test.js` | FXL-27 | 11 | The message structure of both versions (digest of the whole object), `baseType`, `messageDef`, `groupDef`, the file format and size |
| `acc-values.test.js` | FXL-28 | 15 | `checkValue` over 696 rows of tag, value and expected rule; `isDecimal` (FL-10) |
| `acc-findings.test.js` | FXL-29 | 40 | `validate` over 32 messages, findings in `analyse()`, AC-063 (nothing else moves), multiple values (FL-14), speed |
| `acc-headless.test.js` | FXL-30 | 10 | A line with no BeginString is a malformed message (FL-12) |
| `acc-leftout.test.js` | FXL-31 | 50 | Only plain decimals count in the trading summary; `leftOutFills` (FL-10) |
| `acc-findings-page.test.js` | FXL-32 | 21 | Findings on the card, the count in the strip, the filter, the left-out note, through `main.js` |

**Where the expected values come from.** For `acc-structure`, `acc-values` and `acc-findings` they were
computed in Python from the two pinned Orchestra files, by a reader and a checker written apart from the
product and from the reviewer's JavaScript build; the two agreed on every row before the tests were written.
For `acc-headless`, `acc-leftout` and `acc-findings-page` each figure was worked by hand from the design.

**Checked on the reviewer's build** (the product as landed with FXL-26 plus the reviewer's own v2.0 step 1
changes, in a throwaway container): all 147 pass.

- **One ticket at a time.** On the product as landed, adding the reviewer's files of FXL-27, FXL-28, FXL-29,
  FXL-30, FXL-31 and FXL-32 in that order makes exactly that ticket's file pass at each step, and no other
  hidden test fails, apart from the two below at FXL-30.
- **On the product as landed** 143 of the 147 fail: 88 fail, and the 55 of `acc-values` and `acc-findings`
  cannot load because `src/validate.js` does not exist. The 4 that pass check that today's behaviour stays
  (`lookup` and `enumName` are as before; lines that are not messages stay ordinary text).
- **Deliberate breaks,** on `acc-leftout` and `acc-findings-page`: seven single changes to the reviewer's
  build (the count taken over the whole log instead of the messages shown, the flagged row one off, the
  findings filter not narrowing, the left-out count ignoring the filter, corrections not left out, a bad
  price counted as a fill without a price, the filter asking for two findings). Each makes at least one test
  fail. The other four files were not put through deliberate breaks.
- **Not covered:** a `char` value outside the Basic Multilingual Plane (the design says one code point; no
  test feeds one), and the look of the new elements in `styles.css`.

**Two existing tests retired, for FXL-30** (decision D-20261128-1; both are removed from their files). The
headless-line rule contradicts them on purpose (AC-073):

- `test/acc-framing-rules.test.js > 8=FIX right after a digit never starts a message`: its input
  `18=FIX.4.4|9=5|35=0|10=000|` still has no candidate that starts at the `8=FIX`, and is now one headless
  candidate. `acc-headless` covers both halves.
- `test/acc-framing.test.js > text with no 8=FIX gives an empty list`: its input holds the line
  `35=0|10=000|`, now a headless candidate. `acc-headless` keeps the case of text with no message at all.

No other existing hidden test changes or fails. `tradeSummary` keeps its two keys so that the 20 hidden
tests that compare its whole result stay as they are; the count of left-out fills is a function of its own.

**Visible tests that the tickets name as expected to change:** one case of `AC3: 8=FIX inside a field value`
in `test/framing.test.js` (FXL-30); three tests of `test/summary.test.js` that feed `Infinity` or an
exponent (FXL-31); `test_static_checks_render_uses_only_safe_element_writes` and two card tests of
`test/render.test.js` (FXL-32).

**Expected files** (to add to `[expected_hidden.fix-lens]` in the kit's `harness.host.toml`, D24): FXL-27
`acc-structure`; FXL-28 `acc-values`; FXL-29 `acc-findings`; FXL-30 `acc-headless`; FXL-31 `acc-leftout`;
FXL-32 `acc-findings-page`.

**Order of operations.** Ubay approved design sections 17 to 24 on 2026-11-28 ("design E approved"). With
no card running: record the
`retire_hidden` decision for the two tests above; refresh the host copy; deploy the kit commit that adds
the six lines to the table; then load FXL-27 to FXL-32.

## v2.0, step 2 (reviewer, 2026-11-29, for tickets FXL-35 to FXL-37)

Repeating groups (PRD v2.0 US-012, AC-069 to AC-072; design v2.0 section 19; step approved by Ubay Gonzalez
on 2026-11-29, "yes to both"). Three files, 48 tests:

| File | Ticket | Tests | What it pins |
|---|---|---|---|
| `acc-groups.test.js` | FXL-35 | 24 | `readGroups`: the place of every field and the group findings, nesting, header and FIX 4.2 groups, AC-072, speed |
| `acc-group-findings.test.js` | FXL-36 | 14 | `validate` with groups, the order of rules on one field, `groups` on each decoded message |
| `acc-groups-page.test.js` | FXL-37 | 10 | Depth classes capped at `depth-4`, `entry-start`, the entry number, flagged rows, `styles.css` |

**Where the expected values come from.** Each place and finding was worked by hand from design section 19
and the group definitions of the pinned dictionary.

**What the tickets pin that the design leaves open:** `readGroups` returns `{ rows, findings }`; its findings
include `not_in_message`; an entry's `required_missing` comes after `group_count` and before the value
finding; a field no level accepts joins the innermost entry, and a group with no entry yet has none;
`analyse()` puts the rows on each decoded message as `groups`.

**Retired:** `acc-findings.test.js > decode() and analyse() keep their keys; findings are added to each
decoded message by analyse()` pins the keys of a decoded message, which FXL-36 extends with `groups`. Its
replacement is in `acc-group-findings.test.js`.

**Checked on the reviewer's build** (the product as landed with FXL-34 plus the reviewer's own step 2 changes,
in a throwaway container): all 476 hidden tests pass.

- **One ticket at a time.** Adding the reviewer's `src/groups.js`, then `validate.js` and `analyse.js`, then
  `render.js` and `styles.css` makes exactly that ticket's file pass at each step; no other hidden test fails.
- **On the product as landed** the two files that import `src/groups.js` cannot load, and 7 of the 10 page
  tests fail.
- **Deliberate breaks,** eight single changes to the reviewer's build: a field joining a group that has no
  entry yet, the count compared as text, no required check when the next entry starts, the depth class not
  capped, the entry number after the tag, user-defined tags reported, `group_first` and `group_count`
  swapped: each makes at least one test fail. The eighth, `duplicate_tag` at any depth, changes nothing:
  in both pinned dictionaries no tag is both a top-level field and a group member of the same message.
- **Not covered:** the name `group_outside` gives when a tag is a member of two groups of one message, and
  the look of the indentation.

## v2.0, step 3 (reviewer, 2026-11-29, for tickets FXL-38 to FXL-42)

Sessions (PRD v2.0 US-014 and US-015, AC-075 to AC-082; design v2.0 sections 25 to 28 and 30, approved by
Ubay Gonzalez on 2026-11-29, "approved"). Five files, 76 tests:

| File | Ticket | Tests | What it pins |
|---|---|---|---|
| `acc-sessions.test.js` | FXL-38 | 16 | Pairs, the rule of a pair and its basis and text, sessions and directions, `analyse(text, chosen)`, `reanalyse` |
| `acc-sequence.test.js` | FXL-39 | 15 | Numbers per session and direction, SequenceTooLow, Resent, the NewSeqNo rule, the event keys, the session counts |
| `acc-repeats.test.js` | FXL-40 | 16 | Identical copies, `repeats` on decoded messages, the trading summary without repeats, the restart cases again |
| `acc-resend.test.js` | FXL-41 | 13 | The range, "to the latest", resent, gap-filled and not answered as runs, the detail text |
| `acc-sessions-page.test.js` | FXL-42 | 16 | The panel, the session filter, the rule switch, repeats on cards and events, the banner, `main.js` |

**Where the expected values come from.** Each figure was worked by hand from the design sections for the
logs written in the files. The helper `m()` gives every message a different SendingTime, so that no two
lines are identical copies unless a test repeats a line on purpose.

**What the tickets pin that the design leaves open:** a count of 1 is written `1 time`; the text of a
`single` pair is the empty string; with a pager the order in `#summary` is filters, pager, sessions; the
pair's text sits in a `span.pair-text` inside `p.pair-rule`; FXL-39 already marks a resent message on its
events, FXL-40 adds identical copies and `repeats` on decoded messages; the banner changes with FXL-42.

**"To the latest":** `acc-resend.test.js` reads it as the highest number the other side had sent before the
request. Design section 28 said "anywhere in the log" and was corrected on 2026-11-29, on Ubay's instruction
to settle the question by research: a FIX engine answers an open-ended request up to its last sent number.

**Retired** (decision D-20261129-10), each replaced:
- `acc-analyse.test.js > result keys` and `acc-group-findings.test.js > analyse() adds groups to each
  decoded message: the rows of readGroups, one per field`: FXL-38 adds keys. In `acc-sessions.test.js`.
- `acc-events.test.js > event keys include origClOrdId and execRefId` and `acc-timeline.test.js > PossDup
  does not gap or advance`: FXL-39 adds two keys and changes the PossDup rule. In `acc-sequence.test.js`.
- Five tests of `acc-restart.test.js` whose logs had no SendingTime, so that FXL-40 reads the second Logon
  as an identical copy. Rewritten with SendingTimes in `acc-repeats.test.js` (names start with `restart:`).
- Two tests of `acc-pager.test.js` and one of `acc-trades.test.js` that pinned the last element of
  `#summary`. They stay in their files under new names, with the sessions panel last; they fail until
  FXL-42.

**Checked on the reviewer's build** (the product as landed with FXL-37 plus the reviewer's own step 3
changes, in a throwaway container): all 543 hidden tests pass, in 40 files.

- **One ticket at a time.** With the reviewer's changes added stage by stage, each ticket's file fails
  before its stage and passes in full after it, and no hidden test that passed at one stage fails at a
  later one.
- **On the product as landed** 465 pass and 47 fail, all in the five new files and the three renamed tests.
- **Not done yet:** deliberate breaks of the reviewer's build, as in step 2.
- **Not covered:** the look of the panel; the Resent text when the number is in the log on a message of
  another MsgType (open with the owner).

## v2.0, step 3b (reviewer, 2026-11-29, for tickets FXL-43 to FXL-46)

Readers (PRD v2.0 US-019, AC-100 to AC-103 and AC-105; design v2.0 sections 33 to 40, approved by Ubay
Gonzalez on 2026-11-29, "approved fhe readers draft"; the open points are in section 41, approved
the same day, "1 agree"). Four files, 63 tests:

| File | Ticket | Tests | What it pins |
|---|---|---|---|
| `acc-facts.test.js` | FXL-43 | 18 | `reader`, `has` and `filters` on the result; `head`, `order` and `filterValues` on every record; `facts()` |
| `acc-core-facts.test.js` | FXL-44 | 13 | `orderGroups`, `tradeSummary` and `leftOutFills` on records that have order facts and no fields |
| `acc-reader-page.test.js` | FXL-45 | 20 | The filters and the page on a reading that is not FIX; the FIX page unchanged but for the reader's name; the layers |
| `acc-readers.test.js` | FXL-46 | 12 | The reader interface, `READERS`, `readerFor`, detection, a second reader from paste to cards, the imports |

**Where the expected values come from.** Each figure was worked by hand for the messages and records written
in the files. The records of the three later files are written by hand as a reader that is not FIX would
give them, without tags, so that a module that still looks for a tag finds nothing.

**Changed, not retired** (they stay in their files):
- `acc-sessions.test.js > analyse() keys`: the result's keys now include `filters`, `has` and `reader`.
  Fails until FXL-43.
- `acc-filters.test.js > FILTERS is the five filters, in order` is now `the FIX reader offers the five
  filters, in order` and reads `analyse("").filters`. Fails until FXL-43.
- `acc-repeats.test.js > a repeat stays in its order's group, and a list without repeats keys is summed as
  before` is now `a repeat stays in its order's group and is summed once`: the half that took the `repeats`
  key away is gone, because FXL-44 goes by `order.counts`.

**Checked on the reviewer's build** (the reviewer's step 3 build plus the reviewer's own theme F changes, in
a throwaway container): all 606 hidden tests pass, in 44 files.

- **One ticket at a time.** With the changes added stage by stage, 563, 577, 594 and 606 tests pass after
  FXL-43, 44, 45 and 46; each ticket's file fails before its stage and passes in full after it; no hidden
  test that passed at one stage fails at a later one. On the build of step 3, 543 pass.
- **Deliberate breaks:** 20 single-line breaks of the reviewer's build; 19 fail at least one test. The one
  that does not (a tie between two readers goes to the later one) changes nothing while FIX is the only
  reader that answers 1.
- **Not covered:** the look of `span.reader`; the delimited reader (FXL-47, not written).


## v2.0, step 3b, the delimited reader (reviewer, 2026-11-30, for ticket FXL-47)

The second reader (PRD v2.0 US-019, AC-104; design v2.0 sections 34, 37 and 42; section 42 was approved by
Ubay Gonzalez on 2026-11-30, "approved"). One new file, 19 tests:

| File | Ticket | Tests | What it pins |
|---|---|---|---|
| `acc-delimited.test.js` | FXL-47 | 19 | `delimitedReader`: its place in `READERS`, detection, lines, delimiters and quotes, columns, records, order facts, bad rows, limits, and a pasted export on the page |

**Changed, and the old name retired:** `acc-readers.test.js > the layers: analyse reaches the readers through
readers/index only` is now `the layers: analyse reaches the readers through readers/index, which imports the
two readers`. Fails until FXL-47, so `acc-readers.test.js` is expected in full again after FXL-47.

**Checked on the reviewer's build** (the step 3b build plus the reviewer's own delimited reader, in a
throwaway container): all 625 hidden tests pass, in 45 files. On the build of FXL-46, 605 pass: the 19 of
`acc-delimited.test.js` and the renamed layers test fail.

- **Deliberate breaks:** 23 single-line breaks of the reviewer's reader; all 23 fail at least one test.
- **Not covered:** number formats with a decimal comma, time zones, and exports with one line per order
  (section 42 leaves them for a real file).

**Corrected on 2026-11-30, after FXL-47 landed with 624 of 625:** the `detect` test expected 0 for a first
line longer than 4,096 characters. The ticket and the design disagreed on that case; Ubay Gonzalez chose
("A") that the window limits where the header starts and its line is read to the end. The test now expects
0.9 there and for a header that starts at character 4,095, and 0 for one that starts at 4,096. Same name, so
nothing is retired. On the landed FXL-47 build all 625 pass.

Step 4 (FXL-48 to FXL-51), written on 2026-11-30: `acc-heartbeats.test.js` (FXL-48),
`acc-session-end.test.js` (FXL-49), `acc-rejects.test.js` (FXL-50) and `acc-sessions-step4-page.test.js`
(FXL-51), 82 tests. Two builds made from the tickets alone were run against them: the reference passes
707 of 707; the second passes 705, differing only on the rule for a Logon with 43=Y, which was added to
FXL-49 after its brief. Fourteen deliberate breaks of the reference were each caught. Two older tests
change with step 4 and were corrected here: in `acc-sequence.test.js` the Logon after three heartbeats is
now a restart with a RestartWithoutLogout (FXL-49), and in `acc-sessions-page.test.js` the panel gains the
note of the session without a Logon (FXL-51). They hold only once those tickets have landed, so the copies
are refreshed ticket by ticket.

FXL-52 (the 999999 correction of section 28), written on 2026-11-30: `acc-resend-early.test.js`, 3 tests.
On the reference build of FXL-51 one of them fails (FIX.4.0 and FIX.4.1); with the one-line change it
passes and all 710 hidden tests pass, in 50 files.

Theme D (orders, design sections 43 to 51), from 2026-11-30. FXL-53 (exact decimals):
`acc-decimal.test.js`, 7 tests. All seven fail until FXL-53 lands (the module does not exist) and pass on
the reference module; the other 710 are untouched, so the suite is 717 tests in 51 files.

FXL-55 (an order belongs to its session, design section 45), written on 2026-11-30 and loaded before
FXL-54, which it does not depend on: `acc-order-sessions.test.js`, 8 tests, is new. The groups gain
`sessions`, so the expected groups of `acc-orders`, `acc-parties`, `acc-core-facts` and `acc-delimited`
gain it too; in `acc-parties` the report without a TargetCompID no longer joins an order of another
session, and the log of `acc-filters` now counts sequence numbers per sender so its pair is one session.
On the landed FXL-53 build 25 tests fail; with the reference change all 725 pass, in 52 files. They hold
only once FXL-55 has landed.

FXL-56 (more order facts and the OrderStatusRequest event, design section 46), written on 2026-11-30:
`acc-order-facts.test.js`, 9 tests, is new. In `acc-facts` a 35=H now has the kind `statusRequest`, and in
`acc-delimited` the whole order facts gain the five new keys, all null. On the landed FXL-55 build 10 tests
fail; with the reference change all 734 pass, in 53 files.

FXL-57 (the order book without its checks, design section 47), written on 2026-12-01:
`acc-orderbook.test.js`, 23 tests, is new. In `acc-delimited` and `acc-sessions` the Reading's keys gain
`orders`; in `acc-readers` the FIX reader's own read is compared with `analyse` without `orders`, and
`src/analyse.js` now imports `orders.js` and `orderbook.js` too. On the landed FXL-56 build these four fail
and the new file cannot be read; with the reference change all 757 pass, in 54 files. Refresh the copies
only once FXL-56 has landed.

FXL-58 (the order checks, design section 47 step 4), written on 2026-12-01:
`acc-order-checks.test.js`, 17 tests, is new. In `acc-delimited` the delimited reader's `has.findings` is
true and its summary strip ends with `0 with findings`. In `acc-findings-page` the second fill of the
fixture now says CumQty 140, so that it follows from the report before it and the expectations stay as
they were. On the landed FXL-57 build 16 tests fail; with the reference change all 774 pass, in 55 files.
Refresh the copies only once FXL-57 has landed.

FXL-59 (the same execution on two feeds, status requests and their answers, design section 48), written on
2026-12-01: `acc-order-links.test.js`, 7 tests, is new; no other file changes. On the landed FXL-58 build 5
of them fail; with the reference change all 781 pass, in 56 files. Refresh the copies only once FXL-58 has
landed.

FXL-54 (the trading summary on exact decimals): no new file; 87 tests in twelve files held sums as numbers
or figures at four decimals and were rewritten (`acc-summary`, `acc-executions`, `acc-leftout`,
`acc-leftout-cancelled`, `acc-core-facts`, `acc-repeats`, `acc-delimited`, `acc-single-byte`,
`acc-performance`, `acc-trades`, `acc-pick`, `acc-reader-page`). The five rounding tests of `acc-pick`
became four, so the suite is 780 tests. On the reference build of FXL-54 all 780 pass; on the build before
it (FXL-59) 87 fail.

FXL-60 (orders on the page): `acc-orders-page.test.js` is new (13 tests). Ten tests in six files were
changed for it: the banner's state gains `as of message <n>` (`acc-order-story`, `acc-reader-page`), the
children of `#summary` gain the order list (`acc-trades`, `acc-sessions-page`), a card with a note has it
after its findings (`acc-findings-page`), and results made by hand are given `orders` that match their
records (`acc-findings-page`, `acc-groups-page`, `acc-reader-page`). The suite is 793 tests in 57 files.
On the reference build of FXL-60 all 793 pass; on the reference build of FXL-54 21 fail. **These copies
must not be refreshed before FXL-54 has landed**, or its run would be held for tests it cannot pass.

After FXL-60 (2026-12-01, hardening): one test added to `acc-orders-page.test.js` (now 14), "on the last
page of the list First and Previous work and Next and Last do not". A mutant that left First always
disabled survived both the product's tests and this suite. No test was renamed or removed. The suite is
794 tests in 57 files, and all pass on the landed build of FXL-60.

Second addition the same day: two more tests in `acc-orders-page.test.js` (now 16). "a message with a
second timeline row says only on its own row whether it was answered" (the bug FXL-60's first review
proved; no hidden test noticed its return) and "picking an order narrows the timeline to its messages,
and cards never stand beside the empty line". Found by replaying mutants of the lines FXL-60 changed
against this suite, each confirmed by hand. No test was renamed or removed. The suite is 796 tests in 57
files, and all pass on the landed build of FXL-60. Known and left: with an order picked, nothing checks
that the strip's count of sequence gaps is narrowed too.

Third addition the same day: one more test in `acc-orders-page.test.js` (now 17), "three other copies of
an execution are named with commas and one and; an order in two sessions names both". The suite is 797
tests in 57 files, all passing on the landed build of FXL-60. Left after hand checks, as harmless or
cosmetic: the `type` of the list's buttons, guards for handlers or records that are always there, and
the start values of the page state in `main.js`.

FXL-61 (phase 3, reading in pieces): `acc-pieces.test.js` is new (26 tests): the candidates of a log cut
into pieces against the whole log framed at once (325 generated logs, cut at one byte and at generated
sizes), numbers, offsets, lines, the carriage return at the end of a piece, every byte value, `checkMessage`
with `bytes: true`, and both limits. No other file changed. The suite is 823 tests in 58 files. On the
reference build of FXL-61 all 823 pass (the tests caught a mistake in the first reference: a window of one
carriage return was cut); on the landed build of FXL-60 the new file cannot load and the other 797 pass.

FXL-62 (phase 3, the view split from the drawing): two new files. `acc-present.test.js` (9 tests, with a
page): for a rich log, every view, each filter value, both session rules, pages of messages and of orders,
an export, a log over the limit and empty pastes, the page drawn from a `structuredClone` of what `present`
gave is the page `render` draws, and its controls call the same handlers. `acc-present-data.test.js` (6
tests, **without a page on purpose**): `present` runs with no `document`, gives plain data, changes nothing,
and gives one page whatever the size of the log. One test changed, not renamed: in
`acc-reader-page.test.js`, "the layers ... import no module that knows FIX" now allows `./present.js`, and
both layer tests read `src/present.js` too once it exists; they pass before and after. That the page did not
change is checked by every other page file, which call `render` as before. The suite is 838 tests in 60
files. On the reference build (FXL-61 and FXL-62) all 838 pass; on the reference build of FXL-61 the two
new files cannot load and the other 823 pass. Tried on the reference: the labels of the whole log added to
what `present` gives (the size test fails), a `Set` added (the plain-data tests fail).
FXL-63 (phase 3, core records): `acc-core.test.js` is new (15 tests): 220 generated logs and 120 more with
a session rule and 60 with text outside ASCII, read in pieces into core records and analysed from them,
against the same text pasted (sessions, pairs, timeline, orders, errors, summary, groups, filters); the
shape and size of a record, `valueOf`, the identity, `textOf`, repeats, and speed. No other file changed.
The suite is 853 tests in 61 files. On the reference build (FXL-61, FXL-62 and FXL-63) all 853 pass. Tried
on the reference, each caught: `valueOf` not throwing, no UTF-8 decoding, tag 790 not kept, an empty list
per record, the last value instead of the first, the identity over the kept fields only, the second half of
the identity a copy of the first.
FXL-64 (phase 3, the file work): two new files. `acc-filework.test.js` (21 tests): `createFileWork` driven
with stand-in files (`name`, `size`, `slice`): the order and values of its answers, every view of generated
logs against the same text pasted, UTF-8 and single-byte values, the place of a malformed message as line
and column, which bytes are read and when, the pace of progress, files that are not text, both limits,
session rules, failures, the order of answers, and speed. `acc-worker.test.js` (3 tests): `src/worker.js`
is a few lines round the file work and nothing in the worker's modules reaches the network or a storage.
One test changed, not renamed: `plain` in `acc-pieces.test.js` leaves out the new `column` of a candidate.
The suite is 877 tests in 63 files; all pass on the reference build (FXL-61 to FXL-64). Fifteen mistakes
were planted in the reference `filework.js`: fourteen were caught. The one that was not keeps the earlier file
after an `open` with more or fewer than one file, which the ticket leaves open.

FXL-65 (phase 3, files on the page): `acc-filepage.test.js` is new (23 tests, with a page). `src/main.js`
runs on the page of `index.html` with a stand-in for `Worker` that either waits for the test or runs the
real file work: the elements, opening by chooser and by drop, progress text and bar, `ready` and views,
late answers, every control against the same log pasted, session rules, Cancel, Close, refusals and
failures, names as text, more than one file, dragging, and the source check. One test changed, not
renamed: in `acc-page.test.js`, "no network, storage, logging or unsafe-markup API anywhere in src" lets
`src/main.js` make exactly the page's own module worker and bans every other `Worker(` as before; it
passes before and after. The suite is 900 tests in 64 files; all pass on the reference build (FXL-61 to
FXL-65), which was also opened in Chromium with a file of 40,000 messages (read, paged, closed, cancelled,
a gzip file refused; no storage used, no request beyond the page's own files). Thirty-two mistakes were
planted in the reference `main.js`: 29 were caught at once, two led to new tests (the session rules of one
file carried to the next; a session rule that kept the picked order), and one is left because the ticket
allows it (the worker kept after a `failed` answer).

The copies were refreshed after FXL-61 landed (D-20261202-6). The files of tickets that have not landed
cannot load until they do; that is expected and is not a regression.

After FXL-64 landed, the runner's hidden run failed two older tests that pass on the same code alone and
in a full run elsewhere (879 of 900; the 21 others are FXL-65's): the one-second order book test and the
order pager page test. They now run beside tests that read files of 900,000 messages. Neither rule
changed: the order book test takes the best of three turns against the same second, and both tests have a
60-second limit in place of the default five.

After FXL-65 landed, the runner's hidden run gave 895 of 900. On the landed code elsewhere the full run
gives 899. The one real failure was a mistake in `acc-filepage.test.js`: "Cancel while a session rule is
worked" sent a `progress` answer without switching a session rule on the page first, so the page was right
to ignore it. The test now switches the rule on the page and checks that `rules` is posted; a planted
Cancel that does nothing while a rule is worked is still caught. The four others pass alone and in the
full run and were made steady without changing a rule: three have a 60-second limit in place of the
default five (one of them already measures its own 20 seconds), and the ten-megabyte analyse test takes
the best of three turns against the same five seconds.

`acc-keep.test.js` (FXL-66): the measurement of step 1 in a real browser after FXL-65 (500,000 messages)
put each later page at 1.9 to 2.1 seconds against AC-123's 2, most of it in the worker working out
whole-log parts again for every view. The file asks for later pages of 60,000 messages in under a
sixtieth of the time the file took to open (today about a twenty-third; with kept parts about a 150th, in
a reference build), and for the worker to be kept on Close file, on `failed` and on a file opened while
another is shown, as section 57 says. On the landed code four of its six tests fail; on the reference
build all pass. That views stay the same is left to the FXL-64 tests, which ask many views of one file in
turn, with session rules there and back.

After FXL-66 landed, the runner's hidden run failed one older test, "20,000 messages are analysed from their
records about as fast as when pasted" (`acc-core.test.js`). FXL-66 changes only `present.js` and `main.js`,
which that test does not use; it passes alone and in the full run on the landed code elsewhere. It now takes
the best of three turns of each analysis against the same rule, with a 120-second limit.

## Phase 3 step 2 (reviewer, 2026-12-04, for FXL-67 to FXL-69)

Written from technical design sections 62 to 67, approved by Ubay Gonzalez on 2026-12-04.

| File | Ticket | Tests |
|---|---|---|
| `acc-files.test.js` | FXL-67 | 15 |
| `acc-gzip.test.js` | FXL-68 | 11 |
| `acc-filespage.test.js` | FXL-69 | 10 |

`acc-files` cuts generated logs at random bytes into two to five files, gives them in any order, and asks
that every view is what the one file joined in the announced order shows (places of malformed messages, the
file named on each card and the File filter aside); it also covers the time order, a message cut by a
file's end, places named by file, duplicates, `ready.files`, progress, both limits over the set, a non-text
file in a set, session rules, and the new `order` message. `acc-gzip` makes gzip files with Node's zlib from
the same logs: alone, mixed with plain files, cut across a gzip file's end, damaged five ways, not text
inside, and both limits while expanding (a 4.8 MB gzip file of 1.09 GB of line breaks). `acc-filespage`
runs the page with the stand-in worker of FXL-65: several files in one `open`, the list of files, Earlier
and Later, the note when session rules are cleared, Read the other files, the file and line on each card,
and the File filter; and that one file and a paste are as in step 1.

Checked in a throwaway container. On the landed code (FXL-66): 14 of 15 `acc-files` tests fail (the one
that passes asks that a wrong `order` is `failed`), every `acc-gzip` test fails, and 9 of 10 `acc-filespage`
tests fail (the one that passes asks that one file and a paste are unchanged). On reference builds of
FXL-67, FXL-67+68 and FXL-67+68+69, each ticket's own file passes, and every older hidden file passes on
each (FXL-69 reference: 942 tests in 68 files, before the last two fixes below; both files rerun after them,
26 of 26).

Older tests changed for step 2: `acc-filework` and `acc-worker` compared whole `ready` messages exactly; they
now use `toMatchObject`, so the new `files` and `duplicates` keys are accepted. The `acc-filework` case that a
gzip file is refused as `cannot read it yet` is removed; FXL-68 reads gzip, and `acc-gzip` covers it. In
`acc-filepage`, the test that several files are refused with `FIX Lens reads one file at a time for now` is
retired (FXL-69 reads them); its last part, that no file chosen is nothing, stays as its own test. In
`acc-files` and `acc-gzip`, what is compared leaves out the file named on cards and the File filter, which a
set has after FXL-69 and one file never has.

After FXL-67 landed, the runner's full hidden run failed `acc-pager` "main.js: picking an order, returning to
all messages and decoding again each go back to page 1". On the landed code it passes alone (24 of 24) and in a
full run in a throwaway container (922 of 942; the 20 that fail are in `acc-gzip` and `acc-filespage`, not
built yet). It draws 450 messages several times and ran past the default five seconds on a busy machine. It and
the next test, which also draws 450 messages, now have 60 seconds. No rule is changed.

## Phase 3 step 3 (reviewer, 2026-12-05, for FXL-71 to FXL-74)

Written from technical design sections 68 to 73 (with 52 to 67 for the worker, `present` and the file work),
the tickets FXL-71 to FXL-74 and PRD US-022 (AC-120 to AC-122, with AC-053 to AC-061).

| File | Ticket | Tests |
|---|---|---|
| `acc-search.test.js` | FXL-71 | 15 |
| `acc-search-files.test.js` | FXL-72 | 8 |
| `acc-list-pages.test.js` | FXL-73 | 7 |
| `acc-order-sort.test.js` | FXL-74 | 7 |

`acc-search` tests `parseQuery` and `matches` of `src/filters.js` (and that there is no `src/search.js`), the search as a filter through
`render(result, { search })` (text without ASCII case, `|` for any of the four delimiters, `tag=value` exact and
anywhere in the message, `#N`, the strip, timeline, order list and trading summary narrowed, malformed messages
hidden, combined with filters and a picked order) and the box through `main.js` (`form#search-form` in `index.html` before `#summary`, outside what `render`
draws, disabled with no log; `#search`, `button#find`, Enter, an empty box, `Clear filters`, a new log, back to page 1). `acc-search-files` drives `createFileWork` with `view.search`:
one, two and three files and a gzip file against the paste, a message cut over two files, no new reading after
a search (bytes read stay under a quarter of the file: only cards), two searches back to back answered once,
`progress` with step `Searching`, no request; and the page's progress line without Cancel, with the stand-in
worker. `acc-list-pages` and `acc-order-sort` run the page: `nav.pager.session-pager` and
`nav.pager.trade-pager`, their resets and independence from the message pager; `div#order-tools` in `index.html` after the
search form and before `#summary` (disabled with no log, hidden with no orders), `#order-sort` and `#order-find`. What each search finds is worked out from the lines written in each file.

Status 2026-12-05 (after design commit 7a2da5d: search in `src/filters.js`, box and order tools static in
`index.html`): 37 tests. On the landed code (FXL-70) all 37 fail, each on an assertion or on `parseQuery` and
`matches` missing from `src/filters.js`. On the reviewer's reference build of FXL-71 to FXL-74, aligned with the
design (no `src/search.js`, `#find`, the controls kept in step by `main.js`), all 37 pass, and of the 72 hidden
files 978 tests pass and 1 fails: `acc-pick > a thousand averages on a half at the ninth decimal` expects all
1,000 rows of the trading summary in one view, which section 70 (200 rows a page) no longer gives. It fails the
same way on every run, so it is a conflict, not a timing flake; the file is older and is left unchanged for the
owner to retire or keep. The product tests of the reference build fail only the 8 that fail in this container
before step 3 (`dictionary` 5, `filework` gzip 3).

## FXL-75 (2026-12-05): the source checks leave the runtime test

`acc-source-checks.test.js` (4 tests) checks that `test/filework.test.js` reads nothing under `src/` and no longer
imports `auditSource`, that `test_worker_offline_wrapper_forwards_and_posts` still drives `open` and `view`, that
`test/static-checks.test.js` has `test_static_checks_worker_modules_stay_contained` with the four modules and the
four checks, and runs those checks itself. On FXL-71's tree 3 fail and the check of the modules passes; on the
reference change (the loop moved as the ticket says, the two imports removed) all 4 pass, and so do
`static-checks.test.js` and `filework.test.js` apart from its 3 gzip tests, which fail the same way on FXL-71's
tree in the reviewer's container and pass on the VM. The copies are refreshed and FXL-75 is loaded only after
FXL-74 finishes, so the file does not run against FXL-72 to FXL-74. Once FXL-75 lands, `test/filework.test.js`
leaves `[mutation] source_text_tests` by a kit change.

## FXL-72 (2026-12-05): `acc-search-files` passes the pasted text

FXL-72 landed with 4 of the 8 `acc-search-files` tests failing. As with `acc-search` for FXL-71, the test drew
the pasted log with `render(result, view, {})` and `present(result, view)`, without the pasted text that design
section 68 names, so the paste side of each comparison was never searched (200 cards for every query). The test
now passes the text in all three places. Checked in a throwaway container: 8 of 8 on the landed FXL-72 code and
on the reference build. The reviewer's F1 (malformed messages hidden while a search is on) is what the design
asks for: every narrowed view hides them, and `acc-search` passes 15 of 15.

## FXL-73 (2026-12-05): `acc-pick` a thousand averages gets 60 seconds

The VM's hidden run after FXL-73 failed `acc-pick > a thousand averages on a half at the ninth decimal`. Since
commit e4aff62 the test walks the trading summary 200 rows a page (design section 70), so on FXL-73's code it
draws five pages: 1.7 s in the reviewer's container against 0.7 s on FXL-72's, where the summary has one page.
It passes on the landed code (FXL-72 tree plus FXL-73.patch) every time, and the VM ran it in the full hidden
suite while a Recon Desk card ran beside it, so it most likely passed the default five seconds. It now has 60
seconds, like the two 450-message tests of `acc-pager` and `acc-search`; no assertion changes. (The note above
that it expects all 1,000 rows in one view was true before e4aff62.)

## FXL-74 (2026-12-06): two timing failures on a busy machine

At FXL-74's landing two tests that had passed failed on the VM and pass, on the same code, elsewhere: `acc-orderbook`
"9,000 fills of one order are read in under 1 second" (one read takes about 0.6 s on an idle machine) and
`acc-orders-page` "on the last page of the list ..." (401 orders drawn). The first now measures the fastest of three
reads against the same 1 second limit; both have 60 seconds before the runner gives up. No rule is changed.

## FXL-75 amended (2026-12-06): a second loop, and `src/present.js`

FXL-75's planner blocked, rightly: FXL-72 had added a second source-reading loop to `test/filework.test.js`, at the
end of `test_view_search_gzip_file_matches_paste` (`worker`, `filework`, `present`), which the ticket did not
name. The ticket now moves both loops, and the static test covers five modules. `acc-source-checks.test.js` has 5
tests: it also checks that the gzip search test still calls `checkSearchParity` and checks `file.reads`, and
`present` joins the modules. On FXL-74's tree 4 fail and the check of the modules passes; on a reference change
(both loops moved, the two imports removed) all 5 pass, with `static-checks.test.js` and `filework.test.js` as
before.

## FXL-75 withdrawn (2026-12-06): `acc-source-checks.test.js` removed

FXL-75 only moved checks between two test files. The fail-to-pass gate needs, for every criterion, a test that
fails on the old code and passes on the new; a change to tests alone has none, so the gate refused it, rightly.
Ubay withdrew the ticket (its cards were archived on 2026-12-06) and `acc-source-checks.test.js` is removed. Its
one test that had passed ("the four modules pass the same checks") is retired by D-20261206-8.
`test/filework.test.js` stays in `[mutation] source_text_tests`, as before.

## The public page, FXL-76 to FXL-80 (2026-12-07)

| File | Ticket | Tests |
|---|---|---|
| `acc-i18n.test.js` | FXL-76 | 23 |
| `acc-i18n-logic.test.js` | FXL-77 | 25 |
| `acc-i18n-present.test.js` | FXL-78 | 25 |
| `acc-i18n-page.test.js` | FXL-79 | 30 |
| `acc-release.test.js` | FXL-80 | 12 |

Checked against a reference build made in four commits on FXL-74's tree, one per ticket: each file fails
before its ticket and passes at it and at every later commit. Before their ticket, one test of
`acc-i18n-present` passes from FXL-77 (texts that come from the readers), and three of `acc-i18n-page` pass
from FXL-76 (the English page is as it was: the audit, the `open` message, the progress line); they guard
what must stay true. `acc-release` passes with the reference `tools/build-release.mjs` on that tree and on
FXL-74's, and fails without the script. With all five present the product's own tests pass as before.

`acc-i18n.test.js` pins both sets of texts by a SHA-256 of their entries, so a change to a Spanish text after
the check by another laboratory means a new hash here and an amended FXL-76.

`acc-reader-page.test.js` changes by one line: `"./i18n/index.js"` joins its set of allowed imports
(permission of Ubay Gonzalez, 2026-12-07). It passes on FXL-74's tree as before.

Not covered: `framing.fieldWithoutEquals`, `main.rulesCleared`, `fix.reread` and `groups.unknownTag` in
Spanish (no cheap way to reach them through the public functions; the last has the same Spanish as the two
other unknown-tag entries); `src/worker.js` in a realm of its own (the fake worker shares the test's
modules; the reviewer checked the real worker in headless Chromium on the reference build).

After FXL-76 landed (2026-12-07): `acc-findings` "validate over 10,000 messages finishes in under half a
second" failed in both runs of the suite on the VM. FXL-76 adds `src/i18n/` and changes five lines of one test;
nothing `validate` runs changed, so it is the busy machine again. The test now times the fastest of three
passes against the same 500 ms. `acc-i18n` loses one test, "tn: a count among the values is the one that is
written": the ticket says only that `count` is added to the values, the landed `tn` lets the count win, and
both are within the ticket. 23 tests remain in that file.

After FXL-77 landed (2026-12-07): `acc-i18n-logic` passed 24 of 25. The one failure expected the timeline
event name `ExecutionReport (no ExecType)` in Spanish. The ticket says both that `src/execution.js` uses
`execution.*` and that the names of timeline events are not translated; the landed code keeps the event name
as it is and translates the text elsewhere, which is the reading the design's rule supports. The test now
expects the same event names in both languages. The copies on the VM are refreshed with the next decision
that refreshes them, when no card runs; until then that one test shows as failing and holds nothing (it never
passed).

After FXL-78 landed (2026-12-07): the queue held for `acc-paging` "the module exports PAGE_SIZE 200, pageOf
and pageLabel", which compared the module's exports with exactly those three. FXL-78 added a fourth,
`panelPageLabel`, for the page lines of the sessions, orders and symbols; the three are unchanged and every
other test of `acc-paging` passes. The test now requires the three and allows more. For the same reason one
test of `acc-i18n-present` no longer calls `pageLabel` with `sessions`, `orders` or `symbols` as a noun (how
the reference build chose those lines); the lines of those lists stay checked through `present`.

## The fix round of the security gate (FXL-81 to FXL-86, 2026-12-08)

Seven new files: `acc-safe-text` (FXL-81, 16 tests), `acc-caps` (82, 20), `acc-duplicates` (83, 13),
`acc-reading` (84, 17), `acc-headers-meta` and `acc-worker-life` (85, 8 and 6), `acc-review-small` (86, 10).
On the tree of FXL-80, 80 of the 90 fail and 10 pass (guards, marked in the files); on the reference build
all pass. No test measures time; growth is checked by counting what is reachable from a result at N and 2N.
`acc-reading` reads one line of 256 MiB once (about 1 GB of memory). `acc-i18n` expects 264 entries and the
catalogue hashes as FXL-81 leaves them, so its three pins fail until FXL-81 lands.

Eleven existing files change with the tickets (29 lines, listed in
`validation/public-release/hidden-test-edits.md`). Each edited copy waits in
`validation/public-release/staged-tests/at-FXL-<n>/` and is copied here when FXL-<n> is loaded, never
earlier: put in place earlier it fails on a tree where it passed before and holds the queue. So the six
tickets are loaded one at a time, each after the one before has landed.
