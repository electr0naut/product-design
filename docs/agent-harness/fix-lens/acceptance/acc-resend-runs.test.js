// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { analyse } from '../src/interpret.js';
import { createFileWork } from '../src/filework.js';
import { setLanguage } from '../src/i18n/index.js';
import en from '../src/i18n/en.js';
import es from '../src/i18n/es.js';
import { present } from '../src/present.js';
import { render } from '../src/render.js';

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

const html = readFileSync('index.html', 'utf8');
beforeEach(() => {
  document.body.replaceChildren(...new DOMParser().parseFromString(html, 'text/html').body.children);
});
afterEach(() => setLanguage('en'));

const message = (type, sender, target, seq, extras = []) => buildMessage(
  [[8, 'FIX.4.4'], [35, type], [49, sender], [56, target], [34, seq], [52, '20261207-10:00:00'], ...extras]);
const ask = (seq, begin, end) => message('2', 'BUY', 'SELL', seq, [[7, begin], [16, end]]);
const resent = (seq, extras = []) => message('0', 'SELL', 'BUY', seq, [[43, 'Y'], ...extras]);
const gapFill = (seq, next, extras = []) => message('4', 'SELL', 'BUY', seq, [[123, 'Y'], [36, next], ...extras]);
const requestsOf = result => result.timeline.filter(event => event.name === 'ResendRequest');
const read = lines => analyse(lines.join('\n'));
// Separate runs of one resent number each: 2, 4, 6, ...
const everyOther = count => Array.from({ length: count }, (_, i) => resent(2 * (i + 1)));
const listedKeys = ['begin', 'end', 'to', 'resent', 'gapFilled', 'unanswered'];
const countKeys = [...listedKeys, 'runs', 'allAnswered'];
// 11 resent numbers each followed by one gap-filled number: 22 runs that leave nothing out of 1 to 22.
const pairs = Array.from({ length: 11 }, (_, i) => [resent(2 * i + 1), gapFill(2 * i + 2, 2 * i + 3)]).flat();

test('test_resend_twenty_separate_runs_are_listed_as_before', () => {
  const [request] = requestsOf(read([ask(1, 1, 50), ...everyOther(20)]));
  const evens = Array.from({ length: 20 }, (_, i) => 2 * (i + 1));
  const odds = Array.from({ length: 20 }, (_, i) => 2 * i + 1);
  expect(request.detail).toBe(`asked 1 to 50; resent ${evens.join(', ')}; not answered ${odds.join(', ')}, 41-50`);
  expect(JSON.stringify(request.resend)).toBe(JSON.stringify({
    begin: 1, end: 50, to: 50,
    resent: evens.map(n => [n, n]), gapFilled: [], unanswered: [...odds.map(n => [n, n]), [41, 50]],
  }));
});

test('test_resend_twenty_one_separate_runs_are_counted_not_listed', () => {
  const [request] = requestsOf(read([ask(1, 1, 50), ...everyOther(21)]));
  expect(request.detail).toBe('asked 1 to 50; answered in 21 separate runs, too many to list; some numbers were not answered');
});

test('test_resend_count_text_is_spanish_after_language_change', () => {
  setLanguage('es');
  const [request] = requestsOf(read([ask(1, 1, 50), ...everyOther(21)]));
  expect(request.detail).toBe('pidió de 1 a 50; respondida en 21 tramos separados, demasiados para listarlos; algunos números no tuvieron respuesta');
});

test('test_resend_count_text_follows_the_to_the_latest_form', () => {
  const [request] = requestsOf(read([message('0', 'SELL', 'BUY', 60), ask(1, 1, 0), ...everyOther(21)]));
  expect(request.detail).toBe('asked 1 to the latest (60); answered in 21 separate runs, too many to list; some numbers were not answered');
});

test('test_resend_catalogues_hold_the_count_text_after_not_answered', () => {
  expect(en['timeline.tooManyRuns']).toBe('answered in {count} separate runs, too many to list; every number was answered');
  expect(en['timeline.tooManyRunsGaps']).toBe('answered in {count} separate runs, too many to list; some numbers were not answered');
  expect(es['timeline.tooManyRuns']).toBe('respondida en {count} tramos separados, demasiados para listarlos; todos los números tuvieron respuesta');
  expect(es['timeline.tooManyRunsGaps']).toBe('respondida en {count} tramos separados, demasiados para listarlos; algunos números no tuvieron respuesta');
  for (const catalog of [en, es]) {
    const keys = Object.keys(catalog);
    const at = keys.indexOf('timeline.notAnswered');
    expect(keys.slice(at + 1, at + 3)).toEqual(['timeline.tooManyRuns', 'timeline.tooManyRunsGaps']);
  }
});

test('test_resend_counted_request_has_null_lists_and_the_run_count', () => {
  const [request] = requestsOf(read([ask(1, 1, 50), ...everyOther(21)]));
  expect(Object.keys(request.resend)).toEqual(countKeys);
  expect(request.resend).toEqual({ begin: 1, end: 50, to: 50, resent: null, gapFilled: null, unanswered: null, runs: 21, allAnswered: false });
});

test('test_resend_listed_request_has_no_run_count_key', () => {
  const [request] = requestsOf(read([ask(1, 1, 50), ...everyOther(20)]));
  expect(Object.keys(request.resend)).toEqual(listedKeys);
});

test('test_resend_mixed_resent_and_gap_filled_runs_add_up_to_the_count', () => {
  // Eleven resent runs (2, 6, ..., 42) and ten gap-filled runs (4, 8, ..., 40).
  const mixed = Array.from({ length: 21 }, (_, i) => i % 2 ? gapFill(2 * (i + 1), 2 * (i + 1) + 1) : resent(2 * (i + 1)));
  const [over] = requestsOf(read([ask(1, 1, 50), ...mixed]));
  expect(over.resend).toMatchObject({ resent: null, gapFilled: null, runs: 21 });
  const [within] = requestsOf(read([ask(1, 1, 50), ...mixed.slice(0, 20)]));
  expect(within.resend.resent).toHaveLength(10);
  expect(within.resend.gapFilled).toHaveLength(10);
});

test('test_resend_a_gap_filled_run_next_to_a_resent_run_is_a_run_of_its_own', () => {
  const [request] = requestsOf(read([ask(1, 1, 22), ...pairs]));
  expect(request.resend.runs).toBe(22);
});

test('test_resend_counted_request_with_every_number_answered_says_so', () => {
  const [request] = requestsOf(read([ask(1, 1, 22), ...pairs]));
  expect(request.detail).toBe('asked 1 to 22; answered in 22 separate runs, too many to list; every number was answered');
  expect(request.resend).toEqual({ begin: 1, end: 22, to: 22, resent: null, gapFilled: null, unanswered: null, runs: 22, allAnswered: true });
});

test('test_resend_counted_request_with_every_number_answered_says_so_in_spanish', () => {
  setLanguage('es');
  const [request] = requestsOf(read([ask(1, 1, 22), ...pairs]));
  expect(request.detail).toBe('pidió de 1 a 22; respondida en 22 tramos separados, demasiados para listarlos; todos los números tuvieron respuesta');
});

test('test_resend_one_number_without_answer_at_the_end_of_the_range_is_told', () => {
  const [request] = requestsOf(read([ask(1, 1, 23), ...pairs]));
  expect(request.resend).toMatchObject({ runs: 22, allAnswered: false });
  expect(request.detail).toBe('asked 1 to 23; answered in 22 separate runs, too many to list; some numbers were not answered');
});

test('test_resend_one_number_without_answer_at_the_start_of_the_range_is_told', () => {
  const [request] = requestsOf(read([ask(1, 1, 22), ...pairs.slice(1)]));
  expect(request.resend).toMatchObject({ runs: 21, allAnswered: false });
});

test('test_resend_one_number_without_answer_inside_the_range_is_told', () => {
  // The gap-filled number 12 is left out; the 21 runs around it stay apart.
  const [request] = requestsOf(read([ask(1, 1, 22), ...pairs.filter((_, i) => i !== 11)]));
  expect(request.resend).toMatchObject({ runs: 21, allAnswered: false });
});

test('test_resend_numbers_without_answer_outside_the_range_do_not_count', () => {
  // Nothing answers 1 or 24 and later; the request asks for 2 to 23 only.
  const shifted = Array.from({ length: 11 }, (_, i) => [resent(2 * i + 2), gapFill(2 * i + 3, 2 * i + 4)]).flat();
  const [request] = requestsOf(read([ask(1, 2, 23), ...shifted]));
  expect(request.resend).toMatchObject({ begin: 2, to: 23, runs: 22, allAnswered: true });
});

test('test_resend_numbers_without_answer_in_a_wider_request_do_not_count_for_a_narrower_one', () => {
  // The first request reaches past the answers at both ends; the second asks for what was answered.
  const shifted = Array.from({ length: 11 }, (_, i) => [resent(2 * i + 2), gapFill(2 * i + 3, 2 * i + 4)]).flat();
  const [wide, narrow] = requestsOf(read([ask(1, 1, 30), ask(2, 2, 23), ...shifted]));
  expect(wide.resend).toMatchObject({ runs: 22, allAnswered: false });
  expect(narrow.resend).toMatchObject({ runs: 22, allAnswered: true });
});

test('test_resend_a_gap_fill_under_resent_numbers_answers_every_number', () => {
  const answers = [gapFill(1, 44), ...Array.from({ length: 11 }, (_, i) => resent(4 * i + 1))];
  const [all] = requestsOf(read([ask(1, 1, 43), ...answers]));
  expect(all.resend).toMatchObject({ runs: 22, allAnswered: true });
  const [short] = requestsOf(read([ask(1, 1, 44), ...answers]));
  expect(short.resend).toMatchObject({ runs: 22, allAnswered: false });
});

test('test_resend_answers_before_the_request_do_not_make_it_complete', () => {
  // The first request is answered in full; the second comes after number 1 was resent and never sees it.
  const [first, second] = requestsOf(read([ask(1, 1, 22), pairs[0], ask(2, 1, 22), ...pairs.slice(1)]));
  expect(first.resend).toMatchObject({ runs: 22, allAnswered: true });
  expect(second.resend).toMatchObject({ runs: 21, allAnswered: false });
});

test('test_resend_the_to_the_latest_form_with_every_number_answered', () => {
  const [request] = requestsOf(read([message('0', 'SELL', 'BUY', 22), ask(1, 1, 0), ...pairs]));
  expect(request.detail).toBe('asked 1 to the latest (22); answered in 22 separate runs, too many to list; every number was answered');
});

test('test_resend_consecutive_answers_are_one_run_however_many', () => {
  const [request] = requestsOf(read([ask(1, 1, 50), ...Array.from({ length: 40 }, (_, i) => resent(i + 1))]));
  expect(request.resend).toEqual({ begin: 1, end: 50, to: 50, resent: [[1, 40]], gapFilled: [], unanswered: [[41, 50]] });
});

test('test_resend_a_gap_fill_under_resent_numbers_is_cut_into_the_runs_between', () => {
  // One GapFill 1-43 with the resent numbers 1, 5, ..., 41 inside: 11 resent runs and 11 gap-filled runs.
  const [request] = requestsOf(read([ask(1, 1, 43), gapFill(1, 44), ...Array.from({ length: 11 }, (_, i) => resent(4 * i + 1))]));
  expect(request.resend.runs).toBe(22);
});

test('test_resend_runs_outside_the_range_are_not_counted', () => {
  // 30 separate runs in the log (2, 4, ..., 60); the request for 1 to 40 holds 20 of them.
  const [request] = requestsOf(read([ask(1, 1, 40), ...everyOther(30)]));
  expect(request.resend.resent).toHaveLength(20);
  expect(request.resend.resent.at(-1)).toEqual([40, 40]);
});

test('test_resend_a_run_cut_by_the_range_counts_once', () => {
  // The GapFill 42-49 reaches past the range 1 to 45; with the 20 resent runs before it that is 21.
  const [request] = requestsOf(read([ask(1, 1, 45), ...everyOther(20), gapFill(42, 50)]));
  expect(request.resend.runs).toBe(21);
});

test('test_resend_each_request_counts_only_the_answers_after_it', () => {
  const lines = [ask(1, 1, 50), ...everyOther(16), ask(2, 1, 50), ...everyOther(21).slice(16)];
  const [first, second] = requestsOf(read(lines));
  expect(first.resend.runs).toBe(21);
  expect(second.detail).toBe('asked 1 to 50; resent 34, 36, 38, 40, 42; not answered 1-33, 35, 37, 39, 41, 43-50');
});

test('test_resend_two_counted_requests_have_objects_of_their_own', () => {
  const [first, second] = requestsOf(read([ask(1, 1, 50), ask(2, 1, 50), ...everyOther(21)]));
  expect(second.resend).toEqual(first.resend);
  expect(second.resend).not.toBe(first.resend);
});

// A small deterministic generator, so a failure can be repeated.
function random(seed) {
  let state = seed;
  return max => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return Math.floor(state / 2147483648 * max);
  };
}

function runsOf(levels, begin, end, level) {
  const runs = [];
  for (let n = begin; n <= end; n += 1) {
    if (levels[n] !== level) continue;
    if (runs.length && runs.at(-1)[1] === n - 1) runs.at(-1)[1] = n;
    else runs.push([n, n]);
  }
  return runs;
}

test('test_resend_count_and_lists_agree_with_number_by_number_matching', () => {
  const next = random(89);
  let counted = 0, listed = 0, complete = 0, cut = 0;
  for (let round = 0; round < 60; round += 1) {
    const size = 60 + next(140);
    const lines = [];
    const steps = [];
    let seq = 1;
    const lo = Math.floor(size / 4), hi = 3 * lo;
    if (round % 3 === 0) {
      for (const [begin, end] of [[lo, hi], [lo - 1, hi], [lo, hi + 1], [lo + 1, hi - 1]]) {
        lines.push(ask(seq, begin, end));
        steps.push({ begin, end, at: lines.length });
        seq += 1;
      }
    }
    for (let i = 0, count = 20 + next(260); i < count; i += 1) {
      // A message that repeats an earlier one byte for byte answers nothing; keep each one different.
      const own = [[58, `${round}-${i}`]];
      const kind = next(12);
      if (kind === 0) {
        const begin = 1 + next(size), end = begin + next(size - begin + 1);
        lines.push(ask(seq, begin, end));
        steps.push({ begin, end, at: lines.length });
        seq += 1;
      } else if (kind < 4) {
        const from = 1 + next(size), to = from + next(6);
        lines.push(gapFill(from, to + 1, own));
        steps.push({ from, to, level: 1 });
      } else {
        const from = 1 + next(size);
        lines.push(resent(from, own));
        steps.push({ from, to: from, level: 2 });
      }
    }
    // Every third log ends with one GapFill over the middle half of its numbers, so that requests with
    // every number answered occur next to requests that reach one number past it.
    if (round % 3 === 0) {
      lines.push(gapFill(lo, hi + 1, [[58, `${round}-all`]]));
      steps.push({ from: lo, to: hi, level: 1 });
    }
    const requests = requestsOf(read(lines));
    const asked = steps.filter(step => step.at !== undefined);
    expect(requests).toHaveLength(asked.length);
    for (const [at, { begin, end }] of asked.entries()) {
      const levels = new Uint8Array(size + 16);
      for (const step of steps.slice(steps.indexOf(asked[at]) + 1)) {
        for (let n = step.from; n <= step.to; n += 1) levels[n] = Math.max(levels[n], step.level);
      }
      const expected = [2, 1, 0].map(level => runsOf(levels, begin, end, level));
      const runs = expected[0].length + expected[1].length;
      const { resend } = requests[at];
      if (runs > 20) {
        counted += 1;
        const allAnswered = expected[2].length === 0;
        if (allAnswered) complete += 1;
        else if (expected[2].every(([from, to]) => from === to && (from === begin || from === end))) cut += 1;
        expect(resend, `round ${round}, request ${at}`).toEqual({ begin, end, to: end, resent: null, gapFilled: null, unanswered: null, runs, allAnswered });
        expect(requests[at].detail.endsWith(allAnswered ? 'every number was answered' : 'some numbers were not answered')).toBe(true);
      } else {
        listed += 1;
        expect(resend, `round ${round}, request ${at}`).toEqual({ begin, end, to: end, resent: expected[0], gapFilled: expected[1], unanswered: expected[2] });
      }
    }
  }
  expect(counted - complete).toBeGreaterThan(20);
  expect(complete).toBeGreaterThan(20);
  expect(cut).toBeGreaterThan(5);
  expect(listed).toBeGreaterThan(20);
});

const countedLog = [ask(1, 1, 50), ...everyOther(21)];
const countedDetail = 'asked 1 to 50; answered in 21 separate runs, too many to list; some numbers were not answered';

test('test_resend_counted_request_is_one_resend_of_its_session', () => {
  const result = read(countedLog);
  expect(result.sessions.map(session => session.resends)).toEqual([1]);
});

test('test_resend_counted_request_row_shows_the_count_text_and_no_answer', () => {
  const row = present(read(countedLog)).timeline.rows.find(item => item.badge === 'ResendRequest');
  expect(row).toMatchObject({ detail: countedDetail, answer: null, unanswered: false, warn: false, gap: false });
});

test('test_resend_counted_request_is_drawn_as_one_plain_detail', () => {
  render(read(countedLog));
  const rows = [...document.querySelectorAll('#timeline li.event')]
    .filter(item => item.querySelector('span.badge').textContent === 'ResendRequest');
  expect(rows.map(item => [item.className, item.querySelector('span.detail').textContent, item.querySelector('span.answer')]))
    .toEqual([['event session', countedDetail, null]]);
});

test('test_resend_counted_request_of_a_file_shows_the_same_row', async () => {
  let last;
  const work = createFileWork(response => { if (response.type !== 'progress') last = response; });
  await work.handle({ type: 'open', files: [new File([countedLog.join('\n')], 'x.log')], language: 'en' });
  expect(last.type).toBe('ready');
  await work.handle({ type: 'view', id: 1, view: {} });
  expect(last.type).toBe('presented');
  const row = last.presented.timeline.rows.find(item => item.badge === 'ResendRequest');
  expect(row).toMatchObject({ detail: countedDetail, answer: null, unanswered: false, warn: false });
});

// The log of the finding: n / 2 requests for 1 to n + 10, then n / 2 separate resent numbers.
const finding = n => [
  ...Array.from({ length: n / 2 }, (_, i) => ask(i + 1, 1, n + 10)),
  ...everyOther(n / 2),
];

function retained(value, seen = new Set()) {
  if (typeof value === 'string') return value.length;
  if (value === null || typeof value !== 'object' || seen.has(value)) return 0;
  seen.add(value);
  let size = 0;
  if (value instanceof Map) {
    for (const [key, item] of value) size += 1 + retained(key, seen) + retained(item, seen);
  } else if (value instanceof Set) {
    for (const item of value) size += 1 + retained(item, seen);
  } else if (Array.isArray(value)) {
    for (const item of value) size += 1 + retained(item, seen);
  } else {
    for (const key of Reflect.ownKeys(value)) size += 1 + retained(value[key], seen);
  }
  return size;
}

test('test_resend_many_requests_with_many_runs_keep_data_that_grows_with_the_log', () => {
  const [small, large] = [1000, 2000].map(n => {
    const result = read(finding(n));
    const requests = requestsOf(result);
    expect(requests).toHaveLength(n / 2);
    for (const { detail, resend } of requests) {
      expect(detail).toBe(`asked 1 to ${n + 10}; answered in ${n / 2} separate runs, too many to list; some numbers were not answered`);
      expect(resend).toMatchObject({ runs: n / 2, allAnswered: false });
    }
    return retained(result);
  });
  expect(large / small).toBeLessThanOrEqual(2.5);
}, 25_000);

test('test_resend_many_requests_with_many_runs_do_array_work_that_grows_with_the_log', () => {
  const counted = ['push', 'map', 'join', 'slice', 'concat', 'filter', 'forEach', Symbol.iterator];
  const [small, large] = [1000, 2000].map(n => {
    const text = finding(n).join('\n');
    const saved = counted.map(key => Object.getOwnPropertyDescriptor(Array.prototype, key));
    let work = 0;
    try {
      for (const [at, key] of counted.entries()) {
        const original = saved[at].value;
        Object.defineProperty(Array.prototype, key, { ...saved[at], value: key === Symbol.iterator
          ? function () {
            const iterator = original.call(this);
            const step = iterator.next;
            Object.defineProperty(iterator, 'next', { value() {
              const result = step.call(this);
              if (!result.done) work += 1;
              return result;
            } });
            return iterator;
          }
          : function (...args) {
            work += key === 'push' ? args.length : this.length + 1;
            return Reflect.apply(original, this, args);
          } });
      }
      analyse(text);
    } finally {
      for (const [at, key] of counted.entries()) Object.defineProperty(Array.prototype, key, saved[at]);
    }
    return work;
  });
  expect(large / small).toBeLessThanOrEqual(2.5);
}, 25_000);
