// @vitest-environment jsdom
// FXL-45: the filters and the page read what a reader gives, not FIX (PRD v2.0 US-019, AC-101, AC-103, AC-105;
// design v2.0 sections 34, 35 and 38). The readings are written by hand, as a reader that is not FIX would give them:
// their fields have no tag unless a test says so. Every figure was worked by hand. Runs from the repo root.
import { test, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { analyse } from "../src/analyse.js";
import { filterOptions, applyFilters } from "../src/filters.js";
import { pageLabel } from "../src/paging.js";
import { render } from "../src/render.js";
import { orderGroups } from "../src/orders.js";
import { orderBook } from "../src/orderbook.js";

const HTML = readFileSync("index.html", "utf8");
const page = () => { document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, ""); };
const q = (sel) => document.querySelector(sel);
const all = (sel) => [...document.querySelectorAll(sel)];
const texts = (sel) => all(sel).map((n) => n.textContent.trim());
const draw = (result, filters = {}, handlers, orderId = null, pageNumber = 1) => { page(); render(result, { orderId, orderMessage: null, filters, page: pageNumber }, handlers); };
const card = (n) => all("#decode > article.card").find((c) => c.querySelector(".card-head .num").textContent === `#${n}`);
const cardNums = () => texts("#decode > article.card .card-head .num");

const NONE = {
  kind: "other", report: false, client: null, executor: null, clOrdId: null, origClOrdId: null, orderId: null, execId: null, execRefId: null,
  symbol: null, side: null, orderQty: null, price: null, lastQty: null, lastPx: null, cumQty: null, leavesQty: null, avgPx: null,
  account: null, shown: { side: null, type: null, status: null }, counts: true,
};
const P = { client: "DESK", executor: "XLON" };
const col = (name, value, extra = {}) => ({ name, value, enumName: null, known: true, ...extra });
// rec(number, label, head, order, filterValues, fields): one record of a reader that is not FIX.
const rec = (number, label, head, order, filterValues, fields) => ({
  number, label, head: { time: null, from: null, to: null, seq: null, ...head }, order: order === null ? null : { ...NONE, ...order }, filterValues, fields,
});
const RECORDS = [
  rec(1, "New order", { time: "09:00:01", from: "DESK", to: "XLON" },
    { ...P, kind: "new", clOrdId: "K1", symbol: "VOD.L", side: "buy", orderQty: "100", price: "101.5", account: "ACC1", shown: { side: "Buy", type: "Limit", status: null } },
    { venue: "XLON", account: "ACC1" },
    [col("Event", "New"), col("ClientOrderId", "K1", { link: true }), col("Symbol", "VOD.L"), col("Qty", "100")]),
  rec(2, "Partial fill", { time: "09:00:02", from: "XLON", to: "DESK", seq: "5" },
    { ...P, kind: "fill", report: true, clOrdId: "K1", orderId: "V9", execId: "E1", symbol: "VOD.L", side: "buy", lastQty: "40", lastPx: "101.5", cumQty: "40", avgPx: "101.5", shown: { side: "Buy", type: null, status: "Partially filled" } },
    { venue: "XLON", account: null },
    [col("Event", "Partial fill"), col("ClientOrderId", "K1", { link: true }), col("OrderId", "V9", { link: true }), col("FillQty", "40")]),
  rec(3, "Note", { time: "09:00:03" }, null, { venue: "XPAR", account: null },
    [col("Event", "Note"), col("ClientOrderId", "K1"), { tag: 11, name: "ClOrdID", value: "K1", enumName: null, known: true }]),
];
const READING = {
  ok: true, limit: { ok: true },
  reader: { id: "t", name: "Test export", noun: ["row", "rows"], empty: "No rows found in the pasted text." },
  has: { sequence: false, sessions: false, findings: false, groups: false },
  filters: [{ key: "venue", label: "Venue" }, { key: "account", label: "Account" }],
  messages: [], errors: [], decoded: RECORDS, timeline: [], pairs: [], sessions: [],
};

const S = "\x01";
const enc = new TextEncoder();
function fixmsg(begin, fields) {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${enc.encode(body).length}${S}`;
  let sum = 0;
  for (const b of enc.encode(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
const row = (type, from, to, seq, extra = []) => fixmsg("FIX.4.4", [[35, type], [49, from], [56, to], [34, String(seq)], [52, `20261129-10:00:0${seq}`], ...extra]);
const FIX = [
  row("D", "CLI", "BRK", 1, [[11, "C1"], [1, "ACC1"], [55, "VOD.L"], [54, "1"], [38, "100"], [40, "2"], [44, "101.5"]]),
  row("8", "BRK", "CLI", 1, [[11, "C1"], [37, "O1"], [17, "E1"], [150, "F"], [39, "1"], [55, "VOD.L"], [54, "1"], [32, "40"], [31, "101.5"], [14, "40"], [6, "101.5"]]),
  row("0", "CLI", "BRK", 2),
  row("9", "BRK", "CLI", 2, [[11, "C5"], [37, "NONE"], [39, "8"], [434, "1"]]),
].join("\n");

test("filterOptions: the filters are the keys the records carry, whatever they are called", () => {
  expect(filterOptions(RECORDS)).toEqual({ venue: ["XLON", "XPAR"], account: ["ACC1"] });
});

test("applyFilters: a filter keeps the records with that value; the account filter keeps the whole order", () => {
  expect(applyFilters(RECORDS, { venue: "XPAR" }).map((r) => r.number)).toEqual([3]);
  expect(applyFilters(RECORDS, { venue: "XLON" }).map((r) => r.number)).toEqual([1, 2]);
  expect(applyFilters(RECORDS, { account: "ACC1" }).map((r) => r.number)).toEqual([1, 2]);
  expect(applyFilters(RECORDS, { account: "ACC1", venue: "XPAR" })).toEqual([]);
  expect(applyFilters(RECORDS, {})).toBe(RECORDS);
});

test("a FIX log gives the same filter options and filtered messages when every record's fields are taken away", () => {
  const r = analyse(FIX);
  expect(r.errors).toEqual([]);
  const bare = r.decoded.map(({ fields: _, ...rest }) => rest);
  expect(filterOptions(bare)).toEqual({ account: ["ACC1"], senderCompId: ["BRK", "CLI"], senderSubId: [], targetCompId: ["BRK", "CLI"], targetSubId: [] });
  expect(filterOptions(r.decoded)).toEqual(filterOptions(bare));
  expect(applyFilters(bare, { account: "ACC1" }).map((d) => d.number)).toEqual([1, 2]);
  expect(applyFilters(bare, { senderCompId: "BRK" }).map((d) => d.number)).toEqual([2, 4]);
  expect(applyFilters(bare, { account: "ACC1", targetCompId: "BRK" }).map((d) => d.number)).toEqual([1]);
});

test("a FIX log: the strip starts with the reader's name and the rest is as before", () => {
  draw(analyse(FIX));
  expect(q("#summary .stats").firstElementChild.matches("span.reader")).toBe(true);
  expect(q("#summary .stats span.reader").textContent).toBe("FIX log");
  expect(texts("#summary .stats .stat")).toEqual(["4 messages", "4 valid", "0 malformed", "0 sequence gaps", "2 orders"]);
  expect(q("#summary .stats .findings-stat")).not.toBeNull();
  expect(q("#summary .findings-filter")).not.toBeNull();
  expect(q("#summary div.sessions")).not.toBeNull();
  expect(texts("#summary .filters label.filter > span")).toEqual(["Account", "SenderCompID", "SenderSubID", "TargetCompID", "TargetSubID"]);
});

test("a FIX log: card heads, id buttons and the order story are as before", () => {
  const picks = [];
  const r = analyse(FIX);
  draw(r, {}, { pick: (...a) => picks.push(a) });
  const head = card(2).querySelector(".card-head");
  expect([".dir", ".seq", ".time"].map((s) => head.querySelector(s).textContent)).toEqual(["BRK → CLI", "seq 1", "10:00:01"]);
  expect([...card(2).querySelectorAll("button.order-link")].map((b) => b.textContent)).toEqual(["C1", "O1"]);
  expect([...card(4).querySelectorAll("button.order-link")].map((b) => b.textContent)).toEqual(["C5"]);
  card(2).querySelector("button.order-link").click();
  expect(picks).toEqual([["C1", 2]]);
  const reject = all("#timeline li.event").find((li) => li.querySelector(".num").textContent === "#4");
  expect([...reject.querySelectorAll("button.order-link")].map((b) => b.textContent)).toEqual(["ClOrdID C5"]);
  expect([...reject.querySelectorAll("span.id")].map((s) => s.textContent)).toEqual(["OrderID NONE"]);
  draw(r, {}, {}, "C1");
  expect(q("#summary .order-story strong").textContent).toBe("C1 · O1");
  expect(q("#summary .order-story .order-terms").textContent).toBe("Buy 100 VOD.L @ 101.5 Limit");
  expect(q("#summary .order-story .order-state").textContent).toBe("PartiallyFilled · 40 filled @ 101.5 · as of message 2");
});

test("another reader: the strip names it and counts with its noun; what it does not have is not drawn", () => {
  draw(READING);
  expect(q("#summary .stats span.reader").textContent).toBe("Test export");
  expect(texts("#summary .stats .stat")).toEqual(["3 rows", "3 valid", "0 malformed", "1 order"]);
  expect(q("#summary .stats .findings-stat")).toBeNull();
  expect(q("#summary .findings-filter")).toBeNull();
  expect(q("#summary div.sessions")).toBeNull();
  expect(q("#timeline p.empty")).not.toBeNull();
  draw({ ...READING, decoded: [RECORDS[2]] });
  expect(texts("#summary .stats .stat")[0]).toBe("1 row");
});

test("another reader: has.sessions false leaves the panel out even when sessions are given", () => {
  const session = { id: 1, a: { compId: "A", subId: "", locationId: "" }, b: { compId: "B", subId: "", locationId: "" }, beginString: "X",
    count: { ab: 1, ba: 0 }, first: null, last: null, gaps: 0, tooLow: 0, resends: 0, rejects: 0, restarts: 0, late: 0 };
  draw({ ...READING, sessions: [session] });
  expect(q("#summary div.sessions")).toBeNull();
  draw({ ...READING, sessions: [session], has: { ...READING.has, sessions: true } });
  expect(q("#summary div.sessions")).not.toBeNull();
});

test("another reader: the trading summary is drawn from the order facts", () => {
  draw(READING);
  expect(texts("#summary table.trade-table tbody tr td")).toEqual(["VOD.L", "1", "40", "101.5", "0", "0", "–", "+40"]);
});

test("another reader: its own filters are offered, with their values", () => {
  const log = [];
  draw(READING, {}, { setFilter: (...a) => log.push(a) });
  expect(texts("#summary .filters label.filter > span")).toEqual(["Venue", "Account"]);
  const [venue, account] = all("#summary .filters label.filter select");
  expect([...venue.options].map((o) => o.textContent)).toEqual(["All", "XLON", "XPAR"]);
  expect([...account.options].map((o) => o.textContent)).toEqual(["All", "ACC1"]);
  venue.selectedIndex = 2;
  venue.dispatchEvent(new window.Event("change"));
  expect(log).toEqual([["venue", "XPAR"]]);
});

test("another reader: a chosen filter narrows the page and is counted with the noun", () => {
  draw(READING, { venue: "XLON" });
  expect(cardNums()).toEqual(["#1", "#2"]);
  expect(texts("#summary .stats .stat")).toEqual(["2 of 3 rows", "1 order"]);
  expect(q("#summary .filters select").selectedIndex).toBe(1);
  expect(q("#summary button.clear-filters")).not.toBeNull();
  draw(READING, { venue: "NOWHERE" });
  expect(q("#decode p.empty").textContent).toBe("No rows match the current filters.");
});

test("another reader: with no record at all the page shows the reader's own text", () => {
  draw({ ...READING, decoded: [] });
  expect(q("#decode p.empty").textContent).toBe("No rows found in the pasted text.");
  expect(texts("#summary .filters label.filter > span")).toEqual(["Venue", "Account"]);
  expect(all("#summary .filters select").every((s) => s.disabled)).toBe(true);
});

test("another reader: the card head is drawn from head, and what is null is left empty", () => {
  draw(READING);
  const parts = (n) => [".num", "h3", ".dir", ".seq", ".time"].map((s) => card(n).querySelector(`.card-head ${s}`).textContent);
  expect(parts(1)).toEqual(["#1", "New order", "DESK → XLON", "", "09:00:01"]);
  expect(parts(2)).toEqual(["#2", "Partial fill", "XLON → DESK", "seq 5", "09:00:02"]);
  expect(parts(3)).toEqual(["#3", "Note", " → ", "", "09:00:03"]);
});

test("another reader: a field is a row of the card; one without a tag has an empty tag cell", () => {
  draw(READING);
  const rows = [...card(1).querySelectorAll("table.fields tbody tr")].map((tr) => [...tr.cells].map((c) => c.textContent));
  expect(rows).toEqual([["", "Event", "New", ""], ["", "ClientOrderId", "K1", ""], ["", "Symbol", "VOD.L", ""], ["", "Qty", "100", ""]]);
});

test("another reader: a value is an order button when the reader marks it, never because of its tag or name", () => {
  const picks = [];
  draw(READING, {}, { pick: (...a) => picks.push(a) });
  expect([...card(2).querySelectorAll("button.order-link")].map((b) => b.textContent)).toEqual(["K1", "V9"]);
  expect(card(3).querySelector("button.order-link")).toBeNull();
  card(2).querySelectorAll("button.order-link")[1].click();
  expect(picks).toEqual([["V9", 2]]);
});

test("another reader: the order story is drawn from the order facts", () => {
  // The banner reads the order book (FXL-60), which analyse adds to a reading.
  draw({ ...READING, orders: orderBook(RECORDS, orderGroups(RECORDS)).orders }, {}, {}, "V9");
  expect(cardNums()).toEqual(["#1", "#2"]);
  expect(q("#summary .order-story strong").textContent).toBe("K1 · V9");
  expect(q("#summary .order-story .order-terms").textContent).toBe("Buy 100 VOD.L @ 101.5 Limit");
  expect(q("#summary .order-story .order-state").textContent).toBe("Partially filled · 40 filled @ 101.5 · as of message 2");
  expect(texts("#summary .stats .stat")).toEqual(["2 of 3 rows", "1 order"]);
});

test("another reader: an event's identifier is a button only when it is one of its record's order facts", () => {
  const event = (number, extra) => ({ number, name: "Fill", kind: "order", detail: "", sendingTime: null, sender: "XLON", target: "DESK", seqNum: null, repeats: null, ...extra });
  draw({ ...READING, timeline: [event(2, { clOrdId: "K1", orderId: "V9" }), event(3, { clOrdId: "K1", orderId: "NONE" })] });
  const [first, second] = all("#timeline li.event");
  expect([...first.querySelectorAll("button.order-link")].map((b) => b.textContent)).toEqual(["ClOrdID K1", "OrderID V9"]);
  expect(second.querySelector("button.order-link")).toBeNull();
  expect([...second.querySelectorAll("span.id")].map((s) => s.textContent)).toEqual(["ClOrdID K1", "OrderID NONE"]);
});

test("another reader: has.groups false draws no group indentation", () => {
  const groups = [null, { depth: 1, starts: true, entry: 1 }, { depth: 1, starts: false, entry: 1 }, null];
  draw({ ...READING, decoded: [{ ...RECORDS[0], groups }] });
  expect(card(1).querySelector("tr.depth-1, .entry-num")).toBeNull();
  draw({ ...READING, has: { ...READING.has, groups: true }, decoded: [{ ...RECORDS[0], groups }] });
  expect(card(1).querySelectorAll("tr.depth-1").length).toBe(2);
});

test("the page line names the records with the reader's noun", () => {
  const many = Array.from({ length: 450 }, (_, i) => rec(i + 1, "Note", {}, null, { venue: "X", account: null }, [col("Event", "Note")]));
  draw({ ...READING, decoded: many }, {}, {}, null, 2);
  expect(texts("nav.pager .page-info")).toEqual(["Rows 201 to 400 of 450", "Rows 201 to 400 of 450"]);
  expect(pageLabel({ from: 1, to: 200, total: 450 }, true, "rows")).toBe("Rows 1 to 200 of 450 shown");
  expect(pageLabel({ from: 1, to: 200, total: 450 }, false)).toBe("Messages 1 to 200 of 450");
});

// FXL-62 splits the view from the drawing: `present` is part of the page's layer once it is there.
const CORE = ["orders", "summary", "filters", "paging", "render", "main"].concat(existsSync("src/present.js") ? ["present"] : []);
const source = (name) => readFileSync(`src/${name}.js`, "utf8");
const imports = (text) => [...text.matchAll(/(?:from|import)\s*["']([^"']+)["']/g)].map((m) => m[1]);

test("the layers: orders, summary, filters, paging and the page look up no FIX field", () => {
  for (const name of CORE) {
    const text = source(name);
    expect([name, /fields\s*\.\s*(find|filter|some)\s*\(/.test(text)]).toEqual([name, false]);
    // a tag compared with a value; asking whether a record has one at all is not a FIX lookup
    expect([name, /\btag\s*[!=]==?(?!=)(?!\s*(null|undefined)\b)/.test(text)]).toEqual([name, false]);
    expect([name, /\.includes\(\s*\w+\.tag\s*\)/.test(text)]).toEqual([name, false]);
  }
});

test("the layers: orders, summary, filters, paging and the page import no module that knows FIX", () => {
  const allowed = new Set(["./limits.js", "./orders.js", "./summary.js", "./filters.js", "./paging.js", "./analyse.js", "./render.js", "./decimal.js", "./present.js", "./search.js"]);
  for (const name of CORE) expect([name, imports(source(name)).filter((path) => !allowed.has(path))]).toEqual([name, []]);
  // the decimal module is the core's own: it imports nothing, so no FIX module comes in through it
  expect(imports(source("decimal"))).toEqual([]);
  if (existsSync("src/search.js")) expect(imports(source("search"))).toEqual([]);
});
