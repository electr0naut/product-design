# FXL-59: BLOCKED for a human

## FXL-59 · gatekeeper (fix 1) (t_f57ef50c) is blocked (needs_input)

Reason: FXL-59: the fix pass edited or deleted tests that exist on base (test/orderbook.test.js); a person must decide

Head the latest gates ran on (full sha): `3fcad826b254998bc575e57d2200bc15af5ae0f2`

Host records for this load: gates x2, review x1, approval x0.

Fix passes: pass 1 (review)

Latest gates: passed True; missing ACs []

## Latest review (cost $2.834, decision {'blocking': ['F1'], 'blocking_unproven': [], 'notes': []})
- F1 [high, conf 95] src/orderbook.js:25 duplicates() never checks order.report === true. It takes every record in the group that counts and has an execId, so client messages that carry an ExecID are listed in `also` as other copies of an execution. The walk only takes records with report true.
- F1: proven=True (AssertionError: assertion failed) test `test/orderbook-also-reports.test.js > test_analyse_dont_know_trade_is_not_listed_as_copy_of_execution`

## To decide this block

base `b599dad012a74512c382ca0c18c460b1633cef9e`, first head `6156d550a8d5db385c1fa38947bbb7e5cd1d5686`, head now `3fcad826b254998bc575e57d2200bc15af5ae0f2`. Base test files the fix pass changed: `test/orderbook.test.js`.

### 1. Failing items of the first gates run
- none recorded (the fix pass came from the review)

### 2. The fix pass's diff of those files
```diff
diff --git a/test/orderbook.test.js b/test/orderbook.test.js
index b2a9a21..c044f16 100644
--- a/test/orderbook.test.js
+++ b/test/orderbook.test.js
@@ -617,3 +617,23 @@ test('test_order_book_nine_thousand_duplicate_reports_finish_under_one_second',
   expect(result.answers.get(6001)).toBe(7501);
   expect(result.orders).toMatchObject([{ filled: '3000', avgPx: exact('10') }]);
 });
+
+
+test('test_analyse_dont_know_trade_is_not_listed_as_copy_of_execution', () => {
+  const fillCopy = (seq, target) => frame('8', seq, 'BRK', target, [
+    [11, 'C1'], [37, 'O1'], [17, 'E1'], [150, 'F'], [39, '1'], [55, 'ACME'], [54, '1'],
+    [32, '40'], [31, '10'], [14, '40'], [151, '60'], [6, '10'],
+  ]);
+  const reading = analyse([
+    frame('D', 1, 'CLI', 'BRK', [[11, 'C1'], [55, 'ACME'], [54, '1'], [38, '100'], [40, '1']]),
+    fillCopy(1, 'CLI'),
+    fillCopy(1, 'DROP'),
+    frame('Q', 2, 'CLI', 'BRK', [
+      [37, 'O1'], [17, 'E1'], [127, 'D'], [55, 'ACME'], [54, '1'], [32, '40'], [31, '10'],
+    ]),
+  ].join(''));
+  expect(reading.errors).toEqual([]);
+  expect(reading.orders.map(order => order.numbers)).toEqual([[1, 2, 3, 4]]);
+  expect(reading.decoded.map(record => record.also ?? null)).toEqual([null, [3], [2], null]);
+  expect(Object.hasOwn(reading.decoded[3], 'also')).toBe(false);
+});
```

### 3. The whole ticket's diff of those files
```diff
diff --git a/test/orderbook.test.js b/test/orderbook.test.js
index da7e1de..c044f16 100644
--- a/test/orderbook.test.js
+++ b/test/orderbook.test.js
@@ -481,3 +481,159 @@ test('test_order_book_nine_thousand_checked_reports_finish_under_one_second', as
     .toBe('CumQty is 8999; the fills give 9000 (#1, #2, #3, #4, #5, #6, #7, #8, #9, #10 and 8990 more).');
   expect(finding.from).toHaveLength(9000);
 });
+
+
+test('test_order_book_duplicate_execution_reports_list_each_other_in_also', async () => {
+  const decoded = [
+    newOrder(1),
+    fill(2, '2', '10', { execId: 'E1' }),
+    fill(3, '2', '10', { execId: 'E1' }),
+    fill(4, '4', '10', { execId: 'E4' }),
+    fill(5, '2', '10', { execId: 'E1' }),
+  ];
+  const { also, orders } = await book(decoded);
+  expect(also.get(2)).toEqual([3, 5]);
+  expect(also.get(3)).toEqual([2, 5]);
+  expect(also.get(5)).toEqual([2, 3]);
+  expect(also.size).toBe(3);
+  expect(also.has(1)).toBe(false);
+  expect(also.has(4)).toBe(false);
+  expect(orders).toMatchObject([{ filled: '6', avgPx: exact('10'), numbers: [1, 2, 3, 4, 5] }]);
+});
+
+test('test_order_book_also_ignores_keyless_unsupported_and_other_order_reports', async () => {
+  const decoded = [
+    fill(1, '1', '10', { execId: 'E1' }),
+    fill(2, '1', '10', { execId: 'E1' }),
+    fill(3, '1', '10', { execId: null }),
+    fill(4, '1', '10', { execId: 'E1', counts: false }),
+    fill(5, '1', '10', { execId: 'E1', orderId: 'O2' }),
+  ];
+  const { also } = await book(decoded);
+  expect(also.get(1)).toEqual([2]);
+  expect(also.get(2)).toEqual([1]);
+  expect(also.size).toBe(2);
+  for (const number of [3, 4, 5]) expect(also.has(number), `#${number}`).toBe(false);
+});
+
+test('test_order_book_status_request_takes_first_later_matching_report', async () => {
+  const decoded = [
+    record(1, { kind: 'status', statusReqId: 'R1' }),
+    record(2, { kind: 'statusRequest', report: false, statusReqId: 'R1' }),
+    record(3, { kind: 'status', statusReqId: 'R2' }),
+    record(4, { kind: 'status', statusReqId: 'R1' }),
+    record(5, { kind: 'status', statusReqId: 'R1' }),
+  ];
+  const { answers } = await book(decoded);
+  expect(answers.get(2)).toBe(4);
+  expect(answers.size).toBe(1);
+  expect(answers.has(1)).toBe(false);
+  expect(answers.has(5)).toBe(false);
+});
+
+test('test_order_book_unanswered_status_request_maps_to_null', async () => {
+  const { answers } = await book([record(1, { kind: 'statusRequest', report: false, statusReqId: 'R9' })]);
+  expect(answers.has(1)).toBe(true);
+  expect(answers.get(1)).toBeNull();
+  expect(answers.size).toBe(1);
+});
+
+test('test_order_book_repeated_status_request_ids_take_reports_in_turn', async () => {
+  const decoded = [
+    record(1, { kind: 'statusRequest', report: false, statusReqId: 'R1' }),
+    record(2, { kind: 'statusRequest', report: false, statusReqId: 'R1' }),
+    record(3, { kind: 'status', statusReqId: 'R1' }),
+    record(4, { kind: 'status', statusReqId: 'R1' }),
+  ];
+  const { answers } = await book(decoded);
+  expect(answers.get(1)).toBe(3);
+  expect(answers.get(2)).toBe(4);
+  expect(answers.size).toBe(2);
+});
+
+test('test_order_book_status_request_without_id_matches_report_without_id', async () => {
+  const decoded = [
+    record(1, { kind: 'statusRequest', report: false }),
+    record(2, { kind: 'status', statusReqId: 'R1' }),
+    record(3, { kind: 'status' }),
+  ];
+  const { answers } = await book(decoded);
+  expect(answers.get(1)).toBe(3);
+  expect(answers.size).toBe(1);
+});
+
+test('test_order_book_status_answers_stay_within_one_order', async () => {
+  const decoded = [
+    record(1, { kind: 'statusRequest', report: false, statusReqId: 'R1', orderId: 'O1' }),
+    record(2, { kind: 'status', statusReqId: 'R1', orderId: 'O2' }),
+    record(3, { kind: 'status', statusReqId: 'R1', orderId: 'O1' }),
+  ];
+  const { answers } = await book(decoded);
+  expect(answers.get(1)).toBe(3);
+  expect(answers.size).toBe(1);
+  expect(answers.has(2)).toBe(false);
+});
+
+test('test_order_book_also_and_answers_preserve_frozen_inputs', async () => {
+  const decoded = freeze([
+    fill(1, '10', '10', { execId: 'E1' }),
+    fill(2, '10', '10', { execId: 'E1' }),
+    record(3, { kind: 'statusRequest', report: false, statusReqId: 'R1' }),
+    record(4, { kind: 'status', statusReqId: 'R1' }),
+  ]);
+  const groups = freeze(orderGroups(decoded));
+  const snapshot = structuredClone({ decoded, groups });
+  const result = await book(decoded, groups);
+  expect(result.also.get(1)).toEqual([2]);
+  expect(result.also.get(2)).toEqual([1]);
+  expect(result.answers.get(3)).toBe(4);
+  expect({ decoded, groups }).toEqual(snapshot);
+});
+
+test('test_order_book_nine_thousand_duplicate_reports_finish_under_one_second', async () => {
+  const decoded = [];
+  let number = 0;
+  for (let index = 0; index < 3000; index++) {
+    decoded.push(fill(++number, '1', '10', { execId: `E${index}` }));
+    decoded.push(fill(++number, '1', '10', { execId: `E${index}` }));
+  }
+  for (let index = 0; index < 1500; index++) {
+    decoded.push(record(++number, { kind: 'statusRequest', report: false, statusReqId: `Q${index}` }));
+  }
+  for (let index = 0; index < 1500; index++) {
+    decoded.push(record(++number, { kind: 'status', statusReqId: `Q${index}` }));
+  }
+  expect(decoded).toHaveLength(9000);
+  const groups = orderGroups(decoded);
+  expect(loadBook, 'orderBook module').toBeTypeOf('function');
+  const { orderBook } = await loadBook();
+  const start = performance.now();
+  const result = orderBook(decoded, groups);
+  expect(performance.now() - start).toBeLessThan(1000);
+  expect(result.also.size).toBe(6000);
+  expect(result.also.get(1)).toEqual([2]);
+  expect(result.also.get(2)).toEqual([1]);
+  expect(result.answers.size).toBe(1500);
+  expect(result.answers.get(6001)).toBe(7501);
+  expect(result.orders).toMatchObject([{ filled: '3000', avgPx: exact('10') }]);
+});
+
+
+test('test_analyse_dont_know_trade_is_not_listed_as_copy_of_execution', () => {
+  const fillCopy = (seq, target) => frame('8', seq, 'BRK', target, [
+    [11, 'C1'], [37, 'O1'], [17, 'E1'], [150, 'F'], [39, '1'], [55, 'ACME'], [54, '1'],
+    [32, '40'], [31, '10'], [14, '40'], [151, '60'], [6, '10'],
+  ]);
+  const reading = analyse([
+    frame('D', 1, 'CLI', 'BRK', [[11, 'C1'], [55, 'ACME'], [54, '1'], [38, '100'], [40, '1']]),
+    fillCopy(1, 'CLI'),
+    fillCopy(1, 'DROP'),
+    frame('Q', 2, 'CLI', 'BRK', [
+      [37, 'O1'], [17, 'E1'], [127, 'D'], [55, 'ACME'], [54, '1'], [32, '40'], [31, '10'],
+    ]),
+  ].join(''));
+  expect(reading.errors).toEqual([]);
+  expect(reading.orders.map(order => order.numbers)).toEqual([[1, 2, 3, 4]]);
+  expect(reading.decoded.map(record => record.also ?? null)).toEqual([null, [3], [2], null]);
+  expect(Object.hasOwn(reading.decoded[3], 'also')).toBe(false);
+});
```

### 4. Files the fix pass touched
```
 src/orderbook.js       |  3 ++-
 test/orderbook.test.js | 20 ++++++++++++++++++++
 2 files changed, 22 insertions(+), 1 deletion(-)
```

### 5. Latest gates record
passed **True**; missing ACs []; new tests 12, valid 12; lint True; pass_to_pass True.
Mutation: killed 89, survived 29, timeout 0, no tests 1, unrun 0, static (not measured) 0
