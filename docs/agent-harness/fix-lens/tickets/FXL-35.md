+++
key = "FXL-35"
title = "Repeating groups: each field of a message is placed in the groups its dictionary defines"
rank = 35
blocked_by = ["FXL-34"]
labels = []
+++
A message's repeating groups are read as the dictionary defines them (PRD v2.0 US-012: AC-069, AC-071,
AC-072; technical design v2.0 section 19, which is the full statement). This ticket adds the reader only.
Nothing calls it yet: `validate` and `analyse` use it with FXL-36, and the page with FXL-37.

`src/groups.js` is a new pure module. `readGroups(message)` takes a Message of design section 2 (it reads
`message.fields` only and changes nothing) and returns `{ rows, findings }`, with exactly those two keys.

`rows` has one item per field, in the same order: `{ depth, entry, starts }`. `depth` is 0 outside every
group, 1 in an entry of a group, 2 in an entry of a group inside it, and so on. `entry` is the number of the
entry the field is in, from 1 (a nested group counts from 1 again in each parent entry), or `null` at depth
0. `starts` is `true` on the first field of each entry and `false` everywhere else.

With `def = messageDef(beginString, first value of 35)` and `groupDef(beginString, id)` (FXL-27): when `def`
is `null` (an unsupported version, or a MsgType the version does not define) every row is
`{ depth: 0, entry: null, starts: false }` and there are no findings.

Reading. The fields are taken in order, with a stack of what is open: the message at the bottom
(`def.fields`, `def.groups`), then one group per level of nesting. A level accepts a tag when the tag is in
its `fields`. For each field, find the innermost open level that accepts its tag.

- Found: close every level above it. Then:
  - in the message: the field is at depth 0.
  - in a group, and the tag is the group's `first`: a new entry starts here.
  - in a group, any other member: when the group has no entry yet, or the current entry already holds this
    tag, a new entry starts here with the finding `group_first`. Otherwise the field joins the current entry.
  - in both cases, when the tag is a count tag at that level (a key of the level's `groups`), it opens that
    group above the level, with no entry yet. A count tag at depth 0 that appears again opens its group again.
- Not found: nothing is closed. The field joins the innermost open entry: a group that is open with no entry
  yet has no entry to join, so the field goes to the level under it (the parent entry, or depth 0). It never
  starts an entry. Its finding is `group_outside` when the tag is a member of a group of this message at any
  depth (the groups reached from `def.groups`, and from the `groups` of those); nothing when it is
  user-defined (5000 to 9999, and above 20000); `not_in_message` otherwise.

A group closes when a level under it accepts a field, and at the end of the message. On closing, when the
count field's value is one or more digits and is not the number of entries found, the count field gets
`group_count` (`453=02` with two entries agrees; `453=0` with none agrees; `453=1` with none does not). A
value that is not digits gets no `group_count`.

When an entry ends (the next entry starts, or its group closes), each tag of the group's `required` that the
entry does not hold gets `required_missing`, in the order of `required`, with the `index` of the entry's
first field.

A finding is `{ rule, tag, index, text }` with exactly those keys, as in FXL-29. `findings` is sorted by
`index`; on one field the order is `not_in_message`, `group_outside`, `group_first`, `group_count`,
`required_missing`. `label(tag)` is `<name> (<tag>)`, or `Unknown tag <tag>` for a tag the dictionary does
not have; `<name of the count tag>` is the name alone (`NoPartyIDs`).

| Rule | `tag` and `index` | Text |
|---|---|---|
| `group_count` | the count field | `<label of the count tag> says <value>, <n> entries found` (`1 entry found` for one) |
| `group_first` | the field that starts the entry | `A <name of the count tag> entry must start with <label of first>` |
| `group_outside` | the field | `<label> belongs to the <name of the count tag> group and appears outside it` |
| `required_missing` | the missing tag; the entry's first field | `<label> is required in each <name of the count tag> entry and is missing from entry <n>` |
| `not_in_message` | the field | `<label> is not defined for <def.name> in <beginString>`, as in FXL-29 |

For `group_outside`, the group named is the first that has the tag in its `fields`, going through
`def.groups` in ascending order of count tag and looking at each group before the groups inside it.

`readGroups` does not report `duplicate_tag`, the message's own `required_missing` or value findings; those
stay in `validate`. A group the dictionary does not define for the message is never opened: in a Heartbeat,
`453=2 448=P1 448=P2` is three fields at depth 0, each `not_in_message`.

The examples are FIX.4.4 NewOrderSingle bodies; in FIX.4.4 the group of 453 NoPartyIDs has `first` 448 and
the fields 448, 447, 452, 802, and 802 NoPartySubIDs inside it has `first` 523 and the fields 523, 803.

Acceptance criteria
- AC0: `readGroups` returns `{ rows, findings }`; for `453=2 448=P1 447=D 452=1 448=P2 447=D 452=3` between
  top-level fields, 453 is at depth 0, the six fields after it are at depth 1 in entries 1, 1, 1, 2, 2, 2 with
  `starts` true on each 448 only, the fields after them are at depth 0, and there is no finding.
- AC1: `453=1 448=P1 802=2 523=S1 803=1 523=S2`: 802 is at depth 1 in entry 1, and the four fields after it
  are at depth 2 in entries 1, 1, 2, 2, starting at each 523. A group of the standard header (627 NoHops in
  FIX.4.4) and a FIX.4.2 group (78 NoAllocs in NewOrderSingle) are read the same way.
- AC2: `453=3` followed by two entries gives one `group_count` on the 453 field with the text
  `NoPartyIDs (453) says 3, 2 entries found`; with one entry and `453=2` the text ends `1 entry found`;
  `453=1` with no entry gives `says 1, 0 entries found`; `453=0` with none, `453=02` with two and `453=x`
  give no `group_count`.
- AC3: `453=2 447=D 448=P1`: 447 starts entry 1 with `group_first` and the text
  `A NoPartyIDs entry must start with PartyID (448)`; 448 starts entry 2. `448=P1 447=D 447=D`: the second
  447 starts entry 2 with `group_first`.
- AC4: `448=P0` before `453=1 448=P1`, and `447=D` after a top-level field has closed the group, are at
  depth 0 with `group_outside` and the text `PartyID (448) belongs to the NoPartyIDs group and appears
  outside it` (for 447, `PartyIDSource (447) ...`). `453=1 448=P1 523=S1 447=D` (no 802): 523 stays in entry
  1 at depth 1 with `PartySubID (523) belongs to the NoPartySubIDs group and appears outside it`.
- AC5: Inside an entry, `5001=x` and `20001=y` join the entry with no finding and the entry goes on; `4999=z`
  joins it with `not_in_message`. Right after `453=1`, before any entry, `5001=x` is at depth 0.
- AC6: In a FIX.4.4 NewOrderList (`35=E`; group 73 NoOrders, `first` 11, `required` 11, 67, 54) with the
  entries `11=A 67=1 54=1` and `11=B 55=X`, the findings are `required_missing` for 67 and then 54, both with
  the `index` of the second `11`, the first reading
  `ListSeqNo (67) is required in each NoOrders entry and is missing from entry 2`.
- AC7: `453=1 802=2 523=S1 448=P1`: the 802 field gets `group_first` and then `group_count`
  (`NoPartySubIDs (802) says 2, 1 entry found`), and the 453 field before it gets `group_count`
  (`says 1, 2 entries found`).
- AC8: A Heartbeat with `453=2 448=P1 448=P2 5001=a` is all depth 0 with `not_in_message` on the first three;
  a message whose 35 the version does not define, and a FIX.4.1 message, are all depth 0 with no findings.
- AC9: `readGroups` leaves the message as it was, and reads 10,000 messages with two groups each in under 1
  second.

Files expected to change: `src/groups.js` and `test/groups.test.js`, both new. No existing file and no
existing test is expected to change.
