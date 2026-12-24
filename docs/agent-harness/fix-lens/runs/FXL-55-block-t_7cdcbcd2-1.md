# FXL-55: BLOCKED for a human

## FXL-55 · gatekeeper (fix 1) (t_7cdcbcd2) is blocked (needs_input)

Reason: FXL-55: the fix pass edited or deleted tests that exist on base (test/orders.test.js); a person must decide

Head the latest gates ran on (full sha): `7574ce5809311ccc557cc8776fe8c1ea808fc535`

Host records for this load: gates x2, review x1, approval x0.

Fix passes: pass 1 (review)

Latest gates: passed True; missing ACs []

## Latest review (cost $3.5821, decision {'blocking': ['F1'], 'blocking_unproven': [], 'notes': []})
- F1 [high, conf 68] src/orders.js:60 `orderGroups` orders each group's `sessions` by the order its messages are replayed (first time a session is seen *within the group*), not by the order the sessions first appear in the log, so a group whose earliest message is not in the lowest-numbered session lists its sessions in the wrong order.
- F1: proven=True (AssertionError: assertion failed) test `test/orders-session-order.test.js > test_order_groups_sessions_follow_first_appearance_in_log`

## To decide this block

base `137f3675a9c1534ca39d955eb2c53c802e5f57d6`, first head `a3fe98ac4c2cbe54b1b3f9f9260c9aa82c97b6ce`, head now `7574ce5809311ccc557cc8776fe8c1ea808fc535`. Base test files the fix pass changed: `test/orders.test.js`.

### 1. Failing items of the first gates run
- none recorded (the fix pass came from the review)

### 2. The fix pass's diff of those files
```diff
diff --git a/test/orders.test.js b/test/orders.test.js
index ee669c2..7111b6b 100644
--- a/test/orders.test.js
+++ b/test/orders.test.js
@@ -428,6 +428,6 @@ test('test_order_groups_drop_copy_orderid_join_preserves_session_appearance_orde
     scopedMessage('8', 'BRK', 'DROP', [11, 'COPY1'], [37, 'O1']),
     scopedMessage('8', 'BRK', 'CLI', [11, '1'], [37, 'O1']),
   )).toStrictEqual([
-    { clOrdIds: ['1', 'COPY1'], orderIds: ['O1'], sessions: [2, 1], numbers: [2, 3, 4, 5] },
+    { clOrdIds: ['1', 'COPY1'], orderIds: ['O1'], sessions: [1, 2], numbers: [2, 3, 4, 5] },
   ]);
 });
```

### 3. The whole ticket's diff of those files
```diff
diff --git a/test/orders.test.js b/test/orders.test.js
index 96af9a6..7111b6b 100644
--- a/test/orders.test.js
+++ b/test/orders.test.js
@@ -1,5 +1,5 @@
 import { expect, test } from 'vitest';
-import { analyse } from '../src/analyse.js';
+import { analyse, reanalyse } from '../src/analyse.js';
 import { findOrder, orderGroups } from '../src/orders.js';
 import { buildMessage } from './helpers/fix.js';
 
@@ -16,27 +16,27 @@ function groupsFor(...messages) {
 test('test_order_groups_decoded_log_returns_exact_keys', () => {
   const text = log(['D', [11, 'A']], ['D', [11, 'B']]);
   expect(orderGroups(analyse(text).decoded)).toStrictEqual([
-    { clOrdIds: ['A'], orderIds: [], numbers: [1] },
-    { clOrdIds: ['B'], orderIds: [], numbers: [2] },
+    { clOrdIds: ['A'], orderIds: [], sessions: [1], numbers: [1] },
+    { clOrdIds: ['B'], orderIds: [], sessions: [1], numbers: [2] },
   ]);
 });
 
 test('test_order_groups_shared_clordid_merges_messages', () => {
   expect(groupsFor(['D', [11, 'A']], ['8', [11, 'A']])).toEqual([
-    { clOrdIds: ['A'], orderIds: [], numbers: [1, 2] },
+    { clOrdIds: ['A'], orderIds: [], sessions: [1], numbers: [1, 2] },
   ]);
 });
 
 test('test_order_groups_shared_orderid_merges_messages', () => {
   expect(groupsFor(['8', [11, 'A'], [37, 'X']], ['8', [11, 'B'], [37, 'X']])).toEqual([
-    { clOrdIds: ['A', 'B'], orderIds: ['X'], numbers: [1, 2] },
+    { clOrdIds: ['A', 'B'], orderIds: ['X'], sessions: [1], numbers: [1, 2] },
   ]);
 });
 
 test('test_order_groups_same_text_in_distinct_namespaces_stays_separate', () => {
   expect(groupsFor(['D', [11, 'S']], ['8', [37, 'S']])).toEqual([
-    { clOrdIds: ['S'], orderIds: [], numbers: [1] },
-    { clOrdIds: [], orderIds: ['S'], numbers: [2] },
+    { clOrdIds: ['S'], orderIds: [], sessions: [1], numbers: [1] },
+    { clOrdIds: [], orderIds: ['S'], sessions: [1], numbers: [2] },
   ]);
 });
 
@@ -46,14 +46,14 @@ test('test_order_groups_replace_cancel_chain_returns_one_group', () => {
     ['G', [11, 'C2'], [41, 'C1']],
     ['8', [11, 'C2'], [37, 'O1']],
     ['F', [11, 'C3'], [41, 'C2']],
-  )).toEqual([{ clOrdIds: ['C1', 'C2', 'C3'], orderIds: ['O1'], numbers: [1, 2, 3, 4] }]);
+  )).toEqual([{ clOrdIds: ['C1', 'C2', 'C3'], orderIds: ['O1'], sessions: [1], numbers: [1, 2, 3, 4] }]);
 });
 
 test('test_order_groups_late_execution_report_merges_earlier_groups', () => {
   expect(groupsFor(
     ['D', [11, 'A']], ['D', [11, 'B']],
     ['8', [11, 'A'], [37, 'X']], ['8', [11, 'B'], [37, 'X']],
-  )).toEqual([{ clOrdIds: ['A', 'B'], orderIds: ['X'], numbers: [1, 2, 3, 4] }]);
+  )).toEqual([{ clOrdIds: ['A', 'B'], orderIds: ['X'], sessions: [1], numbers: [1, 2, 3, 4] }]);
 });
 
 function cancelRejectGroups(orderId) {
@@ -62,20 +62,20 @@ function cancelRejectGroups(orderId) {
 
 test('test_order_groups_uppercase_none_omits_order_id', () => {
   expect(cancelRejectGroups('NONE')).toEqual([
-    { clOrdIds: ['K1'], orderIds: [], numbers: [1] },
-    { clOrdIds: ['K2'], orderIds: [], numbers: [2] },
+    { clOrdIds: ['K1'], orderIds: [], sessions: [1], numbers: [1] },
+    { clOrdIds: ['K2'], orderIds: [], sessions: [1], numbers: [2] },
   ]);
 });
 
 test('test_order_groups_mixed_case_none_retains_order_id', () => {
   expect(cancelRejectGroups('None')).toEqual([
-    { clOrdIds: ['K1', 'K2'], orderIds: ['None'], numbers: [1, 2] },
+    { clOrdIds: ['K1', 'K2'], orderIds: ['None'], sessions: [1], numbers: [1, 2] },
   ]);
 });
 
 test('test_order_groups_missing_or_empty_identifiers_omits_messages', () => {
   expect(groupsFor(['0'], ['8', [11, ''], [41, ''], [37, '']], ['D', [11, 'A']])).toEqual([
-    { clOrdIds: ['A'], orderIds: [], numbers: [3] },
+    { clOrdIds: ['A'], orderIds: [], sessions: [1], numbers: [3] },
   ]);
 });
 
@@ -87,8 +87,8 @@ test('test_order_groups_interleaved_late_merge_preserves_first_appearance', () =
     ['8', [11, 'A'], [41, 'C'], [37, 'X']],
     ['8', [11, 'Z'], [37, 'Y']],
   )).toEqual([
-    { clOrdIds: ['A', 'Z', 'C'], orderIds: ['Y', 'X'], numbers: [1, 3, 4, 5] },
-    { clOrdIds: ['B'], orderIds: [], numbers: [2] },
+    { clOrdIds: ['A', 'Z', 'C'], orderIds: ['Y', 'X'], sessions: [1], numbers: [1, 3, 4, 5] },
+    { clOrdIds: ['B'], orderIds: [], sessions: [1], numbers: [2] },
   ]);
 });
 
@@ -107,7 +107,7 @@ test('test_order_groups_repeated_identifier_tags_use_first_values', () => {
   expect(groupsFor(
     ['8', [11, 'A'], [41, 'B'], [37, 'X'], [11, 'C'], [41, 'D'], [37, 'Y']],
     ['9', [11, ''], [37, 'NONE'], [11, 'C'], [37, 'Y']],
-  )).toEqual([{ clOrdIds: ['A', 'B'], orderIds: ['X'], numbers: [1] }]);
+  )).toEqual([{ clOrdIds: ['A', 'B'], orderIds: ['X'], sessions: [1], numbers: [1] }]);
 });
 
 function deepFreeze(value) {
@@ -122,7 +122,7 @@ test('test_order_groups_repeated_calls_preserve_input_and_output', () => {
   const decoded = deepFreeze(analyse(log(['D', [11, 'A']], ['G', [11, 'B'], [41, 'A']])).decoded);
   const before = structuredClone(decoded);
   const first = orderGroups(decoded);
-  expect(first).toEqual([{ clOrdIds: ['A', 'B'], orderIds: [], numbers: [1, 2] }]);
+  expect(first).toEqual([{ clOrdIds: ['A', 'B'], orderIds: [], sessions: [1], numbers: [1, 2] }]);
   expect(orderGroups(decoded)).toEqual(first);
   expect(decoded).toEqual(before);
 });
@@ -167,8 +167,8 @@ test('test_order_groups_shared_clordid_across_clients_keeps_orders_separate', ()
     const snapshot = structuredClone(decoded);
     const groups = orderGroups(decoded);
     expect(groups).toStrictEqual([
-      { clOrdIds: ['7', '8'], orderIds: ['X1'], numbers: [1, 3, 5, 6] },
-      { clOrdIds: ['7'], orderIds: ['X2'], numbers: [2, 4] },
+      { clOrdIds: ['7', '8'], orderIds: ['X1'], sessions: [1], numbers: [1, 3, 5, 6] },
+      { clOrdIds: ['7'], orderIds: ['X2'], sessions: [2], numbers: [2, 4] },
     ]);
     expect(orderGroups(decoded)).toStrictEqual(groups);
     expect(decoded).toStrictEqual(snapshot);
@@ -184,8 +184,8 @@ const venueLog = [
 
 test('test_order_groups_shared_orderid_across_executors_keeps_orders_separate', () => {
   expect(groupsFor(...venueLog)).toEqual([
-    { clOrdIds: ['N1'], orderIds: ['5'], numbers: [1, 3] },
-    { clOrdIds: ['S1'], orderIds: ['5'], numbers: [2, 4] },
+    { clOrdIds: ['N1'], orderIds: ['5'], sessions: [1], numbers: [1, 3] },
+    { clOrdIds: ['S1'], orderIds: ['5'], sessions: [2], numbers: [2, 4] },
   ]);
 });
 
@@ -197,8 +197,8 @@ test('test_order_groups_third_party_report_copy_joins_by_orderid', () => {
 test('test_order_groups_cancel_without_origclordid_joins_target_executor', () => {
   const cancel = scopedMessage('F', 'FUND', 'NORTH', [11, 'N2'], [37, '5']);
   expect(groupsFor(...venueLog, cancel)).toEqual([
-    { clOrdIds: ['N1', 'N2'], orderIds: ['5'], numbers: [1, 3, 5] },
-    { clOrdIds: ['S1'], orderIds: ['5'], numbers: [2, 4] },
+    { clOrdIds: ['N1', 'N2'], orderIds: ['5'], sessions: [1], numbers: [1, 3, 5] },
+    { clOrdIds: ['S1'], orderIds: ['5'], sessions: [2], numbers: [2, 4] },
   ]);
 });
 
@@ -254,9 +254,9 @@ test('test_order_groups_same_party_and_value_keep_identifier_namespaces_separate
     scopedMessage('8', 'SELF', 'SELF', [37, '1']),
     scopedMessage('8', 'BRK', 'SELF', [37, '1']),
   )).toEqual([
-    { clOrdIds: ['1'], orderIds: [], numbers: [1] },
-    { clOrdIds: [], orderIds: ['1'], numbers: [2] },
-    { clOrdIds: [], orderIds: ['1'], numbers: [3] },
+    { clOrdIds: ['1'], orderIds: [], sessions: [1], numbers: [1] },
+    { clOrdIds: [], orderIds: ['1'], sessions: [1], numbers: [2] },
+    { clOrdIds: [], orderIds: ['1'], sessions: [2], numbers: [3] },
   ]);
 });
 
@@ -318,7 +318,7 @@ test('test_orderGroups_facts_only_order_chain_forms_one_group', () => {
     { number: 3, order: { kind: 'replaceRequest', client: 'CLIENT', clOrdId: 'C2', origClOrdId: 'C1' } },
     { number: 4, order: { kind: 'fill', executor: 'VENUE', orderId: 'O1' } },
   ];
-  expect(orderGroups(decoded)).toStrictEqual([{ clOrdIds: ['C1', 'C2'], orderIds: ['O1'], numbers: [1, 2, 3, 4] }]);
+  expect(orderGroups(decoded)).toStrictEqual([{ clOrdIds: ['C1', 'C2'], orderIds: ['O1'], sessions: [''], numbers: [1, 2, 3, 4] }]);
 });
 
 test('test_orderGroups_missing_or_empty_order_identifiers_make_no_group', () => {
@@ -329,7 +329,7 @@ test('test_orderGroups_missing_or_empty_order_identifiers_make_no_group', () =>
     { number: 4, order: { clOrdId: '', origClOrdId: '', orderId: '' } },
     { number: 5, order: { clOrdId: 'C1', client: null } },
   ];
-  expect(orderGroups(decoded)).toStrictEqual([{ clOrdIds: ['C1'], orderIds: [], numbers: [5] }]);
+  expect(orderGroups(decoded)).toStrictEqual([{ clOrdIds: ['C1'], orderIds: [], sessions: [''], numbers: [5] }]);
 });
 
 test('test_orderGroups_shared_facts_identifiers_stay_party_scoped', () => {
@@ -340,10 +340,10 @@ test('test_orderGroups_shared_facts_identifiers_stay_party_scoped', () => {
     { number: 4, order: { executor: 'SOUTH', orderId: 'O1' } },
   ];
   expect(orderGroups(decoded)).toStrictEqual([
-    { clOrdIds: ['C1'], orderIds: [], numbers: [1] },
-    { clOrdIds: ['C1'], orderIds: [], numbers: [2] },
-    { clOrdIds: [], orderIds: ['O1'], numbers: [3] },
-    { clOrdIds: [], orderIds: ['O1'], numbers: [4] },
+    { clOrdIds: ['C1'], orderIds: [], sessions: [''], numbers: [1] },
+    { clOrdIds: ['C1'], orderIds: [], sessions: [''], numbers: [2] },
+    { clOrdIds: [], orderIds: ['O1'], sessions: [''], numbers: [3] },
+    { clOrdIds: [], orderIds: ['O1'], sessions: [''], numbers: [4] },
   ]);
 });
 
@@ -353,5 +353,81 @@ test('test_orderGroups_conflicting_fix_fields_do_not_override_order_facts', () =
     order: { client: 'CLIENT', clOrdId: 'C1' },
     fields: [{ tag: 35, value: 'D' }, { tag: 49, value }, { tag: 11, value }],
   }));
-  expect(orderGroups(decoded)).toStrictEqual([{ clOrdIds: ['C1'], orderIds: [], numbers: [1, 2] }]);
+  expect(orderGroups(decoded)).toStrictEqual([{ clOrdIds: ['C1'], orderIds: [], sessions: [''], numbers: [1, 2] }]);
+});
+
+
+const deskLog = [
+  scopedMessage('A', 'CLI', 'BRK', [50, 'DESK1'], [34, 1], [108, 30]),
+  scopedMessage('A', 'CLI', 'BRK', [50, 'DESK2'], [34, 1], [108, 30]),
+  scopedMessage('D', 'CLI', 'BRK', [50, 'DESK1'], [34, 2], [11, '1']),
+  scopedMessage('D', 'CLI', 'BRK', [50, 'DESK2'], [34, 2], [11, '1']),
+  scopedMessage('8', 'BRK', 'CLI', [57, 'DESK1'], [34, 1], [11, '1'], [37, 'O1']),
+  scopedMessage('8', 'BRK', 'CLI', [57, 'DESK2'], [34, 1], [11, '1'], [37, 'O2']),
+];
+
+const deskGroups = [
+  { clOrdIds: ['1'], orderIds: ['O1'], sessions: [1], numbers: [3, 5] },
+  { clOrdIds: ['1'], orderIds: ['O2'], sessions: [2], numbers: [4, 6] },
+];
+
+test('test_order_groups_two_subid_desks_reusing_clordid_stay_separate', () => {
+  const { pairs, errors, decoded } = analyse(log(...deskLog));
+  expect(errors).toEqual([]);
+  expect(pairs).toMatchObject([{ rule: 'sub' }]);
+  deepFreeze(decoded);
+  const before = structuredClone(decoded);
+  expect(orderGroups(decoded)).toStrictEqual(deskGroups);
+  expect(orderGroups(decoded)).toStrictEqual(deskGroups);
+  expect(decoded).toStrictEqual(before);
+});
+
+test('test_order_groups_comma_in_session_or_client_keeps_keys_distinct', () => {
+  const decoded = [
+    { number: 1, session: 'a', order: { client: 'b,c', clOrdId: '1' } },
+    { number: 2, session: 'a,b', order: { client: 'c', clOrdId: '1' } },
+    { number: 3, session: 'a', order: { client: 'b,c', clOrdId: 'F1', origClOrdId: '1' } },
+    { number: 4, session: 'a,b', order: { client: 'c', clOrdId: 'F2', origClOrdId: '1' } },
+  ];
+  expect(orderGroups(decoded)).toStrictEqual([
+    { clOrdIds: ['1', 'F1'], orderIds: [], sessions: ['a'], numbers: [1, 3] },
+    { clOrdIds: ['1', 'F2'], orderIds: [], sessions: ['a,b'], numbers: [2, 4] },
+  ]);
+  // Without session metadata, the same messages still group by client.
+  const withoutSessions = decoded.map(({ number, order }) => ({ number, order }));
+  expect(orderGroups(withoutSessions)).toStrictEqual([
+    { clOrdIds: ['1', 'F1'], orderIds: [], sessions: [''], numbers: [1, 3] },
+    { clOrdIds: ['1', 'F2'], orderIds: [], sessions: [''], numbers: [2, 4] },
+  ]);
+});
+
+test('test_order_groups_pair_rule_switch_regroups_same_log', () => {
+  const inferred = analyse(log(...deskLog));
+  const { key } = inferred.pairs[0];
+  const merged = reanalyse(inferred, { [key]: 'comp' });
+  expect(orderGroups(merged.decoded)).toStrictEqual([
+    { clOrdIds: ['1'], orderIds: ['O1', 'O2'], sessions: [1], numbers: [3, 4, 5, 6] },
+  ]);
+  const split = reanalyse(merged, { [key]: 'sub' });
+  expect(orderGroups(split.decoded)).toStrictEqual(deskGroups);
+});
+
+test('test_order_groups_second_desk_origclordid_joins_only_its_order', () => {
+  const cancel = scopedMessage('F', 'CLI', 'BRK', [50, 'DESK2'], [34, 3], [11, 'F2'], [41, '1']);
+  expect(groupsFor(...deskLog, cancel)).toStrictEqual([
+    deskGroups[0],
+    { clOrdIds: ['1', 'F2'], orderIds: ['O2'], sessions: [2], numbers: [4, 6, 7] },
+  ]);
+});
+
+test('test_order_groups_drop_copy_orderid_join_preserves_session_appearance_order', () => {
+  expect(groupsFor(
+    scopedMessage('0', 'BRK', 'DROP'),
+    scopedMessage('D', 'CLI', 'BRK', [11, '1']),
+    scopedMessage('8', 'BRK', 'CLI', [11, '1'], [37, 'O1']),
+    scopedMessage('8', 'BRK', 'DROP', [11, 'COPY1'], [37, 'O1']),
+    scopedMessage('8', 'BRK', 'CLI', [11, '1'], [37, 'O1']),
+  )).toStrictEqual([
+    { clOrdIds: ['1', 'COPY1'], orderIds: ['O1'], sessions: [1, 2], numbers: [2, 3, 4, 5] },
+  ]);
 });
```

### 4. Files the fix pass touched
```
 src/orders.js       | 10 +++++++---
 test/orders.test.js |  2 +-
 2 files changed, 8 insertions(+), 4 deletions(-)
```

### 5. Latest gates record
passed **True**; missing ACs []; new tests 5, valid 5; lint True; pass_to_pass True.
Mutation: killed 30, survived 0, timeout 0, no tests 0, unrun 0, static (not measured) 0
