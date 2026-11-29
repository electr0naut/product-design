+++
key = "FXL-36"
title = "Findings use the repeating groups, and each decoded message carries the place of its fields"
rank = 36
blocked_by = ["FXL-35"]
labels = []
+++
`validate` and `analyse` use `readGroups` of FXL-35 (PRD v2.0 US-012: AC-069, AC-071, AC-072; technical
design v2.0 section 19, "What this changes in section 18"). The page shows the groups with FXL-37.

`validate(message)` in `src/validate.js` changes in this way, and in no other:

- The exemption of FXL-29 for the members of a group ends: the function no longer skips a tag because it is a
  member of a group of the message.
- `duplicate_tag` is for depth 0 only: the second and each later appearance, among the fields that
  `readGroups` puts at depth 0, of a tag of `def.fields` that is not user-defined. A tag that repeats in the
  entries of a group is never `duplicate_tag`. A count field at depth 0 that appears again is still one.
- `not_in_message` is no longer worked out here: it comes from `readGroups`, with the same text as today.
- All the findings of `readGroups(message)` are among the findings of the message.
- Order. The findings with `index` `null` come first, as today. The others follow by `index`; on one field
  the order is `duplicate_tag`, `not_in_message`, `group_outside`, `group_first`, `group_count`, the
  `required_missing` of an entry that starts at that field, and last the finding of the field's value.
- When `def` is `null` and for an unsupported version nothing changes.

`analyse(text)` in `src/analyse.js` gives each decoded message one more key, `groups`: the `rows` of
`readGroups` for that message, one per field. `decode()` and the other keys of `analyse()` do not change.
Findings still never change validity, the timeline, the orders or the trading summary.

The examples are FIX.4.4 NewOrderSingle bodies unless they say otherwise.

Acceptance criteria
- AC0: `11=C1 453=2 448=P1 447=D 448=P2 447=D`, the other required fields, then a second `11=C2`: the only
  finding is `duplicate_tag` on the second 11.
- AC1: `453=2 448=P1 447=D 447=D 452=3`: the only finding is `group_first` on the second 447
  (`A NoPartyIDs entry must start with PartyID (448)`); it is not `duplicate_tag`.
- AC2: `453=3` with two entries gives `group_count` (`NoPartyIDs (453) says 3, 2 entries found`), and a 447
  after the group has closed gives `group_outside`, each as the only finding of its message.
- AC3: `453=1 448=P1`, a top-level field, then `453=1 448=P2 448=P3`: the second 453 gets `duplicate_tag`
  and then `group_count` (`says 1, 2 entries found`).
- AC4: A FIX.4.4 NewOrderList without 394 whose second NoOrders entry lacks 67 and 54 gives, in this order,
  `required_missing` for 394 with `index` `null`, then for 67 and 54 with the `index` of that entry's first
  field and the text `... is required in each NoOrders entry and is missing from entry 2`.
- AC5: `453=1 447= 448=P1` (447 empty): the 447 field gets `group_first` and then `empty_value`, after the
  `group_count` of the 453 field. `452=one` before `453=1 448=P1` gets `group_outside` and then
  `not_in_code_set`.
- AC6: `453=1 448=P1 4999= 112=x 447=D`: 4999 gets `not_in_message` and then `empty_value`, 112 gets
  `not_in_message`, and there is no other finding.
- AC7: User-defined tags that repeat at depth 0 and inside entries give no finding. A Heartbeat with
  `453=2 448=P1 448=P2` gives three `not_in_message` findings and nothing else.
- AC8: Each message in `analyse(text).decoded` has the keys `beginString`, `fields`, `findings`, `groups`,
  `label`, `number` and `supported`; `groups` has one `{ depth, entry, starts }` per field and equals
  `readGroups(message).rows`; for a message without groups and for a FIX.4.1 message every item is
  `{ depth: 0, entry: null, starts: false }`.

Files expected to change: `src/validate.js`, `src/analyse.js`, `test/validate.test.js` and
`test/analyse.test.js`. No existing test is expected to change; the new cases are added.
