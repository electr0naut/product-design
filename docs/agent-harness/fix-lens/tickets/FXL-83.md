+++
key = "FXL-83"
title = "Many reports of one execution, many resend requests, many fills of one order"
rank = 83
blocked_by = ["FXL-82"]
labels = []
+++
Technical design section 82. PRD AC-180, AC-181, AC-182, AC-192, AC-193, AC-194.

Three places grow with the square of the input, and one answer about resend requests is wrong. Reports that carry the same ExecID each keep a list of all the
others: 10,000 of them keep 99,990,000 numbers (925 MB), and each card writes them all out. And every
message that can answer a resend request is compared with every request that is still open: 250,000 requests
and 250,000 resent messages are 62,500,000,000 comparisons. And every fill of an order walks all the fills before it, and a finding about the order's totals keeps
the numbers of all of them: 40,000 fills that say a wrong AvgPx crash the tab. This ticket makes all three
grow with the size of the log. The sentence for many reports is in the catalogue since FXL-81; this ticket changes neither
catalogue file.

**Reports of one execution** (`src/orderbook.js`, `src/present.js`).

Today the `also` of a report (in the `also` map of `orderBook`, and as the `also` property of the decoded
message) is the list of the numbers of the other reports of the same execution, in log order, without its
own number. That stays so when the execution is in **20 other messages or fewer**.

When it is in **more than 20 other messages** (22 reports or more), how the reports keep each other is
yours to choose: for instance one list of the numbers of all the reports of the execution that every one
of them shares, or the first 21 numbers and a count. Whatever reads `also` must work with what you choose.
Two things must hold. The card's sentence below can be made for every report. And what `analyse` returns
grows with the number of messages, not with its square: count everything that can be reached from the
result (the entries of every array, map and set, the properties of every other object, each object counted
once, and the characters of every string); for 8,000 reports of one execution that count is at most 2.5
times the count for 4,000 reports. (Today it is 3.6 times; with one shared list it is 2.0 times.)

The card's sentence (`cards[i].also` of `present`, drawn as before in `p.also`):

- 20 other messages or fewer: as today (`The same execution is in message #6 (to CLI).`,
  `The same execution is in messages #2 (to CLI), #3 (to CLI) and #4 (to DROP).`).
- more than 20: `t('present.alsoMany', { count, shown: 20, list })`, where `count` is the number of other
  messages written with `toLocaleString('en-US')`, and `list` names the first 20 of the others in log order
  (the report's own number is left out, so the 5th report of 30 names the 1st to the 4th and the 6th to the
  21st), each named as today and joined as today (`a, b and c`). For the first of 3,000 reports, which are
  messages #2 to #3001 and all go to CLI:
  `The same execution is in 2,999 other messages. The first 20 are #3 (to CLI), #4 (to CLI), ... and #22 (to CLI).`
  with all twenty written out. In Spanish:
  `La misma ejecución está en otros 2,999 mensajes. Los primeros 20 son #3 (a CLI), ... y #22 (a CLI).`

Other executions of the same log keep their own lists and sentences.

**Resend requests** (`src/timeline.js`). What a request is answered by is as today, with one correction
(the GapFill rule below): the `resend` object and the `detail` text of every ResendRequest event hold the
range, the runs resent, gap-filled and not answered; a message sent before a request does not answer it;
requests for the same range each get the answers that came after them. What changes is the work: an answer
must not be compared with every open request, and a request must not be given a copy of every answer.

One way that works, and that the reference build uses: keep the answers of a stream once, as merged runs of
numbers (resent runs and gap-filled runs), while the log is read; when the log is finished walk the stream
backwards, adding each answer to the runs when it is passed, and give each request, when it is reached,
the part of the runs that lies in its range. Requests whose ranges hold the same answers then cost one
look-up each, not one step for each answer. Each event still gets a `resend` object of its own.

**A GapFill that starts before the range.** A GapFill (SequenceReset with `123=Y`) with MsgSeqNum `s` and
NewSeqNo `n` fills the numbers `s` to `n - 1`. Today it counts for a request only when `s` itself is in the
request's range, so a GapFill `34=3|36=8` after a request for 5 to 7 counts for nothing and the request is
shown as not answered. From this ticket on a GapFill counts for the part of `s` to `n - 1` that lies in the
range, wherever `s` is: that request reads `asked 5 to 7; gap-filled 5-7`, with
`{ begin: 5, end: 7, to: 7, resent: [], gapFilled: [[5, 7]], unanswered: [] }`. A number that was also
resent stays resent. A GapFill whose numbers all lie before the range, or all after it, counts for nothing.
Everything else about a GapFill is as today (it counts with or without PossDupFlag; only one sent after
the request counts).

**Many fills of one order** (`src/orderbook.js`). A finding about an order's totals (`cum_qty`, `avg_px`,
`leaves_qty` and the others that name the fills they were worked out from) has a text that names at most
ten messages and counts the rest (`... (#2, #3, #4, #5, #6, #7, #8, #9, #10, #11 and 3989 more).`), and a
`from` list. Today `from` holds the number of every such message, and the list is built again for every
report. From this ticket on:

- the text is unchanged in every case;
- `from` holds the numbers the text names, in the order of the text: all of them when there are ten or
  fewer, the ten the text names when there are more;
- the list and the count are made only when a finding is written, and no report walks the earlier reports
  of its order to check its totals: keep running totals per order.

**How growth is measured.** No test measures time. Two counts are taken while `analyse` reads a log of N
messages and one of 2 N messages, and each count for 2 N must be at most 2.5 times the count for N:

- *what is kept*: everything that can be reached from what `analyse` returns (the entries of every array,
  map and set, the properties of every other object, each object counted once, and the characters of every
  string);
- *the work on arrays*: the test replaces methods of `Array.prototype` while `analyse` runs and adds up:
  the number of values given to each `push`; one for each step of an array iterator (`for ... of` over an
  array, spreading an array, `Array.from(array)`); and the length of the array plus one for each call of
  `slice`, `splice`, `concat`, `filter`, `map`, `some`, `every`, `find`, `findIndex`, `findLast`,
  `indexOf`, `includes`, `forEach`, `reduce`, `join`, `sort`, `flatMap`, `unshift` and `shift`.

The second count sees quadratic work only when it is done with those methods or with `for ... of`; do not
take a pass of it as proof. Do not hide such work in indexed loops; the reviewer also measures time after
the ticket lands. The logs measured:

| Log | N and 2 N | Before this ticket | Reference build |
|---|---|---|---|
| reports of one execution (what is kept) | 4,000 and 8,000 | 3.6 | 2.0 |
| N / 2 ResendRequests from 1 to a different end each (`7=1`, `16=999999 + i`), then N / 2 Heartbeats of the other side with `43=Y`, numbers 1 to N / 2 (work on arrays; what is kept) | 4,000 and 8,000 | 3.79; 2.00 | 2.00; 2.00 |
| one order and N - 1 fills of 1 at 1 that each say AvgPx 2 (work on arrays; what is kept) | 2,000 and 4,000 | 3.13; 3.05 | 2.00; 2.01 |
| the same with AvgPx 1, which is right (work on arrays; what is kept) | 4,000 and 8,000 | 3.44; 2.00 | 2.00; 2.00 |

Acceptance criteria
- AC1: With 21 reports of one execution (20 others) each card names its 20 others as today. With 22, each
  card says `The same execution is in 21 other messages. The first 20 are ...` and names the first 20 of
  its others: the first report names the 2nd to the 21st, the 5th names the 1st to the 4th and the 6th to
  the 21st, the last names the first 20 reports.
- AC2: With 3,000 reports the count is written `2,999`; the Spanish sentence is the one above.
- AC3: In a log with one execution in 30 reports, one in two and one in one, the first has the new
  sentence, the reports of the second name each other as today, and the last has no sentence (`null`).
- AC4: Everything reachable from what `analyse` returns for 8,000 reports of one execution, counted as
  described above, is at most 2.5 times that for 4,000 reports; both results have no `errors`.
- AC5: For 8,000 reports, every card of the first page that `present` gives has the sentence
  `The same execution is in 7,999 other messages. The first 20 are ...`, shorter than 500 characters.
- AC6: The page shows the short sentence in `p.also` on the cards of 3,000 pasted reports; none is longer
  than 500 characters.
- AC7: 50 requests for one range, and a request asked after part of its range was already resent, get the
  `resend` and `detail` they get today; two requests for the same range have two different `resend`
  objects. 300 requests for the ranges i to i + 2 (i from 1 to 300), answered by the messages 1 to 150 sent
  again, a GapFill `34=151|36=201` and the messages 201 to 302 sent again, each get their three numbers as
  resent (up to 150 and from 201) or gap-filled (151 to 200), nothing unanswered: also the requests whose
  range starts after 151.
- AC8: The GapFill `34=3|36=8` after a request for 5 to 7 gives the `resend` and `detail` above, the same
  as the GapFill `34=5|36=8`. After a request for 10 to 20, the GapFill `34=2|36=13`, message 11 sent
  again and the GapFill `34=18|36=40` give `resent: [[11, 11]]`,
  `gapFilled: [[10, 10], [12, 12], [18, 20]]`, `unanswered: [[13, 17]]`; the GapFills `34=2|36=10` and
  `34=21|36=25` give `gapFilled: []` and `unanswered: [[10, 20]]`.
- AC9: For the log of requests for different ranges in the table, with N = 4,000 and 8,000, both counts
  are at most 2.5 times, and each of the 4,000 requests of the larger log has
  `resent: [[1, 4000]], gapFilled: [], unanswered: [[4001, <its end>]]`; the first reads
  `asked 1 to 1000000; resent 1-4000; not answered 4001-1000000`.
- AC10: For the fills that say AvgPx 2, with N = 2,000 and 4,000, both counts are at most 2.5 times; the
  last report of the larger log has exactly one `avg_px` finding,
  `AvgPx is 2; the fills give 1 (#2, #3, #4, #5, #6, #7, #8, #9, #10, #11 and 3989 more).` with
  `from: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]`; with seven fills the text names all seven and `from` is
  `[2, 3, 4, 5, 6, 7, 8]`.
- AC11: For the fills that say AvgPx 1, with N = 4,000 and 8,000, both counts are at most 2.5 times and
  no message has an `avg_px` finding.
- AC12: Every existing test passes; the only changes to existing tests are the five lines named below.

**Existing tests.** Four tests of the repository expect `from` to hold every fill, and one expects a
GapFill that starts before the range to count only from its own number on. This ticket changes exactly
these five lines, and no other line of an existing test. This is the owner's written permission for them.

`test/logic-i18n.test.js`, line 896 (`from` holds the ten numbers the sentence names (O3.1); the sentence is unchanged):

```
-        from: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] });
+        from: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] });
```

`test/logic-i18n.test.js`, line 975 (`from` holds the ten numbers the sentence names (O3.1); the sentence is unchanged):

```
-        from: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] });
+        from: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] });
```

`test/orderbook.test.js`, line 442 (`from` holds the ten numbers the sentence names (O3.1); the sentence is unchanged):

```
-  expect(wide.from).toEqual(Array.from({ length: 13 }, (_, index) => index + 1));
+  expect(wide.from).toEqual(Array.from({ length: 10 }, (_, index) => index + 1));
```

`test/orderbook.test.js`, line 482 (`from` holds the ten numbers the sentence names (O3.1); the sentence is unchanged):

```
-  expect(finding.from).toHaveLength(9000);
+  expect(finding.from).toHaveLength(10);
```

`test/timeline.test.js`, line 645 (`gapFill(4, 6)` starts before the range 5 to 9 and now counts for 5 (O3.5)):

```
-  expect(requestAt(events, 1).resend).toMatchObject({ resent: [], gapFilled: [[6, 9]], unanswered: [[5, 5]] });
+  expect(requestAt(events, 1).resend).toMatchObject({ resent: [], gapFilled: [[5, 9]], unanswered: [] });
```


Files expected to change: `src/orderbook.js`, `src/present.js`, `src/timeline.js`; `test/logic-i18n.test.js`,
`test/orderbook.test.js`, `test/timeline.test.js` (the five lines); new tests.
