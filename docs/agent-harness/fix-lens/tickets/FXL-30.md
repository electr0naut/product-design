+++
key = "FXL-30"
title = "A line that is a message without its BeginString is listed as malformed, not dropped"
rank = 30
blocked_by = []
labels = []
+++
A message that has lost its `8=FIX...` (a truncated or damaged line) is silently dropped today: the page shows
one message fewer and says nothing. From v2.0 such a line is listed as a malformed message (PRD v2.0 US-013,
AC-073; validation finding FL-12; technical design v2.0 section 20, which changes section 3).

The rule. After the candidates of a line are found as today, a line in which no candidate starts is one
candidate, the whole line, when both hold:

- `35=` stands at the start of the line or right after one of the four delimiter forms of section 3;
- the line, without its trailing spaces and tabs and without one delimiter form at its very end, ends in
  `10=` and exactly three digits, and that `10=` comes right after a delimiter form.

Its Message is `{ number, start, end, fields: [] }`: `start` and `end` are those of the line, `fields` is
empty, and it is numbered in its place among the candidates of the log. It counts towards the limits of
section 4. `checkMessage` gives it, before every other rule, the ParseError rule `no_begin_string`, with
`position` the 1-based position of the line's first character and the text
`Message <N>: no BeginString at position <P>`. A line that holds a candidate is read as today, whatever else
is on it; a line that fails either condition stays ordinary text.

`src/framing.js` and `test/framing.test.js` are expected to change. One existing test changes on purpose:
`AC3: 8=FIX inside a field value > does not start a message when 8=FIX appears inside a field value` in
`test/framing.test.js` has the case `448=FIXCLIENT|35=0|10=042|`, which today gives no message and from this
ticket gives one headless candidate; that case moves to the new behaviour, and the other cases of the test
stay. No other existing test changes.

Acceptance criteria
- AC0: `splitMessages` and `checkMessage` keep their signatures; the new rule name is `no_begin_string`.
- AC1: For a log of three lines, a valid Logon, then `35=D|49=CLI|56=BRK|34=2|11=C1|55=ACME|54=1|10=123|`,
  then a valid Heartbeat, the page data has three messages: 1 and 3 valid, and 2 malformed with the rule
  `no_begin_string`, the text `Message 2: no BeginString at position <P>` and `<P>` the position of the
  first character of the second line.
- AC2: The candidate is the whole line, with `fields` `[]`.
- AC3: A line whose `8=FIX` has one character damaged (`8=FIY.4.4|9=...|35=0|...|10=nnn|`, `9=FIX.4.4|...`)
  is a headless candidate.
- AC4: It holds for each of the four delimiter forms, with and without the last delimiter, with other text
  before `35=` on the line and with spaces or tabs after the end.
- AC5: `35=0|10=000|` (MsgType first on the line) is a headless candidate.
- AC6: Not candidates: a line with no `35=`; `135=0|10=000|` and `x35=0|10=000|` (35 not at a field start);
  a line that ends in `10=00|`, `10=0000|`, `10=abc|` or `110=000|`; a line whose `10=nnn` is followed by
  other text.
- AC7: A line that holds a candidate is read as before: `18=FIX.4.4|9=5|35=0|10=000|` has no candidate that
  starts (the `8=FIX` follows a digit), so the line is one headless candidate; a line with a real message
  and a headless one after it gives the real message only.
- AC8: Messages are numbered in the order of the log, headless lines included, and headless lines count
  towards the limit of 10,000 messages.
- AC9: 10,000 lines of plain text with no message are still split in under 1 second.
