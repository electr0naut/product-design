// FXL-92: the fields of one message, of a file and of a pasted log are limited.
// A field is one piece between separators of a candidate that begins with 8=FIX,
// whatever it holds: 8, 9 and 10 count, and so does a piece with no '=' or a bad tag.
import { afterEach, expect, test } from 'vitest';
import { analyse } from '../src/interpret.js';
import { checkMessage, frameLog, MESSAGE_FIELDS, splitMessages } from '../src/framing.js';
import { checkLimits } from '../src/limits.js';
import { createPieceReader, FILE_COUNT_LIMITS, FILE_LIMITS } from '../src/pieces.js';
import { createFileWork } from '../src/filework.js';
import { setLanguage } from '../src/i18n/index.js';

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

afterEach(() => setLanguage('en'));

// A valid Heartbeat of exactly `fields` pieces: 8, 9, 35, 34, fillers, 10.
const wide = (fields, seq = 1, delim = '|') => buildMessage(
  [[8, 'FIX.4.4'], [35, '0'], [34, seq], ...Array.from({ length: fields - 5 }, () => [1, 'a'])], { delim });
const bytesOf = text => new TextEncoder().encode(text);
const small = { bytes: 1_000_000, messages: 100, fields: 50, messageFields: 10 };

function readAll(text, limits) {
  const reader = createPieceReader(limits);
  const first = reader.push(bytesOf(text));
  if (first.refused) return first;
  const last = reader.end();
  return last.refused ? last : { candidates: [...first.candidates, ...last.candidates], refused: null };
}

async function openFile(text, options, language) {
  const answers = [];
  const work = createFileWork(answer => { if (answer.type !== 'progress') answers.push(answer); }, options);
  await work.handle({ type: 'open', files: [new File([text], 'x.log')], language });
  return answers;
}

test('test_limits_constants_are_the_agreed_numbers', () => {
  expect(MESSAGE_FIELDS).toBe(100_000);
  expect(FILE_COUNT_LIMITS).toEqual({ fields: 10_000_000, messageFields: 100_000, members: 10_000 });
  expect(FILE_LIMITS).toEqual({ bytes: 1_073_741_824, messages: 500_000 });
});

test('test_frameLog_counts_every_piece_of_every_begin_string_candidate', () => {
  // 5 + 6 pieces; the piece without '=' and the piece with a bad tag count, the headless line and the text do not.
  const log = `${wide(5)}\nnoise 1=a|2=b\n35=0|34=2|10=000|\n8=FIX.4.4\x019=5\x01oops\x01x=1\x0135=0\x0110=000\x01\n`;
  const framed = frameLog(log);
  expect(framed.fields).toBe(11);
  expect(framed.over).toBe(false);
  expect(framed.candidates).toEqual(splitMessages(log));
  expect(framed.candidates.map(candidate => candidate.fields.length)).toEqual([5, 0, 4]);
});

test('test_message_of_exactly_the_field_limit_is_decoded_when_pasted', () => {
  const result = analyse(wide(100_000));
  expect(result.ok).toBe(true);
  expect(result.errors).toEqual([]);
  expect(result.decoded).toHaveLength(1);
  expect(result.decoded[0].fields).toHaveLength(100_000);
}, 30_000);

test('test_message_one_field_over_the_limit_is_malformed_and_the_rest_is_read_when_pasted', () => {
  const before = wide(6, 1);
  const log = [before, wide(100_001, 2), wide(7, 3)].join('\n');
  const result = analyse(log);
  expect(result.ok).toBe(true);
  expect(result.errors).toEqual([{ number: 2, position: before.length + 2, rule: 'too_many_fields',
    text: `Message 2: more than 100,000 fields at position ${before.length + 2}` }]);
  expect(result.decoded.map(message => [message.number, message.fields.length])).toEqual([[1, 6], [3, 7]]);
  setLanguage('es');
  expect(analyse(log).errors[0].text).toBe(`Mensaje 2: más de 100,000 campos en la posición ${before.length + 2}`);
}, 30_000);

test('test_over_limit_message_keeps_no_field_objects_and_ends_where_it_ended_before', () => {
  for (const delim of ['|', '\x01', '^A', '<SOH>']) {
    const log = `${wide(13, 1, delim)}${wide(5, 2, delim)}\n${wide(5, 3, delim)}`;
    const all = frameLog(log);
    const limited = frameLog(log, { messageFields: 12 });
    expect(limited.fields).toBe(23);
    expect(all.fields).toBe(23);
    expect(limited.candidates.map(({ number, start, end }) => [number, start, end]))
      .toEqual(all.candidates.map(({ number, start, end }) => [number, start, end]));
    expect(limited.candidates[0]).toEqual({ number: 1, start: 0, end: all.candidates[0].end, fields: [], tooManyFields: 12 });
    expect(limited.candidates.slice(1)).toEqual(all.candidates.slice(1));
    expect(checkMessage(limited.candidates[0], log)).toMatchObject({ rule: 'too_many_fields', position: 1 });
  }
});

test('test_message_at_an_injected_field_limit_is_read_by_the_piece_reader', () => {
  const { candidates, refused } = readAll(`${wide(10)}\n`, small);
  expect(refused).toBeNull();
  expect(candidates).toHaveLength(1);
  expect(candidates[0].error).toBeNull();
  expect(candidates[0].fields).toHaveLength(10);
});

test('test_message_over_an_injected_field_limit_is_a_framing_error_in_the_piece_reader', () => {
  const first = `${wide(6, 1)}\n`;
  const { candidates, refused } = readAll(`${first}${wide(11, 2)}\n${wide(5, 3)}\n`, small);
  expect(refused).toBeNull();
  expect(candidates.map(candidate => [candidate.number, candidate.fields.length, candidate.error?.rule ?? null]))
    .toEqual([[1, 6, null], [2, 0, 'too_many_fields'], [3, 5, null]]);
  expect(candidates[1].error).toEqual({ number: 2, position: first.length + 1, rule: 'too_many_fields',
    text: `Message 2: more than 10 fields at position ${first.length + 1}` });
  expect(candidates[1]).toMatchObject({ offset: first.length, line: 2, length: wide(11, 2).length });
});

test('test_file_with_an_over_limit_message_shows_it_as_malformed_with_line_and_column', async () => {
  const text = `${wide(6, 1)}\n${wide(11, 2)}\n${wide(5, 3)}\n`;
  const answers = [];
  const work = createFileWork(answer => { if (answer.type !== 'progress') answers.push(answer); },
    { limits: { ...FILE_LIMITS, messageFields: 10 } });
  await work.handle({ type: 'open', files: [new File([text], 'x.log')] });
  await work.handle({ type: 'view', id: 1, view: { orderId: null, orderMessage: null, filters: {}, page: 1, orderPage: 1 } });
  expect(answers).toMatchObject([{ type: 'ready', messages: 3 }, { type: 'presented', id: 1 }]);
  expect(answers[1].presented.cards.map(card => [card.number, card.title, card.error ?? null])).toEqual([
    ['#1', 'Heartbeat', null],
    ['#2', 'Malformed message', 'Message 2: more than 10 fields at line 2, column 1'],
    ['#3', 'Heartbeat', null],
  ]);
});

test('test_file_of_exactly_the_log_field_limit_is_read', () => {
  // 10 + 10 + 10 + 10 + 10 = 50 fields, the last piece of the last message is field 50.
  const { candidates, refused } = readAll(`${wide(10, 1)}\n`.repeat(5), small);
  expect(refused).toBeNull();
  expect(candidates).toHaveLength(5);
  expect(candidates.every(candidate => candidate.error === null)).toBe(true);
});

test('test_file_one_field_over_the_log_limit_is_refused_with_the_limit_in_the_text', () => {
  const text = `${wide(10, 1)}\n`.repeat(4) + `${wide(6, 5)}\n${wide(5, 6)}\n`;
  const reader = createPieceReader(small);
  const refusal = reader.push(bytesOf(text));
  expect(refusal).toEqual({ candidates: [], refused: { bytes: text.length, messages: 5,
    warning: 'Log has more than 50 fields; split the log into smaller chunks.' } });
  expect(reader.push(bytesOf('x\n'))).toEqual(refusal);
  expect(reader.end()).toEqual(refusal);
});

test('test_fields_of_over_limit_and_malformed_messages_count_towards_the_log', () => {
  // 30 pieces in one over-limit message, 10 in a good one, then a malformed one of 10 or of 11.
  const head = `${wide(30, 1)}\n${wide(10, 2)}\n`;
  const malformed = pieces => `8=FIX.4.4\x019=1\x01oops\x01${'1=a\x01'.repeat(pieces - 4)}10=000\x01\n`;
  const read = readAll(head + malformed(10), small);
  expect(read.refused).toBeNull();
  expect(read.candidates.map(candidate => candidate.error?.rule ?? null)).toEqual(['too_many_fields', null, 'field_without_equals']);
  expect(readAll(head + malformed(11), small).refused.warning)
    .toBe('Log has more than 50 fields; split the log into smaller chunks.');
});

test('test_field_count_runs_across_pushes_and_the_refusal_comes_with_the_push_that_passes', () => {
  const reader = createPieceReader(small);
  for (let seq = 1; seq <= 5; seq++) expect(reader.push(bytesOf(`${wide(10, seq)}\n`)).refused).toBeNull();
  const refusal = reader.push(bytesOf(`${wide(5, 6)}\n`));
  expect(refusal.refused).toMatchObject({ messages: 5, warning: 'Log has more than 50 fields; split the log into smaller chunks.' });
});

test('test_frameLog_stops_at_the_piece_that_passes_the_allowance', () => {
  const log = `${wide(10, 1)}\n${wide(10, 2)}\n${wide(10, 3)}\n`;
  expect(frameLog(log, { fields: 30 })).toMatchObject({ fields: 30, over: false });
  const stopped = frameLog(log, { fields: 17 });
  expect(stopped.over).toBe(true);
  expect(stopped.fields).toBe(18);
  expect(stopped.candidates.map(candidate => candidate.number)).toEqual([1]);
});

test('test_file_work_refuses_a_file_over_the_log_field_limit_in_the_open_language', async () => {
  const text = `${wide(10, 1)}\n`.repeat(5) + `${wide(5, 6)}\n`;
  const limits = { ...FILE_LIMITS, fields: 50 };
  expect(await openFile(text, { limits })).toEqual([{ type: 'refused', file: 'x.log', bytes: text.length, messages: 5,
    reason: 'Log has more than 50 fields; split the log into smaller chunks.' }]);
  expect((await openFile(text, { limits }, 'es'))[0].reason).toBe('El log tiene más de 50 campos; divídalo en partes más pequeñas.');
  expect(await openFile(`${wide(10, 1)}\n`.repeat(5), { limits })).toMatchObject([{ type: 'ready', messages: 5 }]);
});

test('test_default_log_field_limit_names_ten_million', () => {
  // The default limit is too large to reach in a test; the text is checked through the catalogue.
  const reader = createPieceReader({ ...FILE_LIMITS, fields: FILE_COUNT_LIMITS.fields - 9_999_990 });
  expect(reader.push(bytesOf(`${wide(11)}\n`)).refused.warning).toBe('Log has more than 10 fields; split the log into smaller chunks.');
  expect(FILE_COUNT_LIMITS.fields.toLocaleString('en-US')).toBe('10,000,000');
});

test('test_pasted_log_of_exactly_500000_fields_is_read', () => {
  const log = Array.from({ length: 10_000 }, (_, i) => wide(50, i + 1)).join('\n');
  expect(checkLimits(log)).toEqual({ ok: true, bytes: log.length, messages: 10_000, warning: null });
  const result = analyse(log);
  expect(result.ok).toBe(true);
  expect(result.decoded).toHaveLength(10_000);
  expect(result.errors).toEqual([]);
}, 60_000);

test('test_pasted_log_of_500001_fields_is_refused_with_the_limit_and_nothing_is_analysed', () => {
  const log = Array.from({ length: 9_999 }, (_, i) => wide(50, i + 1)).join('\n') + `\n${wide(51, 10_000)}`;
  const limit = { ok: false, bytes: log.length, messages: null,
    warning: 'Pasted log has more than 500,000 fields; split the log into smaller chunks.' };
  expect(checkLimits(log)).toEqual(limit);
  const result = analyse(log);
  expect(result).toMatchObject({ ok: false, limit, messages: [], errors: [], decoded: [], timeline: [], orders: [] });
  setLanguage('es');
  expect(checkLimits(log).warning).toBe('El log pegado tiene más de 500,000 campos; divídalo en partes más pequeñas.');
}, 60_000);

test('test_pasted_single_message_of_500001_fields_is_refused_not_shown_as_malformed', () => {
  expect(checkLimits(wide(500_001))).toMatchObject({ ok: false, messages: null });
  const exact = analyse(wide(500_000));
  expect(exact.ok).toBe(true);
  expect(exact.errors.map(error => error.rule)).toEqual(['too_many_fields']);
}, 60_000);
