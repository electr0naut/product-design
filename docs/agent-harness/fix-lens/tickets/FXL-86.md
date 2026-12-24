+++
key = "FXL-86"
title = "Five small wrong answers"
rank = 86
blocked_by = ["FXL-85"]
labels = []
+++
Technical design section 85. PRD AC-201, AC-202, AC-203, AC-204, AC-205.

An outside review found five places where the page says something a small log does not hold. Each is
shown below with the log that shows it. In the logs, `|` stands for the separator, the header fields
(`8`, `9`, `34`, `52`, `10`) are left out, and "Logon C to E" is `35=A|49=C|56=E|98=0|108=30`. The one
text this ticket needs, `main.repeatsLeftOut`, is in the catalogue since FXL-81; this ticket changes
neither catalogue file.

**1. A message that is not an order message joins two orders into one** (`src/facts.js`). The order
messages are ExecutionReport (`35=8`), NewOrderSingle (`D`), OrderCancelRequest (`F`),
OrderCancelReplaceRequest (`G`), OrderCancelReject (`9`) and OrderStatusRequest (`H`). They link the
identifiers they carry (ClOrdID 11, OrigClOrdID 41, OrderID 37) into one order, as today. Any other
message that carries such identifiers is shown with an order, as today, but must not link two orders:
from this ticket on it is read with the first identifier it has, in the order ClOrdID, OrigClOrdID,
OrderID, and the others are left out of the linking.

```
Logon C to E
35=D|49=C|56=E|11=A|21=1|55=ABC|54=1|60=20261207-10:00:00|38=10|40=2|44=5
35=D|49=C|56=E|11=B|21=1|55=ABC|54=1|60=20261207-10:00:00|38=10|40=2|44=5
35=j|49=C|56=E|45=2|372=D|380=0|11=A|41=B
```

Today: `1 order`, one row `A · B`. From this ticket on: `2 orders`, rows `A` and `B`; choosing order `A`
shows the messages #2 and #4, order `B` shows #3. The same with a News (`35=B|148=x|33=1|58=y|11=A|41=B`)
as the fourth message. Order messages still link: after the orders `A` and `X`, a replace request
`35=G|11=B|41=A|...` gives the rows `A · B` and `X`; a cancel reject `35=9|37=O9|11=B|41=A|39=0|434=1`
gives `A · B · O9` and `X`; an execution report with `37=O1|11=B|41=A` gives `A · B · O1` and `X`.

**2. A report that repeats an execution changes the state of the order** (`src/orderbook.js`). A second
ExecutionReport with an ExecID the order already has is left out of the totals as a repeat (both cards say
`The same execution is in message #...`). Today the state shown for the order is still taken from it. From
this ticket on the state of an order is taken from the last report that is not left out as a repeat (a
report that is no execution of its own, such as a status, still gives the state as today).

```
Logon C to E
Logon E to C
35=D|49=C|56=E|11=A|21=1|55=ABC|54=1|60=20261207-10:00:00|38=10|40=2|44=5
35=8|49=E|56=C|37=O1|11=A|17=F1|55=ABC|54=1|38=10|150=F|39=1|32=1|31=5|14=1|151=9|6=5
35=8|49=E|56=C|37=O1|11=A|17=F1|55=ABC|54=1|38=10|150=F|39=2|32=9|31=5|14=10|151=0|6=5
```

Today the order row reads `A · O1 | 1 | Buy 10 ABC @ 5 Limit | Filled | 1 | 5`: filled, with one of ten
done. From this ticket on the state cell is `PartiallyFilled`; the other cells are the same. With `17=F2`
in the last report the row is `... | Filled | 10 | 5` as today. With a third report after the two above,
`17=C1|150=4|39=4|14=1|151=0|6=5`, the state is `Canceled`.

**3. Equal CompIDs: both directions counted as one** (`src/sessions.js`). When SenderCompID and
TargetCompID of a message are equal, the CompID cannot tell which end sent it. From this ticket on the
direction of such a message is told by the whole sender end (CompID, SubID, LocationID), also when the
pair is read as one session by CompID alone.

```
35=5|49=X|56=X|50=A|57=B|34=1
35=5|49=X|56=X|50=B|57=A|34=1
```

Today: one session with `count` `{ ab: 2, ba: 0 }`, not ended cleanly. From this ticket on:
`{ ab: 1, ba: 1 }`, `cleanEnd` `true`, the messages have `direction` `ab` and `ba`, and the sessions row
reads `X ↔ X`, clean, `1 → · 1 ←`. With a Logon each way before them: `{ ab: 2, ba: 2 }`, clean. The same
counts when `analyse` is given the rule `comp` for the pair. Different CompIDs are told apart by the
CompID as today, whatever their SubIDs.

**4. A line end inside a quoted cell splits the row** (`src/readers/delimited.js`). In a delimited text a
cell that starts with `"` ends at the next `"` that is not doubled, as today. From this ticket on a line
end before that closing quote does not end the row: the lines are joined into one row, with one line feed
(`\n`) for each line end between them, whatever the line end was (LF, CRLF, CR); empty lines between
them are dropped. A `"` inside a cell that does not start with one opens nothing, as today. When the text
ends while a quoted cell is still open, nothing is joined: that line and the lines after it are rows of
their own, as today.

```
Symbol,Side,ClOrdID,Note
ACME,Buy,A1,"first line
second line"
```

Today: two rows, the first with `Note` = `first line`, the second malformed (`Row 2: 1 values where the
header has 4`). From this ticket on: `1 row`, `1 valid`, `0 malformed`, and the card has
`Note` = `first line` + line feed + `second line`. Rows before and after a joined row keep their numbers.
The limit of 10,000 rows counts rows, not lines: 10,000 rows of two lines each are read, and one more row
is refused with `messages` 10,001.

**5. A file chosen twice is left out without a word** (`src/main.js`). When the same file (the same name,
size and time of last change) is among the chosen files more than once, it is read once; the worker's
`ready` answer already lists the names left out in `duplicates`. From this ticket on the page says so:
when a `ready` answer has names in `duplicates` and the note (`#file-note`) is not showing something else,
the note shows `t('main.repeatsLeftOut', { names })`, where `names` is each name passed through
`shownText`, joined with `, `, in the order of `duplicates`:

- `Left out because the same file was chosen more than once: day1.log`
- `No se han leído por haberse elegido el mismo archivo más de una vez: day1.log`

Nothing is shown when no file is left out, or when two files have the same name but differ in size or
time. The note goes when the file is closed, as every note does, and after a change of language it is
shown in the new language (the file is read again and answered again).

Acceptance criteria
- AC1: The log of item 1, with `35=j` and with `35=B`: the summary says `2 orders`, the order rows are `A`
  and `B`, order `A` shows cards #2 and #4 and order `B` shows #3. Without identifiers in the fourth
  message: rows `A` and `B`.
- AC2: The three logs with order messages in item 1 give the rows stated there.
- AC3: The log of item 2 gives the row `A · O1`, `1`, `Buy 10 ABC @ 5 Limit`, `PartiallyFilled`, `1`,
  `5`, and both report cards name each other (`The same execution is in message #5 (to C).` on #4, `... #4
  (to C).` on #5); with `17=F2` the state is `Filled` and the cumulative quantity `10`; with the third
  report the state is `Canceled`.
- AC4: The log of item 3 gives one session with the counts, the clean end, the directions and the row
  stated; with Logons first `{ ab: 2, ba: 2 }` and clean; the same counts with the rule `comp`; for
  `49=X|56=Y|50=A|57=B`, `49=Y|56=X|50=B|57=A`, `49=X|56=Y|50=Z|57=B` the directions are `ab`, `ba`, `ab`.
- AC5: The text of item 4 gives one valid row with the four values. With CRLF and a cell over three
  lines the value is `one` + LF + `two` + LF + `three` and the rows before and after are whole. A row
  `B,Buy,2,"say ""hi""` + line end + `there",` is one row of five values and is reported as
  `Row 1: 5 values where the header has 4`. Two quoted cells with a line end each in one row work
  (`B,"Buy` / `more",2,"n` / `m"`). `B,Buy,2,5" disk` is one row with the value `5" disk`. With `;` as the
  separator, `B;Buy;2;"a;b` / `c"` gives `a;b` + LF + `c`.
- AC6: `A,Buy,1,x`, `B,Buy,2,"open`, `C,Buy,3,y`, `D,Buy,4,z` under the header give four rows and no
  error, the second with the value `open`. The 10,000 rows of two lines are read; with one more row
  `analyse(text).limit.messages` is 10,001.
- AC7: `day1.log` (two messages), `day2.log` (one) and `day1.log` again, chosen together: the label says
  `2 files` and `3 messages`, three cards, and the note is the English sentence with `day1.log`. With two
  names left out the note names each once, in the order they were first left out, and a name with U+202E
  is written with `U+202E`. On the Spanish page the Spanish sentence. No note for two different files, or
  for two files of the same name with different times (both are read).
- AC8: After `#lang=es` with such files open the note is the Spanish sentence; after `Close file` there
  is no note.
- AC9: Every existing test passes; the only changes to existing tests are the two lines named below.

**Existing tests.** One test of the repository expects the two messages of item 3 to count the same way,
which is the wrong answer. This ticket changes exactly these two lines, and no other line of an existing
test. This is the owner's written permission for them.

`test/sessions.test.js`, lines 179 to 180 (two messages between equal CompIDs whose SubIDs are swapped go opposite ways (O3.9); counting both one way was the wrong answer the review found):

```
-    expect(same.sessions[0].count).toEqual({ ab: 2, ba: 0 });
-    expect(memberships(same)).toEqual([[1, 'ab'], [1, 'ab']]);
+    expect(same.sessions[0].count).toEqual({ ab: 1, ba: 1 });
+    expect(memberships(same)).toEqual([[1, 'ab'], [1, 'ba']]);
```

Files expected to change: `src/facts.js`, `src/orderbook.js`, `src/sessions.js`,
`src/readers/delimited.js`, `src/main.js`; `test/sessions.test.js` (the two lines); new tests.
