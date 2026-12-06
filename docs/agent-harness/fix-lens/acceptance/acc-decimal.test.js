import { describe, expect, test } from 'vitest';
import { ZERO, add, agrees, compare, multiply, parse, quotient, shown, subtract, text } from '../src/decimal.js';

const p = parse;

describe('exact decimals (section 43)', () => {
  test('parse takes what isDecimal takes and nothing else', () => {
    for (const value of ['0', '100', '100.50', '-3.25', '.5', '5.', '-.5', '000.100']) expect(p(value)).not.toBeNull();
    for (const value of ['', ' 1', '1 ', '+1', '1e3', '0x10', '1,000', '1.2.3', '-', '.', 'abc', null, undefined, 5]) {
      expect(p(value)).toBeNull();
    }
  });

  test('text is exact, without trailing zeros, exponent or minus zero', () => {
    expect(text(p('100.50'))).toBe('100.5');
    expect(text(p('100.00'))).toBe('100');
    expect(text(p('.5'))).toBe('0.5');
    expect(text(p('5.'))).toBe('5');
    expect(text(p('-0.0'))).toBe('0');
    expect(text(p('000.100'))).toBe('0.1');
    expect(text(p('123456789012345678901234567890.000000000000000000001'))).toBe('123456789012345678901234567890.000000000000000000001');
    expect(text(ZERO)).toBe('0');
  });

  test('sums, differences and products are exact', () => {
    expect(text(add(p('0.1'), p('0.2')))).toBe('0.3');
    expect(text(add(p('9007199254740993'), p('2')))).toBe('9007199254740995');
    expect(text(subtract(p('1'), p('1.25')))).toBe('-0.25');
    expect(text(subtract(p('0.3'), p('0.1')))).toBe('0.2');
    expect(text(multiply(p('1.5'), p('-2.5')))).toBe('-3.75');
    expect(text(multiply(p('71.25'), p('1500')))).toBe('106875');
    expect(text(multiply(p('0.1'), p('0.1')))).toBe('0.01');
  });

  test('compare is by value', () => {
    expect(compare(p('1.50'), p('1.5'))).toBe(0);
    expect(compare(p('-1'), p('0.5'))).toBe(-1);
    expect(compare(p('10'), p('9.999'))).toBe(1);
    expect(compare(p('-0'), ZERO)).toBe(0);
  });

  test('shown keeps up to 8 decimals and rounds a half away from zero beyond', () => {
    expect(shown(p('1.12345678'))).toEqual({ text: '1.12345678', rounded: false });
    expect(shown(p('1.1234567800'))).toEqual({ text: '1.12345678', rounded: false });
    expect(shown(p('1.123456785'))).toEqual({ text: '1.12345679', rounded: true });
    expect(shown(p('-1.123456785'))).toEqual({ text: '-1.12345679', rounded: true });
    expect(shown(p('1.123456784'))).toEqual({ text: '1.12345678', rounded: true });
    expect(shown(p('1.999999995'))).toEqual({ text: '2', rounded: true });
    expect(shown(p('-0.000000001'))).toEqual({ text: '0', rounded: true });
    expect(shown(p('1500'))).toEqual({ text: '1500', rounded: false });
  });

  test('quotient is to 8 decimals, a half away from zero, and says when it rounded', () => {
    expect(quotient(p('34.17865'), p('11'))).toEqual({ text: '3.10715', rounded: false });
    expect(quotient(p('1'), p('3'))).toEqual({ text: '0.33333333', rounded: true });
    expect(quotient(p('2'), p('3'))).toEqual({ text: '0.66666667', rounded: true });
    expect(quotient(p('-2'), p('3'))).toEqual({ text: '-0.66666667', rounded: true });
    expect(quotient(p('10'), p('-4'))).toEqual({ text: '-2.5', rounded: false });
    expect(quotient(p('0.000000005'), p('1'))).toEqual({ text: '0.00000001', rounded: true });
    expect(quotient(p('0'), p('7'))).toEqual({ text: '0', rounded: false });
    expect(quotient(p('1'), p('0'))).toBeNull();
    expect(quotient(p('1'), p('0.00'))).toBeNull();
  });

  test('agrees allows less than one unit of the last place the report wrote', () => {
    // the fills give 100.126
    expect(agrees(p('100.13'), p('100126'), p('1000'))).toBe(true);
    expect(agrees(p('100.12'), p('100126'), p('1000'))).toBe(true);
    expect(agrees(p('100.11'), p('100126'), p('1000'))).toBe(false);
    expect(agrees(p('100.14'), p('100126'), p('1000'))).toBe(false);
    expect(agrees(p('100.126'), p('100126'), p('1000'))).toBe(true);
    expect(agrees(p('100.1260'), p('100126'), p('1000'))).toBe(true);
    expect(agrees(p('100.1261'), p('100126'), p('1000'))).toBe(false);
    expect(agrees(p('100'), p('1009'), p('10'))).toBe(true);
    expect(agrees(p('101'), p('1000'), p('10'))).toBe(false);
    expect(agrees(p('-2.5'), p('10'), p('-4'))).toBe(true);
    expect(agrees(p('1'), p('1'), p('0'))).toBe(false);
  });
});
