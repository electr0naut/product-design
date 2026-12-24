// @vitest-environment jsdom
// FXL-82: what one card and one filter list draw at most (design section 81; AC-176 to AC-179). `present` of
// `src/present.js` on what `analyse` gives, and the page of `index.html` run by `src/main.js` with a stand-in
// for `Worker` that runs the real file work. Runs from the repo root.
import { test, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { analyse } from "../src/interpret.js";
import { present } from "../src/present.js";
import { createFileWork } from "../src/filework.js";
import { setLanguage } from "../src/i18n/index.js";

vi.setConfig({ testTimeout: 180_000 });

const S = "\x01";
const utf8 = (text) => new TextEncoder().encode(text);
function fixmsg(fields) {
  const body = fields.map(([tag, v]) => `${tag}=${v}${S}`).join("");
  const head = `8=FIX.4.4${S}9=${utf8(body).length}${S}`;
  let sum = 0;
  for (const b of utf8(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
const order = (seq, sender, extra = []) => fixmsg([[35, "D"], [49, sender], [56, "VENUE"], [34, seq], [52, "20261207-10:00:00"],
  [11, `ID${seq}`], [55, "ABC"], [54, 1], [38, 10], [40, 2], [44, 5], ...extra]);
function fileOf(text, name = "session.log") {
  const bytes = typeof text === "string" ? utf8(text) : text;
  return { name, size: bytes.length, slice: (start = 0, end = bytes.length) => ({ arrayBuffer: async () => bytes.slice(start, end).buffer }) };
}

// ---- the page, with a stand-in for Worker that runs the real file work ----
let workers = [];
class FakeWorker {
  constructor() {
    this.terminated = false;
    this.onmessage = null;
    this.onerror = null;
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
const settle = async () => { for (let i = 0; i < 3; i++) { await workers.at(-1)?.done; await new Promise((r) => setTimeout(r, 0)); } };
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
function paste(log) {
  q("#paste").value = log;
  q("#decode-button").click();
}
async function choose(...files) {
  const input = q("#file-input");
  Object.defineProperty(input, "files", { value: files, configurable: true });
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await settle();
}

afterEach(() => { setLanguage("en"); location.hash = ""; });

// one order with `extra` more fields: 14 fields without them (8, 9 and 10 are fields too)
const wide = (extra, tag = (i) => 5000 + i, value = (i) => `v${i}`) =>
  order(1, "CLI", Array.from({ length: extra }, (_, i) => [tag(i), value(i)]));
const card = (log) => present(analyse(log), {}, log).cards[0];
const rows = () => all("#decode .card table.fields tbody tr");

// ---------- fields of one card ----------

test("present gives the first 2,000 fields of a message and says how many more there are", () => {
  expect(card(wide(1986))).toMatchObject({ moreFields: null });
  expect(card(wide(1986)).fields).toHaveLength(2000);
  expect(card(wide(10)).fields).toHaveLength(24);
  expect(card(wide(10)).moreFields).toBeNull();
  const one = card(wide(1987));
  expect(one.fields).toHaveLength(2000);
  expect(one.moreFields).toBe("1 more field is not shown.");
  const many = card(wide(2486));
  expect(many.fields).toHaveLength(2000);
  expect(many.moreFields).toBe("500 more fields are not shown.");
  // the fields given are the first ones, in the order of the message
  expect(many.fields[0].value).toBe("FIX.4.4");
  expect(many.fields.at(-1).value).toBe("v1986");
  setLanguage("es");
  expect(card(wide(1987)).moreFields).toBe("No se muestra 1 campo más.");
  expect(card(wide(2486)).moreFields).toBe("No se muestran 500 campos más.");
});

test("what present gives for a message of 200,000 fields is small", () => {
  // since FXL-92 a message of more than 100,000 fields is not decoded; this is the widest that is
  const log = wide(99_986);
  const presented = present(analyse(log), {}, log);
  expect(presented.cards[0].fields).toHaveLength(2000);
  expect(presented.cards[0].moreFields).toBe("98,000 more fields are not shown.");
  // the text of the log is not counted: only what is given for drawing
  expect(JSON.stringify({ ...presented, cards: presented.cards }).length).toBeLessThan(2_000_000);
  expect(structuredClone(presented)).toEqual(presented);
});

test("the page draws 2,000 rows of such a card and the line under the table", async () => {
  await boot();
  paste(wide(2486));
  expect(rows()).toHaveLength(2000);
  const table = q("#decode .card table.fields");
  const line = table.nextElementSibling;
  expect(line.localName).toBe("p");
  expect(line.classList.contains("more-fields")).toBe(true);
  expect(line.textContent).toBe("500 more fields are not shown.");
  paste(wide(1986));
  expect(rows()).toHaveLength(2000);
  expect(q("#decode .more-fields")).toBeNull();
  paste(wide(3));
  expect(rows()).toHaveLength(17);
  expect(q("#decode .more-fields")).toBeNull();
});

test("the Spanish page says the line in Spanish", async () => {
  await boot("#lang=es");
  paste(wide(1987));
  expect(q("#decode .more-fields").textContent).toBe("No se muestra 1 campo más.");
});

test("the message is still read in full: an order whose terms come after the 2,000th field is still an order", async () => {
  await boot();
  const filler = Array.from({ length: 2500 }, (_, i) => [5000 + i, `v${i}`]);
  const late = fixmsg([[35, "D"], [49, "CLI"], [56, "VENUE"], [34, 1], [52, "20261207-10:00:00"], ...filler,
    [11, "LATEID"], [55, "LATESYM"], [54, 1], [38, 10], [40, 2], [44, 5]]);
  paste(late);
  expect(rows()).toHaveLength(2000);
  expect(q("#decode .more-fields").textContent).toBe("514 more fields are not shown.");
  expect(q("#decode .card table.fields").textContent).not.toContain("LATEID");
  expect(all("#summary button.order-pick").map((b) => b.textContent).join(" ")).toContain("LATEID");
  expect(q("#summary .order-table").textContent).toContain("LATESYM");
});

test("a file with such a message: the page draws 2,000 rows from what the worker gives", async () => {
  await boot();
  await choose(fileOf(`${wide(2486)}\n`));
  expect(rows()).toHaveLength(2000);
  expect(q("#decode .more-fields").textContent).toBe("500 more fields are not shown.");
});

// ---------- findings of one card ----------

test("a card lists the first 2,000 findings of its message and says how many more there are", async () => {
  // the same tag again and again: each one after the first is a finding
  const log = wide(2600, () => 58, (i) => `t${i}`);
  const given = card(log);
  expect(given.findings).toHaveLength(2000);
  const more = /^([\d,]+) more findings are not shown\.$/.exec(given.moreFindings);
  expect(more).not.toBeNull();
  expect(Number(more[1].replace(",", ""))).toBeGreaterThanOrEqual(599);
  expect(card(wide(50, () => 58, (i) => `t${i}`)).moreFindings).toBeNull();
  await boot();
  paste(log);
  const list = q("#decode .card ul.findings");
  expect(list.children).toHaveLength(2000);
  const line = list.nextElementSibling;
  expect(line.localName).toBe("p");
  expect(line.classList.contains("more-findings")).toBe(true);
  expect(line.textContent).toBe(given.moreFindings);
  setLanguage("es");
  expect(card(log).moreFindings).toMatch(/^No se muestran [\d,]+ incidencias más\.$/);
});

// ---------- filter lists ----------

const pad = (i) => String(i).padStart(4, "0");
const accounts = (count, prefix = "ACC") => Array.from({ length: count }, (_, i) => order(i + 1, "CLI", [[1, `${prefix}${pad(i)}`]])).join("\n");
const listOf = (optionText) => all("#summary label.filter select").find((s) => [...s.options].some((o) => o.textContent === optionText));
const givenList = (log, value, view = {}) => present(analyse(log), view, log).filters.selects.find((s) => s.values.includes(value));

test("present lists the first 500 values of a filter and says how many there are", () => {
  const log = accounts(1204);
  const list = givenList(log, "ACC0000");
  expect(list.values).toHaveLength(500);
  expect(list.values).toEqual(Array.from({ length: 500 }, (_, i) => `ACC${pad(i)}`));
  expect(list.more).toBe("The first 500 of 1,204 values are listed.");
  expect(givenList(accounts(501), "ACC0000").more).toBe("The first 500 of 501 values are listed.");
  const exact = givenList(accounts(500), "ACC0000");
  expect(exact.values).toHaveLength(500);
  expect(exact.more).toBeNull();
  expect(givenList(accounts(3), "ACC0000").more).toBeNull();
  // a listed value that is chosen is still marked as chosen
  expect(givenList(log, "ACC0000", { filters: { account: "ACC0499" } }).selectedIndex).toBe(500);
  setLanguage("es");
  expect(givenList(log, "ACC0000").more).toBe("Se listan los primeros 500 de 1,204 valores.");
});

test("the page draws 500 entries of such a list and the note in its label", async () => {
  await boot();
  paste(accounts(700));
  const select = listOf("ACC0000");
  expect(select.options).toHaveLength(501);
  expect(select.options[500].textContent).toBe("ACC0499");
  const note = select.closest("label.filter").querySelector("span.filter-more");
  expect(note.textContent).toBe("The first 500 of 700 values are listed.");
  expect(all("#summary .filter-more")).toHaveLength(1);
  // a listed value still filters
  select.selectedIndex = 500;
  select.dispatchEvent(new Event("change", { bubbles: true }));
  expect(all("#decode .card")).toHaveLength(1);
  paste(accounts(500));
  expect(listOf("ACC0000").options).toHaveLength(501);
  expect(q("#summary .filter-more")).toBeNull();
});

test("the list of files is cut in the same way", async () => {
  await boot();
  const files = Array.from({ length: 501 }, (_, i) => fileOf(`${order(i + 1, "CLI").replace("10:00:00", `10:${pad(i).slice(0, 2)}:${pad(i).slice(2)}`)}\n`, `f${pad(i)}.log`));
  await choose(...files);
  const select = listOf("f0000.log");
  expect(select).toBeTruthy();
  expect(select.options).toHaveLength(501);
  expect(select.closest("label.filter").querySelector("span.filter-more").textContent).toBe("The first 500 of 501 values are listed.");
});

// ---------- lists are not made again on a draw that does not change them ----------

// how many `option` elements the page makes while `act` runs
async function optionsMade(act) {
  const create = document.createElement;
  let made = 0;
  document.createElement = function (name, ...rest) {
    if (String(name).toLowerCase() === "option") made++;
    return create.call(this, name, ...rest);
  };
  try { await act(); } finally { document.createElement = create; }
  return made;
}

test("a draw that changes no list keeps the lists: the same select elements, no new entries", async () => {
  await boot();
  const log = accounts(450);
  expect(await optionsMade(() => paste(log))).toBeGreaterThanOrEqual(451);
  const before = all("#summary label.filter select");
  const entries = before.map((s) => [...s.options]);
  const account = listOf("ACC0000");
  // choose a value: the page is drawn again with one card
  const made = await optionsMade(() => {
    account.selectedIndex = 8;
    account.dispatchEvent(new Event("change", { bubbles: true }));
  });
  expect(all("#decode .card")).toHaveLength(1);
  expect(made).toBe(0);
  const after = all("#summary label.filter select");
  expect(after).toHaveLength(before.length);
  after.forEach((select, i) => {
    expect(select).toBe(before[i]);
    expect([...select.options]).toHaveLength(entries[i].length);
    expect([...select.options].every((option, j) => option === entries[i][j])).toBe(true);
  });
  expect(listOf("ACC0000").selectedIndex).toBe(8);
  // clear: drawn again, the list shows All, and it is still the same list
  expect(await optionsMade(() => q("#summary button.clear-filters").click())).toBe(0);
  expect(all("#decode .card").length).toBeGreaterThan(1);
  expect(listOf("ACC0000")).toBe(account);
  expect(account.selectedIndex).toBe(0);
  // a kept list still works after several draws
  account.selectedIndex = 3;
  account.dispatchEvent(new Event("change", { bubbles: true }));
  expect(all("#decode .card")).toHaveLength(1);
  expect(q("#decode .card").textContent).toContain("ACC0002");
});

// regression guard: passes before FXL-82 too
test("a list whose values change is made again with the new values", async () => {
  await boot();
  paste(accounts(3));
  expect([...listOf("ACC0000").options].map((o) => o.textContent)).toEqual(["All", "ACC0000", "ACC0001", "ACC0002"]);
  paste(accounts(4, "NEW"));
  expect([...listOf("NEW0000").options].map((o) => o.textContent)).toEqual(["All", "NEW0000", "NEW0001", "NEW0002", "NEW0003"]);
  expect(listOf("ACC0000")).toBeUndefined();
  paste(accounts(2, "NEW"));
  expect([...listOf("NEW0000").options].map((o) => o.textContent)).toEqual(["All", "NEW0000", "NEW0001"]);
});

test("on the file path too: what the worker gives again for the same lists makes no new entries", async () => {
  await boot();
  await choose(fileOf(`${accounts(450)}\n`));
  const account = listOf("ACC0000");
  expect(account.options).toHaveLength(451);
  const made = await optionsMade(async () => {
    account.selectedIndex = 8;
    account.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
  });
  expect(all("#decode .card")).toHaveLength(1);
  expect(made).toBe(0);
  expect(listOf("ACC0000")).toBe(account);
  expect(account.selectedIndex).toBe(8);
});

// ---------- one page of cards: 10,000 field rows and 10,000 findings at most (AC-188, AC-189) ----------

const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);
// `count` orders of 14 + `extra` fields each
const wideLog = (count, extra) => Array.from({ length: count }, (_, i) =>
  order(i + 1, "CLI", Array.from({ length: extra }, (_, j) => [5000 + j, `v${j}`]))).join("\n");

test("the cards of one page share 10,000 field rows: a card after they are used up has its head and the line", () => {
  // six messages of 3,014 fields: five are cut at 2,000 by the cap of one card, the sixth gets no row
  const log = wideLog(6, 3000);
  const cards = present(analyse(log), {}, log).cards;
  expect(cards.map((c) => c.fields.length)).toEqual([2000, 2000, 2000, 2000, 2000, 0]);
  expect(cards.map((c) => c.moreFields)).toEqual([...Array(5).fill("1,014 more fields are not shown."), "3,014 more fields are not shown."]);
  expect(cards[5].title).toBe(cards[0].title);
  expect(cards[5].number).toBe("#6");
  // eight messages of 1,514 fields: six whole, the seventh takes what is left, the eighth nothing
  const mixed = wideLog(8, 1500);
  const given = present(analyse(mixed), {}, mixed).cards;
  expect(given.map((c) => c.fields.length)).toEqual([1514, 1514, 1514, 1514, 1514, 1514, 916, 0]);
  expect(given.map((c) => c.moreFields)).toEqual([null, null, null, null, null, null, "598 more fields are not shown.", "1,514 more fields are not shown."]);
  // the rows given are the first fields of the message
  expect(given[6].fields.at(-1).value).toBe("v902");
  // eleven messages of 999 fields: ten whole, ten rows are left for the eleventh
  const tail = wideLog(11, 985);
  expect(present(analyse(tail), {}, tail).cards[10]).toMatchObject({ moreFields: "989 more fields are not shown." });
  expect(present(analyse(tail), {}, tail).cards[10].fields).toHaveLength(10);
  setLanguage("es");
  expect(present(analyse(tail), {}, tail).cards[10].moreFields).toBe("No se muestran 989 campos más.");
});

test("a page of ordinary cards is not cut, and each page of cards has the whole budget", () => {
  // 200 cards of 14 fields are 2,800 rows: nothing is cut
  const small = wideLog(200, 0);
  expect(present(analyse(small), {}, small).cards.every((c) => c.fields.length === 14 && c.moreFields === null)).toBe(true);
  // 206 messages: the six wide ones are alone on the second page
  const log = `${wideLog(200, 0)}\n${Array.from({ length: 6 }, (_, i) => order(201 + i, "CLI", Array.from({ length: 3000 }, (_, j) => [5000 + j, `v${j}`]))).join("\n")}`;
  const second = present(analyse(log), { page: 2 }, log).cards;
  expect(second.map((c) => c.fields.length)).toEqual([2000, 2000, 2000, 2000, 2000, 0]);
});

test("the page draws 10,000 rows for 200 messages of 2,000 fields, and every card still has its head and its line", async () => {
  const log = wideLog(200, 1987);
  const cards = present(analyse(log), {}, log).cards;
  expect(cards).toHaveLength(200);
  expect(sum(cards.map((c) => c.fields.length))).toBe(10_000);
  await boot();
  paste(log);
  expect(all("#decode article.card")).toHaveLength(200);
  expect(rows()).toHaveLength(10_000);
  const drawn = all("#decode article.card");
  expect(drawn[4].querySelectorAll("table.fields tbody tr")).toHaveLength(2000);
  expect(drawn[5].querySelectorAll("table.fields tbody tr")).toHaveLength(0);
  expect(drawn[5].querySelector(".more-fields").textContent).toBe("2,001 more fields are not shown.");
  expect(drawn[199].querySelector(".more-fields").textContent).toBe("2,001 more fields are not shown.");
  expect(all("#decode .more-fields")).toHaveLength(200);
});

test("rows of a delimited text share the same 10,000", () => {
  const header = `Symbol,Side,ClOrdID${",".repeat(2997)}`;
  const row = `A,1,B${",".repeat(2997)}`;
  const text = [header, ...Array(8).fill(row)].join("\n");
  const result = analyse(text);
  expect(result.reader.id).toBe("delimited");
  const cards = present(result, {}, text).cards;
  expect(cards.map((c) => c.fields.length)).toEqual([2000, 2000, 2000, 2000, 2000, 0, 0, 0]);
  expect(cards[0].moreFields).toBe("1,000 more fields are not shown.");
  expect(cards[7].moreFields).toBe("3,000 more fields are not shown.");
  // 300 rows of 100 cells: the first 100 rows are whole, the others have no cell
  const many = [`Symbol,Side,ClOrdID${",".repeat(97)}`, ...Array(300).fill(`A,1,B${",".repeat(97)}`)].join("\n");
  const given = present(analyse(many), {}, many).cards;
  expect(given).toHaveLength(200);
  expect(sum(given.map((c) => c.fields.length))).toBe(10_000);
  expect(given[99].moreFields).toBeNull();
  expect(given[100].fields).toHaveLength(0);
  expect(given[100].moreFields).toBe("100 more fields are not shown.");
});

test("the cards of one page share 10,000 findings in the same way", () => {
  // each message carries tag 58 2,600 times: more than 2,000 findings on each
  const log = Array.from({ length: 6 }, (_, i) => order(i + 1, "CLI", Array.from({ length: 2600 }, (_, j) => [58, `t${j}`]))).join("\n");
  const cards = present(analyse(log), {}, log).cards;
  expect(cards.map((c) => c.findings.length)).toEqual([2000, 2000, 2000, 2000, 2000, 0]);
  const count = (text) => Number(/^([\d,]+) more findings are not shown\.$/.exec(text)[1].replaceAll(",", ""));
  expect(count(cards[5].moreFindings)).toBe(count(cards[0].moreFindings) + 2000);
});

// ---------- the notes and rules of the sessions of the shown page (AC-190) ----------

// `count` sessions S0001 ↔ BRK, each a Logon without HeartBtInt (a note for each), and then two sessions of one
// pair of CompIDs that differ by SubID (a rule for the pair)
function sessionsLog(count) {
  const logon = (sender, extra = []) => fixmsg([[35, "A"], [49, sender], [56, "BRK"], [34, 1], [52, "20261207-10:00:00"], [98, 0], ...extra]);
  const lines = Array.from({ length: count }, (_, i) => logon(`S${pad(i + 1)}`));
  return [...lines, logon("PAIR", [[50, "D1"]]), logon("PAIR", [[50, "D2"]])].join("\n");
}

test("present gives the notes and the rules of the sessions of the shown page only", () => {
  const log = sessionsLog(448);
  const result = analyse(log);
  expect(result.sessions).toHaveLength(450);
  const first = present(result, {}, log).sessions;
  expect(first.rows).toHaveLength(200);
  expect(first.notes).toHaveLength(200);
  first.notes.forEach((note, i) => expect(note.startsWith(`${first.rows[i].caption}: `), note).toBe(true));
  expect(first.rules).toEqual([]);
  const last = present(result, { sessionPage: 3 }, log).sessions;
  expect(last.rows).toHaveLength(50);
  expect(last.notes).toHaveLength(50);
  last.notes.forEach((note, i) => expect(note.startsWith(`${last.rows[i].caption}: `), note).toBe(true));
  expect(last.rules).toHaveLength(1);
  expect(last.rules[0].text.startsWith("PAIR ↔ BRK: ")).toBe(true);
  // what is given for one page does not grow with the number of sessions
  const big = sessionsLog(3998);
  const size = (r, text) => JSON.stringify(present(r, {}, text).sessions).length;
  expect(size(analyse(big), big)).toBeLessThan(size(result, log) * 1.2);
});

test("the page draws them: 200 notes on the first page, the rule on the page of its sessions", async () => {
  await boot();
  paste(sessionsLog(448));
  expect(all("#summary .session-note")).toHaveLength(200);
  expect(all("#summary .pair-rule")).toHaveLength(0);
  q("#summary .session-pager .page-last").click();
  expect(all("#summary .session-note")).toHaveLength(50);
  expect(all("#summary .pair-rule")).toHaveLength(1);
});
