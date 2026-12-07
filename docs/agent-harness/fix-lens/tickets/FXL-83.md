+++
key = "FXL-83"
title = "Many reports of one execution, and many resend requests"
rank = 83
blocked_by = ["FXL-82"]
labels = []
+++
Technical design section 82. PRD AC-180, AC-181, AC-182.

Two places grow with the square of the input. Reports that carry the same ExecID each keep a list of all the
others: 10,000 of them keep 99,990,000 numbers (925 MB), and each card writes them all out. And every
message that can answer a resend request is compared with every request that is still open: 250,000 requests
and 250,000 resent messages are 62,500,000,000 comparisons. This ticket makes both grow with the size of
the log. The sentence for many reports is in the catalogue since FXL-81; this ticket changes neither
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

**Resend requests** (`src/timeline.js`). What a request is answered by does not change in any case: the
`resend` object and the `detail` text of every ResendRequest event are what they are today (the range, the
runs resent, gap-filled and not answered; a message sent before a request does not answer it; a GapFill
counts for a request whose range holds the GapFill's own number; requests for the same range each get the
answers that came after them). What changes is the work: an answer must not be compared with every open
request. Collect the answers of a stream while the log is read, and match them to the requests afterwards
with an index over the requests of the stream (for instance the requests sorted by where their range
begins, with a tree that gives the furthest range end among them, so that an answer visits only requests
whose range holds its number), and let requests for the same range that were asked before the same answers
share the list of those answers. Each event still gets a `resend` object of its own.

The requirement is that the matching does not compare every resent message with every open request. No
test of the ticket measures it; the reviewer measures it after the ticket lands, by reading a file of
250,000 ResendRequests for `7=1|16=0` followed by 250,000 Heartbeats of the other side with `43=Y`, which
must take about as long as reading the same file with the flag left out (the reference build: the same,
within a few percent; before this ticket: 39 times as long, eleven minutes).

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
- AC7: 300 requests for overlapping ranges, 50 requests for one range, and a request asked after part of
  its range was already resent, get the `resend` and `detail` they get today; two requests for the same
  range have two different `resend` objects.
- AC8: Every existing test passes unchanged.

Files expected to change: `src/orderbook.js`, `src/present.js`, `src/timeline.js`; new tests.
