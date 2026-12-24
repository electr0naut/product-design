// @vitest-environment jsdom
// FXL-66: what a file keeps between views, and how long the worker lives (design sections 56 and 57;
// AC-109, AC-123). The page parts reuse the stand-in for `Worker` of the FXL-65 tests. That every view of a
// file is still the page the pasted log gives is checked by the FXL-64 tests, which ask many views of one
// opened file in turn. Runs from the repo root.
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

// ---- the worker is kept until Cancel (section 57) ----

test("Close file ends the worker: the next file goes to a new one", async () => {
  await boot();
  choose(fileOf(ORDERS));
  const w = last();
  const result = analyse(ORDERS);
  w.answer({ type: "ready", file: "session.log", bytes: 1, messages: 750 });
  const asked = w.posted.at(-1);
  w.answer({ type: "presented", id: asked.id, presented: present(result, asked.view) });
  press("#close-button");
  emptyPage();
  // since FXL-88 the worker is asked to close; a file opened before it answers ends it
  expect(w.posted.at(-1)).toEqual({ type: "close" });
  expect(w.terminated).toBe(false);
  choose(fileOf(SMALL, "next.log"));
  expect(w.terminated).toBe(true);
  expect(workers.length).toBe(2);
  expect(last().posted.at(-1).type).toBe("open");
  expect(last().posted.at(-1).files[0].name).toBe("next.log");
});

test("a file opened while another is shown and a page is still asked: the worker is kept, the late page is not drawn", async () => {
  await boot();
  choose(fileOf(ORDERS, "one.log"));
  const w = last();
  const result = analyse(ORDERS);
  w.answer({ type: "ready", file: "one.log", bytes: 1, messages: 750 });
  const asked = w.posted.at(-1);
  w.answer({ type: "presented", id: asked.id, presented: present(result, asked.view) });
  press("#decode nav.pager button.page-next");
  const late = w.posted.at(-1);
  expect(late.type).toBe("view");
  choose(fileOf(SMALL, "two.log"));
  expect(w.terminated).toBe(false);
  expect(workers.length).toBe(1);
  expect([w.posted.at(-1).type, w.posted.at(-1).files[0].name]).toEqual(["open", "two.log"]);
  w.answer({ type: "presented", id: late.id, presented: present(result, late.view) });
  nothingShown();
  expect(q("#file-line").textContent).toContain("two.log");
  expect(shownEl("#progress")).toBe(true);
});

test("failed while a page is asked: the page is empty again and the worker is kept", async () => {
  await boot();
  choose(fileOf(ORDERS));
  const w = last();
  const result = analyse(ORDERS);
  w.answer({ type: "ready", file: "session.log", bytes: 1, messages: 750 });
  const asked = w.posted.at(-1);
  w.answer({ type: "presented", id: asked.id, presented: present(result, asked.view) });
  press("#decode nav.pager button.page-next");
  w.answer({ type: "failed", text: "The file could not be read: session.log" });
  emptyPage();
  expect(q("#file-note").textContent).toBe("The file could not be read: session.log");
  expect(w.terminated).toBe(false);
  choose(fileOf(SMALL, "again.log"));
  expect(workers.length).toBe(1);
  expect(w.posted.at(-1).files[0].name).toBe("again.log");
});

test("Cancel, a file opened during reading and a worker that breaks still end it", async () => {
  await boot();
  choose(fileOf(ORDERS, "one.log"));
  const first = last();
  press("#cancel-button");
  expect(first.posted.at(-1)).toEqual({ type: "close" });
  expect(first.terminated).toBe(false);
  choose(fileOf(ORDERS, "two.log"));
  expect(first.terminated).toBe(true);
  const second = last();
  choose(fileOf(SMALL, "three.log"));
  expect(second.terminated).toBe(true);
  const third = last();
  third.fail("worker.js could not be loaded");
  expect(third.terminated).toBe(true);
  expect(workers.length).toBe(3);
});

// ---- what does not depend on the view is worked out once per result (AC-123) ----

function bigFile(count) {
  const bytes = utf8(orderLog(count / 3));
  return { name: "big.log", size: bytes.length, slice: (a = 0, b = bytes.length) => ({ arrayBuffer: async () => bytes.slice(a, b).buffer }) };
}

test("60,000 messages: a later page is answered in under a sixtieth of the time the file took to open", async () => {
  const posts = [];
  const work = createFileWork((message) => posts.push(message));
  const started = performance.now();
  await work.handle({ type: "open", files: [bigFile(60_000)] });
  const opening = performance.now() - started;
  expect(posts.filter((p) => p.type === "ready").map((p) => p.messages)).toEqual([60_000]);
  await work.handle({ type: "view", view: { page: 1 }, id: 1 });
  // the best of three later pages: one slow turn on a busy machine is not a slow view
  let best = Infinity;
  for (const [id, view] of [[2, { page: 2 }], [3, { page: 3, orderPage: 2 }], [4, { page: 150 }]]) {
    const start = performance.now();
    await work.handle({ type: "view", view, id });
    best = Math.min(best, performance.now() - start);
  }
  expect(posts.filter((p) => p.type === "presented").map((p) => p.id)).toEqual([1, 2, 3, 4]);
  expect(posts.filter((p) => p.type === "failed")).toEqual([]);
  // today a later page takes about a twenty-third of the opening; kept parts make it about a 150th
  expect(best).toBeLessThan(opening / 60);
}, 300_000);

test("kept parts follow the result: a session rule and back, and a second file, give their own pages", async () => {
  const text = orderLog(400);
  const other = orderLog(20);
  const pasteOf = (t) => present(analyse(t), { page: 2 });
  const posts = [];
  const work = createFileWork((message) => posts.push(structuredClone(message)));
  const ask = async (view, id) => {
    await work.handle({ type: "view", view, id });
    return posts.filter((p) => p.type === "presented" && p.id === id).at(-1).presented;
  };
  const fileOfText = (t, name) => { const b = utf8(t); return { name, size: b.length, slice: (a = 0, e = b.length) => ({ arrayBuffer: async () => b.slice(a, e).buffer }) }; };
  await work.handle({ type: "open", files: [fileOfText(text, "one.log")] });
  const first = await ask({ page: 2 }, "a");
  expect(first.stats).toEqual(pasteOf(text).stats);
  expect(first.trades).toEqual(pasteOf(text).trades);
  await work.handle({ type: "open", files: [fileOfText(other, "two.log")] });
  const second = await ask({ page: 1 }, "b");
  expect(second.stats).toEqual(present(analyse(other), { page: 1 }).stats);
  expect(second.trades).toEqual(present(analyse(other), { page: 1 }).trades);
  expect(second.cards.length).toBe(60);
}, 120_000);
