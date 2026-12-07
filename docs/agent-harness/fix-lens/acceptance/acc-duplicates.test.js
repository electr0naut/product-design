// @vitest-environment jsdom
// FXL-83: many reports of one execution, and many resend requests (design section 82; AC-180 to AC-182).
// `analyse`, `present`, and the page of `index.html` run by `src/main.js`. Nothing here measures time: that the
// matching of resend requests no longer compares every answer with every request is measured by the reviewer.
// Runs from the repo root.
import { test, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { analyse } from "../src/analyse.js";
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
const run = (...lines) => { const r = analyse(lines.join("\n")); expect(r.errors).toEqual([]); return r; };

// regression guard: passes before FXL-83 too
test("300 requests for ranges that overlap: each gets the answers in its own range", () => {
  const r = run(b(1), b(400), ...range(1, 300).map((i) => ask(i, i, i + 2)), ...range(1, 150).map(again), gapFill(151, 201), ...range(201, 302).map(again));
  const list = requests(r);
  expect(list).toHaveLength(300);
  list.forEach((e, at) => {
    const i = at + 1;
    const resent = [];
    const filled = [];
    const unanswered = [];
    const push = (runs, n) => { if (runs.length && runs.at(-1)[1] === n - 1) runs.at(-1)[1] = n; else runs.push([n, n]); };
    // the GapFill counts for a request whose range holds its own number, 151
    const holdsFill = i <= 151 && 151 <= i + 2;
    for (const n of [i, i + 1, i + 2]) push(n <= 150 || n >= 201 ? resent : holdsFill ? filled : unanswered, n);
    expect(e.resend, `request ${i}`).toEqual({ begin: i, end: i + 2, to: i + 2, resent, gapFilled: filled, unanswered });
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
