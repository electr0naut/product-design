// @vitest-environment jsdom
// FXL-86: five small wrong answers an outside review found (design section 85; AC-201 to AC-205). Each is shown
// with the review's own small log and its control. `analyse`, `present`, and the page of `index.html` run by
// `src/main.js` with a stand-in for `Worker` that runs the real file work. Runs from the repo root.
import { test, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { analyse } from "../src/interpret.js";
import { present } from "../src/present.js";
import { createFileWork } from "../src/filework.js";
import { setLanguage } from "../src/i18n/index.js";

const utf8 = (text) => new TextEncoder().encode(text);
function msg(fields) {
  const body = fields.map(([tag, v]) => `${tag}=${v}\x01`).join("");
  const head = `8=FIX.4.4\x019=${utf8(body).length}\x01`;
  let sum = 0;
  for (const b of utf8(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}\x01`).replaceAll("\x01", "|");
}
const h = (type, s, t, seq, extra = [], sec = seq) => [[35, type], [49, s], [56, t], [34, seq], [52, `20261207-10:00:${String(sec).padStart(2, "0")}`], ...extra];
const view = () => ({ orderId: null, orderMessage: null, filters: {}, page: 1, orderPage: 1 });
const read = (lines) => { const text = lines.join("\n"); const r = analyse(text); return { r, p: present(r, view(), text) }; };
const stats = (p) => p.stats.map((s) => s.text);
const orderRows = (p) => p.orderList.rows.map((o) => [o.caption, ...o.cells]);

afterEach(() => { setLanguage("en"); location.hash = ""; });

// ---------- a message that is not an order message joins one order, never two (AC-201) ----------

const logonC = msg(h("A", "C", "E", 1, [[98, 0], [108, 30]]));
const logonE = msg(h("A", "E", "C", 1, [[98, 0], [108, 30]]));
const nos = (id, seq) => msg(h("D", "C", "E", seq, [[11, id], [21, 1], [55, "ABC"], [54, 1], [60, "20261207-10:00:00"], [38, 10], [40, 2], [44, 5]]));

test("a BusinessMessageReject or a News that names two orders leaves them two orders", () => {
  const twoOrders = ["FIX log", "4 messages", "4 valid", "0 malformed", "0 sequence gaps", "2 orders"];
  for (const [label, third] of [
    ["35=j with 11=A 41=B", msg(h("j", "C", "E", 4, [[45, 2], [372, "D"], [380, 0], [11, "A"], [41, "B"]]))],
    ["35=B with 11=A 41=B", msg(h("B", "C", "E", 4, [[148, "x"], [33, 1], [58, "y"], [11, "A"], [41, "B"]]))],
  ]) {
    const { r, p } = read([logonC, nos("A", 2), nos("B", 3), third]);
    expect(stats(p).slice(0, 6), label).toEqual(twoOrders);
    expect(orderRows(p).map(([caption]) => caption), label).toEqual(["A", "B"]);
    // the message is still shown with the order its first identifier names
    expect(r.orders.groups?.length ?? p.orderList.rows.length, label).toBe(2);
    const picked = present(r, { ...view(), orderId: "A" }, "");
    expect(picked.cards.map((c) => c.number), label).toEqual(["#2", "#4"]);
    const other = present(r, { ...view(), orderId: "B" }, "");
    expect(other.cards.map((c) => c.number), label).toEqual(["#3"]);
  }
  // control: the same message without identifiers
  const control = read([logonC, nos("A", 2), nos("B", 3), msg(h("j", "C", "E", 4, [[45, 2], [372, "D"], [380, 0]]))]);
  expect(orderRows(control.p).map(([caption]) => caption)).toEqual(["A", "B"]);
});

test("order messages still join: a replace request, a cancel reject and an execution report link their identifiers", () => {
  const replace = msg(h("G", "C", "E", 4, [[11, "B"], [41, "A"], [55, "ABC"], [54, 1], [60, "20261207-10:00:00"], [38, 10], [40, 2], [44, 5]]));
  expect(orderRows(read([logonC, nos("A", 2), nos("X", 3), replace]).p).map(([caption]) => caption)).toEqual(["A · B", "X"]);
  const reject = msg(h("9", "E", "C", 2, [[37, "O9"], [11, "B"], [41, "A"], [39, 0], [434, 1]]));
  expect(orderRows(read([logonC, logonE, nos("A", 2), nos("X", 3), reject]).p).map(([caption]) => caption)).toEqual(["A · B · O9", "X"]);
  const pending = msg(h("8", "E", "C", 2, [[37, "O1"], [11, "B"], [41, "A"], [17, "P1"], [150, "E"], [39, "E"], [55, "ABC"], [54, 1], [38, 10], [14, 0], [151, 10], [6, 0]]));
  expect(orderRows(read([logonC, logonE, nos("A", 2), nos("X", 3), pending]).p).map(([caption]) => caption)).toEqual(["A · B · O1", "X"]);
});

// ---------- a report left out as a repeat of an execution does not give the state (AC-202) ----------

const er = (seq, execId, extra) => msg(h("8", "E", "C", seq, [[37, "O1"], [11, "A"], [17, execId], [55, "ABC"], [54, 1], [38, 10], ...extra]));
const fill = (seq, id, st, cum, leaves, lastQty = 1) => er(seq, id, [[150, "F"], [39, st], [32, lastQty], [31, 5], [14, cum], [151, leaves], [6, 5]]);

test("the same ExecID again with another state: the order keeps the state of the report that was counted", () => {
  const { p } = read([logonC, logonE, nos("A", 2), fill(2, "F1", 1, 1, 9), fill(3, "F1", 2, 10, 0, 9)]);
  expect(orderRows(p)).toEqual([["A · O1", "1", "Buy 10 ABC @ 5 Limit", "PartiallyFilled", "1", "5"]]);
  expect(p.cards.filter((c) => c.also).map((c) => [c.number, c.also])).toEqual([
    ["#4", "The same execution is in message #5 (to C)."], ["#5", "The same execution is in message #4 (to C)."],
  ]);
  // control: the second report has an ExecID of its own
  const control = read([logonC, logonE, nos("A", 2), fill(2, "F1", 1, 1, 9), fill(3, "F2", 2, 10, 0, 9)]);
  expect(orderRows(control.p)).toEqual([["A · O1", "1", "Buy 10 ABC @ 5 Limit", "Filled", "10", "5"]]);
  // a report that is not an execution of its own (a status) and a later report with a new ExecID still give the state
  const later = read([logonC, logonE, nos("A", 2), fill(2, "F1", 1, 1, 9), fill(3, "F1", 2, 10, 0, 9),
    er(4, "C1", [[150, 4], [39, 4], [14, 1], [151, 0], [6, 5]])]);
  expect(orderRows(later.p)[0][3]).toBe("Canceled");
});

// ---------- equal CompIDs: the direction is told by the whole sender end (AC-203) ----------

const lo = (s, t, ss, ts, seq, type = "5") => msg(h(type, s, t, seq, [[50, ss], [57, ts], ...(type === "A" ? [[98, 0], [108, 30]] : [])]));

test("two Logouts between X and X whose SubIDs are swapped are one each way, and the session ends cleanly", () => {
  const { r, p } = read([lo("X", "X", "A", "B", 1), lo("X", "X", "B", "A", 1)]);
  expect(r.sessions).toHaveLength(1);
  expect(r.sessions[0].count).toEqual({ ab: 1, ba: 1 });
  expect(r.sessions[0].cleanEnd).toBe(true);
  expect(r.decoded.map((d) => [d.number, d.session, d.direction])).toEqual([[1, 1, "ab"], [2, 1, "ba"]]);
  expect(p.sessions.rows.map((row) => [row.caption, row.clean, row.cells[0]])).toEqual([["X ↔ X", true, "1 → · 1 ←"]]);
  // with Logons first
  const logons = read([lo("X", "X", "A", "B", 1, "A"), lo("X", "X", "B", "A", 1, "A"), lo("X", "X", "A", "B", 2), lo("X", "X", "B", "A", 2)]);
  expect(logons.r.sessions.map((s) => [s.count, s.cleanEnd])).toEqual([[{ ab: 2, ba: 2 }, true]]);
  // the same when the reader has chosen to read the pair as one session
  const text = [lo("X", "X", "A", "B", 1), lo("X", "X", "B", "A", 1)].join("\n");
  const chosen = analyse(text, { [analyse(text).pairs[0].key]: "comp" });
  expect(chosen.sessions.map((s) => [s.count, s.cleanEnd])).toEqual([[{ ab: 1, ba: 1 }, true]]);
  // control: different CompIDs are told apart by the CompID as before, whatever the SubIDs
  const control = read([lo("X", "Y", "A", "B", 1), lo("Y", "X", "B", "A", 1), lo("X", "Y", "Z", "B", 2)]);
  expect(control.r.decoded.map((d) => d.direction)).toEqual(["ab", "ba", "ab"]);
  expect(control.r.sessions[0].count).toEqual({ ab: 2, ba: 1 });
});

// ---------- a line end inside a quoted cell (AC-204) ----------

test("a quoted cell that holds a line end is one row", () => {
  const text = ["Symbol,Side,ClOrdID,Note", 'ACME,Buy,A1,"first line', 'second line"'].join("\n");
  const r = analyse(text);
  expect(r.reader.id).toBe("delimited");
  expect(r.errors).toEqual([]);
  expect(r.decoded).toHaveLength(1);
  const p = present(r, view(), text);
  expect(p.cards).toHaveLength(1);
  expect(p.cards[0].fields.map((f) => [f.name, f.value])).toEqual([["Symbol", "ACME"], ["Side", "Buy"], ["ClOrdID", "A1"], ["Note", "first line\nsecond line"]]);
  expect(stats(p).slice(0, 4)).toEqual(["Order history (delimited)", "1 row", "1 valid", "0 malformed"]);
});

test("rows before and after it keep their numbers, with CRLF, three lines, doubled quotes and a quote closed mid-line", () => {
  const rows = (text) => analyse(text).decoded.map((d) => d.fields.map((f) => f.value));
  const errors = (text) => analyse(text).errors.map((e) => [e.number, e.text]);
  const header = "Symbol,Side,ClOrdID,Note";
  expect(rows([header, "A,Buy,1,x", 'B,Buy,2,"one', "two", 'three"', "C,Buy,3,y"].join("\r\n")))
    .toEqual([["A", "Buy", "1", "x"], ["B", "Buy", "2", "one\ntwo\nthree"], ["C", "Buy", "3", "y"]]);
  expect(rows([header, 'B,Buy,2,"say ""hi""', 'there",', "C,Buy,3,y"].join("\n")))
    .toEqual([["C", "Buy", "3", "y"]]);
  expect(errors([header, 'B,Buy,2,"say ""hi""', 'there",', "C,Buy,3,y"].join("\n"))).toEqual([[1, "Row 1: 5 values where the header has 4"]]);
  expect(rows([header, 'B,"Buy', 'more",2,"n', 'm"', "C,Buy,3,y"].join("\n")))
    .toEqual([["B", "Buy\nmore", "2", "n\nm"], ["C", "Buy", "3", "y"]]);
  // a quote inside a cell that does not start with one opens nothing
  expect(rows([header, 'B,Buy,2,5" disk', "C,Buy,3,y"].join("\n"))).toEqual([["B", "Buy", "2", '5" disk'], ["C", "Buy", "3", "y"]]);
  // with another separator
  expect(rows(["Symbol;Side;ClOrdID;Note", 'B;Buy;2;"a;b', 'c"', "C;Buy;3;y"].join("\n"))).toEqual([["B", "Buy", "2", "a;b\nc"], ["C", "Buy", "3", "y"]]);
});

test("a quote that is never closed joins nothing: its line and the lines after it are rows as before", () => {
  const text = ["Symbol,Side,ClOrdID,Note", "A,Buy,1,x", 'B,Buy,2,"open', "C,Buy,3,y", "D,Buy,4,z"].join("\n");
  const r = analyse(text);
  expect(r.errors).toEqual([]);
  expect(r.decoded.map((d) => d.fields.map((f) => f.value))).toEqual([["A", "Buy", "1", "x"], ["B", "Buy", "2", "open"], ["C", "Buy", "3", "y"], ["D", "Buy", "4", "z"]]);
  // the limit of 10,000 rows counts rows, not lines
  const many = ["Symbol,Side,ClOrdID,Note", ...Array.from({ length: 10_000 }, (_, i) => `S,Buy,${i},"a\nb"`)].join("\n");
  expect(analyse(many).ok).toBe(true);
  expect(analyse(many).decoded).toHaveLength(10_000);
  expect(analyse(`${many}\nS,Buy,x,y`).limit.messages).toBe(10_001);
});

// ---------- the page says which files were left out as repeats (AC-205) ----------

let workers = [];
class FakeWorker {
  constructor() {
    this.terminated = false;
    this.onmessage = null;
    this.listeners = [];
    this.done = Promise.resolve();
    this.work = createFileWork((message) => this.answer(structuredClone(message)));
    workers.push(this);
  }
  addEventListener(type, listener) { this.listeners.push([type, listener]); }
  postMessage(message) { if (!this.terminated) this.done = this.work.handle(message); }
  terminate() { this.terminated = true; }
  answer(data) {
    if (this.terminated) return;
    this.onmessage?.({ data });
    for (const [type, listener] of this.listeners) if (type === "message") listener({ data });
  }
}
const settle = async () => { for (let i = 0; i < 4; i++) { await workers.at(-1)?.done; await new Promise((resolve) => setTimeout(resolve, 0)); } };
const HTML = readFileSync("index.html", "utf8");
const q = (sel) => document.querySelector(sel);
let hung = [];
for (const target of [document, document.documentElement, window]) {
  const add = target.addEventListener.bind(target);
  target.addEventListener = (type, listener, options) => {
    hung.push(() => target.removeEventListener(type, listener, options));
    add(type, listener, options);
  };
}
async function boot(hash = "") {
  for (const off of hung) off();
  hung = [];
  document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, "");
  workers = [];
  globalThis.Worker = FakeWorker;
  window.Worker = FakeWorker;
  window.matchMedia = () => ({ matches: false, media: "", onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } });
  location.hash = hash;
  vi.resetModules();
  await import("../src/main.js");
}
async function choose(...files) {
  const input = q("#file-input");
  Object.defineProperty(input, "files", { value: files, configurable: true });
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await settle();
}
function fileOf(text, name, lastModified = 1) {
  const bytes = utf8(text);
  return { name, size: bytes.length, lastModified, slice: (start = 0, end = bytes.length) => ({ arrayBuffer: async () => bytes.slice(start, end).buffer }) };
}
const hb = (seq, sec) => `${msg(h("0", "A", "B", seq, [], sec))}\n`;
const note = () => (q("#file-note").hidden ? null : q("#file-note").textContent);

test("the same file chosen twice: it is read once and the note names it", async () => {
  await boot();
  const one = fileOf(hb(1, 1) + hb(2, 2), "day1.log");
  const two = fileOf(hb(3, 3), "day2.log");
  await choose(one, two, fileOf(hb(1, 1) + hb(2, 2), "day1.log"));
  expect(q("#file-label").textContent).toContain("2 files");
  expect(q("#file-label").textContent).toContain("3 messages");
  expect(document.querySelectorAll("#decode article.card")).toHaveLength(3);
  expect(note()).toBe("Left out because the same file was chosen more than once: day1.log");
  // two names, each once, in the order they were first left out; a name with a hidden character is shown safely
  await boot();
  const odd = "b‮gol.log";
  await choose(one, fileOf("x", odd), two, fileOf("x", odd), fileOf(hb(1, 1) + hb(2, 2), "day1.log"), fileOf("x", odd));
  expect(note()).toBe("Left out because the same file was chosen more than once: bU+202Egol.log, day1.log");
  expect(q("#file-note").textContent).toContain("U+202E");
  expect(q("#file-note").textContent).not.toContain("‮");
});

test("in Spanish, and nothing is said when no file is left out or when the name is the same but the file is not", async () => {
  await boot("#lang=es");
  const one = fileOf(hb(1, 1), "day1.log");
  await choose(one, fileOf(hb(1, 1), "day1.log"));
  expect(note()).toBe("No se han leído por haberse elegido el mismo archivo más de una vez: day1.log");
  await boot();
  await choose(fileOf(hb(1, 1), "day1.log"), fileOf(hb(2, 2), "day2.log"));
  expect(note()).toBeNull();
  await boot();
  await choose(fileOf(hb(1, 1), "day1.log", 1), fileOf(hb(2, 2), "day1.log", 2));
  expect(note()).toBeNull();
  expect(document.querySelectorAll("#decode article.card")).toHaveLength(2);
});

test("the note goes with the file, and a change of language says it in the new language", async () => {
  await boot();
  const one = fileOf(hb(1, 1), "day1.log");
  await choose(one, fileOf(hb(1, 1), "day1.log"));
  expect(note()).toContain("day1.log");
  location.hash = "#lang=es";
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  await settle();
  expect(note()).toBe("No se han leído por haberse elegido el mismo archivo más de una vez: day1.log");
  q("#close-button").click();
  expect(note()).toBeNull();
});
