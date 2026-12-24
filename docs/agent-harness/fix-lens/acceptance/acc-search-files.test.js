// @vitest-environment jsdom
// FXL-72: search a log opened from files (design sections 57, 64 and 68, the file path; PRD AC-120, AC-123).
// The file work of `src/filework.js` is driven with the messages of section 57, `view.search` included, on
// stand-in File objects that record every slice read; the page runs `src/main.js` with the stand-in Worker of
// FXL-65. What a search finds is worked out here from the lines written, and is also what the same log pasted
// shows. Runs from the repo root.
import { test, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { posix } from "node:path";
import { gzipSync } from "node:zlib";
import { analyse } from "../src/interpret.js";
import { render, draw } from "../src/render.js";
import { present } from "../src/present.js";
import { createFileWork } from "../src/filework.js";
import { PIECE_BYTES } from "../src/pieces.js";

vi.setConfig({ testTimeout: 300_000 });

const S = "\x01";
const utf8 = (text) => new TextEncoder().encode(text);
function fixmsg(fields) {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=FIX.4.4${S}9=${utf8(body).length}${S}`;
  let sum = 0;
  for (const b of utf8(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
const broken = (line) => line.replace(/10=\d{3}\|$/, "10=999|");

// a file as the work may use it; `reads` lists every slice whose bytes were asked for
function fileOf(bytes, name = "session.log", lastModified = 1_764_000_000_000) {
  const reads = [];
  return {
    name,
    size: bytes.length,
    lastModified,
    reads,
    slice(start = 0, end = bytes.length) {
      const from = Math.min(Math.max(start, 0), bytes.length);
      const to = Math.min(Math.max(end, from), bytes.length);
      return { arrayBuffer: async () => { reads.push([from, to]); return bytes.slice(from, to).buffer; } };
    },
  };
}
const bytesRead = (files, marks) => files.reduce((sum, file, i) => sum + file.reads.slice(marks[i]).reduce((n, [a, b]) => n + b - a, 0), 0);
const marks = (files) => files.map((file) => file.reads.length);
function worker(options = { now: () => 0 }) {
  const posts = [];
  const work = createFileWork((message) => posts.push(structuredClone(message)), options);
  return { posts, work, of: (type) => posts.filter((p) => p.type === type) };
}
async function opened(files, options) {
  const w = worker(options);
  await w.work.handle({ type: "open", files });
  expect(w.of("ready").length).toBe(1);
  return w;
}

const HTML = readFileSync("index.html", "utf8");
const page = () => { document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, ""); };
const q = (sel) => document.querySelector(sel);
const all = (sel) => [...document.querySelectorAll(sel)];
const texts = (sel) => all(sel).map((n) => n.textContent.trim());
const cardNums = () => texts("#decode > article.card .card-head .num");
// what a view shows, apart from places, which name their file when there are several
function digest() {
  return {
    cards: cardNums(),
    malformed: all("#decode > article.card.malformed").length,
    timeline: texts("#timeline li.event .num"),
    stats: texts("#summary .stats > *"),
    orders: texts("#summary .order-table tbody tr td:first-child"),
    trades: all("#summary .trade-table tbody tr").map((tr) => [...tr.children].map((td) => td.textContent)),
    pages: texts("nav.pager span.page-info"),
    empty: texts("#decode p.empty"),
  };
}
function pasted(text, view) {
  page();
  render(analyse(text), view, {}, text);
  return digest();
}
let asked = 0;
// the presented answer to one view; progress may come before it, nothing else
async function shown(w, view) {
  const id = (asked += 1);
  const before = w.posts.length;
  await w.work.handle({ type: "view", view, id });
  const answers = w.posts.slice(before).filter((p) => p.type !== "progress");
  expect(answers.map((a) => [a.type, a.id])).toEqual([["presented", id]]);
  page();
  draw(answers[0].presented, {});
  return digest();
}

// ---- the logs ----
const two = (n) => String(n).padStart(2, "0");
const timeOf = (i) => `20261205-${two(9 + Math.floor(i / 3600))}:${two(Math.floor(i / 60) % 60)}:${two(i % 60)}`;
// A log of `count` lines. Every line is written here, so what each search finds is worked out from them.
function makeLog(count, { needleEvery = 5, brokenEvery = 50 } = {}) {
  const lines = [];
  const seq = { CLI: 0, BRK: 0 };
  for (let i = 1; i <= count; i++) {
    const kind = i % 4;
    // orders come from CLI and reports from BRK; heartbeats from both, by turns of four lines
    const from = kind === 1 ? "BRK" : kind === 0 ? "CLI" : Math.floor(i / 4) % 2 ? "BRK" : "CLI";
    const to = from === "CLI" ? "BRK" : "CLI";
    const head = [[35, kind === 0 ? "D" : kind === 1 ? "8" : "0"], [49, from], [56, to], [34, String((seq[from] += 1))], [52, timeOf(i)]];
    const symbol = ["VOD.L", "BP.L", "vod.l"][Math.floor(i / 4) % 3];
    let fields;
    if (kind === 0) fields = [...head, [11, `C${i}`], [55, symbol], [54, "1"], [38, "100"], [40, "2"], [44, "10"]];
    else if (kind === 1) fields = [...head, [11, `C${i - 1}`], [37, `O${i - 1}`], [17, `E${i}`], [150, "F"], [39, "2"], [55, ["VOD.L", "BP.L", "vod.l"][Math.floor((i - 1) / 4) % 3]], [54, "1"], [32, "100"], [31, "10"], [14, "100"], [151, "0"], [6, "10"]];
    else if (kind === 2) fields = [...head, [58, i % needleEvery === 0 ? `Needle ${i}` : `hay ${i}`]];
    else fields = [...head, [58, i % 7 === 0 ? "café" : "cafe"]];
    const line = fixmsg(fields);
    lines.push(i % brokenEvery === 0 ? broken(fixmsg([...head, [58, "Needle broken"]])) : line);
  }
  return lines;
}
const lower = (text) => text.replace(/[A-Z]/g, (c) => c.toLowerCase());
// what a search finds among the lines, by the rules of section 68 (lines are written with `|`)
function found(lines, search) {
  const text = search.trim();
  const numbered = lines.map((line, i) => ({ line, number: i + 1, valid: !line.endsWith("10=999|") }));
  const valid = numbered.filter((m) => m.valid);
  let hit;
  if (/^#\d+$/.test(text)) hit = (m) => m.number === Number(text.slice(1));
  else if (/^\d+=.+$/.test(text)) hit = (m) => `|${m.line}|`.includes(`|${text}|`);
  else hit = (m) => lower(m.line).includes(lower(text));
  return valid.filter(hit).map((m) => `#${m.number}`);
}

const LINES = makeLog(600);
const TEXT = LINES.join("\n") + "\n";
const QUERIES = ["needle", "NEEDLE 1", "55=VOD.L", "55=vod.l", "58=café", "café", "35=D|49=CLI", "#7", "#123", "#100000"];

test("FXL-72 the queries of this file find what they should in the log written here", () => {
  for (const query of QUERIES) {
    const expected = found(LINES, query);
    if (query === "#100000") expect(expected).toEqual([]);
    else {
      expect(expected.length, query).toBeGreaterThan(0);
      expect(expected.length, query).toBeLessThan(200);
    }
  }
  expect(found(LINES, "#7")).toEqual(["#7"]);
  // and the paste path finds them (FXL-71)
  expect(pasted(TEXT, { search: "55=vod.l" }).cards).toEqual(found(LINES, "55=vod.l"));
});

test("FXL-72 AC1 one file, two or three files and a gzip file each give, for each kind of search, the messages of the log pasted", async () => {
  const bytes = utf8(TEXT);
  const cutA = Math.floor(bytes.length * 0.37) + 3;
  const cutB = Math.floor(bytes.length * 0.71) + 11;
  const sets = {
    one: [fileOf(bytes, "one.log")],
    two: [fileOf(bytes.slice(cutA), "b.log"), fileOf(bytes.slice(0, cutA), "a.log")],
    three: [fileOf(bytes.slice(0, cutA), "a.log"), fileOf(bytes.slice(cutB), "c.log"), fileOf(bytes.slice(cutA, cutB), "b.log")],
    gzip: [fileOf(new Uint8Array(gzipSync(bytes)), "one.log.gz")],
  };
  const workers = {};
  for (const [name, files] of Object.entries(sets)) workers[name] = await opened(files);
  for (const query of QUERIES) {
    const view = { search: query };
    const expected = pasted(TEXT, view);
    expect(expected.cards, query).toEqual(found(LINES, query).slice(0, 200));
    for (const [name, w] of Object.entries(workers)) {
      expect(await shown(w, view), `${name} ${query}`).toEqual(expected);
    }
  }
  // a search with another filter, and with a page
  for (const view of [{ search: "needle", filters: { senderCompId: "CLI" } }, { search: "|56=BRK|", page: 2 }]) {
    const expected = pasted(TEXT, view);
    expect(expected.cards.length, JSON.stringify(view)).toBeGreaterThan(0);
    for (const [name, w] of Object.entries(workers)) expect(await shown(w, view), name).toEqual(expected);
  }
});

test("FXL-72 AC2 a message cut over two files is found by text that crosses the cut", async () => {
  const lines = [];
  for (let i = 1; i <= 20; i++) {
    lines.push(fixmsg([[35, "0"], [49, "CLI"], [56, "BRK"], [34, String(i)], [52, timeOf(i)], [58, i === 10 ? "CUTACROSSHERE" : `plain ${i}`]]));
  }
  const text = lines.join("\n") + "\n";
  const bytes = utf8(text);
  const cut = text.indexOf("CUTACROSSHERE") + 5;
  expect(text.slice(cut - 5, cut)).toBe("CUTAC");
  // given in the wrong order: the worker puts them in order by their first time
  const files = [fileOf(bytes.slice(cut), "later.log"), fileOf(bytes.slice(0, cut), "earlier.log")];
  const w = await opened(files);
  for (const search of ["cutacrosshere", "TACROSS", "58=CUTACROSSHERE", "|58=CUTACROSSHERE|"]) {
    expect((await shown(w, { search })).cards, search).toEqual(["#10"]);
  }
  expect((await shown(w, { search: "58=CUTAC" })).cards).toEqual([]);
  expect((await shown(w, { search: "plain" })).cards.length).toBe(19);
});

test("FXL-72 AC3 after a search, a page change, another filter and removing the search read the files no more", async () => {
  const lines = makeLog(3000, { needleEvery: 3, brokenEvery: 97 });
  const text = lines.join("\n") + "\n";
  const needles = found(lines, "needle");
  expect(needles.length).toBeGreaterThan(220);
  const file = fileOf(utf8(text));
  const w = await opened([file]);
  const quarter = file.size / 4;
  let mark = marks([file]);
  expect((await shown(w, { search: "needle" })).cards).toEqual(needles.slice(0, 200));
  mark = marks([file]);
  expect((await shown(w, { search: "needle", page: 2 })).cards).toEqual(needles.slice(200, 400));
  expect(bytesRead([file], mark)).toBeLessThan(quarter);
  mark = marks([file]);
  const withFilter = pasted(text, { search: "needle", filters: { senderCompId: "CLI" } });
  expect(withFilter.cards.length).toBeGreaterThan(0);
  expect(withFilter.cards.length).toBeLessThan(needles.length);
  expect(await shown(w, { search: "needle", filters: { senderCompId: "CLI" } })).toEqual(withFilter);
  expect(bytesRead([file], mark)).toBeLessThan(quarter);
  mark = marks([file]);
  expect((await shown(w, { search: "needle", page: 1, orderPage: 2 })).cards).toEqual(needles.slice(0, 200));
  expect(bytesRead([file], mark)).toBeLessThan(quarter);
  mark = marks([file]);
  expect((await shown(w, {})).cards.length).toBe(200);
  expect(bytesRead([file], mark)).toBeLessThan(quarter);
  // a number search reads nothing but its card
  const second = fileOf(utf8(text));
  const w2 = await opened([second]);
  mark = marks([second]);
  expect((await shown(w2, { search: "#5" })).cards).toEqual(["#5"]);
  expect(bytesRead([second], mark)).toBeLessThan(quarter);
});

// A file of more than one piece: 300 messages, five megabytes of lines that hold no message, 300 more.
function bigText() {
  const head = makeLog(300);
  const noise = "a line of a log that holds no message at all\n".repeat(Math.ceil((PIECE_BYTES * 1.25) / 45));
  const tail = makeLog(600).slice(300);
  return { lines: [...head, ...tail], text: `${head.join("\n")}\n${noise}${tail.join("\n")}\n` };
}

test("FXL-72 AC4 two searches, the second sent before the first ends, are answered once, for the second", async () => {
  const { lines, text } = bigText();
  const bytes = utf8(text);
  expect(bytes.length).toBeGreaterThan(PIECE_BYTES);
  const file = fileOf(bytes);
  const w = await opened([file]);
  const before = w.posts.length;
  const first = w.work.handle({ type: "view", view: { search: "needle" }, id: "first" });
  const second = w.work.handle({ type: "view", view: { search: "café" }, id: "second" });
  await Promise.all([first, second]);
  const answers = w.posts.slice(before).filter((p) => p.type !== "progress");
  expect(answers.map((a) => [a.type, a.id])).toEqual([["presented", "second"]]);
  page();
  draw(answers[0].presented, {});
  const expected = found(lines, "café");
  expect(expected.length).toBeGreaterThan(5);
  expect(cardNums()).toEqual(expected);
  // the same pair with a field search second, and the worker still answers views after it
  const again = w.posts.length;
  await Promise.all([
    w.work.handle({ type: "view", view: { search: "hay" }, id: "third" }),
    w.work.handle({ type: "view", view: { search: "55=BP.L" }, id: "fourth" }),
  ]);
  expect(w.posts.slice(again).filter((p) => p.type !== "progress").map((a) => [a.type, a.id])).toEqual([["presented", "fourth"]]);
  expect((await shown(w, { search: "needle" })).cards).toEqual(found(lines, "needle"));
});

test("FXL-72 AC5 while a search reads, the worker posts progress with the step Searching", async () => {
  const { lines, text } = bigText();
  const file = fileOf(utf8(text));
  let clock = 0;
  const w = await opened([file], { now: () => (clock += 150) });
  const before = w.posts.length;
  await w.work.handle({ type: "view", view: { search: "needle" }, id: 1 });
  const posts = w.posts.slice(before);
  const searching = posts.filter((p) => p.type === "progress" && p.step === "Searching");
  expect(searching.length).toBeGreaterThan(0);
  for (const p of searching) {
    expect(Object.keys(p).sort()).toEqual(["bytesRead", "bytesTotal", "messages", "step", "type"]);
    expect([typeof p.bytesRead, typeof p.bytesTotal, typeof p.messages]).toEqual(["number", "number", "number"]);
    expect(p.bytesTotal).toBeGreaterThan(0);
    expect(p.bytesRead).toBeGreaterThanOrEqual(0);
    expect(p.bytesRead).toBeLessThanOrEqual(p.bytesTotal);
  }
  expect(posts.at(-1).type).toBe("presented");
  expect(posts.filter((p) => p.type !== "progress").length).toBe(1);
  page();
  draw(posts.at(-1).presented, {});
  expect(cardNums()).toEqual(found(lines, "needle"));
});

test("FXL-72 AC6 a search on files makes no request and keeps nothing in storage", async () => {
  const calls = [];
  const saved = { fetch: globalThis.fetch, XMLHttpRequest: globalThis.XMLHttpRequest };
  globalThis.fetch = (...a) => { calls.push(["fetch", ...a]); throw new Error("no requests"); };
  globalThis.XMLHttpRequest = function XMLHttpRequest() { calls.push(["xhr"]); throw new Error("no requests"); };
  const stores = [globalThis.localStorage, globalThis.sessionStorage].filter(Boolean);
  const before = stores.map((s) => s.length);
  try {
    const w = await opened([fileOf(utf8(TEXT))]);
    expect((await shown(w, { search: "needle" })).cards).toEqual(found(LINES, "needle"));
    expect((await shown(w, { search: "55=BP.L" })).cards).toEqual(found(LINES, "55=BP.L"));
  } finally {
    globalThis.fetch = saved.fetch;
    globalThis.XMLHttpRequest = saved.XMLHttpRequest;
  }
  expect(calls).toEqual([]);
  expect(stores.map((s) => s.length)).toEqual(before);
  // the file work and every module it loads, src/filters.js (which holds the search) among them
  const seen = new Set();
  const visit = (name) => {
    if (seen.has(name)) return;
    seen.add(name);
    const source = readFileSync(`src/${name}`, "utf8");
    expect(source, name).not.toMatch(/importScripts|\bfetch\b|XMLHttpRequest|WebSocket|EventSource|sendBeacon|indexedDB|localStorage|sessionStorage|caches\b/);
    for (const [, path] of source.matchAll(/\bfrom\s+['"](\.{1,2}\/[^'"]+)['"]/g)) visit(posix.normalize(posix.join(posix.dirname(name), path)));
  };
  visit("filework.js");
  expect(seen.has("filters.js")).toBe(true);
  expect(seen.has("search.js")).toBe(false);
  expect(readFileSync("src/filters.js", "utf8")).toMatch(/export\s+(function\s+parseQuery|const\s+parseQuery|\{[^}]*parseQuery)/);
});

// ---- the page, with the stand-in for Worker of FXL-65, answered by hand ----
let workers = [];
class FakeWorker {
  constructor(url, options) {
    this.url = String(url);
    this.options = options;
    this.posted = [];
    this.terminated = false;
    this.onmessage = null;
    this.onerror = null;
    this.listeners = [];
    workers.push(this);
  }
  addEventListener(type, listener) { this.listeners.push([type, listener]); }
  postMessage(message) {
    if (this.terminated) throw new Error("postMessage on a worker that was ended");
    this.posted.push(message);
  }
  terminate() { this.terminated = true; }
  answer(data) {
    if (this.terminated) return;
    this.onmessage?.({ data });
    for (const [type, listener] of this.listeners) if (type === "message") listener({ data });
  }
}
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
  page();
  workers = [];
  globalThis.Worker = FakeWorker;
  window.Worker = FakeWorker;
  window.matchMedia = () => ({ matches: false, media: "", onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } });
  vi.resetModules();
  await import("../src/main.js");
}
const shownEl = (sel) => { const e = q(sel); return Boolean(e) && !e.hidden && !e.closest("[hidden]"); };
function choose(...files) {
  const input = q("#file-input");
  Object.defineProperty(input, "files", { value: files, configurable: true });
  input.dispatchEvent(new Event("change", { bubbles: true }));
}
function find(text) {
  const box = q("#search");
  box.value = text;
  box.dispatchEvent(new Event("input", { bubbles: true }));
  box.dispatchEvent(new Event("change", { bubbles: true }));
  q("#search-form button#find").click();
}
const MB = 1_048_576;

test("FXL-72 AC5 on the page: a search on a file is sent as view.search, and Searching is shown in the progress line without Cancel", async () => {
  await boot();
  choose(fileOf(utf8(TEXT), "session.log"));
  const w = workers.at(-1);
  w.answer({ type: "ready", file: "session.log", bytes: 4 * MB, messages: 600, files: [{ name: "session.log", bytes: 4 * MB, messages: 600, first: null, last: null }], duplicates: [] });
  const firstView = w.posted.at(-1);
  expect(firstView.type).toBe("view");
  w.answer({ type: "presented", id: firstView.id, presented: present(analyse(TEXT), undefined, TEXT) });
  expect(shownEl("#progress")).toBe(false);
  expect(cardNums().length).toBe(200);
  find("needle");
  const asked = w.posted.at(-1);
  expect(asked.type).toBe("view");
  expect(asked.view.search).toBe("needle");
  expect(asked.view.page).toBe(1);
  w.answer({ type: "progress", step: "Searching", bytesRead: MB, bytesTotal: 4 * MB, messages: 150 });
  expect(shownEl("#progress")).toBe(true);
  expect(q("#progress-text").textContent.startsWith("Searching")).toBe(true);
  expect(q("#progress-text").textContent).toContain("1.0 MB of 4.0 MB");
  expect(shownEl("#cancel-button")).toBe(false);
  w.answer({ type: "progress", step: "Searching", bytesRead: 3 * MB, bytesTotal: 4 * MB, messages: 450 });
  expect(q("#progress-text").textContent).toContain("3.0 MB of 4.0 MB");
  expect(shownEl("#cancel-button")).toBe(false);
  w.answer({ type: "presented", id: asked.id, presented: present(analyse(TEXT), { search: "needle" }, TEXT) });
  expect(cardNums()).toEqual(found(LINES, "needle"));
  expect(shownEl("#progress")).toBe(false);
  expect(q("#search").value).toBe("needle");
  expect(w.terminated).toBe(false);
  // the next page with the same search, and removing it, are views like any other
  find("");
  expect(w.posted.at(-1).type).toBe("view");
  expect(w.posted.at(-1).view.search ?? "").toBe("");
});
