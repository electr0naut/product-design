+++
key = "FXL-90"
title = "The order list counts a fill that the summary has cancelled"
rank = 90
blocked_by = ["FXL-89"]
labels = []
+++
PRD v3.3, AC-209. Technical design section 88.4. Approved by the owner on 2026-12-11.

PRD AC-042, AC-043 (both stay as approved), AC-089, AC-091, AC-093, AC-094. Technical design sections 13,
47 and 51. Owner's decision of 2026-12-10: the order list follows the summary.

An outside review (O3.7) found that two tables of the page disagree about the same log. When a trade
cancel stands in the log before the fill it cancels, the trading summary drops the fill, as AC-042 says
("whether that execution stands before or after it in the log"), and the order list still counts it. The
same for a trade correction (AC-043) that stands before its fill. From this ticket on the order list drops
or corrects the same executions as the summary, in whichever order the two reports stand. No figure of
the summary changes.

In the logs below `|` stands for the separator and the header fields (`8`, `9`, `34`, `52`, `10`) are left
out; every message is FIX.4.4. "New A" is
`35=D|49=C|56=E|11=A|21=1|55=ABC|54=1|60=20261210-10:00:00|38=10|40=2|44=5`. Every report starts with
`35=8|49=E|56=C|37=O1|11=A|55=ABC|54=1|38=10|` and goes on with one of:

| Name | Fields | What it is |
|---|---|---|
| X | `17=X1\|19=F1\|150=H\|39=0\|14=0\|151=10\|6=0` | trade cancel of F1 |
| F | `17=F1\|150=F\|39=1\|32=1\|31=5\|14=1\|151=9\|6=5` | fill F1, 1 at 5 |
| C | `17=C1\|19=F1\|150=G\|39=1\|32=3\|31=6\|14=3\|151=7\|6=6` | trade correction of F1 to 3 at 6 |
| F2 | `17=F2\|150=F\|39=1\|32=4\|31=5\|14=4\|151=6\|6=5` | another fill, 4 at 5 |

**What is wrong today.** The log `New A`, `X`, `F` (messages #1, #2, #3):

| View | Today | From this ticket on |
|---|---|---|
| Trading summary, row `ABC` | 1 buy order, bought `0`, average `–`, net `0` | the same |
| Order list, row `A · O1` | `PartiallyFilled`, filled `1`, average `5` | `New`, filled `0`, average `–` |
| Banner of order A | `PartiallyFilled · 1 filled @ 5 · as of message 3`, and `fills counted from message 2` | `New · as of message 2`, no second line |
| Card #2 | note `Not checked: it cancels or corrects an execution that is not in the log before it.` | the same note |
| Card #3 | no note | note `Not counted: the trade cancel in message #2, which stands before it in the log, removes this execution.` |

The log `New A`, `C`, `F`: the summary says bought `3` at `6`; the order list says filled `4` at `5.75`
(the correction's CumQty 3 taken as a start, plus the fill's 1), with the findings `CumQty is 1; the fills
give 4 (#2 for 3, #3).` and `CumQty went down from 3 (#2) to 1 without a trade cancel or correction.` on
card #3. From this ticket on: `PartiallyFilled`, filled `3`, average `6`, no finding, banner
`PartiallyFilled · 3 filled @ 6 · as of message 2`, the same note on card #2, and on card #3 the note
`Counted with the quantity and price of the trade correction in message #2, which stands before it in the
log; its CumQty and AvgPx are not checked.`

**What to build.**

*One rule, asked twice* (`src/summary.js`, `src/orderbook.js`). The summary's replay (section 13: every
Fill first, then every TradeCancel and TradeCorrect in log order, an execution known by executing party,
OrderID and ExecID, a correction's ExecID naming the execution from then on) already decides which
execution each cancel and correction reaches. The order book must not decide that a second time with a
rule of its own: it asks the summary's replay. The replay gives two more answers, besides the ones it
gives today:

- the **early reports**: every TradeCancel or TradeCorrect that reaches an execution made by a Fill whose
  message number is above its own, and that takes part in that execution's story. It takes part when it
  is a cancel (whether the execution still counted or was already removed), a correction that sets the
  quantity and price, or a correction of an execution already removed (it only gives its ExecID). It does
  not when it is a correction that changes nothing on an execution that still counts (its LastQty or
  LastPx is not a decimal, or its LastQty is not above zero: the summary's existing rule);
- for every fill reached by an early report that changed it, **how it stands** after the early reports,
  before any later one: removed, or counting with a quantity and a price (the price may be missing, as in
  the summary), and the number of the report that last changed it (the cancel that removed it, or the
  last correction that set its figures; a second cancel that finds it removed changes nothing).

`tradeSummary` and `leftOutFills` return exactly what they return today, for every input. How the two
modules share the replay is yours to choose (for instance a function `settledAhead(decoded)` in
`src/summary.js` returning the two maps, called once by `orderBook`); a second copy of the matching rule in
`src/orderbook.js` is not accepted.

*The walk of an order* (`src/orderbook.js`, section 47). The rule "a report whose key was already taken in
this walk is not walked" stays first and unchanged. Then:

1. **An early report** is not looked up among the order's executions, changes no total and does **not**
   start the walk again (today it does: its CumQty and AvgPx become the base). It gets the note
   `orderbook.notCheckedReference`, as today, and is not checked for `cum_qty` and `avg_px`, as today. It
   is not tested for "the order's first messages are not in the log". Its `leaves_qty` and `status_qty`
   checks are made as today; it gives the order its state as today; it is the "report before" for the
   `cum_down` check of the next report, as today. When it is a TradeCorrect with an ExecID, that ExecID
   names its fill once the walk reaches it.
2. **A fill that early reports have settled**, when the walk reaches it:
   - removed: it adds nothing to the filled quantity and the average, and is not among the fills a finding
     names. The walk still knows it as an execution that is removed, so a later cancel of it changes
     nothing and a later correction of it only gives its ExecID, as for a fill cancelled in log order. It
     gets the note `orderbook.cancelledAhead` with the number of the cancel that removed it;
   - counting: it is added under its own message number with the corrected quantity and price, and gets
     the note `orderbook.correctedAhead` with the number of the correction that last set them. When the
     correction gave no usable price, the walk starts again at the fill with `orderbook.notCheckedFill`,
     as for any fill without a price, and it gets only that note;
   - either way it is not checked for `cum_qty`, `avg_px` or `cum_down` (its CumQty and AvgPx were sent
     before the reports that settled it), it is not the "report before" for the next `cum_down` check, and
     it is not tested for "the order's first messages are not in the log". Its `leaves_qty` and
     `status_qty` checks are made as today;
   - it does not give the order its state, unless the order has no other report that can (AC-089: the
     state then comes from the last report that is not a repeat, not a status answer and not such a fill);
   - a removed one is not the "last fill" that carries `fok_partial`.
3. **Between an early report and its fill** the log is not in the order the reports were sent. A report of
   the order whose message number is below that of a fill named by an early report walked before it is
   not checked for `cum_down`. Its other checks are made as today, against the fills as they stand.
4. When the fills of the order are not checked any more (a start without a decimal CumQty, section 47
   step 3), points 1 and 2 add no note and change no total, as nothing does there; point 3 and the rule
   about the "report before" still hold.

Everything else stays: a cancel or correction whose execution is nowhere in the log, or only in a report
of another executing party or OrderID, starts the walk again with the same note as today, and the summary
counts it as unmatched as today.

*Cost.* A log without any trade cancel or correction must not be replayed for the order book at all, and a
log with some must not have all its fills indexed a second time: only the fills whose ExecID a trade
cancel or correction of the same executing party and OrderID names (ExecRefID) or bears (ExecID) can meet
one in the replay. Measured with the reference change on 500,000 messages (125,000 orders): for a plain
log `orderBook` takes the same time before and after (about 1.5 s here); for a log where one order in a
hundred has a trade cancel, before or after its fill, about 0.1 to 0.2 s more, in a file that takes about
30 s to open. No test measures time; AC12 counts steps.

*Texts.* Two new texts, both with `{number}`:

- `orderbook.cancelledAhead`: `Not counted: the trade cancel in message #{number}, which stands before it
  in the log, removes this execution.` / `No se cuenta: la cancelación de ejecución del mensaje
  #{number}, que aparece antes en el log, anula esta ejecución.`
- `orderbook.correctedAhead`: `Counted with the quantity and price of the trade correction in message
  #{number}, which stands before it in the log; its CumQty and AvgPx are not checked.` / `Se cuenta con la
  cantidad y el precio de la corrección de ejecución del mensaje #{number}, que aparece antes en el log;
  su CumQty y su AvgPx no se comprueban.`

This ticket adds the two entries to both catalogues (`src/i18n/en.js`, `src/i18n/es.js`), each as two
lines right after the line of `orderbook.notCheckedTruncated`, `cancelledAhead` first, written like the
lines around them (two spaces, the key and the text in single quotes, a comma). `src/orderbook.js` holds
no sentence of its own: both notes are `t(key, { number })`, so they are in the language the log is
read in.

Acceptance criteria
- AC1: `New A`, `X`, `F`: the order row is `A · O1`, `New`, filled `0`, average `–`, no finding; the order
  has no base; the banner is `New · as of message 2` without `fills counted from`; card #2 has the note
  `Not checked: it cancels or corrects an execution that is not in the log before it.` and card #3 the
  English `orderbook.cancelledAhead` with `#2`. The summary row is `ABC`, 1 buy order, bought `0`, `–`,
  net `0`, and no report is unmatched. The same in FIX.4.2 with the cancel as `20=1|150=0` and the fill as
  `20=0|150=1`.
- AC2: `New A`, `C`, `F`: the order row is `PartiallyFilled`, filled `3`, average `6`, no finding, state as
  of message 2; card #3 has the English `orderbook.correctedAhead` with `#2`. The summary: bought `3`,
  average `6`.
- AC3: `New A`, `F`, `X` gives what it gives today: `New`, filled `0`, `–`, state as of message 3, no note
  and no finding.
- AC4: `New A`, `X`, `F`, `F2`: filled `4`, average `5`, no finding. With `14=5|151=5` in the last report
  it has the finding `CumQty is 5; the fills give 4 (#4).`, computed from `[4]`.
  `New A`, `C`, `F`, `17=F2|150=F|39=1|32=2|31=6|14=5|151=5|6=6`: filled `5`, average `6`, no finding; with
  `14=3|151=7` in the last report, `CumQty is 3; the fills give 5 (#3, #4).`
- AC5: The early cancel is not compared with the fills and starts nothing: `New A`,
  `17=X1|19=F1|150=H|39=0|14=7|151=3|6=9`, `F` has no finding and no base. Its other checks are made:
  with `14=0|151=4|6=0` it has `LeavesQty is 4; OrderQty 10 minus CumQty 0 gives 10.` And the settled fill's
  other checks are made: `New A`, `X`, `17=F1|150=F|39=2|32=1|31=5|14=1|151=9|6=5` has
  `OrdStatus is Filled, but CumQty 1 is not OrderQty 10.` on #3 and nothing else.
- AC6: State. `New A`, `X`, `17=F1|150=F|39=2|32=10|31=5|14=10|151=0|6=5`: `New`, as of message 2.
  `New A`, `C`, the same fill: `PartiallyFilled`, as of message 2. `New A`, `X`, `F`,
  `17=Z1|150=4|39=4|14=0|151=0|6=0`: `Canceled`, as of message 4, no finding. An order whose only report
  is a fill removed by a cancel of another order (both without OrderID, see AC10) takes its state from that
  fill.
- AC7: CumQty going down. `New A`, `X`, `F`, `17=Z1|150=0|39=0|14=0|151=10|6=0`: no finding (0 is not below
  the cancel's 0, and the fill's 1 is not compared). `New A`, `17=X1|19=F1|150=H|39=1|14=2|151=8|6=5`,
  `F`, `17=Z1|150=0|39=1|14=1|151=9`: #4 has `CumQty went down from 2 (#2) to 1 without a trade cancel or
  correction.` For records `new`, a correction #2 of the fill #4 to 3 at 6 with CumQty 3, a fill #3 of 2
  at 6 with CumQty 2, the fill #4 of 1 at 5, a fill #5 of 1 at 6: #3 has no `cum_down` (it stands between
  #2 and #4); #5 with CumQty 1 has `cum_qty` and `cum_down` (from #3), with CumQty 2 only `cum_qty`; and a
  finding at #5 names the fills `#3, #4, #5`.
- AC8: Chains. With `X2` = `17=X2|19=C1|150=H|39=0|14=0|151=10|6=0`: `New A`, `C`, `F`, `X2` and
  `New A`, `C`, `X2`, `F` both give filled `0`, no base, and the summary bought `0`, nothing unmatched.
  `New A`, `C`, `F`, `17=C2|19=C1|150=G|39=1|32=4|31=7|14=4|151=6|6=7`: filled `4`, average `7`, no
  finding; the summary bought `4`, notional 28.
- AC9: Two cancels of one execution. With a second cancel `17=X2|19=F1|150=H|39=0|14=0|151=10|6=0` in any
  of the places `X`, second, `F`, `F2` / `X`, `F`, second, `F2` / `X`, `F`, `F2`, second: filled `4`,
  average `5`, no base; the summary bought `4`. In `New A`, `X`, second, `F` the cards #2 and #3 have the
  `notCheckedReference` note and card #4 says `#2`.
- AC10: What does not match stays as today.
  - `New A`, `17=X1|19=F9|150=H|39=0|14=0|151=10|6=0`, `F`: filled `1`, average `5`, base 2, state as of
    message 3, the one note on #2; the summary bought `1`, 1 unmatched.
  - The cancel `X` sent by another executing party (`49=V`): two orders, `[#1, #3]` with filled `1` and no
    base, `[#2]` with filled `0` and base 2; the summary bought `1`, 1 unmatched. The cancel with
    `37=O2`: one order, filled `1`, base 2; 1 unmatched.
  - `New A`, `17=C1|19=F1|150=G|39=1|32=0|31=6|14=0|151=10|6=0`, `F` (a correction that changes
    nothing): filled `1`, average `5`, base 2, the one note on #2; the summary bought `1`, nothing
    unmatched.
  - `New A`, `17=C1|19=F1|150=G|39=1|32=3|14=3|151=7`, `F` (no LastPx): #2 has the reference note, #3 has
    only `Not checked: this fill has no usable quantity or price.`, filled `1`, base 3.
  - A report that names the ExecID of a cancel (`17=X2|19=X1|150=H|...`) after `F`, `X` or after `X`, `F`
    starts again in both: filled `0`, base 4.
  - Without OrderID the summary knows an execution by executing party and ExecID alone, and the order
    list follows it: records `new` A, a cancel (ClOrdID A, no OrderID) of ExecID E4, `new` B, a fill E4
    of 5 at 10 (ClOrdID B, no OrderID) give two orders with filled `0` and no base, and the fill's note
    names #2.
  - A cancel #2 that names E4 but bears the ExecID E3, then fills E3 (5) and E4 (2): the summary counts
    both fills (7) and leaves #2 out as a repeat of E3; the order book, which walks in log order, starts
    again at #2 and leaves #3 out as the repeat, as today: filled `2`, base 2.
  - A report that does not count (unsupported version, or a repeat) settles nothing: with the cancel not
    counting, the fill of 5 is counted in both views.
- AC11: `New A`, `X`, `F`, `F` (the fill resent): filled `0`, no base, state as of message 2, #3 names #4
  as the same execution. An IOC order (`59=3`) with `X`, `F`, `17=Z1|150=4|39=4|14=0|151=0|6=0` ended
  `cancelled without a fill`. A FOK order (`59=4`) with `17=F0|150=F|39=1|32=4|31=5|14=4|151=6|6=5`, `X`,
  `17=F1|150=F|39=1|32=1|31=5|14=5|151=5|6=5` has `A FOK order was filled in part: 4 of 10.` on #2 and no
  other finding. `reanalyse` gives the same orders and notes. The cancel in a file `a.log` (with
  `New A`) and the fill in `b.log`, opened together: the order row is `New`, `0`, `–` and the summary row
  `ABC`, 1, `0`, `–`, 0, `0`, `–`, `0`.
- AC12: Growth. For an order with 2,000 and with 4,000 pairs of a cancel followed by its fill, the number of
  map look-ups during `orderBook` at most 2.1 times as many for the second, every fill carries its note,
  and the order has filled `0`.
- AC13: The two views agree. For generated logs of one to four orders, each with a Symbol of its own, an
  OrderID, one to five fills (some resent), and cancels and corrections that name a fill, an earlier
  correction or nothing, each standing before or after what it names at random: for **every order that has
  no base**, the order's filled quantity is the summary's filled quantity for its symbol and side, and its
  average is `quotient(notional, filledQty)` of that row. (An order with a base counts from a report's
  CumQty, which no figure of the summary answers to; over half of the generated orders have none, and
  more than 200 of those have a fill settled early.)
- AC14: `tradeSummary` returns for the logs of AC1 to AC11 what it returns today.
- AC15: Texts. Each catalogue has the two entries with exactly the texts above, right after
  `orderbook.notCheckedTruncated` and in that order. Read in Spanish (`setLanguage('es')`), `New A`, `X`,
  `F` has on card #2 `No comprobado: cancela o corrige una ejecución que no aparece antes en el log.` and
  on card #3 the Spanish `orderbook.cancelledAhead` with `#2`; `New A`, `C`, `F` has on card #3 the
  Spanish `orderbook.correctedAhead` with `#2`; with a second cancel before the fill (`X`, second, `F`)
  card #4 names `#2`; the figures of the order and of the summary are the same in both languages; read
  in English again after Spanish, the notes are the English ones. `src/orderbook.js` contains neither
  `Not counted` nor `Counted with`.
- AC16: Every existing test passes; the only changes to existing tests are the lines named below.

**Existing tests.** The two catalogue files are pinned, so this ticket changes exactly the nine lines
below, and no other line of an existing test. The owner permitted these lines on 2026-12-11. The old values are those FXL-89 leaves.

`test/i18n.test.js`, lines 98 to 99 (the hashes of the entries of each catalogue, in order, with the two new entries):

```
-    ['en', '8e22b678ac7e923f503a2290400a96d9728bcae9b89d07436248d1b399483b05'],
-    ['es', 'e8bb1c49a5d9c0f4d7b3b65b6707587d47a0fce1c6ff5984c96e90fe7760412c'],
+    ['en', '3794344e841c244d5d75c071fc32851e5b796167ea44be39744cc98f127c92a8'],
+    ['es', 'c993b39fe66072fd25778804a51a5c4e78ff541d3ab1999867a2d0e9a1567815'],
```

`test/i18n-catalog-bytes.check.js`, lines 9 to 10 (the hashes of the two catalogue files, byte for byte, with the two new lines; run with `node --test`):

```
-    ['en.js', 'e90c4e5afe96211f0222f13168b3c06aabf93ba0ff971846797c9cfb7bdfbd42'],
-    ['es.js', '71a4695cd8af0f8e67766ba24c9d30515b81dfed70e165e674db863b9324ba98'],
+    ['en.js', '798b5f6d001f6a31d6f41d3c17b47cbe33fd19fadcf55005ec609494d15db8fc'],
+    ['es.js', '7934035228876b941088e72680e0a074d2f59237563425a091a5acf5012daf74'],
```

`test/shown-text-contract.test.js`, lines 27 to 28 (the test puts the two hashes of `test/i18n-catalog-bytes.check.js` back to earlier ones; only the first hash of each pair changes):

```
-      ['e90c4e5afe96211f0222f13168b3c06aabf93ba0ff971846797c9cfb7bdfbd42', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
-      ['71a4695cd8af0f8e67766ba24c9d30515b81dfed70e165e674db863b9324ba98', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
+      ['798b5f6d001f6a31d6f41d3c17b47cbe33fd19fadcf55005ec609494d15db8fc', '75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1'],
+      ['7934035228876b941088e72680e0a074d2f59237563425a091a5acf5012daf74', '751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774'],
```

`test/shown-text-contract.test.js`, lines 31 to 32 (the same for the two hashes now in `test/i18n.test.js`):

```
-      ['8e22b678ac7e923f503a2290400a96d9728bcae9b89d07436248d1b399483b05', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
-      ['e8bb1c49a5d9c0f4d7b3b65b6707587d47a0fce1c6ff5984c96e90fe7760412c', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
+      ['3794344e841c244d5d75c071fc32851e5b796167ea44be39744cc98f127c92a8', '6912913cc3ac5fb717885974c86c1a8b12cd9bd4667bc23664a1a6e0319bb498'],
+      ['c993b39fe66072fd25778804a51a5c4e78ff541d3ab1999867a2d0e9a1567815', '1b67c80274a26978c14a063e31d4cca0e2715ba43c4fc63478a60b7b9c9aed28'],
```

`test/shown-text.test.js`, line 101 (each catalogue has two entries more):

```
-    expect(entries).toHaveLength(267);
+    expect(entries).toHaveLength(269);
```

The first hashes are those of the file as `git` holds it (it ends with one line feed), the second those
of `JSON.stringify` of the catalogue object. They hold only if the four new lines are byte for byte the
texts given under "Texts", in the place given there.

**What this changed in the documents** (written into PRD v3.3 and design section 88 on 2026-12-11; not work of the implementer). Decision 5 of technical design section 87 (line
2560: "All new texts in the first ticket, also the one FXL-86 uses | Yes | The catalogue files and their
pinned hashes change once (as in FXL-76)") does not hold for this round: FXL-87, FXL-89 and this ticket
each add texts and move the pinned hashes.

**Out of scope.** The trading summary, AC-042 and AC-043. Differences between the two views that do not
come from the order of a cancel or correction and its fill, all unchanged here: a cancel or correction
that names a correction standing after it (unmatched in the summary, a new start in the order book); a
correction that names nothing (an execution of its own in the summary, a new start in the order book); a
fill without Symbol or side (not in the summary, counted in the order book) or without a price (counted
without a price in the summary, a new start in the order book); a report that names the ExecID of a cancel
(nothing in the summary, a new start in the order book); a cancel that stands *after* a fill of another
order when neither has an OrderID (removed in the summary, a new start in the cancel's order); a fill
whose ExecID an earlier report of another kind already bears. Reports between an early report and its
fill are still compared with the fills as they stand, so a log that is out of order there can still have
`cum_qty` findings on them.

**Added on 2026-12-11, after FXL-87 landed.** FXL-87 added tests that pin the same values, so this
ticket also changes the three lines more below, and no other line of them. The owner permitted these lines on
2026-12-11. The old values are those the file holds before this ticket.

`test/fxl87-catalog.test.js`, lines 10, 12 and 17 (a test FXL-87 added; it holds the same two hashes as
`test/i18n.test.js` and the number of entries):

```
-      '8e22b678ac7e923f503a2290400a96d9728bcae9b89d07436248d1b399483b05'],
-      'e8bb1c49a5d9c0f4d7b3b65b6707587d47a0fce1c6ff5984c96e90fe7760412c'],
-    expect(keys).toHaveLength(267);
+      '3794344e841c244d5d75c071fc32851e5b796167ea44be39744cc98f127c92a8'],
+      'c993b39fe66072fd25778804a51a5c4e78ff541d3ab1999867a2d0e9a1567815'],
+    expect(keys).toHaveLength(269);
```

**Added on 2026-12-12, after FXL-89 landed.** FXL-89 added a test that pins the same values, so this
ticket also changes the three lines below, and no other line of it. The owner permitted these lines on
2026-12-12. The old values are those the file holds before this ticket.

`test/fxl89-catalog.test.js`, lines 18, 20 and 21 (a test FXL-89 added; it holds the number of entries
and the same two hashes as `test/i18n.test.js`):

```
-  expect(keys).toHaveLength(267);
-  expect(digest(en)).toBe('8e22b678ac7e923f503a2290400a96d9728bcae9b89d07436248d1b399483b05');
-  expect(digest(es)).toBe('e8bb1c49a5d9c0f4d7b3b65b6707587d47a0fce1c6ff5984c96e90fe7760412c');
+  expect(keys).toHaveLength(269);
+  expect(digest(en)).toBe('3794344e841c244d5d75c071fc32851e5b796167ea44be39744cc98f127c92a8');
+  expect(digest(es)).toBe('c993b39fe66072fd25778804a51a5c4e78ff541d3ab1999867a2d0e9a1567815');
```

New tests do not repeat the number of catalogue entries or the catalogue hashes; the existing tests
named in this ticket already hold them. The owner approved this sentence on 2026-12-12.

Files expected to change: `src/summary.js`, `src/orderbook.js`, `src/i18n/en.js`, `src/i18n/es.js`; the
nine pinned lines above and the three of `test/fxl87-catalog.test.js`; new tests in `test/cancel-before-fill.test.js`.
