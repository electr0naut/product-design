// @vitest-environment jsdom
// FXL-83: many reports of one execution, and many resend requests (design section 82; AC-180 to AC-182).
// `analyse`, `present`, and the page of `index.html` run by `src/main.js`. Nothing here measures time: what grows
// too fast is counted, as what can be reached from the result (`held`) and as steps of array work (`steps`).
// Runs from the repo root.
import { test, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { analyse } from "../src/interpret.js";
import { present } from "../src/present.js";
import { setLanguage } from "../src/i18n/index.js";

vi.setConfig({ testTimeout: 120_000 });

const S = "\x01";
const utf8 = (text) => new TextEncoder().encode(text);
function fixmsg(fields) {
  const body = fields.map(([tag, v]) => `${tag}=${v}${S}`).join("");
  const head = `8=FIX.4.4${S}9=${utf8(body).length}${S}`;
  let sum = 0;
  for (const b of utf8(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
afterEach(() => setLanguage("en"));

// ---------- many reports of one execution ----------

// `count` reports of execution E1 to CLI, each with a number of its own, after one order: the reports are
// messages #2 to #(count + 1)
function reports(count, execId = () => "E1") {
  const rows = [fixmsg([[35, "D"], [49, "CLI"], [56, "BRK"], [34, 1], [52, "20261207-10:00:00"], [11, "C1"], [55, "AAA"], [54, 1], [38, 100000], [40, 1]])];
  for (let i = 1; i <= count; i++) {
    rows.push(fixmsg([[35, "8"], [49, "BRK"], [56, "CLI"], [34, i], [52, "20261207-10:00:01"], [37, "O1"], [11, "C1"], [17, execId(i)],
      [150, "F"], [39, "1"], [55, "AAA"], [54, 1], [32, 1], [31, 10], [14, 1], [151, 99999], [6, 10], [38, 100000]]));
  }
  return rows.join("\n");
}
const names = (numbers) => {
  const items = numbers.map((n) => `#${n} (to CLI)`);
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
};
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const cardsOf = (log, view = {}) => present(analyse(log), view, log).cards;

// regression guard: passes before FXL-83 too
test("up to 20 other messages: each is named, as before", () => {
  const cards = cardsOf(reports(21));
  expect(cards[1].also).toBe(`The same execution is in messages ${names(range(3, 22))}.`);
  expect(cards[21].also).toBe(`The same execution is in messages ${names(range(2, 21))}.`);
  expect(cards[5].also).toBe(`The same execution is in messages ${names([2, 3, 4, 5, ...range(7, 22)])}.`);
});

test("more than 20 other messages: the count, and the first 20 of the others", () => {
  const cards = cardsOf(reports(22));
  expect(cards[1].also).toBe(`The same execution is in 21 other messages. The first 20 are ${names(range(3, 22))}.`);
  // a report among the first ones is not counted among its own others
  expect(cards[5].also).toBe(`The same execution is in 21 other messages. The first 20 are ${names([2, 3, 4, 5, ...range(7, 22)])}.`);
  expect(cards[22].also).toBe(`The same execution is in 21 other messages. The first 20 are ${names(range(2, 21))}.`);
  const many = cardsOf(reports(3000));
  expect(many[1].also).toBe(`The same execution is in 2,999 other messages. The first 20 are ${names(range(3, 22))}.`);
  expect(many[10].also).toBe(`The same execution is in 2,999 other messages. The first 20 are ${names([...range(2, 10), ...range(12, 22)])}.`);
  expect(many[40].also).toBe(`The same execution is in 2,999 other messages. The first 20 are ${names(range(2, 21))}.`);
});

test("the sentence in Spanish", () => {
  setLanguage("es");
  const es = (numbers) => {
    const items = numbers.map((n) => `#${n} (a CLI)`);
    return `${items.slice(0, -1).join(", ")} y ${items.at(-1)}`;
  };
  expect(cardsOf(reports(3000))[1].also).toBe(`La misma ejecución está en otros 2,999 mensajes. Los primeros 20 son ${es(range(3, 22))}.`);
});

test("other executions of the same log keep their own sentences", () => {
  // E1 in 30 reports, E2 in two, E3 in one
  const cards = cardsOf(reports(33, (i) => (i <= 30 ? "E1" : i <= 32 ? "E2" : "E3")));
  expect(cards[1].also).toBe(`The same execution is in 29 other messages. The first 20 are ${names(range(3, 22))}.`);
  expect(cards[31].also).toBe("The same execution is in message #33 (to CLI).");
  expect(cards[32].also).toBe("The same execution is in message #32 (to CLI).");
  expect(cards[33].also).toBeNull();
});

// Everything that can be reached from a value: the entries of every array, map and set, the properties of
// every other object, each object counted once, and the characters of every string.
function held(root) {
  const seen = new Set();
  const stack = [root];
  let total = 0;
  while (stack.length) {
    const value = stack.pop();
    if (typeof value === "string") { total += value.length; continue; }
    if (value === null || typeof value !== "object" || seen.has(value)) continue;
    seen.add(value);
    if (ArrayBuffer.isView(value)) total += value.length ?? value.byteLength;
    else if (Array.isArray(value)) { total += value.length; for (const item of value) stack.push(item); }
    else if (value instanceof Map) { total += value.size; for (const [key, item] of value) stack.push(key, item); }
    else if (value instanceof Set) { total += value.size; for (const item of value) stack.push(item); }
    else for (const key of Reflect.ownKeys(value)) { total += 1; stack.push(value[key]); }
  }
  return total;
}

// How the reports keep each other is the build's choice (one list for all of them, or the first ones and a
// count); what is measured is that twice the reports are about twice the result. Before FXL-83 each report
// kept a list of all the others, and twice the reports were 3.6 times the result.
test("what analyse returns for 8,000 reports of one execution is about twice what it returns for 4,000", () => {
  const half = analyse(reports(4000));
  const whole = analyse(reports(8000));
  expect(half.errors).toEqual([]);
  expect(whole.errors).toEqual([]);
  expect(held(whole)).toBeLessThanOrEqual(2.5 * held(half));
});

test("every card of a page of 8,000 reports has the short sentence", () => {
  const log = reports(8000);
  const shown = present(analyse(log), {}, log);
  expect(shown.cards.length).toBeGreaterThan(50);
  for (const card of shown.cards.slice(1)) {
    expect(card.also).toMatch(/^The same execution is in 7,999 other messages\. The first 20 are #/);
    expect(card.also.length).toBeLessThan(500);
  }
});

// ---- the page ----
const HTML = readFileSync("index.html", "utf8");
const q = (sel) => document.querySelector(sel);
const all = (sel) => [...document.querySelectorAll(sel)];
let hung = [];
for (const target of [document, document.documentElement, window]) {
  const add = target.addEventListener.bind(target);
  target.addEventListener = (type, listener, options) => {
    hung.push(() => target.removeEventListener(type, listener, options));
    add(type, listener, options);
  };
}
async function boot() {
  for (const off of hung) off();
  hung = [];
  document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, "");
  globalThis.Worker = class { addEventListener() {} postMessage() {} terminate() {} };
  window.Worker = globalThis.Worker;
  window.matchMedia = () => ({ matches: false, media: "", onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } });
  vi.resetModules();
  await import("../src/main.js");
}

test("the page shows the short sentence on each card of 3,000 reports", async () => {
  await boot();
  q("#paste").value = reports(3000);
  q("#decode-button").click();
  const lines = all("#decode .card p.also").map((p) => p.textContent);
  expect(lines.length).toBeGreaterThan(5);
  expect(lines[0]).toBe(`The same execution is in 2,999 other messages. The first 20 are ${names(range(3, 22))}.`);
  expect(Math.max(...lines.map((line) => line.length))).toBeLessThan(500);
});

// ---------- many resend requests ----------

let clock = 0;
function m(type, from, to, seq, extra = []) {
  clock += 1;
  const time = `20261207-${String(10 + Math.floor(clock / 3600) % 10).padStart(2, "0")}:${String(Math.floor(clock / 60) % 60).padStart(2, "0")}:${String(clock % 60).padStart(2, "0")}`;
  return fixmsg([[35, type], [49, from], [56, to], [34, String(seq)], [52, time], ...extra]);
}
const DUP = [[43, "Y"], [122, "20261207-09:00:00"]];
const b = (seq) => m("0", "BRK", "CLI", seq);
const again = (seq) => m("0", "BRK", "CLI", seq, DUP);
const gapFill = (seq, next) => m("4", "BRK", "CLI", seq, [[123, "Y"], [36, String(next)], ...DUP]);
const ask = (seq, from, to) => m("2", "CLI", "BRK", seq, [[7, String(from)], [16, String(to)]]);
const requests = (r) => r.timeline.filter((e) => e.name === "ResendRequest");
const only = (r) => { const list = requests(r); expect(list).toHaveLength(1); return list[0]; };
const run = (...lines) => { const r = analyse(lines.join("\n")); expect(r.errors).toEqual([]); return r; };

test("300 requests for ranges that overlap: each gets the answers in its own range", () => {
  const r = run(b(1), b(400), ...range(1, 300).map((i) => ask(i, i, i + 2)), ...range(1, 150).map(again), gapFill(151, 201), ...range(201, 302).map(again));
  const list = requests(r);
  expect(list).toHaveLength(300);
  list.forEach((e, at) => {
    const i = at + 1;
    const resent = [];
    const filled = [];
    const push = (runs, n) => { if (runs.length && runs.at(-1)[1] === n - 1) runs.at(-1)[1] = n; else runs.push([n, n]); };
    // the GapFill covers 151 to 200: each request has the part of that inside its own range, also a request
    // whose range starts after 151
    for (const n of [i, i + 1, i + 2]) push(n <= 150 || n >= 201 ? resent : filled, n);
    expect(e.resend, `request ${i}`).toEqual({ begin: i, end: i + 2, to: i + 2, resent, gapFilled: filled, unanswered: [] });
  });
});

// regression guard: passes before FXL-83 too
test("requests for the same range, and what was sent before a request does not answer it", () => {
  const same = requests(run(b(1), b(9), ...range(1, 50).map((i) => ask(i, 3, 5)), again(3), again(4)));
  expect(same).toHaveLength(50);
  for (const e of same) expect(e.resend).toEqual({ begin: 3, end: 5, to: 5, resent: [[3, 4]], gapFilled: [], unanswered: [[5, 5]] });
  const [first, second] = requests(run(b(1), b(9), ask(1, 3, 5), again(3), ask(2, 3, 5), again(4)));
  expect(first.resend).toEqual({ begin: 3, end: 5, to: 5, resent: [[3, 4]], gapFilled: [], unanswered: [[5, 5]] });
  expect(second.resend).toEqual({ begin: 3, end: 5, to: 5, resent: [[4, 4]], gapFilled: [], unanswered: [[3, 3], [5, 5]] });
  expect(first.detail).toBe("asked 3 to 5; resent 3-4; not answered 5");
  // each request has a reading of its own to change
  expect(same[0].resend).not.toBe(same[1].resend);
});

// ---------- a GapFill that starts before the range (AC-192) ----------

test("a GapFill that starts before the range asked counts for the part inside it", () => {
  const h = (type, from, to, seq, extra = [], sec = seq) => fixmsg([[35, type], [49, from], [56, to], [34, seq], [52, `20261207-10:00:${String(sec).padStart(2, "0")}`], ...extra]);
  const log = (fillSeq) => [
    h("A", "C", "E", 1, [[98, 0], [108, 30]]), h("A", "E", "C", 1, [[98, 0], [108, 30]]),
    h("0", "E", "C", 2), h("0", "E", "C", 8),
    h("2", "C", "E", 2, [[7, 5], [16, 7]]),
    h("4", "E", "C", fillSeq, [[43, "Y"], [122, "20261207-10:00:00"], [123, "Y"], [36, 8]], 9),
  ].join("\n");
  for (const fillSeq of [3, 5]) {
    const [request] = requests(analyse(log(fillSeq)));
    expect(request.resend, `GapFill ${fillSeq}`).toEqual({ begin: 5, end: 7, to: 7, resent: [], gapFilled: [[5, 7]], unanswered: [] });
    expect(request.detail).toBe("asked 5 to 7; gap-filled 5-7");
  }
  // cut at both ends, and what was resent still counts as resent
  const both = only(run(b(1), b(30), ask(1, 10, 20), gapFill(2, 13), again(11), gapFill(18, 40)));
  expect(both.resend).toEqual({ begin: 10, end: 20, to: 20, resent: [[11, 11]], gapFilled: [[10, 10], [12, 12], [18, 20]], unanswered: [[13, 17]] });
  // a GapFill that ends before the range, or starts after it, does not count
  const outside = only(run(b(1), b(30), ask(1, 10, 20), gapFill(2, 10), gapFill(21, 25)));
  expect(outside.resend).toEqual({ begin: 10, end: 20, to: 20, resent: [], gapFilled: [], unanswered: [[10, 20]] });
});

// ---------- many requests for different ranges, many fills (AC-193, AC-194) ----------

// The steps of array work while `fn` runs: values pushed onto arrays, steps of array iterators (`for … of`
// over an array), and the length of the array for each call of a method that walks it.
function steps(fn) {
  let count = 0;
  const undo = [];
  const patch = (target, name, weight) => {
    const original = target[name];
    target[name] = function patched(...args) { count += weight(this, args); return original.apply(this, args); };
    undo.push(() => { target[name] = original; });
  };
  patch(Array.prototype, "push", (_, args) => args.length);
  for (const name of ["slice", "splice", "concat", "filter", "map", "some", "every", "find", "findIndex", "findLast", "indexOf",
    "includes", "forEach", "reduce", "join", "sort", "flatMap", "unshift", "shift"]) patch(Array.prototype, name, (array) => (array.length >>> 0) + 1);
  patch(Object.getPrototypeOf([][Symbol.iterator]()), "next", () => 1);
  try { fn(); } finally { for (const off of undo) off(); }
  return count;
}
const head = (type, from, to, seq, extra = []) => fixmsg([[35, type], [49, from], [56, to], [34, seq], [52, "20261207-10:00:00"], ...extra]);
// n / 2 requests from 1 to a different end each, then n / 2 messages sent again
const differentRanges = (n) => [
  ...range(1, n / 2).map((i) => head("2", "C", "E", i, [[7, 1], [16, 999999 + i]])),
  ...range(1, n / 2).map((i) => head("0", "E", "C", i, [[43, "Y"], [122, "20261207-10:00:00"]])),
].join("\n");
// one order and n - 1 fills of 1 at 1; every fill says AvgPx `avg`
const fills = (n, avg) => [
  head("D", "C", "E", 1, [[11, "A"], [21, 1], [55, "ABC"], [54, 1], [60, "20261207-10:00:00"], [38, n], [40, 2], [44, 1]]),
  ...range(1, n - 1).map((i) => head("8", "E", "C", i, [[37, "O1"], [11, "A"], [17, `F${i}`], [150, "F"], [39, 1], [55, "ABC"], [54, 1], [32, 1], [31, 1], [14, i], [151, n - i], [6, avg]])),
].join("\n");
function grows(make, n) {
  const small = make(n);
  const large = make(2 * n);
  let half;
  let whole;
  const work = [steps(() => { half = analyse(small); }), steps(() => { whole = analyse(large); })];
  expect(half.errors).toEqual([]);
  expect(whole.errors).toEqual([]);
  return { half, whole, work: work[1] / work[0], kept: held(whole) / held(half) };
}

test("4,000 requests for different ranges: twice the log is about twice the work, and each request is answered", () => {
  const { whole, work, kept } = grows(differentRanges, 4000);
  expect(work).toBeLessThanOrEqual(2.5);
  expect(kept).toBeLessThanOrEqual(2.5);
  const list = requests(whole);
  expect(list).toHaveLength(4000);
  list.forEach((e, at) => expect(e.resend, `request ${at + 1}`).toEqual({
    begin: 1, end: 1000000 + at, to: 1000000 + at, resent: [[1, 4000]], gapFilled: [], unanswered: [[4001, 1000000 + at]],
  }));
  expect(list[0].detail).toBe("asked 1 to 1000000; resent 1-4000; not answered 4001-1000000");
});

test("fills that say a wrong AvgPx: each finding names ten fills and counts the rest; twice the log is about twice the result", () => {
  const { whole, work, kept } = grows((n) => fills(n, 2), 2000);
  expect(kept).toBeLessThanOrEqual(2.5);
  expect(work).toBeLessThanOrEqual(2.5);
  const found = whole.decoded.map((d) => (d.findings ?? []).filter((f) => f.rule === "avg_px")).filter((list) => list.length);
  expect(found.length).toBeGreaterThan(3900);
  expect(found.at(-1)).toEqual([{ rule: "avg_px", tag: null, index: null,
    text: "AvgPx is 2; the fills give 1 (#2, #3, #4, #5, #6, #7, #8, #9, #10, #11 and 3989 more).", from: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11] }]);
  // up to ten fills, the list is whole
  const few = analyse(fills(8, 2)).decoded.at(-1).findings.filter((f) => f.rule === "avg_px");
  expect(few).toEqual([{ rule: "avg_px", tag: null, index: null, text: "AvgPx is 2; the fills give 1 (#2, #3, #4, #5, #6, #7, #8).", from: [2, 3, 4, 5, 6, 7, 8] }]);
});

test("fills that say the right AvgPx: no finding, and twice the log is about twice the work", () => {
  const { whole, work, kept } = grows((n) => fills(n, 1), 4000);
  expect(work).toBeLessThanOrEqual(2.5);
  expect(kept).toBeLessThanOrEqual(2.5);
  expect(whole.decoded.some((d) => (d.findings ?? []).some((f) => f.rule === "avg_px"))).toBe(false);
});
