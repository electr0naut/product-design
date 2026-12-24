// @vitest-environment jsdom
// FXL-88: on Close file and Cancel the page asks its worker to close, and ends it only if it has not
// answered `closed` within 1,000 ms. A file never waits: opened while the worker is busy or has not
// answered, it ends that worker at once and goes to a new one.
import { afterEach, expect, test, vi } from 'vitest';
import { File } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { createFileWork } from '../src/filework.js';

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
const get = selector => document.querySelector(selector);
const heartbeat = marker => buildMessage([[8, 'FIX.4.4'], [35, '0'], [34, 1], [58, marker]]);
const logFile = (marker, name) => new File([`${heartbeat(marker)}\n`], name);
const made = [];
let hung = [];
let broken = false;

// `real`: the stand-in runs the real file work; otherwise it is answered by hand.
async function page({ real = false, hash = '' } = {}) {
  made.length = 0;
  broken = false;
  vi.resetModules();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  document.documentElement.innerHTML = html.split('<html lang="en">')[1].split('</html>')[0];
  history.replaceState(null, '', `/${hash}`);
  for (const target of [window, document]) {
    const add = target.addEventListener.bind(target);
    vi.spyOn(target, 'addEventListener').mockImplementation((type, listener, options) => {
      hung.push(() => target.removeEventListener(type, listener, options));
      add(type, listener, options);
    });
  }
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('Worker', class extends EventTarget {
    constructor(url, options) {
      super();
      if (broken) throw new Error('no worker');
      Object.assign(this, { url: String(url), options, posts: [], jobs: [], terminate: vi.fn(), deaf: false });
      if (real) this.work = createFileWork(data => this.emit(data));
      made.push(this);
    }
    postMessage(data) {
      if (this.deaf) throw new Error('cannot post');
      this.posts.push(data);
      if (this.work) this.jobs.push(this.work.handle(data));
    }
    emit(data) { this.dispatchEvent(new MessageEvent('message', { data })); }
    fail() { this.dispatchEvent(new Event('error')); }
    async flush() { while (this.jobs.length) await this.jobs.shift(); }
  });
  await import('../src/main.js');
  return made[0];
}
afterEach(() => {
  for (const off of hung) off();
  hung = [];
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
function choose(...files) {
  const chooser = get('#file-input');
  Object.defineProperty(chooser, 'files', { configurable: true, value: files });
  chooser.dispatchEvent(new Event('change', { bubbles: true }));
  delete chooser.files;
}
function language(code) {
  history.replaceState(null, '', `/#lang=${code}`);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}
const cancel = () => get('#cancel-button').click();
const closed = { type: 'closed' };
const close = { type: 'close' };
const ready = name => ({ type: 'ready', file: name, bytes: 2, messages: 1 });
const progressOf = { type: 'progress', step: 'Reading', bytesRead: 1, bytesTotal: 2, messages: 1 };
const cards = () => [...document.querySelectorAll('#decode .card')].map(card => card.textContent);
const said = () => [get('#progress-text').textContent, get('#progress').hidden, get('#file-label').textContent,
  get('#file-line').hidden, get('#close-button').hidden, get('#file-note').hidden, get('#file-note').textContent];
const ended = worker => worker.terminate.mock.calls.length;

test('test_closepage_cancel_sends_close_and_ends_no_worker', async () => {
  const worker = await page();
  const file = logFile('A', 'a.log');
  choose(file);
  cancel();
  expect(worker.posts).toEqual([{ type: 'open', files: [file] }, close]);
  expect(ended(worker)).toBe(0);
  expect(made).toHaveLength(1);
});

test('test_closepage_cancel_empties_the_page_at_once', async () => {
  await page();
  choose(logFile('A', 'a.log'));
  cancel();
  expect(get('#file-line').hidden).toBe(true);
  expect(get('#progress').hidden).toBe(true);
  expect(get('#paste').disabled).toBe(false);
});

test('test_closepage_cancel_starts_one_timer', async () => {
  await page();
  choose(logFile('A', 'a.log'));
  expect(vi.getTimerCount()).toBe(0);
  cancel();
  expect(vi.getTimerCount()).toBe(1);
});

test('test_closepage_close_file_sends_close_and_ends_no_worker', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  worker.emit(ready('a.log'));
  expect(get('#close-button').hidden).toBe(false);
  get('#close-button').click();
  expect(worker.posts.at(-1)).toEqual(close);
  expect(ended(worker)).toBe(0);
  expect(made).toHaveLength(1);
  expect(get('#file-line').hidden).toBe(true);
});

test('test_closepage_second_file_during_a_read_ends_the_worker_at_once_and_goes_to_a_new_one', async () => {
  const worker = await page();
  const [first, second] = [logFile('A', 'a.log'), logFile('B', 'b.log')];
  choose(first);
  choose(second);
  expect(worker.posts).toEqual([{ type: 'open', files: [first] }]);
  expect(ended(worker)).toBe(1);
  expect(made).toHaveLength(2);
  expect(made[1].posts).toEqual([{ type: 'open', files: [second] }]);
  expect(vi.getTimerCount()).toBe(0);
});

test('test_closepage_language_change_during_a_read_ends_the_worker_at_once_and_opens_again_on_a_new_one', async () => {
  const worker = await page();
  const file = logFile('A', 'a.log');
  choose(file);
  language('es');
  expect(worker.posts).toEqual([{ type: 'open', files: [file] }]);
  expect(ended(worker)).toBe(1);
  expect(made).toHaveLength(2);
  expect(made[1].posts).toEqual([{ type: 'open', files: [file], language: 'es' }]);
  expect(vi.getTimerCount()).toBe(0);
});

test('test_closepage_second_file_while_a_file_is_shown_goes_to_the_same_worker_with_no_close', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  worker.emit(ready('a.log'));
  const second = logFile('B', 'b.log');
  choose(second);
  expect(worker.posts.at(-1)).toEqual({ type: 'open', files: [second] });
  expect(worker.posts.filter(post => post.type === 'close')).toEqual([]);
  expect(made).toHaveLength(1);
  expect(ended(worker)).toBe(0);
  expect(vi.getTimerCount()).toBe(0);
});

test('test_closepage_language_change_while_a_file_is_shown_goes_to_the_same_worker_with_no_close', async () => {
  const worker = await page();
  const file = logFile('A', 'a.log');
  choose(file);
  worker.emit(ready('a.log'));
  language('es');
  expect(worker.posts.at(-1)).toEqual({ type: 'open', files: [file], language: 'es' });
  expect(worker.posts.filter(post => post.type === 'close')).toEqual([]);
  expect(made).toHaveLength(1);
  expect(ended(worker)).toBe(0);
});

test('test_closepage_closed_in_time_keeps_the_worker_and_leaves_no_timer', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  cancel();
  vi.advanceTimersByTime(999);
  worker.emit(closed);
  expect(vi.getTimerCount()).toBe(0);
  vi.advanceTimersByTime(60_000);
  expect(ended(worker)).toBe(0);
  expect(made).toHaveLength(1);
});

test('test_closepage_no_answer_ends_the_worker_at_1000_ms_and_not_before', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  cancel();
  vi.advanceTimersByTime(999);
  expect(ended(worker)).toBe(0);
  expect(made).toHaveLength(1);
  vi.advanceTimersByTime(1);
  expect(ended(worker)).toBe(1);
});

test('test_closepage_no_answer_starts_one_new_idle_worker_and_leaves_no_timer', async () => {
  await page();
  choose(logFile('A', 'a.log'));
  cancel();
  vi.advanceTimersByTime(1000);
  expect(made).toHaveLength(2);
  expect(made[1].posts).toEqual([]);
  expect(made[1].url).toMatch(/\/src\/worker\.js(\?|$)/);
  expect(made[1].options).toEqual({ type: 'module' });
  expect(vi.getTimerCount()).toBe(0);
  vi.advanceTimersByTime(60_000);
  expect(made).toHaveLength(2);
  expect(get('#file-note').hidden).toBe(true);
});

test('test_closepage_file_opened_after_the_worker_was_ended_goes_to_the_new_worker_and_starts_none', async () => {
  await page();
  choose(logFile('A', 'a.log'));
  cancel();
  vi.advanceTimersByTime(1000);
  const next = logFile('B', 'b.log');
  choose(next);
  expect(made).toHaveLength(2);
  expect(made[1].posts).toEqual([{ type: 'open', files: [next] }]);
  expect(ended(made[1])).toBe(0);
});

test('test_closepage_messages_before_closed_are_not_drawn', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  cancel();
  const quiet = said();
  const posts = worker.posts.length;
  for (const message of [progressOf, ready('a.log'), { type: 'failed', text: 'late failure' },
    { type: 'refused', reason: 'late refusal' }, { type: 'presented', id: 1, presented: {} }]) worker.emit(message);
  expect(said()).toEqual(quiet);
  expect(worker.posts).toHaveLength(posts);
  expect(vi.getTimerCount()).toBe(1);
});

test('test_closepage_file_opened_after_closed_goes_to_the_same_worker', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  cancel();
  worker.emit(closed);
  const next = logFile('B', 'b.log');
  choose(next);
  expect(worker.posts.slice(-2)).toEqual([close, { type: 'open', files: [next] }]);
  expect(made).toHaveLength(1);
  expect(ended(worker)).toBe(0);
});

test('test_closepage_messages_after_closed_are_drawn_again', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  cancel();
  worker.emit(ready('a.log'));
  worker.emit(closed);
  choose(logFile('B', 'b.log'));
  worker.emit(progressOf);
  expect(get('#progress-text').textContent).toBe('Reading: 1 byte of 2 bytes, 1 message');
  worker.emit(ready('b.log'));
  expect(get('#close-button').hidden).toBe(false);
  expect(get('#file-label').textContent).toContain('b.log');
  expect(worker.posts.at(-1)).toMatchObject({ type: 'view' });
});

test('test_closepage_file_opened_while_close_is_unanswered_ends_the_worker_at_once', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  cancel();
  vi.advanceTimersByTime(400);
  choose(logFile('B', 'b.log'));
  expect(ended(worker)).toBe(1);
  expect(worker.posts.at(-1)).toEqual(close);
});

test('test_closepage_file_opened_while_close_is_unanswered_goes_to_a_new_worker_at_once', async () => {
  await page();
  choose(logFile('A', 'a.log'));
  cancel();
  vi.advanceTimersByTime(400);
  const next = logFile('B', 'b.log');
  choose(next);
  expect(made).toHaveLength(2);
  expect(made[1].posts).toEqual([{ type: 'open', files: [next] }]);
  expect(made[1].posts[0].files[0]).toBe(next);
  expect(get('#progress').hidden).toBe(false);
});

test('test_closepage_file_opened_right_after_cancel_does_not_wait_either', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  cancel();
  const next = logFile('B', 'b.log');
  choose(next);
  expect(ended(worker)).toBe(1);
  expect(made[1].posts).toEqual([{ type: 'open', files: [next] }]);
});

test('test_closepage_file_opened_while_close_is_unanswered_leaves_no_timer', async () => {
  await page();
  choose(logFile('A', 'a.log'));
  cancel();
  vi.advanceTimersByTime(400);
  choose(logFile('B', 'b.log'));
  expect(vi.getTimerCount()).toBe(0);
  vi.advanceTimersByTime(60_000);
  expect(made).toHaveLength(2);
  expect(ended(made[1])).toBe(0);
  expect(get('#progress').hidden).toBe(false);
});

test('test_closepage_after_the_move_the_new_worker_is_heard_and_the_ended_one_is_not', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  cancel();
  choose(logFile('B', 'b.log'));
  const quiet = said();
  worker.emit(closed);
  worker.emit(ready('a.log'));
  worker.fail();
  expect(said()).toEqual(quiet);
  expect(made).toHaveLength(2);
  made[1].emit(progressOf);
  expect(get('#progress-text').textContent).toBe('Reading: 1 byte of 2 bytes, 1 message');
  made[1].emit(ready('b.log'));
  expect(get('#file-label').textContent).toContain('b.log');
  expect(made[1].posts.at(-1)).toMatchObject({ type: 'view' });
});

test('test_closepage_the_file_that_did_not_wait_is_opened_in_the_language_set', async () => {
  await page({ hash: '#lang=es' });
  const file = logFile('A', 'a.log');
  choose(file);
  cancel();
  choose(file);
  expect(made[1].posts).toEqual([{ type: 'open', files: [file], language: 'es' }]);
});

test('test_closepage_a_second_cancel_has_its_own_second_on_the_new_worker', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  cancel();                       // close to the first worker at 0 ms
  vi.advanceTimersByTime(600);
  choose(logFile('B', 'b.log'));  // ends the first worker
  cancel();                       // close to the second worker at 600 ms
  expect(made[1].posts.at(-1)).toEqual(close);
  expect(vi.getTimerCount()).toBe(1);
  vi.advanceTimersByTime(999);    // 1,599 ms
  expect(ended(made[1])).toBe(0);
  vi.advanceTimersByTime(1);      // 1,600 ms
  expect(ended(made[1])).toBe(1);
  expect(ended(worker)).toBe(1);
  expect(made).toHaveLength(3);
  expect(vi.getTimerCount()).toBe(0);
});

test('test_closepage_a_closed_nobody_waits_for_changes_nothing', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  worker.emit(closed);
  expect(get('#progress').hidden).toBe(false);
  worker.emit(ready('a.log'));
  expect(get('#close-button').hidden).toBe(false);
});

test('test_closepage_worker_error_while_closing_replaces_it_quietly', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  cancel();
  worker.fail();
  expect(ended(worker)).toBe(1);
  expect(made).toHaveLength(2);
  expect(made[1].posts).toEqual([]);
  expect(get('#file-note').hidden).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});

test('test_closepage_worker_error_with_no_close_pending_is_shown_as_before', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  worker.fail();
  expect(ended(worker)).toBe(1);
  expect(made).toHaveLength(1);
  expect(get('#file-note').textContent).toBe('FIX Lens could not read the log because of an unexpected error.');
});

test('test_closepage_a_close_that_cannot_be_posted_replaces_the_worker_at_once', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  worker.deaf = true;
  cancel();
  expect(ended(worker)).toBe(1);
  expect(made).toHaveLength(2);
  expect(made[1].posts).toEqual([]);
  expect(vi.getTimerCount()).toBe(0);
});

test('test_closepage_no_new_worker_when_the_second_is_over_leaves_the_page_empty_and_quiet', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  cancel();
  broken = true;
  vi.advanceTimersByTime(1000);
  expect(ended(worker)).toBe(1);
  expect(made).toHaveLength(1);
  expect(get('#file-note').hidden).toBe(true);
  broken = false;
  const next = logFile('B', 'b.log');
  choose(next);
  expect(made).toHaveLength(2);
  expect(made[1].posts).toEqual([{ type: 'open', files: [next] }]);
});

test('test_closepage_no_new_worker_for_a_file_that_does_not_wait_shows_the_unexpected_error', async () => {
  const worker = await page();
  choose(logFile('A', 'a.log'));
  cancel();
  broken = true;
  choose(logFile('B', 'b.log'));
  expect(ended(worker)).toBe(1);
  expect(made).toHaveLength(1);
  expect(get('#file-note').textContent).toBe('FIX Lens could not read the log because of an unexpected error.');
  expect(get('#file-line').hidden).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});

test('test_closepage_real_file_work_answers_every_close_and_the_next_file_stays_on_the_worker', async () => {
  const worker = await page({ real: true });
  choose(logFile('ONE', 'one.log'));
  await worker.flush();
  expect(cards().join()).toContain('ONE');
  get('#close-button').click();
  expect(vi.getTimerCount()).toBe(0);
  choose(logFile('TWO', 'two.log'));
  await worker.flush();
  expect(cards().join()).toContain('TWO');
  choose(logFile('THREE', 'three.log'));
  cancel();
  await worker.flush();
  expect(cards()).toEqual([]);
  choose(logFile('FOUR', 'four.log'));
  await worker.flush();
  expect(get('#file-label').textContent).toContain('four.log');
  expect(cards().join()).toContain('FOUR');
  expect(worker.posts.filter(post => post.type === 'close')).toHaveLength(2);
  expect(vi.getTimerCount()).toBe(0);
  vi.advanceTimersByTime(60_000);
  expect(made).toHaveLength(1);
  expect(ended(worker)).toBe(0);
});

test('test_closepage_source_keeps_one_worker_literal_and_the_worker_file', () => {
  const source = readFileSync('src/main.js', 'utf8');
  expect(source.match(/new Worker\(/g)).toHaveLength(1);
  expect(source).toContain("new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })");
  expect(source).not.toMatch(/Blob|createObjectURL/);
  expect(readFileSync('src/worker.js', 'utf8')).toBe(
    "import { createFileWork } from './filework.js';\n\n"
    + "const work = createFileWork(message => self.postMessage(message));\n"
    + "self.onmessage = event => work.handle(event.data);\n");
});
