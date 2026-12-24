// FXL-92: a field value is read as a number only when it has at most 64 characters.
// A longer one is treated at each place as a value that is not a number is treated there.
import { expect, test } from 'vitest';
import { analyse } from '../src/interpret.js';
import { exact, isDecimal, NUMBER_CHARS, parse, text } from '../src/decimal.js';
import { present } from '../src/present.js';
import { checkValue } from '../src/validate.js';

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

const message = (type, seq, extra = [], sender = 'A', target = 'B') => buildMessage(
  [[8, 'FIX.4.4'], [35, type], [49, sender], [56, target], [34, seq], [52, '20261207-10:00:00'], ...extra]);
const padded = (digits, length) => digits.padStart(length, '0');
const logon = (sender = 'A', target = 'B', interval = 30) => message('A', 1, [[98, 0], [108, interval]], sender, target);
const order = message('D', 2, [[11, 'A1'], [21, 1], [55, 'ACME'], [54, 1], [60, '20261207-10:00:00'], [40, 2], [44, 5], [38, 10]]);
const fill = (lastQty, lastPx = 5, cumQty = 5) => message('8', 2, [[37, 'O1'], [11, 'A1'], [17, 'F1'], [150, 'F'], [39, 1],
  [55, 'ACME'], [54, 1], [38, 10], [32, lastQty], [31, lastPx], [14, cumQty], [151, 5], [6, 5]], 'B', 'A');
const trades = result => present(result, {}).trades;

test('test_number_limit_is_64_characters', () => {
  expect(NUMBER_CHARS).toBe(64);
});

test('test_decimal_of_64_characters_is_parsed', () => {
  for (const value of ['9'.repeat(64), `-${'9'.repeat(63)}`, `0.${'7'.repeat(62)}`, `${'1'.repeat(63)}.`, `.${'5'.repeat(63)}`]) {
    expect(value).toHaveLength(64);
    expect(isDecimal(value), value).toBe(true);
    expect(text(parse(value))).toBe(text(exact(value)));
  }
  expect(parse('9'.repeat(64))).toEqual({ units: BigInt('9'.repeat(64)), scale: 0 });
  expect(parse(`0.${'7'.repeat(62)}`)).toEqual({ units: BigInt('7'.repeat(62)), scale: 62 });
});

test('test_decimal_of_65_characters_is_not_a_number', () => {
  for (const value of ['9'.repeat(65), `-${'9'.repeat(64)}`, `0.${'7'.repeat(63)}`, padded('5', 65), `0.${'7'.repeat(5_000_000)}`]) {
    expect(isDecimal(value)).toBe(false);
    expect(parse(value)).toBeNull();
  }
});

test('test_exact_reads_back_sums_longer_than_any_field_value', () => {
  const sum = text({ units: BigInt('9'.repeat(64)) * 10n ** 63n + 1n, scale: 63 });
  expect(sum).toHaveLength(128);
  expect(parse(sum)).toBeNull();
  expect(text(exact(sum))).toBe(sum);
  expect(exact('abc')).toBeNull();
  expect(exact(undefined)).toBeNull();
});

test('test_quantity_of_64_characters_is_summed_and_one_of_65_is_left_out_as_not_a_number', () => {
  const read = analyse([logon(), logon('B', 'A'), order, fill(padded('5', 64))].join('\n'));
  expect(read.decoded[3].findings.map(finding => finding.rule)).toEqual([]);
  expect(trades(read).rows[0].cells).toEqual(trades(analyse([logon(), logon('B', 'A'), order, fill('5')].join('\n'))).rows[0].cells);

  const long = analyse([logon(), logon('B', 'A'), order, fill(padded('5', 65))].join('\n'));
  const word = analyse([logon(), logon('B', 'A'), order, fill('five')].join('\n'));
  expect(long.decoded[3].findings.map(({ rule, tag }) => [rule, tag])).toEqual(word.decoded[3].findings.map(({ rule, tag }) => [rule, tag]));
  expect(long.decoded[3].findings.map(({ rule, tag }) => [rule, tag])).toContainEqual(['bad_format', 32]);
  expect(trades(long).rows).toEqual(trades(word).rows);
  expect(trades(long).note).toBe(trades(word).note);
  expect(long.orders.map(({ filled, avgPx }) => [filled, avgPx])).toEqual(word.orders.map(({ filled, avgPx }) => [filled, avgPx]));
});

test('test_price_with_millions_of_digits_is_left_out_quickly', () => {
  const start = performance.now();
  const result = analyse([logon(), logon('B', 'A'), order, fill('5', `0.${'7'.repeat(5_000_000)}`)].join('\n'));
  const view = present(result, {});
  expect(performance.now() - start).toBeLessThan(2_000);
  expect(result.decoded[3].findings.map(({ rule, tag }) => [rule, tag])).toContainEqual(['bad_format', 31]);
  expect(view.trades.rows).toEqual(trades(analyse([logon(), logon('B', 'A'), order, fill('5', 'x')].join('\n'))).rows);
}, 30_000);

test('test_sums_longer_than_64_characters_are_still_shown', () => {
  // 64 digits and 63 decimals are each within the limit; their sum has 128 characters.
  const big = '9'.repeat(64);
  const small = `0.${'0'.repeat(61)}1`;
  const second = message('8', 3, [[37, 'O1'], [11, 'A1'], [17, 'F2'], [150, 'F'], [39, 1], [55, 'ACME'], [54, 1], [38, 10],
    [32, small], [31, 5], [14, 5], [151, 5], [6, 5]], 'B', 'A');
  const result = analyse([logon(), logon('B', 'A'), order, fill(big), second].join('\n'));
  const view = present(result, {});
  expect(JSON.stringify(view.trades.rows[0])).toContain(big);
  expect(() => present(result, { orderId: view.orderList.rows[0].id })).not.toThrow();
});

test('test_format_check_follows_the_number_limit_for_decimal_types_only', () => {
  expect(checkValue('FIX.4.4', 44, '9'.repeat(64))).toBeNull();
  expect(checkValue('FIX.4.4', 44, '9'.repeat(65))).toBe('bad_format');
  // Whole-number types are checked by their form alone, as before.
  expect(checkValue('FIX.4.4', 34, '9'.repeat(65))).toBeNull();
});

test('test_sequence_number_of_64_characters_is_compared_and_one_of_65_is_not', () => {
  const events = seq => analyse([logon(), message('0', seq)].join('\n')).timeline.map(event => [event.name, event.detail]);
  expect(events(padded('3', 64))).toEqual([['Logon', null], ['SequenceGap', 'expected 2, received 3'], ['Heartbeat', null]]);
  expect(events(padded('3', 65))).toEqual([['Logon', null], ['Heartbeat', null]]);
  expect(events('x3')).toEqual([['Logon', null], ['Heartbeat', null]]);
});

test('test_heartbeat_interval_of_64_characters_is_used_and_one_of_65_is_not', () => {
  const heartbeat = interval => analyse([logon('A', 'B', interval), logon('B', 'A', interval)].join('\n')).sessions[0].heartbeat;
  expect(heartbeat(padded('30', 64))).toEqual({ interval: 30, note: null });
  expect(heartbeat(padded('30', 65))).toEqual(heartbeat('thirty'));
  expect(heartbeat(padded('30', 65)).interval).toBeNull();
});

test('test_reference_number_of_64_characters_is_followed_and_one_of_65_is_not', () => {
  const reject = ref => analyse([logon(), message('0', 2), message('3', 1, [[45, ref], [58, 'x']], 'B', 'A')].join('\n'))
    .timeline.at(-1);
  expect(reject(padded('2', 64))).toMatchObject({ name: 'SessionReject', detail: 'rejects #2 (Heartbeat); x', refNumber: 2 });
  expect(reject(padded('2', 65)).detail).toBe('x');
  expect(reject(padded('2', 65)).detail).toBe(reject('two').detail);
});

test('test_resend_range_of_65_characters_is_not_a_range', () => {
  const resend = begin => analyse([logon(), logon('B', 'A'), message('2', 2, [[7, begin], [16, 0]])].join('\n')).timeline.at(-1);
  expect(resend(padded('1', 64)).resend).toMatchObject({ begin: 1 });
  expect(resend(padded('1', 65)).detail).toBe(resend('one').detail);
  expect(resend(padded('1', 65)).resend).toBeUndefined();
});

test('test_session_rule_ignores_sequence_numbers_of_65_characters_as_it_ignores_words', () => {
  const desk = (sub, seq) => message('0', seq, [[50, sub]]);
  const pair = seqs => analyse(seqs.map(([sub, seq]) => desk(sub, seq)).join('\n')).pairs[0];
  const at = pair([['X', 1], ['Y', padded('1', 64)], ['X', 2], ['Y', 2]]);
  expect(at).toMatchObject({ rule: 'sub', basis: 'sequence', breaks: { comp: 2, sub: 0 } });
  const over = pair([['X', 1], ['Y', padded('1', 65)], ['X', 2], ['Y', 2]]);
  expect(over.breaks).toEqual(pair([['X', 1], ['Y', 'one'], ['X', 2], ['Y', 2]]).breaks);
  expect(over.breaks).toEqual({ comp: 1, sub: 0 });
});

test('test_group_count_of_64_characters_is_compared_and_one_of_65_is_not', () => {
  const findings = count => analyse(message('D', 1, [[11, 'A'], [453, count], [448, 'P1'], [447, 'D'], [452, 1], [55, 'X'],
    [54, 1], [60, '20261207-10:00:00'], [40, 1], [38, 1]])).decoded[0].findings.map(finding => finding.rule);
  expect(findings(padded('2', 64))).toContain('group_count');
  expect(findings(padded('2', 65))).not.toContain('group_count');
  expect(findings(padded('1', 64))).not.toContain('group_count');
});

test('test_body_length_of_64_characters_is_read_and_one_of_65_is_not_a_number', () => {
  const good = message('0', 1);
  const length = /\|9=(\d+)\|/.exec(good)[1];
  // Leading zeros change the checksum only: rebuild it for the longer BodyLength.
  const withLength = value => {
    const body = good.replace(`|9=${length}|`, `|9=${value}|`).replace(/10=\d{3}\|$/, '');
    let sum = 0;
    for (const char of body.replaceAll('|', '\x01')) sum += char.charCodeAt(0);
    return `${body}10=${String(sum % 256).padStart(3, '0')}|`;
  };
  expect(analyse(withLength(padded(length, 64))).errors).toEqual([]);
  expect(analyse(withLength(padded(length, 65))).errors.map(error => [error.rule, error.text])).toEqual([
    ['body_length', `Message 1: BodyLength (9) not a number at position ${'8=FIX.4.4|'.length + 1}`]]);
});
