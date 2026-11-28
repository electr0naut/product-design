+++
key = "FXL-27"
title = "The dictionary carries the message structure: fields, required fields and groups of each message"
rank = 27
blocked_by = []
labels = []
+++
The dictionary of each version gains what a message may carry (PRD v2.0 TR-001; technical design v2.0
section 17, which is the full statement and wins where this ticket is shorter). Nothing on the page changes
with this ticket; the validation of FXL-28 and FXL-29 is built on it.

The build. `tools/build-dictionary.mjs` reads the two pinned Orchestra files as today and writes, for each
version, one object with the keys `fields`, `header`, `trailer`, `messages`, `groups` and `commit`, in that
order:

- `fields` is as today, and a field whose `type` is a code set also has `base`, the `type` attribute of
  that `codeSet` element (ExecInst 18 in FIX 4.4: `"type": "ExecInstCodeSet", "base": "MultipleValueString"`).
  No other field has `base`.
- `header` and `trailer` are `{ fields, required, groups }` from the components named `StandardHeader` and
  `StandardTrailer`.
- `messages` maps each MsgType to `{ name, fields, required, groups }`. The header and trailer components are
  left out of a message's own entry; every other component is flattened into the place where it is
  referenced, at any depth.
- `fields` (of a message, the header, the trailer or a group) lists in document order the tags that may stand
  at that level: every `fieldRef`, and for every `groupRef` the group's count tag (the `id` of its
  `numInGroup` element). The members of a group are listed in the group, not in the message.
- `required` lists the tags of `fields` that are required: a `fieldRef` or `groupRef` with
  `presence="required"`, and, for one inside a component, only when every `componentRef` on the way to it is
  required as well.
- `groups` (of a level) maps each count tag of that level, as text, to a group id, the `id` attribute of the
  Orchestra `group` element, as text.
- `groups` (of the object) maps each group id to `{ count, first, fields, required, groups }`: `count` is
  the count tag, `first` the first tag of the definition after the count (through a component when the
  definition starts with one), and the other three describe one entry, as for a message. Only groups that a
  message, the header or another listed group refers to are written.

The file. Each of `src/dictionary/fix42.js` and `src/dictionary/fix44.js` is still `export default `, one
JSON object and `;`, then one line end. The object is now written with `JSON.stringify(object)`, with no
indentation, so that the page does not grow: each file must be smaller than it is today (54,701 and 157,597
bytes).

The lookups, in `src/dictionary.js`. `lookup` and `enumName` do not change. Three exports are new. Each
returns `null` for an unsupported BeginString, and a name of `Object.prototype` (`constructor`, `__proto__`,
`toString`) is never found as a tag, a MsgType or a group id:

- `baseType(beginString, tag)`: the field's `base` when it has one, otherwise its `type`; `null` for a tag
  the dictionary does not have.
- `messageDef(beginString, msgType)`: `{ name, fields, required, groups }` for the whole message: the
  header's lists, then the message's own, then the trailer's, and the three `groups` maps merged. `null` for
  a MsgType the version does not define.
- `groupDef(beginString, id)`: the group's entry, or `null`.

`tools/build-dictionary.mjs`, `src/dictionary.js`, the two generated files and `test/dictionary.test.js` are
expected to change. The generated files are written by the build tool, never by hand, and the pinned
Orchestra files and their commit do not change. Existing tests that read the indentation or the exact bytes
of the generated files move to the new format; no other existing test changes.

Acceptance criteria
- AC0: `src/dictionary.js` exports `baseType`, `messageDef` and `groupDef` with the arguments above, and the
  default export of each generated file has exactly the keys `fields`, `header`, `trailer`, `messages`,
  `groups`, `commit`.
- AC1: FIX 4.2 has 46 messages and 29 groups; FIX 4.4 has 93 messages and 91 groups.
- AC2: `messageDef("FIX.4.4", "0")` has the name `Heartbeat`, the fields
  `[8, 9, 35, 49, 56, 115, 128, 90, 91, 34, 50, 142, 57, 143, 116, 144, 129, 145, 43, 97, 52, 122, 212, 213, 347, 369, 627, 112, 93, 89, 10]`
  (the header, then TestReqID 112, then the trailer), `required` `[8, 9, 35, 49, 56, 34, 52, 10]` and
  `groups` `{ "627": "2085" }`.
- AC3: Symbol 55 is required in a FIX 4.2 NewOrderSingle and is not required in a FIX 4.4 one, because the
  FIX 4.4 file marks the Instrument component as required and not the Symbol inside it. The message's own
  required tags are `[11, 21, 55, 54, 60, 40]` in FIX 4.2 and `[11, 54, 60, 40]` in FIX 4.4.
- AC4: `groupDef("FIX.4.4", "1012")` (Parties) is `count` 453, `first` 448, `fields` `[448, 447, 452, 802]`
  and `groups` `{ "802": "2077" }`; group 2077 has the fields `[523, 803]`. The header group 2085 (NoHops
  627) has `first` 628 and the fields `[628, 629, 630]`.
- AC5: One count tag can open different groups in different messages: NoAllocs 78 names five different
  groups across the FIX 4.4 messages.
- AC6: In neither version does a tag stand in two places of one message (twice in `fields`, in two of its
  groups, or in a group and at the top level). A test in `test/dictionary.test.js` checks it on the
  generated files.
- AC7: `baseType("FIX.4.4", 18)` is `MultipleValueString`, `baseType("FIX.4.4", 38)` is `Qty`,
  `baseType("FIX.4.2", 272)` is `UTCDate`, and it is `null` for tag 20 in FIX 4.4 (which that version does not
  have) and for any tag in `FIX.4.3`.
- AC8: Each generated file is exactly `export default ${JSON.stringify(object)};` and a line end, and is
  smaller than 54,701 bytes (`fix42.js`) and 157,597 bytes (`fix44.js`). Running the build tool again gives
  the same bytes.
- AC9: `lookup` and `enumName` return what they return today for every tag and value.
