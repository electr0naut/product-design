// @vitest-environment jsdom
// FXL-47: the delimited reader (PRD v2.0 US-019, AC-104; design v2.0 sections 34, 37 and 42). An order-history
// export with a header line is read into the same records as a FIX log, and the core and the page work on them
// unchanged. Every figure was worked by hand. Runs from the repo root.
import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { analyse, reanalyse } from "../src/interpret.js";
import { READERS, readerFor } from "../src/readers/index.js";
import { orderGroups } from "../src/orders.js";
import { tradeSummary } from "../src/summary.js";
import { filterOptions, applyFilters } from "../src/filters.js";
import { render } from "../src/render.js";

const HTML = readFileSync("index.html", "utf8");
const page = () => { document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, ""); };
const all = (sel) => [...document.querySelectorAll(sel)];
const texts = (sel) => all(sel).map((n) => n.textContent.trim());
const draw = (result, filters = {}) => { page(); render(result, { orderId: null, orderMessage: null, filters, page: 1 }, {}); };
const reader = () => READERS.find((r) => r.id === "delimited");

const HEAD = "Time,Event,Client Order Id,Orig_ClOrdID,OrderID,ExecID,ExecRefID,Symbol,Side,Qty,Price,FillQty,FillPrice,CumQty,Leaves-Qty,AvgPx,Account,Client,Venue,Comment";
const ROWS = [
  "09:00:01,New,K1,,,,,VOD.L,Buy,100,101.5,,,,,,ACC1,DESK,XLON,",
  "09:00:02,Ack,K1,,V9,,,VOD.L,Buy,100,101.5,,,0,100,,,DESK,XLON,",
  "09:00:03,Partial Fill,K1,,V9,E1,,VOD.L,Buy,,,40,101.5,40,60,101.5,,DESK,XLON,first",
  "09:00:04,Replace Request,K2,K1,V9,,,VOD.L,Buy,120,101.75,,,,,,ACC1,DESK,XLON,",
  "09:00:05,Replaced,K2,K1,V9,,,VOD.L,Buy,120,101.75,,,40,80,101.5,,DESK,XLON,",
  "09:00:06,Trade,K2,,V9,E2,,VOD.L,Buy,,,80,101.75,120,0,101.6667,,DESK,XLON,",
  "09:00:07,Note,,,,,,,,,,,,,,,,,,\"lunch, then \"\"back\"\"\"",
  "09:00:08,New,K7,,,,,BP.L,S,50,4.5,,,,,,ACC2,DESK,XPAR,",
  "09:00:09,Fill,K7,,P3,X1,,BP.L,2,,,50,4.5,50,0,4.5,,DESK,XPAR,",
  "09:00:10,Bust,K7,,P3,X2,X1,BP.L,2,,,,,0,50,,,DESK,XPAR,",
  "09:00:11,Cancel Request,K8,K7,P3,,,BP.L,sell,,,,,,,,ACC2,DESK,XPAR,",
  "09:00:12,Canceled,K8,K7,P3,,,BP.L,sell,,,,,0,0,,,DESK,XPAR,",
];
const FILE = [HEAD, ...ROWS].join("\n");
const FIX = "8=FIX.4.4|9=5|35=0|10=161|";

test("the reader is in the list after the FIX reader, with its name, noun and empty text", () => {
  expect(READERS.map((r) => r.id)).toEqual(["fix", "delimited"]);
  const r = reader();
  expect([r.name, r.noun, r.empty]).toEqual(["Order history (delimited)", ["row", "rows"], "No rows found in the pasted text."]);
  expect(r.reread).toBeUndefined();
});

test("detect: 0.9 when the header has symbol, side and an order identifier, otherwise 0", () => {
  const d = (text) => reader().detect(text);
  expect(d(FILE)).toBe(0.9);
  expect(d("symbol;side;orderid\nVOD.L;buy;1")).toBe(0.9);
  expect(d("INSTRUMENT\tSIDE\tOrig Cl Ord ID")).toBe(0.9);
  expect(d("symbol,side,price")).toBe(0);
  expect(d("symbol,clordid,price")).toBe(0);
  expect(d("side,clordid")).toBe(0);
  expect(d("")).toBe(0);
  expect(d(FIX)).toBe(0);
  expect(d("\n\n" + FILE)).toBe(0.9);
  // the window limits where the header starts; its line is read to the end (design, 2026-11-30)
  expect(d("x".repeat(4090) + ",symbol,side,orderid")).toBe(0.9);
  expect(d("\n".repeat(4095) + FILE)).toBe(0.9);
  expect(d("\n".repeat(4096) + FILE)).toBe(0);
});

test("analyse chooses the reader by the text, and by name whatever the text", () => {
  expect(analyse(FILE).reader.id).toBe("delimited");
  expect(analyse(FIX).reader.id).toBe("fix");
  expect(analyse("hello").reader.id).toBe("fix");
  expect(analyse(FILE, {}, "fix").reader.id).toBe("fix");
  expect(analyse(FIX, {}, "delimited").reader.id).toBe("delimited");
  expect(readerFor(FILE).id).toBe("delimited");
});

test("the reading: keys, what it has, its filters, and the empty lists", () => {
  const r = analyse(FILE);
  expect(Object.keys(r).sort()).toEqual(["decoded", "errors", "filters", "has", "limit", "messages", "ok", "orders", "pairs", "reader", "sessions", "timeline"]);
  expect(r.ok).toBe(true);
  expect(r.reader).toEqual({ id: "delimited", name: "Order history (delimited)", noun: ["row", "rows"], empty: "No rows found in the pasted text." });
  expect(r.has).toEqual({ sequence: false, sessions: false, findings: true, groups: false });
  expect(r.filters).toEqual([{ key: "account", label: "Account" }, { key: "client", label: "Client" }, { key: "executor", label: "Executor" }]);
  expect([r.messages, r.errors, r.timeline, r.pairs, r.sessions]).toEqual([[], [], [], [], []]);
  expect(r.decoded.map((d) => d.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  expect(reanalyse(r, { anything: 1 })).toBe(r);
});

test("filters are offered only for the columns the file has", () => {
  expect(analyse("symbol,side,clordid,account\nVOD.L,buy,K1,A").filters).toEqual([{ key: "account", label: "Account" }]);
  const r = analyse("symbol,side,clordid,sender,target\nVOD.L,buy,K1,DESK,XLON");
  expect(r.filters).toEqual([{ key: "client", label: "Client" }, { key: "executor", label: "Executor" }]);
  expect(r.decoded[0].filterValues).toEqual({ client: "DESK", executor: "XLON" });
  expect(analyse("symbol,side,clordid\nVOD.L,buy,K1").filters).toEqual([]);
});

test("a record: number, label, head and one field per column", () => {
  const [first, , fill, , , , note] = analyse(FILE).decoded;
  expect([first.number, first.label]).toEqual([1, "New"]);
  expect(first.head).toEqual({ time: "09:00:01", from: "DESK", to: "XLON", seq: null });
  expect(fill.head).toEqual({ time: "09:00:03", from: "XLON", to: "DESK", seq: null });
  expect(first.fields.length).toBe(20);
  expect(first.fields[0]).toEqual({ name: "Time", value: "09:00:01", enumName: null, known: true });
  expect(first.fields[2]).toEqual({ name: "Client Order Id", value: "K1", enumName: null, known: true, link: true });
  expect(first.fields[3]).toEqual({ name: "Orig_ClOrdID", value: "", enumName: null, known: true });
  expect(fill.fields.filter((f) => f.link).map((f) => f.name)).toEqual(["Client Order Id", "OrderID"]);
  expect(fill.fields[5].link).toBeUndefined();
  expect(fill.fields[19].value).toBe("first");
  expect(first.fields.every((f) => !("tag" in f))).toBe(true);
  expect([note.label, note.head, note.order]).toEqual(["Note", { time: "09:00:07", from: null, to: null, seq: null }, null]);
  expect(note.fields[19].value).toBe('lunch, then "back"');
  expect(note.filterValues).toEqual({ account: null, client: null, executor: null });
});

test("order facts: every fact is the string of its column, or null when the cell is empty", () => {
  const d = analyse(FILE).decoded;
  expect(d[0].order).toEqual({
    kind: "new", report: false, client: "DESK", executor: "XLON", clOrdId: "K1", origClOrdId: null, orderId: null, execId: null, execRefId: null,
    symbol: "VOD.L", side: "buy", orderQty: "100", price: "101.5", lastQty: null, lastPx: null, cumQty: null, leavesQty: null, avgPx: null,
    account: "ACC1", state: null, tif: null, statusReqId: null, text: null, shown: { side: "Buy", type: null, status: null, rejReason: null }, counts: true,
  });
  expect(d[5].order).toEqual({
    kind: "fill", report: true, client: "DESK", executor: "XLON", clOrdId: "K2", origClOrdId: null, orderId: "V9", execId: "E2", execRefId: null,
    symbol: "VOD.L", side: "buy", orderQty: null, price: null, lastQty: "80", lastPx: "101.75", cumQty: "120", leavesQty: "0", avgPx: "101.6667",
    account: null, state: null, tif: null, statusReqId: null, text: null, shown: { side: "Buy", type: null, status: "Trade", rejReason: null }, counts: true,
  });
  expect(d[9].order.execRefId).toBe("X1");
  expect(d[0].filterValues).toEqual({ account: "ACC1", client: "DESK", executor: "XLON" });
});

test("kind, report and side are read from the words, whatever their case", () => {
  const kinds = [
    ["new", "new", false], ["FILL", "fill", true], ["Trade", "fill", true], ["partial fill", "fill", true],
    ["Cancel Request", "cancelRequest", false], ["replace request", "replaceRequest", false],
    ["Cancelled", "cancelled", true], ["canceled", "cancelled", true], ["Replaced", "replaced", true], ["Rejected", "other", true],
    ["Acknowledged", "acknowledgement", true], ["ACK", "acknowledgement", true],
    ["Trade Cancel", "tradeCancel", true], ["bust", "tradeCancel", true], ["trade correct", "tradeCorrect", true],
    [" New ", "new", false], ["Amend", "other", false], ["", "other", false],
  ];
  const r = analyse(["status,symbol,side,clordid", ...kinds.map(([word]) => `${word},VOD.L,buy,K1`)].join("\n"));
  expect(r.decoded.map((d) => [d.order.kind, d.order.report])).toEqual(kinds.map(([, kind, report]) => [kind, report]));
  expect(r.decoded.map((d) => d.label).slice(15)).toEqual([" New ", "Amend", "Row"]);
  const sides = [["buy", "buy"], ["B", "buy"], ["1", "buy"], ["Sell", "sell"], ["s", "sell"], ["2", "sell"], ["short", null], ["", null], ["3", null]];
  const s = analyse(["symbol,side,clordid", ...sides.map(([word]) => `VOD.L,${word},K1`)].join("\n"));
  expect(s.decoded.map((d) => d.order.side)).toEqual(sides.map(([, side]) => side));
  expect(s.decoded.map((d) => d.order.shown.side)).toEqual(["buy", "B", "1", "Sell", "s", "2", "short", null, "3"]);
});

test("a row is about an order when it has a known kind or an identifier", () => {
  const r = analyse("event,symbol,side,clordid,orderid\nNote,VOD.L,buy,,\nNote,,,K1,\nNote,,,,V1\nNew,,,,\nRejected,,,,");
  expect(r.decoded.map((d) => d.order && d.order.kind)).toEqual([null, "other", "other", "new", "other"]);
});

test("columns are found by header whatever its case, spaces, _ and -; the first of two wins; others are only fields", () => {
  const r = analyse("TIMESTAMP;Exec Type;client_order_id;Original-Client-Order-Id;ORDER ID;Execution Id;instrument;SIDE;quantity;Limit Price;Filled_Qty;fill price;cum qty;average-price;qty;Broker;Sender;Desk\n"
    + "t1;fill;K1;K0;V1;E1;VOD.L;buy;100;9.5;10;9.4;10;9.4;999;XLON;DESK;D7");
  expect(r.errors).toEqual([]);
  const o = r.decoded[0].order;
  expect([o.kind, o.clOrdId, o.origClOrdId, o.orderId, o.execId, o.symbol, o.side, o.orderQty, o.price, o.lastQty, o.lastPx, o.cumQty, o.avgPx, o.executor, o.client])
    .toEqual(["fill", "K1", "K0", "V1", "E1", "VOD.L", "buy", "100", "9.5", "10", "9.4", "10", "9.4", "XLON", "DESK"]);
  expect(r.decoded[0].head.time).toBe("t1");
  expect(r.decoded[0].fields.map((f) => f.name)[17]).toBe("Desk");
  expect(r.decoded[0].fields.length).toBe(18);
});

test("the delimiter is the one that splits the header into the most columns; comma, then semicolon, then tab on a tie", () => {
  const tab = analyse("symbol\tside\tclordid\tnote\nVOD.L\tbuy\tK1\ta,b;c");
  expect(tab.decoded[0].fields.map((f) => f.value)).toEqual(["VOD.L", "buy", "K1", "a,b;c"]);
  const semi = analyse("symbol;side;clordid;a,b\nVOD.L;buy;K1;x,y");
  expect(semi.decoded[0].fields.map((f) => f.name)).toEqual(["symbol", "side", "clordid", "a,b"]);
  const tie = analyse("symbol,side;clordid\nVOD.L,buy;K1", {}, "delimited");
  expect(tie.decoded[0].fields.map((f) => f.name)).toEqual(["symbol", "side;clordid"]);
});

test("quotes: a quoted value keeps the delimiter, and two quotes are one", () => {
  const r = analyse('symbol,side,clordid,note\n"VOD.L",buy,"K,1","say ""hi"""\nBP.L,sell,K2,""');
  expect(r.decoded[0].fields.map((f) => f.value)).toEqual(["VOD.L", "buy", "K,1", 'say "hi"']);
  expect(r.decoded[0].order.clOrdId).toBe("K,1");
  expect(r.decoded[1].fields[3].value).toBe("");
});

test("lines: CRLF, a byte order mark and blank lines are not rows; a row with another number of values is an error", () => {
  const r = analyse("﻿symbol,side,clordid\r\nVOD.L,buy,K1\r\n\r\nBP.L,sell\r\nBP.L,sell,K2,extra\r\n   \r\nRR.L,buy,K3\r\n");
  expect(r.reader.id).toBe("delimited");
  expect(r.decoded.map((d) => d.number)).toEqual([1, 4]);
  expect(r.decoded[0].fields[0].name).toBe("symbol");
  expect(r.decoded[1].order.clOrdId).toBe("K3");
  expect(r.errors).toEqual([
    { number: 2, position: null, rule: "columns", text: "Row 2: 2 values where the header has 3" },
    { number: 3, position: null, rule: "columns", text: "Row 3: 4 values where the header has 3" },
  ]);
});

test("a header alone gives no rows, and the page shows the reader's own text", () => {
  const r = analyse("symbol,side,clordid\n");
  expect([r.ok, r.decoded, r.errors]).toEqual([true, [], []]);
  draw(r);
  expect(texts("#decode p.empty")).toEqual(["No rows found in the pasted text."]);
  expect(texts("div.stats span.reader")).toEqual(["Order history (delimited)"]);
});

test("limits: 10,000 rows are read and 10,001 are refused, with a warning that names both numbers", () => {
  const head = "symbol,side,clordid";
  const rows = (n) => [head, ...Array.from({ length: n }, (_, i) => `VOD.L,buy,K${i}`)].join("\n");
  const fine = analyse(rows(10000));
  expect([fine.ok, fine.decoded.length, fine.limit.messages, fine.limit.warning]).toEqual([true, 10000, 10000, null]);
  const text = rows(10001);
  const over = analyse(text);
  expect([over.ok, over.decoded, over.reader.id]).toEqual([false, [], "delimited"]);
  expect(over.limit).toEqual({ ok: false, bytes: text.length, messages: 10001, warning: `Text has ${text.length} bytes and 10001 rows; split it into smaller parts.` });
  const big = head + "\n" + "VOD.L,buy,K1," + "x".repeat(10485760);
  expect(analyse(big).ok).toBe(false);
});

test("the core groups the rows into orders and sums them, as it does for FIX", () => {
  const r = analyse(FILE);
  expect(orderGroups(r.decoded)).toEqual([
    { clOrdIds: ["K1", "K2"], orderIds: ["V9"], numbers: [1, 2, 3, 4, 5, 6], sessions: [""] },
    { clOrdIds: ["K7", "K8"], orderIds: ["P3"], numbers: [8, 9, 10, 11, 12], sessions: [""] },
  ]);
  const { rows, unmatched } = tradeSummary(r.decoded);
  expect(unmatched).toBe(0);
  expect(rows.map((row) => row.symbol)).toEqual(["BP.L", "VOD.L"]);
  const vod = rows[1].buy;
  expect([vod.orders, vod.orderedQty, vod.fills, vod.filledQty, vod.notional]).toEqual([1, '100', 2, '120', '12200']);
  const bp = rows[0].sell;
  expect([bp.orders, bp.orderedQty, bp.fills, bp.filledQty, bp.notional]).toEqual([1, '50', 0, '0', '0']);
});

test("the filters narrow the rows; the account filter keeps the whole order", () => {
  const r = analyse(FILE);
  expect(filterOptions(r.decoded)).toEqual({ account: ["ACC1", "ACC2"], client: ["DESK"], executor: ["XLON", "XPAR"] });
  expect(applyFilters(r.decoded, { executor: "XPAR" }).map((d) => d.number)).toEqual([8, 9, 10, 11, 12]);
  expect(applyFilters(r.decoded, { account: "ACC1" }).map((d) => d.number)).toEqual([1, 2, 3, 4, 5, 6]);
});

test("the page: the strip, one card per row with a row per column, no tag, no sessions, no timeline rows", () => {
  draw(analyse(FILE));
  expect(texts("div.stats > span")).toEqual(["Order history (delimited)", "12 rows", "12 valid", "0 malformed", "2 orders", "0 with findings"]);
  expect(all("#decode > article.card").length).toBe(12);
  const first = all("#decode > article.card")[0];
  expect(first.querySelector(".card-head .num").textContent).toBe("#1");
  const cells = [...first.querySelectorAll("tbody tr")].map((tr) => [...tr.children].map((td) => td.textContent));
  expect(cells.length).toBe(20);
  expect(cells[2].slice(0, 3)).toEqual(["", "Client Order Id", "K1"]);
  expect(first.querySelectorAll("button.order-link").length).toBe(1);
  expect(document.querySelector(".sessions")).toBeNull();
  draw(analyse(FILE), { executor: "XPAR" });
  expect(texts("div.stats > span")).toEqual(["Order history (delimited)", "5 of 12 rows", "1 order", "0 with findings"]);
});

test("a malformed row is shown in its place among the cards", () => {
  draw(analyse("symbol,side,clordid\nVOD.L,buy,K1\nBP.L,sell\nRR.L,buy,K3"));
  expect(texts("div.stats > span").slice(1, 4)).toEqual(["3 rows", "2 valid", "1 malformed"]);
  expect(document.querySelector("#decode").textContent).toContain("Row 2: 2 values where the header has 3");
});
