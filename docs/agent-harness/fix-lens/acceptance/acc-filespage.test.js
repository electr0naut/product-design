// @vitest-environment jsdom
// FXL-69: several files on the page (design sections 63 and 65; AC-113, AC-114, AC-117, AC-118). `src/main.js`
// runs on the page of `index.html` with the stand-in for `Worker` of FXL-65: answered by hand, or running the
// real file work on what the page posts. Runs from the repo root.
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

const T = (n, time, extra = []) => fixmsg([[35, "0"], [49, "CLI"], [56, "BRK"], [34, String(n)], ...(time ? [[52, time]] : []), ...extra]);
const fileAt = (text, name, lastModified) => ({ ...fileOf(text, name), lastModified });
const rows = () => all("#files li");
const rowText = (row) => row.querySelector("span").textContent;
const rowButtons = (row) => [...row.querySelectorAll("button")].map((b) => b.textContent);
const readyOf = (files, extra = {}) => ({ type: "ready", file: files.length === 1 ? files[0].name : `${files.length} files`,
  bytes: files.reduce((n, f) => n + f.bytes, 0), messages: files.reduce((n, f) => n + f.messages, 0), files, duplicates: [], ...extra });
const ENTRIES = [
  { name: "z.log", bytes: 2048, messages: 6, first: "20261202-09:00:01", last: "20261202-09:00:04.250" },
  { name: "a.log", bytes: 1536, messages: 1, first: "20261202-09:00:05", last: "20261202-09:00:05" },
  { name: "<b>m</b>.log", bytes: 100, messages: 0, first: null, last: null },
];

test("several files chosen or dropped: one open with all of them, in the order given, and the set named", async () => {
  await boot();
  const files = [fileOf(SMALL, "b.log", 2 * MB), fileOf(SMALL, "a.log", MB), fileOf(SMALL, "c.log", MB / 2)];
  choose(...files);
  expect(workers.length).toBe(1);
  expect(workers[0].posted.length).toBe(1);
  expect(workers[0].posted[0].type).toBe("open");
  expect(workers[0].posted[0].files.length).toBe(3);
  files.forEach((file, i) => expect(workers[0].posted[0].files[i]).toBe(file));
  expect(shownEl("#file-note")).toBe(false);
  expect(q("#file-line").textContent).toContain("3 files, 3.5 MB");
  expect(shownEl("#progress")).toBe(true);
  expect(shownEl("#files")).toBe(false);
  expect(q("#paste").disabled).toBe(true);
  nothingShown();
  await boot();
  const dropped = [fileOf(SMALL, "x.log"), fileOf(SMALL, "y.log")];
  drag("drop", dropped);
  expect(workers[0].posted.map((p) => p.type)).toEqual(["open"]);
  expect(workers[0].posted[0].files).toEqual(dropped);
  expect(q("#file-line").textContent).toContain(`2 files, ${((SMALL.length * 2) / 1024).toFixed(1)} KB`);
  // a file chosen alone is named as before
  await boot();
  choose(fileOf(SMALL, "one.log", 95.9 * MB));
  expect(q("#file-line").textContent).toContain("one.log, 95.9 MB");
});

test("ready with several files: the list of files in the order read, each with Earlier and Later where it can move", async () => {
  await boot();
  choose(fileOf(SMALL, "a.log"), fileOf(SMALL, "z.log"), fileOf(SMALL, "<b>m</b>.log"));
  const w = last();
  w.answer(readyOf(ENTRIES));
  expect(q("#file-label").textContent).toBe("3 files, 3.6 KB, 7 messages");
  expect(shownEl("#files")).toBe(true);
  expect(rows().map(rowText)).toEqual([
    "z.log, 2.0 KB, 6 messages, 20261202-09:00:01 to 20261202-09:00:04.250",
    "a.log, 1.5 KB, 1 message, 20261202-09:00:05 to 20261202-09:00:05",
    "<b>m</b>.log, 100 bytes, 0 messages, - to -",
  ]);
  expect(all("#files b").length).toBe(0);
  expect(rows().map(rowButtons)).toEqual([["Later"], ["Earlier", "Later"], ["Earlier"]]);
  expect(w.posted.map((p) => p.type)).toEqual(["open", "view"]);
  // one file: no list
  await boot();
  choose(fileOf(SMALL, "one.log"));
  last().answer(readyOf([ENTRIES[0]]));
  expect(shownEl("#files")).toBe(false);
  expect(rows().length).toBe(0);
});

test("Earlier and Later: the new order goes to the worker, and the set is read again from a new start", async () => {
  await boot();
  choose(fileOf(SMALL, "a.log"), fileOf(SMALL, "z.log"), fileOf(SMALL, "<b>m</b>.log"));
  const w = last();
  w.answer(readyOf(ENTRIES));
  w.answer({ type: "presented", id: w.posted[1].id, presented: present(analyse(SMALL), undefined) });
  expect(all("#decode article.card").length).toBe(6);
  rows()[0].querySelector("button").click();
  expect(w.posted.at(-1)).toEqual({ type: "order", order: [1, 0, 2] });
  // the page while the set is read again: nothing shown, progress and Cancel, no list, no Close, the paste locked
  nothingShown();
  expect(shownEl("#progress")).toBe(true);
  expect(shownEl("#cancel-button")).toBe(true);
  expect(shownEl("#files")).toBe(false);
  expect(shownEl("#close-button")).toBe(false);
  expect(shownEl("#file-note")).toBe(false);
  expect(q("#paste").disabled).toBe(true);
  w.answer({ type: "progress", step: "Reading a.log", bytesRead: 0, bytesTotal: 3684, messages: 0 });
  expect(q("#progress-text").textContent).toBe("Reading a.log: 0 bytes of 3.6 KB, 0 messages");
  const again = [ENTRIES[1], ENTRIES[0], ENTRIES[2]];
  w.answer(readyOf(again));
  expect(rows().map((r) => rowText(r).split(",")[0])).toEqual(["a.log", "z.log", "<b>m</b>.log"]);
  expect(shownEl("#progress")).toBe(false);
  expect(shownEl("#close-button")).toBe(true);
  const asked = w.posted.at(-1);
  expect(asked.type).toBe("view");
  expect(asked.view).toEqual({ orderId: null, orderMessage: null, filters: {}, page: 1, orderPage: 1 });
  // the last row's Earlier
  w.answer({ type: "presented", id: asked.id, presented: present(analyse(SMALL), undefined) });
  rows()[2].querySelectorAll("button")[0].click();
  expect(w.posted.at(-1)).toEqual({ type: "order", order: [0, 2, 1] });
  // while it is read, the buttons are gone, and a late page of the set before is not drawn
  w.answer({ type: "presented", id: asked.id, presented: present(analyse(SMALL), undefined) });
  nothingShown();
});

test("Cancel while the set is read again: the worker is ended and the page is empty", async () => {
  await boot();
  choose(fileOf(SMALL, "a.log"), fileOf(SMALL, "z.log"));
  const w = last();
  w.answer(readyOf(ENTRIES.slice(0, 2)));
  rows()[0].querySelector("button").click();
  expect(w.posted.at(-1).type).toBe("order");
  press("#cancel-button");
  // since FXL-88 the worker is asked to close; the next file ends it
  expect(w.posted.at(-1)).toEqual({ type: "close" });
  expect(w.terminated).toBe(false);
  emptyPage();
  expect(shownEl("#files")).toBe(false);
  choose(fileOf(SMALL, "next.log"));
  expect(w.terminated).toBe(true);
  expect(workers.length).toBe(2);
  expect(live().length).toBe(1);
});

test("session rules are cleared when the order changes, and the page says so; with none, nothing is said", async () => {
  // two sessions that share CompIDs and differ by SubID: the analysis offers a rule for the pair
  const msg = (n, sub, time) => fixmsg([[35, "0"], [49, "CLI"], [56, "BRK"], [50, sub], [34, String(n)], [52, time]]);
  const a = fileAt([1, 2, 3].map((n) => msg(n, "D1", `20261202-09:00:0${n}`)).join("\n") + "\n", "a.log", 1);
  const b = fileAt([1, 2, 3].map((n) => msg(n, "D2", `20261202-09:00:0${n + 3}`)).join("\n") + "\n", "b.log", 2);
  await boot({ real: true });
  choose(b, a);
  await settle();
  expect(rows().map((r) => rowText(r).split(",")[0])).toEqual(["a.log", "b.log"]);
  const switches = all("#summary button.pair-switch");
  expect(switches.length).toBeGreaterThan(0);
  switches[0].click();
  await settle();
  expect(last().posted.map((p) => p.type)).toContain("rules");
  rows()[0].querySelector("button.file-later, button").click();
  expect(last().posted.at(-1)).toEqual({ type: "order", order: [1, 0] });
  expect(shownEl("#file-note")).toBe(true);
  expect(q("#file-note").textContent).toBe("Session rules were cleared because the order of the files changed");
  await settle();
  expect(rows().map((r) => rowText(r).split(",")[0])).toEqual(["b.log", "a.log"]);
  expect(all("#summary button.pair-switch").length).toBe(switches.length);
  // the rule went to the worker no more: the next view has the analysis without it
  expect(last().posted.filter((p) => p.type === "rules").length).toBe(1);
  // the note stays until the page is left, and no rule: no note
  rows()[0].querySelector("button").click();
  expect(shownEl("#file-note")).toBe(false);
  await settle();
  expect(rows().map((r) => rowText(r).split(",")[0])).toEqual(["a.log", "b.log"]);
});

test("a damaged gzip file: its words, and a button that reads the other files of the set", async () => {
  await boot();
  const files = [fileOf(SMALL, "a.log"), fileOf(SMALL, "bad.log.gz", 4096), fileOf(SMALL, "c.log")];
  choose(...files);
  const w = last();
  w.answer({ type: "refused", reason: "bad.log.gz is damaged and cannot be read", file: "bad.log.gz", bytes: 4096, messages: 0, damaged: true, others: 2 });
  expect(q("#file-note").textContent).toBe("bad.log.gz is damaged and cannot be read");
  expect(shownEl("#read-others")).toBe(true);
  expect(q("#read-others").textContent).toBe("Read the other files");
  expect(shownEl("#file-line")).toBe(false);
  nothingShown();
  press("#read-others");
  expect(w.posted.at(-1).type).toBe("open");
  expect(w.posted.at(-1).files.length).toBe(2);
  expect(w.posted.at(-1).files[0]).toBe(files[0]);
  expect(w.posted.at(-1).files[1]).toBe(files[2]);
  expect(shownEl("#read-others")).toBe(false);
  expect(q("#file-line").textContent).toContain("2 files");
  // alone: no other files, no button
  await boot();
  choose(fileOf(SMALL, "bad.log.gz", 4096));
  last().answer({ type: "refused", reason: "bad.log.gz is damaged and cannot be read", file: "bad.log.gz", bytes: 4096, messages: 0, damaged: true, others: 0 });
  expect(q("#file-note").textContent).toBe("bad.log.gz is damaged and cannot be read");
  expect(shownEl("#read-others")).toBe(false);
  // a refusal that is not of a damaged file has no button either
  await boot();
  choose(fileOf(SMALL, "a.log"), fileOf(SMALL, "core.bin"));
  last().answer({ type: "refused", reason: "core.bin is not a text file.", file: "core.bin", bytes: SMALL.length, messages: 0 });
  expect(shownEl("#read-others")).toBe(false);
  // and the button goes when the page is left another way
  await boot();
  choose(fileOf(SMALL, "a.log"), fileOf(SMALL, "bad.log.gz", 4096));
  last().answer({ type: "refused", reason: "bad.log.gz is damaged and cannot be read", file: "bad.log.gz", bytes: 4096, messages: 0, damaged: true, others: 1 });
  expect(shownEl("#read-others")).toBe(true);
  choose(fileOf(SMALL, "new.log"));
  expect(shownEl("#read-others")).toBe(false);
});

test("with several files each card names its file and line, and a File filter narrows to one file", async () => {
  const noise = "a line of a log that holds no message at all\n".repeat(1500);
  const bad = T(3, "20261202-09:00:06").replace(/10=\d{3}\|$/, "10=999|");
  const z = fileAt(`${T(1, "20261202-09:00:01")}\n${T(2, "20261202-09:00:02")}\n`, "z.log", 1);
  const a = fileAt(`${noise}${T(1, "20261202-09:00:05")}\n${bad}\n`, "a.log", 2);
  await boot({ real: true });
  choose(a, z);
  await settle();
  expect(rows().map((r) => rowText(r).split(",")[0])).toEqual(["z.log", "a.log"]);
  const places = () => all("#decode article.card").map((c) => c.querySelector(".card-place")?.textContent ?? null);
  expect(places()).toEqual(["z.log, line 1", "z.log, line 2", "a.log, line 1,501", "a.log, line 1,502"]);
  // under the title of each card, as text
  for (const card of all("#decode article.card")) {
    expect(card.querySelector(".card-place").previousElementSibling.matches("header")).toBe(true);
  }
  const fileSelect = all("#summary div.filters label.filter").find((l) => l.querySelector("span").textContent === "File");
  expect(fileSelect).toBeTruthy();
  expect([...fileSelect.querySelectorAll("option")].map((o) => o.textContent)).toEqual(["All", "z.log", "a.log"]);
  filter("File", "a.log");
  await settle();
  expect(places()).toEqual(["a.log, line 1,501"]);
  expect(last().posted.at(-1).view.filters).toEqual({ file: "a.log" });
  filter("File", "All");
  await settle();
  expect(places().length).toBe(4);
});

test("two files of one name are two choices of the File filter", async () => {
  await boot({ real: true });
  choose(fileAt(`${T(1, "20261202-09:00:01")}\n`, "app.log", 1), fileAt(`${T(1, "20261202-09:00:02")}\n${T(2, "20261202-09:00:03")}\n`, "app.log", 2));
  await settle();
  const fileSelect = all("#summary div.filters label.filter").find((l) => l.querySelector("span").textContent === "File");
  expect([...fileSelect.querySelectorAll("option")].map((o) => o.textContent)).toEqual(["All", "app.log", "app.log (2)"]);
  filter("File", "app.log (2)");
  await settle();
  expect(all("#decode article.card .card-place").map((p) => p.textContent)).toEqual(["app.log (2), line 1", "app.log (2), line 2"]);
});

test("one file, and a paste: no file on the cards and no File filter", async () => {
  const text = `${T(1, "20261202-09:00:01")}\n${T(2, "20261202-09:00:02")}\n`;
  await boot({ real: true });
  choose(fileOf(text, "one.log"));
  await settle();
  expect(all("#decode article.card").length).toBe(2);
  expect(all(".card-place").length).toBe(0);
  expect(all("#summary label.filter span").map((s) => s.textContent)).not.toContain("File");
  expect(shownEl("#files")).toBe(false);
  await boot();
  q("#paste").value = text;
  press("#decode-button");
  expect(all("#decode article.card").length).toBe(2);
  expect(all(".card-place").length).toBe(0);
  expect(all("#summary label.filter span").map((s) => s.textContent)).not.toContain("File");
});

test("Close file after several: the list goes with the rest", async () => {
  await boot();
  choose(fileOf(SMALL, "a.log"), fileOf(SMALL, "z.log"));
  last().answer(readyOf(ENTRIES.slice(0, 2)));
  expect(shownEl("#files")).toBe(true);
  press("#close-button");
  emptyPage();
  expect(shownEl("#files")).toBe(false);
  expect(rows().length).toBe(0);
});
