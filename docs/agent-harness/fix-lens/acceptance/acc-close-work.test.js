// FXL-88: the page asks its worker to let go of a file with the message `close`; the file work
// stops and drops that work and answers `closed` (finding G23).
import { afterEach, expect, test, vi } from 'vitest';
import { File } from 'node:buffer';
import { createFileWork } from '../src/filework.js';
import { PIECE_BYTES } from '../src/pieces.js';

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

const SOH = '\x01';
const heartbeat = (marker, seq = 1) => buildMessage([[8, 'FIX.4.4'], [35, '0'], [34, seq], [58, marker]]);
const line = Buffer.from(`${heartbeat('LONG').replaceAll('|', SOH)}\n`);

// A file whose reads are counted, and that can do something before a read is answered.
function countedFile(data, name, onRead) {
  const reads = [];
  return { name, size: data.length, lastModified: 1, reads, slice(start, end) {
    reads.push([start, end]);
    return { async arrayBuffer() {
      await onRead?.(reads.length);
      const part = data.subarray(start, end);
      return part.buffer.slice(part.byteOffset, part.byteOffset + part.byteLength);
    } };
  } };
}
const small = (marker = 'SMALL', name = 'small.log') => countedFile(Buffer.from(`${heartbeat(marker)}\n`), name);
// Three pieces and a little more: the read has places to stop.
const long = (onRead, pieces = 3) => countedFile(Buffer.alloc(pieces * PIECE_BYTES + line.length * 10, line), 'long.log', onRead);
// No turn is given within a piece here: these reads stop only where they read or answer.
function work(now = () => 0) {
  const answers = [];
  const { handle } = createFileWork(answer => answers.push(answer), { now, turn: Infinity });
  return { answers, handle, types: () => answers.map(answer => answer.type) };
}
const view = { orderId: null, orderMessage: null, filters: {}, page: 1, orderPage: 1 };

test('test_close_answers_closed_at_once_and_drops_the_file', async () => {
  const { answers, handle, types } = work();
  await handle({ type: 'open', files: [small()] });
  expect(types().at(-1)).toBe('ready');
  const before = answers.length;
  handle({ type: 'close' });
  // The answer does not wait for anything.
  expect(answers.slice(before)).toEqual([{ type: 'closed' }]);
  await handle({ type: 'view', view, id: 7 });
  expect(answers.slice(before + 1)).toEqual([{ type: 'failed', text: 'No file is ready.' }]);
});

test('test_close_before_any_file_and_twice_in_a_row', async () => {
  const { answers, handle } = work();
  await handle({ type: 'close' });
  await handle({ type: 'close' });
  expect(answers).toEqual([{ type: 'closed' }, { type: 'closed' }]);
  await handle({ type: 'open', files: [small()] });
  expect(answers.at(-1)).toMatchObject({ type: 'ready', file: 'small.log', messages: 1 });
});

test('test_close_during_a_read_stops_it_at_its_next_report_and_nothing_more_is_said_of_it', async () => {
  // The clock moves 100 ms at every look, so every piece that is read is reported.
  let time = 0;
  const { answers, handle, types } = work(() => (time += 100));
  let closed;
  const file = long(read => {
    // reads: the first bytes to tell the kind of file, then the pieces. Close while the second piece is read.
    if (read === 3) closed = handle({ type: 'close' });
  });
  await handle({ type: 'open', files: [file] });
  await closed;
  expect(types().at(-1)).toBe('closed');
  expect(types().filter(type => type !== 'progress')).toEqual(['closed']);
  // The third piece and the rest were never asked for.
  expect(file.reads).toHaveLength(3);
  expect(file.reads.at(-1)).toEqual([PIECE_BYTES, 2 * PIECE_BYTES]);
  // The work goes on with the next file.
  await handle({ type: 'open', files: [small('NEXT', 'next.log')] });
  expect(answers.at(-1)).toMatchObject({ type: 'ready', file: 'next.log', messages: 1 });
  expect(types().filter(type => type === 'ready')).toHaveLength(1);
});

test('test_close_during_a_read_with_no_report_due_still_gives_no_answer_of_that_read', async () => {
  // The clock stands still: no piece is reported, and the read ends where it would say it has read all.
  const { answers, handle, types } = work();
  let closed;
  const file = long(read => { if (read === 2) closed = handle({ type: 'close' }); }, 1);
  await handle({ type: 'open', files: [file] });
  await closed;
  const after = types().slice(types().indexOf('closed') + 1);
  expect(after).toEqual([]);
  expect(types()).not.toContain('ready');
  expect(types()).not.toContain('failed');
  // Nothing of the file was analysed: no step after the reading was reported.
  expect(answers.filter(answer => answer.type === 'progress').every(answer => answer.step === 'Reading')).toBe(true);
}, 20000);

test('test_close_then_open_posted_together_answers_closed_first_and_only_the_new_file', async () => {
  const { answers, handle } = work();
  const first = small('FIRST', 'first.log');
  const second = small('SECOND', 'second.log');
  handle({ type: 'open', files: [first] });
  handle({ type: 'close' });
  await handle({ type: 'open', files: [second] });
  expect(answers[0]).toEqual({ type: 'closed' });
  expect(answers.filter(answer => answer.type === 'ready').map(answer => answer.file)).toEqual(['second.log']);
  expect(answers.every(answer => answer.type !== 'progress' || answer.bytesTotal === second.size)).toBe(true);
  // The closed file was not read at all: its work had not begun.
  expect(first.reads).toEqual([]);
});

test('test_close_during_a_search_gives_no_page_of_the_closed_file', async () => {
  const { answers, handle, types } = work();
  let closed;
  let searching = false;
  const data = Buffer.from(Array.from({ length: 300 }, (_, i) => `${heartbeat(`M${i}`, i + 1).replaceAll('|', SOH)}\n`).join(''));
  const file = countedFile(data, 'search.log', () => { if (searching) closed ??= handle({ type: 'close' }); });
  await handle({ type: 'open', files: [file] });
  searching = true;
  await handle({ type: 'view', view: { ...view, search: 'M299' }, id: 3 });
  await closed;
  expect(closed).toBeDefined();
  expect(types()).not.toContain('presented');
  expect(types()).not.toContain('failed');
  expect(types().slice(types().indexOf('closed') + 1)).toEqual([]);
});

test('test_close_is_not_an_unknown_type_and_other_types_still_are', async () => {
  const { answers, handle } = work();
  await handle({ type: 'cancel' });
  expect(answers).toEqual([{ type: 'failed', text: 'Unknown message type: cancel' }]);
});

test('test_close_the_next_file_is_not_begun_before_the_closed_read_has_ended', async () => {
  const { handle, types } = work();
  const order = [];
  let next;
  const second = countedFile(Buffer.from(`${heartbeat('SECOND')}\n`), 'second.log', () => order.push('second asked'));
  // The piece that is being read when the close comes arrives a little later.
  const first = long(async read => {
    if (read !== 2) return;
    handle({ type: 'close' });
    next = handle({ type: 'open', files: [second] });
    await new Promise(resolve => setTimeout(resolve, 20));
    order.push('first answered');
  }, 1);
  await handle({ type: 'open', files: [first] });
  await next;
  expect(types().at(-1)).toBe('ready');
  expect(order).toEqual(['first answered', 'second asked', 'second asked']);
}, 20000);

test('test_close_during_a_read_takes_no_piece_after_the_one_it_waited_for', async () => {
  // The clock stands still, so no report of progress is due: the read ends all the same.
  const { handle, types } = work();
  let closed;
  const file = long(read => { if (read === 2) closed = handle({ type: 'close' }); });
  await handle({ type: 'open', files: [file] });
  await closed;
  expect(file.reads).toHaveLength(2);
  expect(types()).toEqual(['progress', 'closed']);
});

test('test_close_then_open_in_spanish_is_answered_in_spanish_and_a_close_ends_that_too', async () => {
  const { answers, handle } = work();
  await handle({ type: 'open', files: [small()] });
  handle({ type: 'close' });
  await handle({ type: 'open', files: [], language: 'es' });
  expect(answers.at(-1)).toEqual({ type: 'failed', text: 'Abra al menos un archivo.' });
  await handle({ type: 'close' });
  await handle({ type: 'view', view, id: 1 });
  expect(answers.at(-1)).toEqual({ type: 'failed', text: 'No file is ready.' });
});

// One piece with many messages: the read has work that lasts, between two reads of the file.
const many = (count = 1024) => countedFile(Buffer.alloc(line.length * count, line), 'many.log');
function turning(turn) {
  const answers = [];
  const { handle } = createFileWork(answer => answers.push(answer), { now: () => 0, ...(turn === undefined ? {} : { turn }) });
  return { answers, handle, types: () => answers.map(answer => answer.type) };
}
afterEach(() => vi.restoreAllMocks());

test('test_turn_a_long_piece_lets_the_worker_hear_its_messages_before_the_read_is_over', async () => {
  const { answers, handle } = turning(0);
  const heard = [];
  const reading = handle({ type: 'open', files: [many()] });
  setTimeout(() => heard.push(answers.at(-1)?.type));
  await reading;
  expect(heard).toEqual(['progress']);
  expect(answers.at(-1)).toMatchObject({ type: 'ready', messages: 1024 });
});

test('test_turn_a_close_heard_within_a_piece_stops_the_read_there', async () => {
  const { answers, handle, types } = turning(0);
  const reading = handle({ type: 'open', files: [many(4096)] });
  let turnsAfterClose;
  setTimeout(() => {
    handle({ type: 'close' });
    turnsAfterClose = vi.spyOn(globalThis, 'setTimeout');
  });
  await reading;
  expect(types()).toEqual(['progress', 'closed']);
  expect(turnsAfterClose).not.toHaveBeenCalled();
  expect(answers.at(-1)).toEqual({ type: 'closed' });
});

test('test_turn_the_file_opened_after_such_a_close_is_read_whole', async () => {
  const { answers, handle } = turning(0);
  handle({ type: 'open', files: [many(4096)] });
  await new Promise(resolve => setTimeout(resolve));
  handle({ type: 'close' });
  await handle({ type: 'open', files: [many(600)] });
  expect(answers.at(-1)).toMatchObject({ type: 'ready', file: 'many.log', messages: 600 });
  expect(answers.filter(answer => answer.type === 'ready')).toHaveLength(1);
});

test('test_turn_no_turn_is_given_before_the_time_is_up', async () => {
  const timers = vi.spyOn(globalThis, 'setTimeout');
  const { answers, handle } = turning(Infinity);
  await handle({ type: 'open', files: [many()] });
  expect(answers.at(-1)).toMatchObject({ type: 'ready', messages: 1024 });
  expect(timers).not.toHaveBeenCalled();
});

test('test_turn_a_file_read_in_a_few_milliseconds_is_read_without_a_turn', async () => {
  const timers = vi.spyOn(globalThis, 'setTimeout');
  const { answers, handle } = turning();
  await handle({ type: 'open', files: [many(300)] });
  expect(answers.at(-1)).toMatchObject({ type: 'ready', messages: 300 });
  expect(timers).not.toHaveBeenCalled();
});

test('test_turn_a_read_with_turns_gives_the_same_answer_as_one_without', async () => {
  const [withTurns, without] = [turning(0), turning(Infinity)];
  await withTurns.handle({ type: 'open', files: [many(2000)] });
  await without.handle({ type: 'open', files: [many(2000)] });
  expect(withTurns.answers).toEqual(without.answers);
  await withTurns.handle({ type: 'view', view, id: 1 });
  await without.handle({ type: 'view', view, id: 1 });
  expect(withTurns.answers.at(-1)).toEqual(without.answers.at(-1));
});
