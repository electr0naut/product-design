// @vitest-environment jsdom
// FXL-87: a pasted text with too many bytes is refused for its bytes, with a text of its own, and nothing
// of it is split, counted or looked at to choose a reader (finding G19).
import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

vi.mock('../src/framing.js', async original => {
  const actual = await original();
  return { ...actual, splitMessages: vi.fn(actual.splitMessages) };
});

const LIMIT = 10_485_760;
const english = bytes => `Pasted text has ${bytes} bytes; the limit is ${LIMIT} bytes. Split it into smaller parts.`;
const spanish = bytes => `El texto pegado tiene ${bytes} bytes; el límite es de ${LIMIT} bytes. Divídalo en partes más pequeñas.`;
const candidate = '8=FIX.4.2|10=000|';
const csvHeader = 'Symbol,Side,ClOrdID,Note';

async function load() {
  vi.resetModules();
  const framing = await import('../src/framing.js');
  framing.splitMessages.mockClear();
  const { analyse } = await import('../src/interpret.js');
  const { checkLimits } = await import('../src/limits.js');
  const { READERS } = await import('../src/readers/index.js');
  const i18n = await import('../src/i18n/index.js');
  const detects = READERS.map(reader => vi.spyOn(reader, 'detect'));
  return { analyse, checkLimits, split: framing.splitMessages, detects, ...i18n };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('test_paste_bytes_catalogue_has_the_two_texts_after_tooLarge', async () => {
  const { default: en } = await import('../src/i18n/en.js');
  const { default: es } = await import('../src/i18n/es.js');
  expect(en['limits.tooManyBytes']).toBe('Pasted text has {bytes} bytes; the limit is {limit} bytes. Split it into smaller parts.');
  expect(es['limits.tooManyBytes']).toBe('El texto pegado tiene {bytes} bytes; el límite es de {limit} bytes. Divídalo en partes más pequeñas.');
  for (const catalog of [en, es]) {
    const keys = Object.keys(catalog);
    expect(keys[keys.indexOf('limits.tooLarge') + 1]).toBe('limits.tooManyBytes');
  }
});

test('test_paste_bytes_one_byte_over_is_refused_for_bytes_without_splitting', async () => {
  const { analyse, checkLimits, split, detects } = await load();
  // 20,000 candidates as well: the bytes come first, and the candidates are not counted.
  const text = candidate.repeat(20_000) + 'x'.repeat(LIMIT + 1 - candidate.length * 20_000);
  const limit = { ok: false, bytes: LIMIT + 1, messages: null, warning: english(LIMIT + 1) };
  expect(checkLimits(text)).toEqual(limit);
  const result = analyse(text);
  expect(result).toMatchObject({ ok: false, limit, messages: [], errors: [], decoded: [], orders: [] });
  expect(result.reader.id).toBe('fix');
  expect(split).not.toHaveBeenCalled();
  for (const detect of detects) expect(detect).not.toHaveBeenCalled();
});

test('test_paste_bytes_at_the_limit_is_split_and_counted_as_before', async () => {
  const { analyse, checkLimits, split } = await load();
  const tooMany = candidate.repeat(10_001);
  const atLimit = tooMany + 'x'.repeat(LIMIT - tooMany.length);
  expect(checkLimits(atLimit)).toEqual({
    ok: false, bytes: LIMIT, messages: 10_001,
    warning: `Log has ${LIMIT} bytes and 10001 message candidates; split the log into smaller chunks.`,
  });
  expect(checkLimits('x'.repeat(LIMIT))).toEqual({ ok: true, bytes: LIMIT, messages: 0, warning: null });
  expect(analyse(candidate).limit).toEqual({ ok: true, bytes: candidate.length, messages: 1, warning: null });
});

test('test_paste_bytes_counts_utf8_bytes_not_characters', async () => {
  const { analyse, checkLimits, split } = await load();
  // 5,242,881 characters of two bytes each: fewer characters than the limit, more bytes.
  const text = 'é'.repeat(LIMIT / 2 + 1);
  expect(text.length).toBeLessThan(LIMIT);
  expect(checkLimits(text)).toEqual({ ok: false, bytes: LIMIT + 2, messages: null, warning: english(LIMIT + 2) });
  expect(analyse(text).limit.warning).toBe(english(LIMIT + 2));
  expect(split).not.toHaveBeenCalled();
  expect(checkLimits('é'.repeat(LIMIT / 2)).ok).toBe(true);
  // A pair of surrogates is four bytes, a lone one three.
  expect(checkLimits('😀'.repeat(LIMIT / 4) + 'x').bytes).toBe(LIMIT + 1);
  expect(checkLimits('\ud83d'.repeat(LIMIT / 4) + 'x'.repeat(LIMIT / 4 + 1)).bytes).toBe(LIMIT + 1);
});

test('test_paste_bytes_delimited_text_longer_than_the_limit_is_refused_the_same_way', async () => {
  const { analyse, split, detects } = await load();
  const text = `${csvHeader}\n` + 'ACME,Buy,A1,x\n'.repeat(Math.ceil(LIMIT / 14));
  const result = analyse(text);
  expect(result.limit).toEqual({ ok: false, bytes: text.length, messages: null, warning: english(text.length) });
  expect(result.decoded).toEqual([]);
  expect(split).not.toHaveBeenCalled();
  for (const detect of detects) expect(detect).not.toHaveBeenCalled();
});

test('test_paste_bytes_delimited_text_within_the_limit_in_characters_keeps_its_own_refusal', async () => {
  const { analyse } = await load();
  // Not longer than the limit in characters, so its reader is found as before and counts its rows.
  const start = `${csvHeader}\nACME,Buy,A1,`;
  const text = start + 'é'.repeat((LIMIT - start.length) / 2 + 1);
  const bytes = Buffer.byteLength(text);
  expect(text.length).toBeLessThanOrEqual(LIMIT);
  expect(bytes).toBeGreaterThan(LIMIT);
  const result = analyse(text);
  expect(result.reader.id).toBe('delimited');
  expect(result.limit).toEqual({
    ok: false, bytes, messages: 1, warning: `Text has ${bytes} bytes and 1 rows; split it into smaller parts.`,
  });
});

test('test_paste_bytes_delimited_text_of_exactly_the_limit_in_characters_is_still_looked_at', async () => {
  const { analyse, detects } = await load();
  const row = 'ACME,Buy,A1,x\n';
  const start = `${csvHeader}\n`;
  const text = start + row.repeat(Math.floor((LIMIT - start.length) / row.length));
  const exact = text + 'x'.repeat(LIMIT - text.length);
  expect(exact.length).toBe(LIMIT);
  expect(analyse(exact).reader.id).toBe('delimited');
  for (const detect of detects) expect(detect).toHaveBeenCalledTimes(1);
});

test('test_paste_bytes_a_named_reader_is_used_as_named', async () => {
  const { analyse } = await load();
  const text = `${csvHeader}\n` + 'x'.repeat(LIMIT);
  const result = analyse(text, {}, 'delimited');
  expect(result.reader.id).toBe('delimited');
  expect(result.limit.warning).toBe(`Text has ${text.length} bytes and 1 rows; split it into smaller parts.`);
});

test('test_paste_bytes_spanish_text', async () => {
  const { checkLimits, setLanguage } = await load();
  setLanguage('es');
  try {
    expect(checkLimits('x'.repeat(LIMIT + 1)).warning).toBe(spanish(LIMIT + 1));
  } finally {
    setLanguage('en');
  }
});

async function page(hash = '') {
  vi.resetModules();
  const { window } = new JSDOM(readFileSync('index.html', 'utf8'));
  document.body.replaceChildren(...window.document.body.childNodes);
  window.close();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  history.replaceState(null, '', `/${hash}`);
  await import('../src/main.js');
}
function paste(text) {
  document.querySelector('#paste').value = text;
  document.querySelector('#decode-button').click();
}

test('test_paste_bytes_page_shows_the_text_alone_and_no_cards', async () => {
  await page();
  const framing = await import('../src/framing.js');
  framing.splitMessages.mockClear();
  paste(candidate.repeat(3) + 'x'.repeat(LIMIT));
  const bytes = LIMIT + candidate.length * 3;
  expect([...document.querySelectorAll('#decode .warning')].map(node => node.textContent)).toEqual([english(bytes)]);
  expect(document.querySelector('#decode').textContent).not.toMatch(/message candidates/);
  expect(document.querySelector('#decode .card')).toBeNull();
  expect(document.querySelector('#search').disabled).toBe(true);
  expect(framing.splitMessages).not.toHaveBeenCalled();
  // A log that fits, pasted afterwards, is decoded as usual.
  paste('8=FIX.4.2|9=5|35=0|10=161|');
  expect(document.querySelector('#decode .warning')).toBeNull();
});

test('test_paste_bytes_page_in_spanish_and_after_a_change_of_language', async () => {
  await page('#lang=es');
  paste('x'.repeat(LIMIT + 1));
  expect(document.querySelector('#decode .warning')?.textContent).toBe(spanish(LIMIT + 1));
  history.replaceState(null, '', '/#lang=en');
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  expect(document.querySelector('#decode .warning')?.textContent).toBe(english(LIMIT + 1));
  history.replaceState(null, '', '/');
});
