// FXL-92: the cells of a delimited text are limited to 1,000,000: those of the header
// and of every row, counted as the reader cuts them and before any record is built.
import { afterEach, expect, test } from 'vitest';
import { analyse } from '../src/interpret.js';
import { delimitedReader, MAX_CELLS } from '../src/readers/delimited.js';
import { readerFor } from '../src/readers/index.js';
import { setLanguage } from '../src/i18n/index.js';

afterEach(() => setLanguage('en'));

const head = columns => 'Symbol,Side,ClOrdID' + ',x'.repeat(columns - 3);
const row = (columns, i) => `ACME,Buy,A${i}` + ','.repeat(columns - 3);
const table = (rows, columns, extra = '') =>
  [head(columns), ...Array.from({ length: rows }, (_, i) => row(columns, i))].join('\n') + extra;
const refusal = text => ({ ok: false, bytes: text.length, messages: null,
  warning: 'Text has more than 1,000,000 cells; split it into smaller parts.' });

test('test_cell_limit_is_one_million', () => {
  expect(MAX_CELLS).toBe(1_000_000);
});

test('test_delimited_text_of_exactly_one_million_cells_is_read', () => {
  const text = table(999, 1000);
  const result = analyse(text);
  expect(result.reader.id).toBe('delimited');
  expect(result.limit).toEqual({ ok: true, bytes: text.length, messages: 999, warning: null });
  expect(result.decoded).toHaveLength(999);
  expect(result.errors).toEqual([]);
  expect(result.decoded[998].fields).toHaveLength(1000);
}, 60_000);

test('test_delimited_text_of_one_million_and_one_cells_is_refused_before_records_are_built', () => {
  // The last row has one cell too many: it would be a malformed row, but its cell is counted first.
  const text = table(999, 1000, ',');
  const result = analyse(text);
  expect(result.reader.id).toBe('delimited');
  expect(result).toMatchObject({ ok: false, limit: refusal(text), decoded: [], errors: [], orders: [] });
  setLanguage('es');
  expect(analyse(text).limit.warning).toBe('El texto tiene más de 1,000,000 celdas; divídalo en partes más pequeñas.');
}, 60_000);

test('test_header_cells_count_towards_the_cell_limit', () => {
  // 1,000,000 cells in the header alone are read (no rows); one row more is refused.
  const header = 'Symbol,Side,ClOrdID' + ','.repeat(999_997);
  expect(analyse(header).limit).toEqual({ ok: true, bytes: header.length, messages: 0, warning: null });
  const text = `${header}\nACME`;
  expect(analyse(text).limit).toEqual(refusal(text));
}, 60_000);

test('test_header_over_the_cell_limit_is_still_recognised_and_refused', () => {
  const text = 'Symbol,Side,ClOrdID' + ','.repeat(1_000_000);
  expect(readerFor(text).id).toBe('delimited');
  expect(analyse(text).limit).toEqual(refusal(text));
}, 60_000);

test('test_reader_is_chosen_by_the_header_cells_within_the_limit', () => {
  // The three names are cells 999,998 to 1,000,000: seen. One cell later the last is past the limit: not seen.
  expect(readerFor(','.repeat(999_997) + 'Symbol,Side,ClOrdID').id).toBe('delimited');
  expect(readerFor(','.repeat(999_998) + 'Symbol,Side,ClOrdID').id).toBe('fix');
}, 60_000);

// 10,000 lines but 9,999 rows of 100 cells: separators inside quoted cells and a quoted cell over two lines add none.
const columns = 100;
const quotedRow = i => `ACME,Buy,"A,${i}","a;b,c\nd,e"` + ','.repeat(columns - 4);
const quotedTable = (last = '') => [head(columns), ...Array.from({ length: 9_999 }, (_, i) => quotedRow(i))].join('\n') + last;

test('test_quoted_cells_are_counted_as_the_reader_cuts_them_at_the_limit', () => {
  const text = quotedTable();
  const result = analyse(text);
  expect(result.limit).toEqual({ ok: true, bytes: text.length, messages: 9_999, warning: null });
  expect(result.errors).toEqual([]);
  expect(result.decoded[0].fields.map(field => field.value).slice(0, 4)).toEqual(['ACME', 'Buy', 'A,0', 'a;b,c\nd,e']);
}, 60_000);

test('test_quoted_cells_one_cell_over_the_limit_are_refused', () => {
  const text = quotedTable(',"x,y"');
  expect(analyse(text).limit).toEqual(refusal(text));
}, 60_000);

test('test_too_many_rows_is_still_refused_for_its_rows', () => {
  const text = table(10_001, 3);
  expect(analyse(text).limit).toEqual({ ok: false, bytes: text.length, messages: 10_001,
    warning: `Text has ${text.length} bytes and 10001 rows; split it into smaller parts.` });
});

test('test_cells_after_the_row_limit_do_not_change_the_row_refusal', () => {
  // The first 10,000 rows hold 30,003 cells; row 10,001 alone has more than a million.
  const text = table(10_000, 3) + '\n' + ','.repeat(1_000_000) + '\nACME,Buy,Z';
  expect(analyse(text, {}, 'delimited').limit).toEqual({ ok: false, bytes: text.length, messages: 10_002,
    warning: `Text has ${text.length} bytes and 10002 rows; split it into smaller parts.` });
}, 60_000);

test('test_ordinary_rows_and_their_errors_are_unchanged', () => {
  const result = analyse('Symbol,Side,ClOrdID\nACME,Buy,A1\nACME,Buy\n"ACME",Sell,"A,2"');
  expect(result.limit).toMatchObject({ ok: true, messages: 3 });
  expect(result.decoded.map(record => record.fields.map(field => field.value))).toEqual([['ACME', 'Buy', 'A1'], ['ACME', 'Sell', 'A,2']]);
  expect(result.errors.map(error => error.text)).toEqual(['Row 2: 2 values where the header has 3']);
});
