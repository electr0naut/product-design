// @vitest-environment jsdom
// FXL-65: files on the page (design sections 57 and 58; AC-106, AC-109). `src/main.js` runs on the page of
// `index.html` with a stand-in for `Worker`. The stand-in either waits for the test to answer by hand, or
// runs the real file work of FXL-64 on what the page posts, so that a file opened on the page can be
// compared with the same log pasted. Files are objects with `name`, `size` and `slice`: the page may read
// only the first two and hands the file on as it is. Runs from the repo root.
import { test, expect, vi, beforeEach } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { analyse } from "../src/interpret.js";
import { present } from "../src/present.js";
import { createFileWork } from "../src/filework.js";

vi.setConfig({ testTimeout: 120_000 });

const S = "\x01";
const utf8 = (text) => new TextEncoder().encode(text);
function fixmsg(fields, begin = "FIX.4.4") {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${utf8(body).length}${S}`;
  let sum = 0;
  for (const b of utf8(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
function fileOf(text, name = "session.log", size) {
  const bytes = utf8(text);
  return {
    name,
    size: size ?? bytes.length,
    slice: (start = 0, end = bytes.length) => ({ arrayBuffer: async () => bytes.slice(start, end).buffer }),
  };
}

// ---- the stand-in for Worker ----
let workers = [];
let auto = false;
class FakeWorker {
  constructor(url, options) {
    this.url = String(url);
    this.options = options;
    this.posted = [];
    this.terminated = false;
    this.onmessage = null;
    this.onerror = null;
    this.listeners = [];
    this.done = Promise.resolve();
    this.work = auto ? createFileWork((message) => this.answer(structuredClone(message))) : null;
    workers.push(this);
  }
  addEventListener(type, listener) { this.listeners.push([type, listener]); }
  postMessage(message) {
    if (this.terminated) throw new Error("postMessage on a worker that was ended");
    this.posted.push(message);
    if (this.work) this.done = this.work.handle(message);
  }
  terminate() { this.terminated = true; }
  // an answer of the worker, as the page receives it
  answer(data) {
    if (this.terminated) return;
    this.onmessage?.({ data });
    for (const [type, listener] of this.listeners) if (type === "message") listener({ data });
  }
  fail(message) {
    const event = { message, preventDefault() {} };
    this.onerror?.(event);
    for (const [type, listener] of this.listeners) if (type === "error") listener(event);
  }
}
const live = () => workers.filter((w) => !w.terminated);
const last = () => workers.at(-1);
const settle = async () => { for (let i = 0; i < 3; i++) { await last()?.done; await new Promise((r) => setTimeout(r, 0)); } };

const HTML = readFileSync("index.html", "utf8");
const page = () => { document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, ""); };
const q = (sel) => document.querySelector(sel);
const all = (sel) => [...document.querySelectorAll(sel)];
const shownEl = (sel) => { const e = q(sel); return Boolean(e) && !e.hidden && !e.closest("[hidden]"); };
// What a page hangs on the document, its root or the window outlives the page of one test; it is taken
// off before the next page starts.
let hung = [];
for (const target of [document, document.documentElement, window]) {
  const add = target.addEventListener.bind(target);
  target.addEventListener = (type, listener, options) => {
    hung.push(() => target.removeEventListener(type, listener, options));
    add(type, listener, options);
  };
}
async function boot({ real = false } = {}) {
  for (const off of hung) off();
  hung = [];
  document.body?.classList.remove("dragging");
  page();
  workers = [];
  auto = real;
  globalThis.Worker = FakeWorker;
  window.Worker = FakeWorker;
  window.matchMedia = () => ({ matches: false, media: "", onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } });
  vi.resetModules();
  await import("../src/main.js");
}
function choose(...files) {
  const input = q("#file-input");
  Object.defineProperty(input, "files", { value: files, configurable: true });
  input.dispatchEvent(new Event("change", { bubbles: true }));
}
function drag(type, files, types = ["Files"]) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  event.dataTransfer = { files, types, items: files.map(() => ({ kind: "file" })) };
  event.relatedTarget = null;
  document.body.dispatchEvent(event);
  return event;
}
const results = () => ({
  summary: q("#summary").innerHTML,
  timeline: q("#timeline").innerHTML,
  decode: q("#decode").innerHTML,
  selects: all("main select").map((s) => s.selectedIndex),
});
const nothingShown = () => {
  expect(q("#summary").children.length).toBe(0);
  expect(all("#timeline > *").map((e) => e.localName)).toEqual(["h2"]);
  expect(all("#decode > *").map((e) => e.localName)).toEqual(["h2"]);
};
// the page before any log: no file named, no progress, the textarea and Decode free, nothing shown
function emptyPage() {
  expect(shownEl("#file-line")).toBe(false);
  expect(shownEl("#progress")).toBe(false);
  expect(shownEl("#cancel-button")).toBe(false);
  expect(shownEl("#close-button")).toBe(false);
  expect(q("#paste").disabled).toBe(false);
  expect(q("#paste").value).toBe("");
  expect(q("#decode-button").disabled).toBe(false);
  nothingShown();
}
const press = (sel) => q(sel).click();
// the bar: twenty segments, the first ones done; the number of those, and that no later one is
const doneSegments = () => {
  const done = all("#progress-bar .segment").map((s) => s.classList.contains("done"));
  const count = done.filter(Boolean).length;
  expect(done.indexOf(false)).toBe(count === 20 ? -1 : count);
  return count;
};
const filter = (labelText, optionText) => {
  const sel = all("#summary div.filters label.filter").find((l) => l.querySelector("span").textContent === labelText).querySelector("select");
  sel.selectedIndex = [...sel.options].findIndex((o) => o.textContent === optionText);
  sel.dispatchEvent(new Event("change", { bubbles: true }));
};

function random(seed) {
  let s = seed >>> 0;
  return (n) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return Math.floor((s / 4294967296) * n);
  };
}
// A log of sessions and orders that go right and wrong in every way the analysis knows about. It is not
// a believable log; it is one that reaches the code.
function generated(seed, count = 70, word = (w) => w) {
  const rnd = random(seed);
  const pick = (list) => list[rnd(list.length)];
  const chance = (n) => rnd(n) === 0;
  const begin = pick(["FIX.4.4", "FIX.4.4", "FIX.4.2", "FIX.4.2", "FIX.4.4", "FIX.4.3"]);
  const seqs = new Map();
  let clock = 9 * 3600;
  const lines = [];
  const orders = [];
  let execs = 0;
  const time = () => {
    clock += chance(12) ? 45 + rnd(60) : rnd(3);
    const p = (n) => String(n).padStart(2, "0");
    return `20261202-${p(Math.floor(clock / 3600) % 24)}:${p(Math.floor(clock / 60) % 60)}:${p(clock % 60)}${chance(2) ? ".250" : ""}`;
  };
  const ends = [["CLI", "BRK"], ["CLI", "BRK"], ["BRK", "CLI"], ["DESK", "BRK"], ["BRK", "DROP"]];
  function head(type, from, to, extra = []) {
    const key = `${from}>${to}`;
    let seq = (seqs.get(key) ?? 0) + 1;
    if (chance(25)) seq += 2;
    if (chance(40)) seq = Math.max(1, seq - 3);
    seqs.set(key, seq);
    const subs = from === "DESK" || chance(15) ? [[50, pick(["D1", "D2"])]] : [];
    const dup = chance(30) ? [[43, "Y"], [122, time()]] : [];
    return [[35, type], [49, from], [56, to], ...subs, [34, chance(60) ? "x" : String(seq)], ...dup, ...(chance(50) ? [] : [[52, time()]]), ...extra];
  }
  const add = (type, from, to, extra, version = begin) => lines.push(fixmsg(head(type, from, to, extra), version));
  const qty = () => pick(["100", "100", "40", "60", "2.5", "abc", "0"]);
  const px = () => pick(["10", "10.5", "11", "0.3333", "x", "101.25"]);
  for (let n = 0; n < count; n++) {
    const [from, to] = pick(ends);
    const kind = rnd(30);
    const o = orders.length && !chance(6) ? pick(orders) : null;
    if (kind === 0) add("A", from, to, [[98, "0"], [108, pick(["30", "5", "0", "abc"])], ...(chance(3) ? [[141, "Y"]] : [])]);
    else if (kind === 1) add("0", from, to, chance(2) ? [[112, pick(["T1", "T2"])]] : []);
    else if (kind === 2) add("1", from, to, [[112, pick(["T1", "T2", "T3"])]]);
    else if (kind === 3) add("2", from, to, [[7, String(1 + rnd(5))], [16, pick(["0", "9"])]]);
    else if (kind === 4) add("4", from, to, [[36, String(5 + rnd(20))], ...(chance(2) ? [[123, "Y"]] : [])]);
    else if (kind === 5) add("3", from, to, [[45, String(1 + rnd(9))], [371, "55"], [372, "D"], [373, pick(["1", "5", "99"])], [58, word("Required tag missing")]]);
    else if (kind === 6) add("j", from, to, [[45, String(1 + rnd(9))], [372, "D"], [380, pick(["3", "4"])], [58, word("Not supported")]]);
    else if (kind === 7) add("5", from, to, chance(2) ? [[58, word("bye")]] : []);
    else if (kind === 8) lines.push(pick(["noise line", "", "8=FIX.4.4|9=5|35=0|10=000|", "8=FIX.4.4|9=12|35=0|49=A|56=B", "35=0|10=000|"]));
    else if (kind === 9 && lines.length) lines.push(pick(lines));
    else if (kind <= 14 || o === null) {
      const id = `C${orders.length + 1}`;
      const order = { id, from: pick(["CLI", "DESK"]), symbol: pick(["AAA", "BBB", word("ZZZ")]), side: pick(["1", "2", "5"]), cum: 0, version: begin };
      orders.push(order);
      add("D", order.from, "BRK", [[11, id], [1, pick(["ACC1", "ACC2", word("ACC3")])], [55, order.symbol], [54, order.side], [38, "100"],
        [40, pick(["1", "2"])], [44, px()], ...(chance(5) ? [[59, "4"]] : []), [60, time()],
        ...(chance(6) ? [[453, "2"], [448, "P1"], [447, "D"], [452, "1"], [448, "P2"], [447, "D"], [452, "3"]] : []),
        ...(chance(8) ? [[5001, "custom"], [9999, "more"]] : [])]);
    } else if (kind <= 22) {
      const q = qty();
      const p = px();
      if (/^[0-9.]+$/.test(q)) o.cum += Number(q);
      execs += 1;
      const execId = chance(10) ? `E${Math.max(1, execs - 1)}` : `E${execs}`;
      const type = pick(["F", "F", "F", "0", "4", "5", "8", "H", "G", "I", "F"]);
      const old = o.version === "FIX.4.2";
      const typed = old
        ? [[20, type === "H" ? "1" : type === "G" ? "2" : type === "I" ? "3" : "0"], [150, type === "F" ? pick(["1", "2"]) : pick(["0", "4", "5", "8"])]]
        : [[150, type]];
      const refs = type === "H" || type === "G" ? [[19, `E${1 + rnd(Math.max(1, execs))}`]] : [];
      const report = [[11, o.id], ...(chance(8) ? [] : [[37, chance(12) ? "NONE" : `O-${o.id}`]]), [17, execId], ...typed, ...refs,
        [39, pick(["0", "1", "2", "4", "8", "C", "Z"])], [55, o.symbol], [54, o.side],
        ...(type === "0" || type === "4" ? [] : [[32, q], [31, p]]),
        [14, chance(6) ? "7" : String(o.cum)], [151, String(Math.max(0, 100 - o.cum))], [6, p],
        ...(type === "8" ? [[103, pick(["1", "3", "99"])], [58, word("No such symbol")]] : []),
        ...(chance(9) ? [[790, "S1"]] : [])];
      add("8", "BRK", o.from, report, o.version);
      if (chance(5)) add("8", "BRK", "DROP", report, o.version);
    } else if (kind === 23) add("F", o.from, "BRK", [[11, `X${n}`], [41, o.id], [55, o.symbol], [54, o.side], [38, "100"]], o.version);
    else if (kind === 24) add("9", "BRK", o.from, [[11, `X${n}`], [41, o.id], [37, `O-${o.id}`], [39, "8"], [434, "1"], [58, word("Too late")]], o.version);
    else if (kind === 25) {
      const id = `R${n}`;
      add("G", o.from, "BRK", [[11, id], [41, o.id], [55, o.symbol], [54, o.side], [38, pick(["120", "100", "50"])], [40, "2"], [44, px()]], o.version);
      if (chance(2)) orders.push({ ...o, id });
    } else if (kind === 26) add("H", o.from, "BRK", [[11, o.id], [790, pick(["S1", "S2"])], [55, o.symbol], [54, o.side]], o.version);
    else if (kind === 27) add("D", o.from, "BRK", [[11, o.id], [55, o.symbol], [54, o.side], [38, "100"], [40, "2"], [44, "10"]], pick(["FIX.4.2", "FIX.4.4", "FIX.5.0"]));
    else add(pick(["0", "8", "D"]), from, to, [[11, ""], [37, "NONE"], [41, o.id]]);
  }
  return lines.join(pick(["\n", "\n", "\r\n"])) + (chance(2) ? "\n" : "");
}

// orders, each sent, acknowledged and filled: 250 of them are 750 messages, four pages, and two pages of orders
function orderLog(count = 150) {
  const lines = [];
  let seqC = 0;
  let seqB = 0;
  const at = "20261202-09:00:00";
  for (let i = 1; i <= count; i++) {
    const id = `C${i}`;
    lines.push(
      fixmsg([[35, "D"], [49, "CLIENT"], [56, "BROKER"], [34, String((seqC += 1))], [52, at], [11, id], [1, i % 2 ? "ACC-A" : "ACC-B"], [55, "AAA"], [54, "1"], [38, "100"], [40, "2"], [44, "10"], [60, at]]),
      fixmsg([[35, "8"], [49, "BROKER"], [56, "CLIENT"], [34, String((seqB += 1))], [52, at], [11, id], [37, `O${i}`], [17, `A${i}`], [150, "0"], [39, "0"], [55, "AAA"], [54, "1"], [14, "0"], [151, "100"], [6, "0"]]),
      fixmsg([[35, "8"], [49, "BROKER"], [56, "CLIENT"], [34, String((seqB += 1))], [52, at], [11, id], [37, `O${i}`], [17, `F${i}`], [150, "F"], [39, "2"], [55, "AAA"], [54, "1"], [32, "100"], [31, "10"], [14, "100"], [151, "0"], [6, "10"]]),
    );
  }
  return lines.join("\n") + "\n";
}
const ORDERS = orderLog(250);
const SMALL = orderLog(2);
const MB = 1_048_576;

beforeEach(() => { workers = []; });

test("the page before any file: the button, the line about dropping, and no worker yet", async () => {
  await boot();
  expect(q("#open-button").textContent.trim()).toBe("Open a log file");
  expect(q("#open-button").type).toBe("button");
  expect(q("#file-input").type).toBe("file");
  const panel = q(".input-panel");
  expect(panel.textContent).toContain("or drop a file anywhere on this page");
  // above the textarea
  expect(q("#open-button").compareDocumentPosition(q("#paste")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(q("#cancel-button").textContent.trim()).toBe("Cancel");
  expect(q("#close-button").textContent.trim()).toBe("Close file");
  expect(shownEl("#file-note")).toBe(false);
  expect(workers.map((w) => w.posted)).toEqual([[]]);
  emptyPage();
});

test("Open a log file opens the file chooser", async () => {
  await boot();
  let clicks = 0;
  q("#file-input").click = () => { clicks += 1; };
  press("#open-button");
  expect(clicks).toBe(1);
  expect(workers.map((w) => w.posted)).toEqual([[]]);
});

test("a file chosen: one module worker of the page's own, the file handed to it, the page waiting", async () => {
  await boot();
  q("#paste").value = SMALL;
  press("#decode-button");
  expect(all("#decode article.card").length).toBe(6);
  const file = fileOf(ORDERS, "session.log", 95.9 * MB);
  choose(file);
  expect(workers.length).toBe(1);
  expect(workers[0].url).toMatch(/\/src\/worker\.js(\?|$)/);
  expect(workers[0].options).toEqual({ type: "module" });
  expect(workers[0].posted.length).toBe(1);
  expect(workers[0].posted[0].type).toBe("open");
  expect(workers[0].posted[0].files).toEqual([file]);
  expect(workers[0].posted[0].files[0]).toBe(file);
  // the page: the paste gone and locked, the earlier results cleared, the file named, progress and Cancel
  expect(q("#paste").value).toBe("");
  expect(q("#paste").disabled).toBe(true);
  expect(q("#decode-button").disabled).toBe(true);
  nothingShown();
  expect(shownEl("#file-line")).toBe(true);
  expect(q("#file-line").textContent).toContain("session.log, 95.9 MB");
  expect(q("#file-line").textContent).not.toContain("messages");
  expect(shownEl("#close-button")).toBe(false);
  expect(shownEl("#progress")).toBe(true);
  expect(shownEl("#cancel-button")).toBe(true);
});

test("progress: the step, the bytes read of the total, the messages, and the bar", async () => {
  await boot();
  expect(all("#progress #progress-bar .segment").length).toBe(20);
  choose(fileOf(SMALL, "session.log", 100_558_438));
  const w = last();
  w.answer({ type: "progress", step: "Reading", bytesRead: 0, bytesTotal: 100_558_438, messages: 0 });
  expect(q("#progress-text").textContent).toBe("Reading: 0 bytes of 95.9 MB, 0 messages");
  expect(doneSegments()).toBe(0);
  w.answer({ type: "progress", step: "Reading", bytesRead: 43_201_331, bytesTotal: 100_558_438, messages: 224_000 });
  expect(q("#progress-text").textContent).toBe("Reading: 41.2 MB of 95.9 MB, 224,000 messages");
  expect(doneSegments()).toBe(8);
  w.answer({ type: "progress", step: "Reading", bytesRead: 95_530_516, bytesTotal: 100_558_438, messages: 475_000 });
  expect(doneSegments()).toBe(18);
  w.answer({ type: "progress", step: "Reading", bytesRead: 2_560, bytesTotal: 100_558_438, messages: 1 });
  expect(q("#progress-text").textContent).toBe("Reading: 2.5 KB of 95.9 MB, 1 message");
  w.answer({ type: "progress", step: "Reading", bytesRead: 1_023, bytesTotal: 1_048_576, messages: 2 });
  expect(q("#progress-text").textContent).toBe("Reading: 1023 bytes of 1.0 MB, 2 messages");
  w.answer({ type: "progress", step: "Reading", bytesRead: 1, bytesTotal: 100_558_438, messages: 0 });
  expect(q("#progress-text").textContent).toBe("Reading: 1 byte of 95.9 MB, 0 messages");
  for (const step of ["Sessions", "Orders", "Preparing the page"]) {
    w.answer({ type: "progress", step, bytesRead: 100_558_438, bytesTotal: 100_558_438, messages: 500_000 });
    expect(q("#progress-text").textContent).toBe(`${step}: 95.9 MB of 95.9 MB, 500,000 messages`);
    expect(doneSegments()).toBe(20);
    expect(shownEl("#progress")).toBe(true);
  }
});

test("ready: the file line gets its messages, progress goes, the first view is asked and drawn", async () => {
  await boot();
  choose(fileOf(ORDERS, "session.log"));
  const w = last();
  w.answer({ type: "ready", file: "session.log", bytes: 100_558_438, messages: 500_000 });
  expect(q("#file-line").textContent).toContain("session.log, 95.9 MB, 500,000 messages");
  expect(shownEl("#close-button")).toBe(true);
  expect(shownEl("#progress")).toBe(false);
  expect(shownEl("#cancel-button")).toBe(false);
  expect(q("#paste").disabled).toBe(true);
  expect(w.posted.map((m) => m.type)).toEqual(["open", "view"]);
  const result = analyse(ORDERS);
  const { view, id } = w.posted[1];
  expect(present(result, view)).toEqual(present(result, undefined));
  nothingShown();
  // an answer to another question is dropped; the answer to this one is drawn
  w.answer({ type: "presented", id: "not asked", presented: present(result, { page: 2 }) });
  nothingShown();
  w.answer({ type: "presented", id, presented: present(result, view) });
  expect(all("#decode article.card").length).toBe(200);
  expect(q("#decode nav.pager span.page-info").textContent).toBe("Messages 1 to 200 of 750");
});

test("a file read by the real file work: every control gives the page the pasted log gives", async () => {
  // each step is done on the page with the file and on a page with the paste; the pages must be the same
  const steps = [
    () => {},
    () => press("#decode nav.pager button.page-next"),
    () => press("#decode nav.pager button.page-last"),
    () => filter("Account", "ACC-B"),
    () => press("#decode nav.pager button.page-next"),
    () => q("#summary button.order-pick").click(),
    () => q("#timeline button.order-link, #decode button.order-link").click(),
    () => q("#summary .order-story button").click(),
    () => press("#summary .filters button.clear-filters"),
    () => press("#summary nav.order-pager button.page-next"),
    () => q("#summary button.session-pick").click(),
    () => q("#summary button.session-pick").click(),
    () => press("#decode nav.pager button.page-first"),
  ];
  const viaFile = [];
  await boot({ real: true });
  choose(fileOf(ORDERS));
  await settle();
  expect(q("#file-line").textContent).toContain(`session.log, ${(utf8(ORDERS).length / 1024).toFixed(1)} KB, 750 messages`);
  let scrolls = 0;
  q(".results").scrollIntoView = () => { scrolls += 1; };
  let pasteScrolls = 0;
  for (const step of steps) {
    step();
    await settle();
    viaFile.push(results());
  }
  expect(workers.length).toBe(1);
  expect(last().posted.filter((m) => m.type === "open").length).toBe(1);

  await boot();
  q("#paste").value = ORDERS;
  press("#decode-button");
  q(".results").scrollIntoView = () => { pasteScrolls += 1; };
  for (const [i, step] of steps.entries()) {
    step();
    expect(viaFile[i], `step ${i}`).toEqual(results());
  }
  expect(workers.map((w) => w.posted)).toEqual([[]]);
  expect(all("#decode article.card").length).toBeGreaterThan(100);
  // a change of the page of messages brings the results back into view for a file as for a paste
  expect(pasteScrolls).toBeGreaterThanOrEqual(3);
  expect(scrolls).toBe(pasteScrolls);
});

test("answers that come late: only the answer to the latest question is drawn", async () => {
  await boot();
  choose(fileOf(ORDERS));
  const w = last();
  const result = analyse(ORDERS);
  w.answer({ type: "ready", file: "session.log", bytes: 1, messages: 750 });
  const first = w.posted.at(-1);
  w.answer({ type: "presented", id: first.id, presented: present(result, first.view) });
  press("#decode nav.pager button.page-next");
  const second = w.posted.at(-1);
  expect(second.type).toBe("view");
  expect(second.id).not.toBe(first.id);
  expect(present(result, second.view)).toEqual(present(result, { page: 2 }));
  // the page still shows page 1 until the answer comes; a second question is asked before it does
  expect(q("#decode nav.pager span.page-info").textContent).toBe("Messages 1 to 200 of 750");
  press("#decode nav.pager button.page-last");
  const third = w.posted.at(-1);
  expect(present(result, third.view)).toEqual(present(result, { page: 4 }));
  w.answer({ type: "presented", id: second.id, presented: present(result, second.view) });
  expect(q("#decode nav.pager span.page-info").textContent).toBe("Messages 1 to 200 of 750");
  w.answer({ type: "presented", id: third.id, presented: present(result, third.view) });
  expect(q("#decode nav.pager span.page-info").textContent).toBe("Messages 601 to 750 of 750");
  // the view that is posted is a copy: changing it later does not change what was asked
  expect(present(result, second.view)).toEqual(present(result, { page: 2 }));
});

test("a session rule on a file: the rule goes to the worker, progress shows, and the first page is asked again", async () => {
  let seed = 400;
  let text;
  let paste;
  for (; seed < 520; seed++) {
    text = generated(seed);
    paste = analyse(text);
    if (paste.pairs.some((p) => p.basis !== "single")) break;
  }
  await boot({ real: true });
  choose(fileOf(text));
  await settle();
  const w = last();
  // an order is picked first: the rule leaves it, as it does for a paste
  q("#summary button.order-pick").click();
  await settle();
  expect(q("#summary .order-story")).not.toBe(null);
  const button = q("#summary button.pair-switch");
  expect(button).not.toBe(null);
  button.click();
  const rules = w.posted.at(-1);
  expect(rules.type).toBe("rules");
  expect(Object.keys(rules.sessionRules).length).toBe(1);
  expect(shownEl("#progress")).toBe(true);
  expect(shownEl("#cancel-button")).toBe(true);
  await settle();
  expect(shownEl("#progress")).toBe(false);
  expect(w.posted.at(-1).type).toBe("view");
  const viaFile = results();
  q("#summary button.pair-switch").click();
  await settle();
  const back = results();

  await boot();
  q("#paste").value = text;
  press("#decode-button");
  q("#summary button.order-pick").click();
  q("#summary button.pair-switch").click();
  const place = (r) => JSON.stringify(r).replace(/ at (position \d+|line \d+, column \d+)/g, " at PLACE");
  expect(place(viaFile)).toBe(place(results()));
  q("#summary button.pair-switch").click();
  expect(place(back)).toBe(place(results()));
});

test("the session rules of one file are not carried to the next", async () => {
  await boot({ real: true });
  const keys = [];
  for (let seed = 400; seed < 520 && new Set(keys).size < 2; seed++) {
    const text = generated(seed);
    if (!analyse(text).pairs.some((p) => p.basis !== "single")) continue;
    choose(fileOf(text, `${seed}.log`));
    await settle();
    q("#summary button.pair-switch").click();
    const rules = live().at(-1).posted.at(-1);
    expect(rules.type).toBe("rules");
    expect(Object.keys(rules.sessionRules).length, `file ${keys.length + 1}`).toBe(1);
    keys.push(Object.keys(rules.sessionRules)[0]);
    await settle();
  }
  // the files had sessions of different names, so a rule carried over would have been seen
  expect(new Set(keys).size).toBe(2);
});

test("Cancel while reading: the worker is ended and the page is empty again at once; the next file gets a new worker", async () => {
  await boot();
  choose(fileOf(ORDERS, "one.log"));
  const first = last();
  first.answer({ type: "progress", step: "Reading", bytesRead: 10, bytesTotal: 100, messages: 3 });
  press("#cancel-button");
  // since FXL-88 the worker is asked to close; the next file ends it
  expect(first.posted.at(-1)).toEqual({ type: "close" });
  expect(first.terminated).toBe(false);
  emptyPage();
  expect(shownEl("#file-note")).toBe(false);
  // the paste works again
  q("#paste").value = SMALL;
  press("#decode-button");
  expect(all("#decode article.card").length).toBe(6);
  choose(fileOf(ORDERS, "two.log"));
  expect(first.terminated).toBe(true);
  expect(workers.length).toBe(2);
  expect(last().terminated).toBe(false);
  expect(last().posted.map((m) => m.type)).toEqual(["open"]);
  expect(q("#file-line").textContent).toContain("two.log");
  nothingShown();
});

test("Cancel while a session rule is worked: the same", async () => {
  let seed = 400;
  let text;
  let result;
  for (; seed < 520; seed++) {
    text = generated(seed);
    result = analyse(text);
    if (result.pairs.some((p) => p.basis !== "single")) break;
  }
  await boot();
  choose(fileOf(text));
  const w = last();
  w.answer({ type: "ready", file: "session.log", bytes: 1, messages: 750 });
  const asked = w.posted.at(-1);
  w.answer({ type: "presented", id: asked.id, presented: present(result, asked.view) });
  // the rule is switched on the page: only then is a session rule being worked
  q("#summary button.pair-switch").click();
  expect(w.posted.at(-1).type).toBe("rules");
  w.answer({ type: "progress", step: "Sessions", bytesRead: 1, bytesTotal: 1, messages: 750 });
  expect(shownEl("#cancel-button")).toBe(true);
  press("#cancel-button");
  expect(w.posted.at(-1)).toEqual({ type: "close" });
  expect(w.terminated).toBe(false);
  emptyPage();
  w.answer({ type: "closed" });
  expect(w.terminated).toBe(false);
  expect(workers.length).toBe(1);
});

test("Close file: the page is empty again, what comes late for the closed file is not shown, the next file is read", async () => {
  await boot();
  choose(fileOf(ORDERS));
  const w = last();
  const result = analyse(ORDERS);
  w.answer({ type: "ready", file: "session.log", bytes: 1, messages: 750 });
  const asked = w.posted.at(-1);
  w.answer({ type: "presented", id: asked.id, presented: present(result, asked.view) });
  press("#decode nav.pager button.page-next");
  const late = w.posted.at(-1);
  press("#close-button");
  emptyPage();
  w.answer({ type: "presented", id: late.id, presented: present(result, late.view) });
  emptyPage();
  q("#paste").value = SMALL;
  press("#decode-button");
  expect(all("#decode article.card").length).toBe(6);
  choose(fileOf(SMALL, "next.log"));
  const now = live().at(-1);
  expect(now.posted.at(-1).type).toBe("open");
  expect(now.posted.at(-1).files[0].name).toBe("next.log");
  expect(q("#file-line").textContent).toContain("next.log");
  expect(q("#paste").value).toBe("");
  nothingShown();
});

test("a file opened while another is being read: the reading is ended and the new file read", async () => {
  await boot();
  choose(fileOf(ORDERS, "one.log"));
  const first = last();
  choose(fileOf(SMALL, "two.log"));
  expect(first.terminated).toBe(true);
  expect(workers.length).toBe(2);
  expect(last().posted.map((m) => [m.type, m.files[0].name])).toEqual([["open", "two.log"]]);
  expect(q("#file-line").textContent).toContain("two.log");
  expect(q("#file-line").textContent).not.toContain("one.log");
});

test("a file opened while another is shown: the old results go at once and the view starts over", async () => {
  await boot({ real: true });
  choose(fileOf(ORDERS, "one.log"));
  await settle();
  filter("Account", "ACC-B");
  await settle();
  press("#decode nav.pager button.page-next");
  await settle();
  choose(fileOf(SMALL, "two.log"));
  nothingShown();
  expect(q("#file-line").textContent).not.toContain("one.log");
  await settle();
  expect(q("#file-line").textContent).toContain("two.log");
  const viaFile = results();
  await boot();
  q("#paste").value = SMALL;
  press("#decode-button");
  expect(viaFile).toEqual(results());
});

test("refused: the reason is shown as text, nothing of the file is, and the page is free again", async () => {
  await boot();
  q("#paste").value = SMALL;
  press("#decode-button");
  const name = "<img src=x onerror=alert(1)>.gz";
  choose(fileOf("x", name));
  const w = last();
  w.answer({ type: "refused", reason: `${name} is a gzip file. FIX Lens cannot read it yet.`, file: name, bytes: 1, messages: 0 });
  emptyPage();
  expect(shownEl("#file-note")).toBe(true);
  expect(q("#file-note").textContent).toBe(`${name} is a gzip file. FIX Lens cannot read it yet.`);
  expect(all("main img").length).toBe(0);
  // the note goes when a file is opened
  choose(fileOf(SMALL, "ok.log"));
  expect(shownEl("#file-note")).toBe(false);
  const limit = "Log has 14000000 bytes and 500001 message candidates; split the log into smaller chunks.";
  live().at(-1).answer({ type: "refused", reason: limit, file: "ok.log", bytes: 14_000_000, messages: 500_001 });
  emptyPage();
  expect(q("#file-note").textContent).toBe(limit);
});

test("failed, and a worker that breaks: the text is shown as it is and the page is empty again", async () => {
  await boot();
  choose(fileOf(SMALL));
  last().answer({ type: "failed", text: "The file could not be read: session.log" });
  emptyPage();
  expect(shownEl("#file-note")).toBe(true);
  expect(q("#file-note").textContent).toBe("The file could not be read: session.log");
  choose(fileOf(SMALL, "again.log"));
  expect(shownEl("#file-note")).toBe(false);
  const w = live().at(-1);
  expect(w.posted.at(-1).files[0].name).toBe("again.log");
  w.fail("worker.js could not be loaded");
  emptyPage();
  expect(q("#file-note").textContent).toBe("FIX Lens could not read the log because of an unexpected error.");
  // after a worker broke, the next file gets one that works
  choose(fileOf(SMALL, "third.log"));
  const next = live().at(-1);
  expect(next).not.toBe(w);
  expect(next.posted.at(-1).files[0].name).toBe("third.log");
});

test("the name of a file is shown as text", async () => {
  await boot();
  const name = '<b id="x">bold</b>&amp;"quoted".log';
  choose(fileOf(SMALL, name));
  expect(q("#file-line").textContent).toContain(name);
  last().answer({ type: "ready", file: name, bytes: 2048, messages: 6 });
  expect(q("#file-line").textContent).toContain(`${name}, 2.0 KB, 6 messages`);
  expect(q("#x")).toBe(null);
  expect(all("#file-line b").length).toBe(0);
});

test("no file at all (the chooser closed without a choice) is nothing", async () => {
  await boot();
  choose();
  expect(workers.map((w) => w.posted)).toEqual([[]]);
  expect(shownEl("#file-note")).toBe(false);
});

test("dropping: the page shows a frame while a file is dragged over it, and a dropped file is opened", async () => {
  await boot();
  const file = fileOf(SMALL, "dropped.log");
  const over = drag("dragover", [file]);
  expect(over.defaultPrevented).toBe(true);
  expect(document.body.classList.contains("dragging")).toBe(true);
  drag("dragleave", [file]);
  expect(document.body.classList.contains("dragging")).toBe(false);
  drag("dragover", [file]);
  const dropped = drag("drop", [file]);
  expect(dropped.defaultPrevented).toBe(true);
  expect(document.body.classList.contains("dragging")).toBe(false);
  expect(workers.length).toBe(1);
  expect(last().posted[0].files[0]).toBe(file);
  expect(q("#file-line").textContent).toContain("dropped.log");
  // the frame is drawn by the stylesheet, as a dashed line
  expect(readFileSync("styles.css", "utf8")).toMatch(/\.dragging[^{]*\{[^}]*dashed/);
});

test("text dragged over the page is not a file: no frame, and the browser does with it what it does", async () => {
  await boot();
  const over = drag("dragover", [], ["text/plain"]);
  expect(over.defaultPrevented).toBe(false);
  expect(document.body.classList.contains("dragging")).toBe(false);
  const dropped = drag("drop", [], ["text/plain"]);
  expect(dropped.defaultPrevented).toBe(false);
  expect(workers.map((w) => w.posted)).toEqual([[]]);
});

test("the theme switch does not take the frame away, nor the frame the theme", async () => {
  await boot();
  drag("dragover", [fileOf(SMALL)]);
  press("#theme-button");
  expect(document.body.classList.contains("dragging")).toBe(true);
  expect(document.documentElement.className).toMatch(/theme-(dark|light)/);
});

// ---- the checks of the source (AC-023, AC-107) ----
function stripComments(s) {
  let prev;
  do {
    prev = s;
    s = s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");
  } while (s !== prev);
  return s;
}
function srcFiles(dir = "src") {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? srcFiles(p) : p.endsWith(".js") ? [p] : [];
  });
}
const OWN_WORKER = /new\s+Worker\s*\(\s*new\s+URL\s*\(\s*(['"])\.\/worker\.js\1\s*,\s*import\.meta\.url\s*\)\s*,\s*\{\s*type\s*:\s*(['"])module\2\s*,?\s*\}\s*\)/g;

test("the only worker is the page's own module worker, made in main.js; nothing is loaded from elsewhere", () => {
  let made = 0;
  for (const f of srcFiles()) {
    const code = stripComments(readFileSync(f, "utf8"));
    const own = code.match(OWN_WORKER) ?? [];
    if (f.replaceAll("\\", "/") !== "src/main.js") expect([f, own.length]).toEqual([f, 0]);
    made += own.length;
    const rest = code.replace(OWN_WORKER, "");
    for (const re of [/\bWorker\s*\(/, /SharedWorker/, /serviceWorker/, /importScripts/, /\bfetch\b/, /XMLHttpRequest/, /WebSocket/,
      /EventSource/, /sendBeacon/, /\blocalStorage\b/, /\bsessionStorage\b/, /\bindexedDB\b/, /\bcaches\b/, /createObjectURL/, /\bFileReader\b/]) {
      expect([f, String(re), re.test(rest)]).toEqual([f, String(re), false]);
    }
  }
  expect(made).toBe(1);
});

test("the policy of the page is unchanged, and it lets the page's own worker run", () => {
  const html = readFileSync("index.html", "utf8");
  // since FXL-91 the page names the sources of the header; the worker is allowed by worker-src 'self'
  expect(html).toContain(`content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"`);
  expect(html).not.toMatch(/unsafe|data:|blob:/);
});
