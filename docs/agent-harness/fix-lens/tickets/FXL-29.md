+++
key = "FXL-29"
title = "Findings: each valid message is checked against the definition of its message type"
rank = 29
blocked_by = ["FXL-28"]
labels = []
+++
Each valid message is checked against what the dictionary says its message type may carry, and what does not
fit is reported as a finding (PRD v2.0 US-011: AC-063, AC-064, AC-067; technical design v2.0 section 18,
which is the full statement). A message with findings is still valid and still takes part in every other
result. The page shows the findings with FXL-32; this ticket computes them.

`validate(message)`, a new export of `src/validate.js`, takes a Message of design section 2 (`{ number,
start, end, fields }`) and returns a list of findings `{ rule, tag, index, text }`, with exactly those four
keys. `index` is the position in the message's `fields` of the field the finding is about, or `null` when the
finding is about a field that is not there. A message of an unsupported version has no findings.

With `def = messageDef(beginString, first value of 35)` (FXL-27):

- `required_missing`: one per tag of `def.required` that does not appear in the message. `index` is `null`.
  A tag that is there with an empty value is not missing.
- `duplicate_tag`: on the second and each later appearance of a tag of `def.fields`.
- `not_in_message`: on a tag that is not in `def.fields`.
- Never a finding of the last two kinds: a user-defined tag (5000 to 9999, and above 20000), and a tag that
  is a member of a group of the message at any depth (the groups reached from `def.groups`, and from the
  `groups` of those). Such tags repeat by design; groups get their own ticket later.
- When `def` is `null` (a MsgType the version does not define), the header and the trailer alone are used:
  their required tags are checked, and no tag is `duplicate_tag` or `not_in_message`.
- Every field gets `checkValue` (FXL-28), and its result, when not `null`, is a finding on that field.

Order: the findings with `index` `null` first, in the order of `def.required`; then the others by `index`;
on one field, `duplicate_tag` or `not_in_message` comes before the finding of its value.

Texts. `label` is `<name> (<tag>)`, or `Unknown tag <tag>` for a tag the dictionary does not have.
`<message>` is `def.name`, or `MsgType <value of 35>` when `def` is `null`. `<kind>` is the `baseType` of
the tag. A text never quotes the value.

| Rule | Text |
|---|---|
| `required_missing` | `<label> is required in <message> and is missing` |
| `duplicate_tag` | `<label> appears more than once` |
| `not_in_message` | `<label> is not defined for <message> in <BeginString>` |
| `empty_value` | `<label> has no value` |
| `not_in_code_set` | `<label> has a value that is not in its code set` |
| `bad_format` | `<label> does not have the form of <kind>` |

`analyse()` adds `findings: validate(message)` to each object of its `decoded` list. `decode()` itself
returns the keys it returns today, and `analyse()` returns the keys it returns today. Findings never change
`errors`, `timeline`, the order groups, the trading summary or any count of valid and malformed messages.

Multiple values in the decode (AC-067). In `decode()`, the `enumName` of a field whose `baseType` is
`MultipleValueString` and that has a code set is the meaning of each part of the value, split at single
spaces, joined by `, ` (a comma and a space); a part that is not in the code set reads `unknown value`. Every
other field is looked up whole, as today.

`src/validate.js`, `src/analyse.js`, `src/decode.js`, `test/validate.test.js`, `test/analyse.test.js` and
`test/decode.test.js` are expected to change. Existing tests that compare a whole object of `decoded` with an
exact object gain the `findings` key; no other existing test changes. `src/render.js` does not change: the
page shows nothing new yet.

Acceptance criteria
- AC0: `src/validate.js` exports `validate(message)`, and every object of `analyse(text).decoded` has a
  `findings` list.
- AC1: A FIX 4.4 Heartbeat with 8, 9, 35, 49, 56, 34, 52 and 10 has no findings. Without 52 it has one:
  `{ rule: "required_missing", tag: 52, index: null, text: "SendingTime (52) is required in Heartbeat and is
  missing" }`.
- AC2: A FIX 4.4 NewOrderSingle without Symbol 55 has no finding for it, and a FIX 4.2 one has
  `Symbol (55) is required in NewOrderSingle and is missing` (FXL-27 AC3).
- AC3: A Heartbeat that carries `112=` (empty) as its eighth field has `{ rule: "empty_value", tag: 112,
  index: 7, text: "TestReqID (112) has no value" }`.
- AC4: A NewOrderSingle with `38=1e3`, `40=Z` and then `40=2` has, in this order,
  `OrderQty (38) does not have the form of Qty`, `OrdType (40) has a value that is not in its code set` and
  `OrdType (40) appears more than once`, each with the `index` of its field.
- AC5: A Heartbeat that carries Symbol `55=ACME` has `Symbol (55) is not defined for Heartbeat in FIX.4.4`.
  A tag the dictionary does not have, for example 4999, reads `Unknown tag 4999 is not defined for Heartbeat
  in FIX.4.4`. Tags 5000 to 9999 and above 20000 never give `not_in_message` or `duplicate_tag`, and an empty
  value on one of them is still `empty_value`.
- AC6: The members of a group of the message are never `duplicate_tag` or `not_in_message`: an
  ExecutionReport with `453=2` and two entries of 448, 447 and 452 has no finding for them, and neither have
  the header's 627, 628, 629 and 630.
- AC7: A message with `35=ZZ` (not defined in the version) is checked for the header and trailer required
  tags and for its values only; a missing SendingTime reads
  `SendingTime (52) is required in MsgType ZZ and is missing`, the value of 35 itself is
  `MsgType (35) has a value that is not in its code set`, and a tag that repeats gets no finding.
- AC8: A message of an unsupported version (`FIX.4.1`) has `findings` `[]`.
- AC9: With findings or without, `errors`, `timeline`, the order groups, the trading summary and the counts
  of valid and malformed messages of a log are what they are today (AC-063).
- AC10: `18=1 6` decodes with the meaning `NotHeld, ParticipateDoNotInitiate`; `18=1 ZZ` with
  `NotHeld, unknown value`; a single value as today.
- AC11: `validate` over the 10,000 messages of the performance test finishes in under 0.5 seconds, and a
  test checks it (TR-005).
