// @vitest-environment node
import { afterEach, expect, test } from 'vitest';
import { analyse, reanalyse } from '../src/interpret.js';
import { createFileWork } from '../src/filework.js';
import { parse, quotient } from '../src/decimal.js';
import { orderBook } from '../src/orderbook.js';
import { orderGroups } from '../src/orders.js';
import { present } from '../src/present.js';
import { tradeSummary } from '../src/summary.js';
import { setLanguage } from '../src/i18n/index.js';
import en from '../src/i18n/en.js';
import es from '../src/i18n/es.js';

// The message builder, written into the file so that it leans on no helper of the repository.
function buildMessage(fields, opts = {}) {
  const delim = opts.delim ?? "|";

  // Separate the BeginString (tag 8) from the rest.
  let beginString = null;
  const bodyFields = [];
  for (const [tag, value] of fields) {
    const t = Number(tag);
    if (t === 8) {
      beginString = String(value);
    } else if (t === 9 || t === 10) {
      // Caller should not supply these; we compute them.
      continue;
    } else {
      bodyFields.push(`${t}=${value}`);
    }
  }
  if (beginString === null) {
    throw new Error("buildMessage: fields must include tag 8 (BeginString)");
  }

  const soh = "\x01";
  const encoder = new TextEncoder();
  const serialize = (parts, sep) => parts.map(part => part + sep).join("");
  const bodyLength = encoder.encode(serialize(bodyFields, soh)).length;
  const beforeChecksum = [`8=${beginString}`, `9=${bodyLength}`, ...bodyFields];
  let sum = 0;
  for (const byte of encoder.encode(serialize(beforeChecksum, soh))) sum += byte;
  const checksum = (sum % 256).toString().padStart(3, "0");
  return serialize([...beforeChecksum, `10=${checksum}`], delim);
}

// ---------------------------------------------------------------- logs as text

const at = '20261210-10:00:00';
const frame = (type, seq, fields, from = 'C', to = 'E', version = 'FIX.4.4') => buildMessage([
  [8, version], [35, type], [49, from], [56, to], [34, seq], [52, at],
  ...fields.split('|').filter(Boolean).map(field => [Number(field.slice(0, field.indexOf('='))), field.slice(field.indexOf('=') + 1)]),
]);
const order = (extra = '', id = 'A', seq = 1) => frame('D', seq, `11=${id}|21=1|55=ABC|54=1|60=${at}|38=10|40=2|44=5${extra}`);
/** Reports of order A at venue E, numbered from message #2 on. */
function log(...reports) {
  return [order(), ...reports.map((fields, index) => frame('8', index + 1, `37=O1|11=A|55=ABC|54=1|38=10|${fields}`, 'E', 'C'))];
}
const read = lines => analyse(lines.join('\n'));
const cancelF1 = '17=X1|19=F1|150=H|39=0|14=0|151=10|6=0';
const fillF1 = '17=F1|150=F|39=1|32=1|31=5|14=1|151=9|6=5';
const correctF1 = '17=C1|19=F1|150=G|39=1|32=3|31=6|14=3|151=7|6=6';

const row = result => {
  const { rows } = present(result).orderList;
  expect(rows).toHaveLength(1);
  return rows[0].cells.slice(2);
};
const bought = result => {
  const { rows, unmatched } = tradeSummary(result.decoded);
  return [rows.map(({ symbol, buy }) => [symbol, buy.fills, buy.filledQty, buy.notional]), unmatched];
};
const notes = result => Object.fromEntries(result.decoded.filter(record => record.notes).map(record => [record.number, record.notes]));
const findings = result => Object.fromEntries(result.decoded.filter(record => record.findings.length)
  .map(record => [record.number, record.findings.map(finding => `${finding.rule}: ${finding.text}`)]));

const REFERENCE = 'Not checked: it cancels or corrects an execution that is not in the log before it.';
// The two sentences of the English catalogue, `orderbook.cancelledAhead` and `orderbook.correctedAhead`.
const cancelledBy = number => `Not counted: the trade cancel in message #${number}, which stands before it in the log, removes this execution.`;
const correctedBy = number => `Counted with the quantity and price of the trade correction in message #${number}, which stands before it in the log; its CumQty and AvgPx are not checked.`;

test('test_order_list_cancel_before_fill_counts_no_fill', () => {
  const result = read(log(cancelF1, fillF1));
  expect(result.orders[0]).toMatchObject({ filled: '0', avgPx: null, base: null });
  expect(row(result)).toEqual(['New', '0', '–']);
});

test('test_order_list_correction_before_fill_counts_corrected_quantity_and_price', () => {
  const result = read(log(correctF1, fillF1));
  expect(result.orders[0]).toMatchObject({ filled: '3', avgPx: { text: '6', rounded: false }, base: null });
  expect(row(result)).toEqual(['PartiallyFilled', '3', '6']);
});

test('test_summary_cancel_or_correction_before_fill_is_unchanged', () => {
  expect(bought(read(log(cancelF1, fillF1)))).toEqual([[['ABC', 0, '0', '0']], 0]);
  expect(bought(read(log(correctF1, fillF1)))).toEqual([[['ABC', 1, '3', '18']], 0]);
  expect(bought(read(log(fillF1, cancelF1)))).toEqual([[['ABC', 0, '0', '0']], 0]);
});

test('test_order_list_fill_before_cancel_is_unchanged', () => {
  const result = read(log(fillF1, cancelF1));
  expect(result.orders[0]).toMatchObject({ filled: '0', avgPx: null, base: null,
    state: { word: 'new', asOf: 3 } });
  expect([notes(result), findings(result)]).toEqual([{}, {}]);
});

test('test_early_cancel_keeps_its_note_and_starts_nothing_again', () => {
  // Its CumQty of 7 agrees with no fill; at a report that starts again the base would be 7.
  const result = read(log('17=X1|19=F1|150=H|39=0|14=7|151=3|6=9', fillF1));
  expect(notes(result)[2]).toEqual([REFERENCE]);
  expect(findings(result)).toEqual({});
  expect(result.orders[0]).toMatchObject({ filled: '0', base: null });
  expect(present(result, { orderId: 'A', orderMessage: 1 }).story).toMatchObject({ state: 'New · as of message 2', base: null });
});

test('test_early_cancel_is_still_checked_for_leaves_and_status', () => {
  const result = read(log('17=X1|19=F1|150=H|39=0|14=0|151=4|6=0', fillF1));
  expect(findings(result)).toEqual({ 2: ['leaves_qty: LeavesQty is 4; OrderQty 10 minus CumQty 0 gives 10.'] });
});

test('test_fill_cancelled_earlier_says_so_and_is_not_checked_against_fills', () => {
  // CumQty 1 and AvgPx 5 are what the fill said before its cancellation; the fills now give 0.
  const result = read(log(cancelF1, fillF1));
  expect(notes(result)).toEqual({ 2: [REFERENCE], 3: [cancelledBy(2)] });
  expect(findings(result)).toEqual({});
});

test('test_fill_corrected_earlier_says_so_and_is_not_checked_against_fills', () => {
  // Without the rule the fill's CumQty 1 would be a cum_qty finding against 3 and a cum_down against #2.
  const result = read(log(correctF1, fillF1));
  expect(notes(result)).toEqual({ 2: [REFERENCE], 3: [correctedBy(2)] });
  expect(findings(result)).toEqual({});
});

test('test_fill_settled_earlier_is_still_checked_for_leaves_and_status', () => {
  const result = read(log(cancelF1, '17=F1|150=F|39=2|32=1|31=5|14=1|151=9|6=5'));
  expect(findings(result)).toEqual({ 3: ['status_qty: OrdStatus is Filled, but CumQty 1 is not OrderQty 10.'] });
});

test('test_order_state_comes_from_the_early_cancel_not_from_the_fill_it_removed', () => {
  const result = read(log(cancelF1, '17=F1|150=F|39=2|32=10|31=5|14=10|151=0|6=5'));
  expect(result.orders[0].state).toMatchObject({ word: 'new', shown: 'New', asOf: 2 });
  expect(row(result)).toEqual(['New', '0', '–']);
});

test('test_order_state_comes_from_the_early_correction_not_from_the_fill_it_changed', () => {
  const result = read(log(correctF1, '17=F1|150=F|39=2|32=10|31=5|14=10|151=0|6=5'));
  expect(result.orders[0].state).toMatchObject({ word: 'partiallyFilled', asOf: 2 });
});

test('test_order_state_comes_from_a_report_after_the_settled_fill', () => {
  const result = read(log(cancelF1, fillF1, '17=Z1|150=4|39=4|14=0|151=0|6=0'));
  expect(result.orders[0].state).toMatchObject({ word: 'cancelled', asOf: 4 });
  expect(findings(result)).toEqual({});
});

test('test_later_fill_is_checked_against_the_fills_without_the_cancelled_one', () => {
  const right = read(log(cancelF1, fillF1, '17=F2|150=F|39=1|32=4|31=5|14=4|151=6|6=5'));
  expect(right.orders[0]).toMatchObject({ filled: '4', avgPx: { text: '5', rounded: false }, base: null });
  expect(findings(right)).toEqual({});
  // The venue counted the cancelled fill in: 5 where the fills give 4, and #3 is not among them.
  const wrong = read(log(cancelF1, fillF1, '17=F2|150=F|39=1|32=4|31=5|14=5|151=5|6=5'));
  expect(findings(wrong)).toEqual({ 4: ['cum_qty: CumQty is 5; the fills give 4 (#4).'] });
  expect(wrong.decoded[3].findings.at(-1).from).toEqual([4]);
});

test('test_later_report_is_checked_against_the_corrected_fill', () => {
  const right = read(log(correctF1, fillF1, '17=F2|150=F|39=1|32=2|31=6|14=5|151=5|6=6'));
  expect(right.orders[0]).toMatchObject({ filled: '5', avgPx: { text: '6', rounded: false } });
  expect(findings(right)).toEqual({});
  const wrong = read(log(correctF1, fillF1, '17=F2|150=F|39=1|32=2|31=6|14=3|151=7|6=6'));
  expect(findings(wrong)).toEqual({ 4: ['cum_qty: CumQty is 3; the fills give 5 (#3, #4).'] });
});

test('test_cum_down_is_measured_from_the_early_cancel_not_from_the_fill_it_removed', () => {
  // #3 said CumQty 1 before it was cancelled; 0 at #4 is no step down from the cancel's 0.
  const still = read(log(cancelF1, fillF1, '17=Z1|150=0|39=0|14=0|151=10|6=0'));
  expect(findings(still)).toEqual({});
  // A step down from the cancel's own CumQty is still found.
  const down = read(log('17=X1|19=F1|150=H|39=1|14=2|151=8|6=5', fillF1, '17=Z1|150=0|39=1|14=1|151=9'));
  expect(findings(down)[4]).toContain('cum_down: CumQty went down from 2 (#2) to 1 without a trade cancel or correction.');
});

test('test_cancel_of_an_early_correction_removes_the_fill_wherever_it_stands', () => {
  const cancelC1 = '17=X2|19=C1|150=H|39=0|14=0|151=10|6=0';
  for (const reports of [[correctF1, fillF1, cancelC1], [correctF1, cancelC1, fillF1]]) {
    const result = read(log(...reports));
    expect(result.orders[0]).toMatchObject({ filled: '0', avgPx: null, base: null });
    expect(bought(result)).toEqual([[['ABC', 0, '0', '0']], 0]);
  }
});

test('test_later_correction_naming_an_early_correction_takes_its_place', () => {
  const again = '17=C2|19=C1|150=G|39=1|32=4|31=7|14=4|151=6|6=7';
  const result = read(log(correctF1, fillF1, again));
  expect(result.orders[0]).toMatchObject({ filled: '4', avgPx: { text: '7', rounded: false }, base: null });
  expect(findings(result)).toEqual({});
  expect(bought(result)).toEqual([[['ABC', 1, '4', '28']], 0]);
});

test('test_two_cancels_naming_one_execution_remove_it_once', () => {
  const second = '17=X2|19=F1|150=H|39=0|14=0|151=10|6=0';
  const other = '17=F2|150=F|39=1|32=4|31=5|14=4|151=6|6=5';
  for (const reports of [[cancelF1, second, fillF1, other], [cancelF1, fillF1, second, other], [cancelF1, fillF1, other, second]]) {
    const result = read(log(...reports));
    expect(result.orders[0]).toMatchObject({ filled: '4', avgPx: { text: '5', rounded: false }, base: null });
    expect(bought(result)).toEqual([[['ABC', 1, '4', '20']], 0]);
  }
});

test('test_fill_names_the_cancel_that_removed_it_not_one_that_found_it_removed', () => {
  const result = read(log(cancelF1, '17=X2|19=F1|150=H|39=0|14=0|151=10|6=0', fillF1));
  expect(notes(result)).toEqual({ 2: [REFERENCE], 3: [REFERENCE], 4: [cancelledBy(2)] });
});

test('test_report_naming_the_exec_id_of_a_cancel_starts_again_wherever_that_cancel_stands', () => {
  // Only a correction's ExecID names the execution afterwards; that is the order book's rule already.
  const namesCancel = '17=X2|19=X1|150=H|39=0|14=0|151=10|6=0';
  for (const reports of [[fillF1, cancelF1, namesCancel], [cancelF1, fillF1, namesCancel]]) {
    const result = read(log(...reports));
    expect(result.orders[0]).toMatchObject({ filled: '0', base: 4 });
    expect(notes(result)[4]).toEqual([REFERENCE]);
  }
});

test('test_cancel_naming_an_exec_id_that_never_appears_stays_as_it_was', () => {
  const result = read(log('17=X1|19=F9|150=H|39=0|14=0|151=10|6=0', fillF1));
  expect(result.orders[0]).toMatchObject({ filled: '1', avgPx: { text: '5', rounded: false }, base: 2,
    state: { word: 'partiallyFilled', asOf: 3 } });
  expect(notes(result)).toEqual({ 2: [REFERENCE] });
  expect(bought(result)).toEqual([[['ABC', 1, '1', '5']], 1]);
});

test('test_cancel_from_another_executing_party_does_not_reach_the_fill', () => {
  const cancel = frame('8', 1, `37=O1|11=A|55=ABC|54=1|38=10|${cancelF1}`, 'V', 'C');
  const result = read([order(), cancel, log(fillF1)[1]]);
  // The other venue's report is an order of its own; it starts again there, as before.
  expect(result.orders.map(({ numbers, filled, base }) => [numbers, filled, base])).toEqual([[[1, 3], '1', null], [[2], '0', 2]]);
  expect(notes(result)).toEqual({ 2: [REFERENCE] });
  expect(bought(result)).toEqual([[['ABC', 1, '1', '5']], 1]);
});

test('test_cancel_with_another_order_id_does_not_reach_the_fill', () => {
  const cancel = frame('8', 1, `37=O2|11=A|55=ABC|54=1|38=10|${cancelF1}`, 'E', 'C');
  const result = read([order(), cancel, frame('8', 2, `37=O1|11=A|55=ABC|54=1|38=10|${fillF1}`, 'E', 'C')]);
  expect(result.orders).toHaveLength(1);
  expect(result.orders[0]).toMatchObject({ filled: '1', base: 2 });
  expect(notes(result)).toEqual({ 2: [REFERENCE] });
  expect(bought(result)).toEqual([[['ABC', 1, '1', '5']], 1]);
});

test('test_early_correction_without_a_usable_price_starts_again_at_its_fill', () => {
  // The summary counts 3 without a price; the order book needs a price for every fill it counts.
  const result = read(log('17=C1|19=F1|150=G|39=1|32=3|14=3|151=7', fillF1));
  expect(notes(result)).toEqual({ 2: [REFERENCE], 3: ['Not checked: this fill has no usable quantity or price.'] });
  expect(result.orders[0]).toMatchObject({ filled: '1', base: 3 });
});

test('test_early_correction_that_changes_nothing_stays_as_it_was', () => {
  // LastQty 0: the summary leaves the fill alone, and the order book starts again at the report as before.
  const result = read(log('17=C1|19=F1|150=G|39=1|32=0|31=6|14=0|151=10|6=0', fillF1));
  expect(result.orders[0]).toMatchObject({ filled: '1', avgPx: { text: '5', rounded: false }, base: 2 });
  expect(notes(result)).toEqual({ 2: [REFERENCE] });
  expect(bought(result)).toEqual([[['ABC', 1, '1', '5']], 0]);
});

test('test_resent_fill_after_an_early_cancel_is_not_counted_either', () => {
  const result = read(log(cancelF1, fillF1, fillF1));
  expect(result.orders[0]).toMatchObject({ filled: '0', base: null, state: { asOf: 2 } });
  expect(result.decoded[2].also).toEqual([4]);
  expect(notes(result)).toEqual({ 2: [REFERENCE], 3: [cancelledBy(2)] });
});

test('test_ioc_order_whose_only_fill_was_cancelled_earlier_ended_without_a_fill', () => {
  const lines = [order('|59=3'), ...log(cancelF1, fillF1, '17=Z1|150=4|39=4|14=0|151=0|6=0').slice(1)];
  expect(read(lines).orders[0]).toMatchObject({ tif: 'ioc', ended: 'cancelled without a fill', filled: '0' });
});

test('test_fok_partial_finding_is_not_put_on_a_fill_cancelled_earlier', () => {
  const lines = [order('|59=4'), ...log('17=F0|150=F|39=1|32=4|31=5|14=4|151=6|6=5', cancelF1, '17=F1|150=F|39=1|32=1|31=5|14=5|151=5|6=5').slice(1)];
  const result = read(lines);
  expect(findings(result)).toEqual({ 2: ['fok_partial: A FOK order was filled in part: 4 of 10.'] });
});

test('test_fix42_trade_cancel_before_its_fill_counts_no_fill', () => {
  const report = (seq, fields) => frame('8', seq, `37=O1|11=A|55=ABC|54=1|38=10|${fields}`, 'E', 'C', 'FIX.4.2');
  const result = read([frame('D', 1, `11=A|21=1|55=ABC|54=1|60=${at}|38=10|40=2|44=5`, 'C', 'E', 'FIX.4.2'),
    report(1, '17=X1|19=F1|20=1|150=0|39=0|14=0|151=10|6=0'), report(2, '17=F1|20=0|150=1|39=1|32=1|31=5|14=1|151=9|6=5')]);
  expect(result.orders[0]).toMatchObject({ filled: '0', base: null });
  expect(bought(result)).toEqual([[['ABC', 0, '0', '0']], 0]);
});

test('test_reanalyse_gives_the_same_orders_and_notes', () => {
  const result = read(log(cancelF1, fillF1));
  const again = reanalyse({ ...result, orders: [] });
  expect(again.orders).toEqual(result.orders);
  expect(notes(again)).toEqual(notes(result));
});

test('test_cancel_in_an_earlier_file_removes_the_fill_of_a_later_file', async () => {
  const [newOrder, cancel, fill] = log(cancelF1, fillF1);
  const file = (name, ...lines) => {
    const data = Buffer.from(lines.map(line => `${line}\n`).join(''));
    return { name, size: data.length, lastModified: 1, slice: (start, end) => ({
      async arrayBuffer() { return data.buffer.slice(data.byteOffset + start, data.byteOffset + end); },
    }) };
  };
  const answers = [];
  const { handle } = createFileWork(answer => answers.push(answer));
  // Both files start at the same time, so they are read in the order of their names.
  await handle({ type: 'open', files: [file('b.log', fill), file('a.log', newOrder, cancel)] });
  expect(answers.at(-1)).toMatchObject({ type: 'ready', messages: 3 });
  expect(answers.at(-1).files.map(({ name }) => name)).toEqual(['a.log', 'b.log']);
  await handle({ type: 'view', view: {}, id: 1 });
  const { orderList, trades } = answers.at(-1).presented;
  expect(orderList.rows.map(({ cells }) => cells.slice(2))).toEqual([['New', '0', '–']]);
  expect(trades.rows).toEqual([['ABC', 1, '0', '–', 0, '0', '–', '0']]);
});

// ---------------------------------------------------------------- records

const record = (number, order) => ({
  number, session: 1, repeats: null,
  order: { executor: 'venue', orderId: 'O1', clOrdId: 'A', counts: true, report: true, state: null, tif: null,
    symbol: 'ABC', side: 'buy', shown: { status: null, rejReason: null }, ...order },
});
const newRecord = (number, order = {}) => record(number, { kind: 'new', report: false, orderId: null, orderQty: '100', ...order });
const fillRecord = (number, lastQty, lastPx, order = {}) => record(number, { kind: 'fill', execId: `E${number}`, lastQty, lastPx, ...order });
const adjustRecord = (number, kind, execRefId, order = {}) => record(number, { kind, execRefId, execId: `E${number}`, ...order });
const book = decoded => orderBook(decoded, orderGroups(decoded));

test('test_order_book_cancel_before_fill_changes_neither_input', () => {
  const decoded = [newRecord(1), adjustRecord(2, 'tradeCancel', 'E3'), fillRecord(3, '5', '10')];
  const groups = orderGroups(decoded);
  const before = JSON.stringify([decoded, groups]);
  expect(orderBook(decoded, groups).orders[0].filled).toBe('0');
  expect(JSON.stringify([decoded, groups])).toBe(before);
});

test('test_order_book_report_that_does_not_count_settles_nothing_ahead', () => {
  // An unsupported version or a repeat (counts false) is no part of the summary's replay either.
  const decoded = [newRecord(1), adjustRecord(2, 'tradeCancel', 'E3', { counts: false }), fillRecord(3, '5', '10')];
  expect(book(decoded).orders[0]).toMatchObject({ filled: '5', base: null });
  expect(tradeSummary(decoded).rows[0].buy.filledQty).toBe('5');
});

test('test_order_book_report_bearing_the_exec_id_of_a_later_fill_settles_nothing_as_in_the_summary', () => {
  // The summary takes the fill #3 for E3 and leaves #2 out as its repeat, so #2 cancels nothing.
  const decoded = [newRecord(1), adjustRecord(2, 'tradeCancel', 'E4', { execId: 'E3', cumQty: '0' }),
    fillRecord(3, '5', '10'), fillRecord(4, '2', '10')];
  expect(tradeSummary(decoded)).toMatchObject({ rows: [{ buy: { fills: 2, filledQty: '7' } }], unmatched: 0 });
  // The order book walks in log order: #2 has E3 first and starts again, as before; #4 is counted.
  const { orders, notes: written } = book(decoded);
  expect(orders[0]).toMatchObject({ filled: '2', base: 2 });
  expect([...written]).toEqual([[2, [REFERENCE]]]);
});

test('test_order_book_cancel_before_fill_without_order_id_follows_the_summary_across_orders', () => {
  // Without an OrderID the summary knows an execution by its executing party and ExecID alone.
  const decoded = [
    newRecord(1), adjustRecord(2, 'tradeCancel', 'E4', { orderId: null }),
    newRecord(3, { clOrdId: 'B' }), fillRecord(4, '5', '10', { orderId: null, clOrdId: 'B', state: 'partiallyFilled' }),
  ];
  const { orders, notes: written } = book(decoded);
  expect(orders.map(({ filled, base }) => [filled, base])).toEqual([['0', null], ['0', null]]);
  expect(written.get(4)).toEqual([cancelledBy(2)]);
  // Alone in its order, the fill is all there is to give the state.
  expect(orders[1].state).toMatchObject({ word: 'partiallyFilled', asOf: 4 });
  expect(tradeSummary(decoded).rows[0].buy.filledQty).toBe('0');
});

test('test_order_book_report_between_an_early_correction_and_its_fill_is_no_step_down', () => {
  // #2 speaks of 3 with its fill still to come; 2 at #3 was sent before it.
  const decoded = [newRecord(1), adjustRecord(2, 'tradeCorrect', 'E4', { lastQty: '3', lastPx: '6', cumQty: '3' }),
    fillRecord(3, '2', '6', { cumQty: '2' }), fillRecord(4, '1', '5', { cumQty: '3' }),
    fillRecord(5, '1', '6', { cumQty: '2' })];
  expect([...book(decoded).findings.entries()].map(([number, list]) => [number, list.map(({ rule }) => rule)]))
    .toEqual([[5, ['cum_qty']]]);
  // After the fill the log is in order again: 1 after the 2 of #3 is a step down.
  decoded[4] = fillRecord(5, '1', '6', { cumQty: '1' });
  expect(book(decoded).findings.get(5).map(({ rule }) => rule)).toEqual(['cum_qty', 'cum_down']);
});

test('test_order_book_early_correction_as_first_report_is_not_taken_for_a_cut_off_start', () => {
  // No NewOrderSingle, and the first report speaks of 3: that is its own fill still to come, not an earlier one.
  const decoded = [adjustRecord(1, 'tradeCorrect', 'E2', { lastQty: '3', lastPx: '6', cumQty: '3' }),
    fillRecord(2, '1', '5', { cumQty: '1' })];
  const { orders, notes: written } = book(decoded);
  expect(orders[0]).toMatchObject({ filled: '3', avgPx: { text: '6', rounded: false }, base: null });
  expect([...written]).toEqual([[1, [REFERENCE]], [2, [correctedBy(1)]]]);
});

test('test_order_book_settled_fill_as_first_report_is_not_taken_for_a_cut_off_start', () => {
  const decoded = [newRecord(1), adjustRecord(2, 'tradeCancel', 'E3', { orderId: null }),
    fillRecord(3, '5', '10', { orderId: null, clOrdId: 'B', cumQty: '5' })];
  const { orders, notes: written } = book(decoded);
  expect(orders[1]).toMatchObject({ numbers: [3], filled: '0', base: null });
  expect(written.get(3)).toEqual([cancelledBy(2)]);
});

test('test_order_book_window_holds_when_the_fills_are_not_checked_any_more', () => {
  // #2 has no figures at all, so nothing is compared with the fills from there on; CumQty still may not go down.
  const decoded = [newRecord(1), fillRecord(2, null, null), adjustRecord(3, 'tradeCancel', 'E5', { cumQty: '9' }),
    fillRecord(4, '1', '1', { cumQty: '8' }), fillRecord(5, '1', '1', { cumQty: '9' }), fillRecord(6, '1', '1', { cumQty: '7' })];
  const { orders, findings: found, notes: written } = book(decoded);
  expect(orders[0]).toMatchObject({ filled: null, base: 2 });
  expect([...written.keys()]).toEqual([2]);
  expect([...found.entries()].map(([number, list]) => [number, list.map(({ rule }) => rule)])).toEqual([[6, ['cum_down']]]);
  expect(found.get(6)[0].from).toEqual([4]);
});

test('test_order_book_fill_between_an_early_correction_and_its_fill_keeps_log_order', () => {
  const decoded = [newRecord(1), adjustRecord(2, 'tradeCorrect', 'E4', { lastQty: '3', lastPx: '6', cumQty: '3' }),
    fillRecord(3, '2', '6', { cumQty: '2' }), fillRecord(4, '1', '5', { cumQty: '3' }),
    fillRecord(5, '1', '6', { cumQty: '7' })];
  const { orders, findings: found } = book(decoded);
  expect(orders[0]).toMatchObject({ filled: '6', avgPx: { text: '6', rounded: false } });
  expect([...found]).toEqual([[5, [{ rule: 'cum_qty', tag: null, index: null,
    text: 'CumQty is 7; the fills give 6 (#3, #4, #5).', from: [3, 4, 5] }]]]);
});

test('test_order_book_many_cancels_before_their_fills_grow_in_step_with_the_log', () => {
  const pairs = count => {
    const decoded = [newRecord(1)];
    for (let i = 0; i < count; i += 1) {
      decoded.push(adjustRecord(2 * i + 2, 'tradeCancel', `E${2 * i + 3}`, { cumQty: '0' }),
        fillRecord(2 * i + 3, '1', '5', { cumQty: '1' }));
    }
    return decoded;
  };
  const steps = decoded => {
    const groups = orderGroups(decoded);
    let lookups = 0;
    const counted = Map.prototype.get;
    Map.prototype.get = function get(key) {
      lookups += 1;
      return counted.call(this, key);
    };
    try {
      const { orders, notes: written } = orderBook(decoded, groups);
      expect(orders[0]).toMatchObject({ filled: '0', base: null });
      expect(written.size).toBe(decoded.length - 1);
    } finally {
      Map.prototype.get = counted;
    }
    return lookups;
  };
  const small = steps(pairs(2000));
  expect(steps(pairs(4000)) / small).toBeLessThan(2.1);
});

// ---------------------------------------------------------------- the two views on generated logs

function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * One log of a few orders, each with a symbol of its own, so a row of the summary is one order. Every
 * report has an OrderID, Symbol, side and decimal figures. Cancels and corrections name a fill, an earlier
 * correction, or now and then nothing in the log; each stands before or after what it names, at random.
 */
function generated(seed) {
  const next = random(seed);
  const pick = count => Math.floor(next() * count);
  const events = [];
  const orders = 1 + pick(4);
  for (let o = 0; o < orders; o += 1) {
    const ids = { orderId: `O${o}`, clOrdId: `C${o}`, symbol: `S${o}`, side: o % 2 ? 'sell' : 'buy' };
    const own = [{ kind: 'new', report: false, orderId: null, orderQty: '1000' }];
    const names = [];
    const fills = 1 + pick(5);
    for (let f = 0; f < fills; f += 1) {
      const fill = { kind: 'fill', execId: `F${o}.${f}`, lastQty: String(1 + pick(9)), lastPx: String(1 + pick(4)) };
      const at = own.length;
      own.push(fill);
      names.push(fill.execId);
      if (next() < 0.15) own.push({ ...fill });
      const adjustments = pick(4);
      for (let a = 0; a < adjustments; a += 1) {
        const roll = next();
        const execRefId = roll < 0.08 ? 'nothing' : names[names.length - 1 - pick(Math.min(names.length, 2))];
        const report = next() < 0.5
          ? { kind: 'tradeCancel', execId: `X${o}.${f}.${a}`, execRefId }
          : { kind: 'tradeCorrect', execId: `K${o}.${f}.${a}`, execRefId, lastQty: String(1 + pick(9)), lastPx: String(1 + pick(4)) };
        if (report.kind === 'tradeCorrect') names.push(report.execId);
        // Before the fill, or anywhere after it.
        if (next() < 0.5) own.splice(at + pick(own.length - at), 0, report);
        else own.push(report);
      }
    }
    events.push(own.map(order => ({ ...ids, ...order })));
  }
  // Orders are interleaved; the reports of one order keep their order.
  const decoded = [];
  while (events.length > 0) {
    const from = pick(events.length);
    decoded.push(record(decoded.length + 1, events[from].shift()));
    if (events[from].length === 0) events.splice(from, 1);
  }
  return decoded;
}

test('test_generated_logs_order_list_and_summary_count_the_same_fills_per_order', () => {
  let compared = 0;
  let early = 0;
  let total = 0;
  for (let seed = 1; seed <= 400; seed += 1) {
    const decoded = generated(seed);
    const { rows } = tradeSummary(decoded);
    const { orders, notes: written } = book(decoded);
    for (const order of orders) {
      total += 1;
      // An order that started again counts from a report's CumQty, which no summary figure answers to.
      if (order.base !== null) continue;
      compared += 1;
      const { symbol, side } = decoded[order.terms - 1].order;
      const counted = rows.find(item => item.symbol === symbol)[side];
      const context = `seed ${seed}, order ${order.ids.join(' ')}`;
      expect(order.filled, context).toBe(counted.filledQty);
      expect(counted.pricedQty, context).toBe(counted.filledQty);
      expect(order.avgPx, context).toEqual(quotient(parse(counted.notional), parse(counted.filledQty)));
      if (order.numbers.some(number => written.get(number)?.some(text => text !== REFERENCE))) early += 1;
    }
  }
  // The comparison is not empty: over half of the orders are compared, and many of those have a fill settled early.
  expect(total).toBeGreaterThan(700);
  expect(compared).toBeGreaterThan(400);
  expect(early).toBeGreaterThan(200);
});

// ---------------------------------------------------------------- the two texts, in both languages

afterEach(() => setLanguage('en'));
const cancelledEs = number => `No se cuenta: la cancelación de ejecución del mensaje #${number}, que aparece antes en el log, anula esta ejecución.`;
const correctedEs = number => `Se cuenta con la cantidad y el precio de la corrección de ejecución del mensaje #${number}, que aparece antes en el log; su CumQty y su AvgPx no se comprueban.`;
const REFERENCE_ES = 'No comprobado: cancela o corrige una ejecución que no aparece antes en el log.';

test('test_catalogues_have_the_two_texts_with_the_number', () => {
  expect(en['orderbook.cancelledAhead']).toBe(cancelledBy('{number}'));
  expect(en['orderbook.correctedAhead']).toBe(correctedBy('{number}'));
  expect(es['orderbook.cancelledAhead']).toBe(cancelledEs('{number}'));
  expect(es['orderbook.correctedAhead']).toBe(correctedEs('{number}'));
});

test('test_the_two_texts_stand_after_the_other_notes_of_the_order_list_in_both_catalogues', () => {
  for (const catalogue of [en, es]) {
    const keys = Object.keys(catalogue);
    const index = keys.indexOf('orderbook.notCheckedTruncated');
    expect(keys.slice(index + 1, index + 3)).toEqual(['orderbook.cancelledAhead', 'orderbook.correctedAhead']);
  }
});

test('test_spanish_fill_removed_by_an_earlier_cancel_has_the_spanish_note', () => {
  setLanguage('es');
  expect(notes(read(log(cancelF1, fillF1)))).toEqual({ 2: [REFERENCE_ES], 3: [cancelledEs(2)] });
});

test('test_spanish_fill_corrected_by_an_earlier_correction_has_the_spanish_note', () => {
  setLanguage('es');
  expect(notes(read(log(correctF1, fillF1)))).toEqual({ 2: [REFERENCE_ES], 3: [correctedEs(2)] });
});

test('test_spanish_note_names_the_cancel_that_removed_the_fill_not_a_later_one', () => {
  setLanguage('es');
  const second = '17=X2|19=F1|150=H|39=0|14=0|151=10|6=0';
  expect(notes(read(log(cancelF1, second, fillF1)))[4]).toEqual([cancelledEs(2)]);
});

test('test_spanish_changes_no_figure_of_the_order_or_the_summary', () => {
  const english = read(log(correctF1, fillF1));
  setLanguage('es');
  const spanish = read(log(correctF1, fillF1));
  expect(spanish.orders[0]).toMatchObject({ filled: '3', avgPx: { text: '6', rounded: false }, base: null });
  expect(bought(spanish)).toEqual(bought(english));
});

test('test_english_again_after_spanish', () => {
  setLanguage('es');
  read(log(cancelF1, fillF1));
  setLanguage('en');
  expect(notes(read(log(cancelF1, fillF1)))).toEqual({ 2: [REFERENCE], 3: [cancelledBy(2)] });
});

test('test_source_has_no_sentence_of_its_own_for_the_two_notes', async () => {
  const { readFileSync } = await import('node:fs');
  const source = readFileSync('src/orderbook.js', 'utf8');
  expect(source).not.toMatch(/STUB|Not counted|Counted with/);
  expect(source).toContain("'orderbook.cancelledAhead'");
  expect(source).toContain("'orderbook.correctedAhead'");
});
