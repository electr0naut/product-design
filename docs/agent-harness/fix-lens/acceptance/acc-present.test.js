// @vitest-environment jsdom
// FXL-62: the view split from the drawing (design section 56). `present` gives plain data, `draw` draws it,
// and `render` is the two together. What the page looks like is tested by every other page file through
// `render`; here the same logs and views are drawn from a copy of what `present` gave, which must hold
// everything the drawing needs. Runs from the repo root.
import { test, expect, vi } from "vitest";

// the generated logs are many; a busy machine must not fail them on time alone
vi.setConfig({ testTimeout: 60_000 });
import { readFileSync } from "node:fs";
import { analyse, reanalyse } from "../src/interpret.js";
import { render, draw } from "../src/render.js";
import { present } from "../src/present.js";

const S = "\x01";
const enc = new TextEncoder();
function fixmsg(fields, begin = "FIX.4.4") {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${enc.encode(body).length}${S}`;
  let sum = 0;
  for (const b of enc.encode(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
const HTML = readFileSync("index.html", "utf8");
const page = () => { document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, ""); };
const q = (sel) => document.querySelector(sel);
const all = (sel) => [...document.querySelectorAll(sel)];
// what is on the page, with the state that is not in the markup
function seen() {
  return {
    html: q("main").innerHTML,
    selects: all("select").map((s) => [s.selectedIndex, s.disabled]),
    checks: all("input[type=checkbox]").map((c) => c.checked),
    buttons: all("button").map((b) => b.disabled),
  };
}
function calls() {
  const log = [];
  const h = {};
  for (const name of ["pick", "clear", "setFilter", "setPage", "setSessionRule", "setOrderPage"]) h[name] = (...a) => log.push([name, ...a]);
  return { h, log };
}
// every control is used once; the calls it makes are the page's behaviour
function pressAll(log) {
  for (const b of all("#summary button, #timeline button, #decode button")) if (!b.disabled) b.click();
  for (const s of all("#summary select")) {
    if (s.disabled) continue;
    s.selectedIndex = s.options.length - 1;
    s.dispatchEvent(new Event("change"));
  }
  for (const c of all("#summary input[type=checkbox]")) { c.checked = !c.checked; c.dispatchEvent(new Event("change")); }
  return log.splice(0);
}
function both(result, view) {
  page();
  const a = calls();
  render(result, view, a.h);
  const viaRender = seen();
  const usedRender = pressAll(a.log);
  page();
  const b = calls();
  const presented = structuredClone(present(result, view));
  draw(presented, b.h);
  const viaDraw = seen();
  const usedDraw = pressAll(b.log);
  expect(viaDraw).toEqual(viaRender);
  expect(usedDraw).toEqual(usedRender);
  return { presented, used: usedDraw, html: viaDraw.html };
}

let seq = 0;
const m = (type, from, to, ...extra) => [[35, type], [49, from], [56, to], [34, String((seq += 1))], [52, "20261202-09:00:00.000"], ...extra];
const order = (id, from = "CLI", ...extra) => m("D", from, "BRK", [11, id], [1, `ACC-${id.slice(-1)}`], [55, "AAA"], [54, "1"], [38, "100"], [40, "2"], [44, "10"], ...extra);
const rep = (id, to, execId, execType, ...extra) => m("8", "BRK", to, [11, id], [37, `O-${id}`], [17, execId], [150, execType], ...extra);
const fill = (id, to, execId, qty, px, cum, status = "1") => rep(id, to, execId, "F", [39, status], [32, qty], [31, px], [14, cum], [151, String(100 - Number(cum))], [6, px]);

const RICH = [
  fixmsg(m("A", "CLI", "BRK", [98, "0"], [108, "30"])),
  fixmsg(m("A", "BRK", "CLI", [98, "0"], [108, "30"])),
  fixmsg(order("C1")),
  fixmsg(rep("C1", "CLI", "E1", "0", [39, "0"])),
  fixmsg(fill("C1", "CLI", "E2", "40", "10", "40")),
  fixmsg(fill("C1", "CLI", "E3", "60", "10.5", "90", "2")),
  "8=FIX.4.4|9=5|35=0|10=000|",
  fixmsg(order("C2", "CLI", [453, "2"], [448, "P1"], [447, "D"], [452, "1"], [448, "P2"], [447, "D"], [452, "3"])),
  fixmsg(rep("C2", "CLI", "E4", "8", [39, "8"], [103, "1"], [58, "No such symbol"])),
  fixmsg(m("1", "CLI", "BRK", [112, "T1"])),
  fixmsg(order("X1", "OTHER")),
  fixmsg(fill("X1", "OTHER", "E5", "100", "abc", "100", "2")),
  fixmsg(m("G", "CLI", "BRK", [11, "C3"], [41, "C1"], [55, "AAA"], [54, "1"], [38, "120"], [40, "2"], [44, "11"])),
  fixmsg([[35, "0"], [49, "CLI"], [56, "BRK"], [34, "99"], [52, "20261202-09:00:09.000"]]),
  "a line that is no message",
  fixmsg(m("5", "CLI", "BRK")),
].join("\n");

const HEAD = "Time,Event,Client Order Id,Orig_ClOrdID,OrderID,ExecID,ExecRefID,Symbol,Side,Qty,Price,FillQty,FillPrice,CumQty,Leaves-Qty,AvgPx,Account,Client,Venue,Comment";
const EXPORT = [HEAD,
  "09:00:01,New,K1,,,,,VOD.L,Buy,100,101.5,,,,,,ACC1,DESK,XLON,",
  "09:00:02,Ack,K1,,V9,,,VOD.L,Buy,100,101.5,,,0,100,,,DESK,XLON,",
  "09:00:03,Partial Fill,K1,,V9,E1,,VOD.L,Buy,,,40,101.5,40,60,101.5,,DESK,XLON,first",
  "09:00:08,New,K7,,,,,BP.L,S,50,4.5,,,,,,ACC2,DESK,XPAR,",
].join("\n");

function many(orders) {
  const rows = [];
  for (let i = 1; i <= orders; i++) {
    rows.push(fixmsg(order(`B${i}`)), fixmsg(fill(`B${i}`, "CLI", `F${i}`, "100", "10", "100", "2")));
  }
  return rows.join("\n");
}

const VIEWS = [
  undefined,
  { orderId: null, orderMessage: null, filters: {}, page: 1, orderPage: 1 },
  { orderId: "C1", orderMessage: null, filters: {}, page: 1 },
  { orderId: "C1", orderMessage: 5, filters: {}, page: 1 },
  { orderId: "C2", filters: {} },
  { orderId: "X1", filters: {} },
  { orderId: "nope", filters: {} },
  { orderId: null, filters: { findings: true } },
  { orderId: null, filters: { msgType: "ExecutionReport" } },
  { orderId: null, filters: { account: "ACC-1" } },
  { orderId: null, filters: { symbol: "AAA", findings: true } },
  { orderId: "C1", filters: { findings: true } },
  { orderId: null, filters: { symbol: "none such" } },
];

test("a rich FIX log: every view drawn from a copy of what present gave is the page render draws", () => {
  const result = analyse(RICH);
  expect(result.errors.length).toBeGreaterThan(0);
  expect(result.orders.length).toBeGreaterThan(2);
  const seenCalls = new Set();
  for (const view of VIEWS) {
    const { used } = both(result, view);
    for (const [name] of used) seenCalls.add(name);
  }
  for (const session of result.sessions) both(result, { orderId: null, filters: { session: session.id } });
  expect([...seenCalls].sort()).toEqual(["clear", "pick", "setFilter"]);
});

test("a rich FIX log has the parts this file means to cover", () => {
  page();
  render(analyse(RICH));
  expect(all("#decode article.card.malformed").length).toBeGreaterThan(0);
  expect(all("#decode .findings .finding").length).toBeGreaterThan(0);
  expect(all("#decode tr.flagged").length).toBeGreaterThan(0);
  expect(all("#decode .entry-num").length).toBe(2);
  expect(all("#decode button.order-link").length).toBeGreaterThan(0);
  expect(all("#timeline li.event.gap").length).toBeGreaterThan(0);
  expect(all("#timeline button.order-link").length).toBeGreaterThan(0);
  expect(all("#summary .order-table tbody tr").length).toBeGreaterThan(2);
  expect(all("#summary .session-table tbody tr").length).toBe(2);
  expect(all("#summary .trade-table tbody tr").length).toBe(1);
  expect(all("#summary .note.left-out").length).toBe(1);
});

test("every filter value of the rich log, one at a time", () => {
  const result = analyse(RICH);
  page();
  render(result);
  const options = all("#summary label.filter").map((label, i) => [result.filters[i].key, [...label.querySelectorAll("option")].slice(1).map((o) => o.textContent)]);
  expect(options.flatMap(([, values]) => values).length).toBeGreaterThan(6);
  for (const [key, values] of options) {
    for (const value of values) {
      const { html } = both(result, { orderId: null, filters: { [key]: value } });
      expect(html).toContain("clear-filters");
    }
  }
});

test("sessions that can be read two ways: the rule and its switch come through", () => {
  const sub = (from, subId, n) => fixmsg([[35, "0"], [49, from], [50, subId], [56, "BRK"], [34, String(n)], [52, "20261202-09:00:00.000"]]);
  const result = analyse([sub("CLI", "D1", 1), sub("CLI", "D2", 1), sub("CLI", "D1", 2), sub("CLI", "D2", 2)].join("\n"));
  const first = both(result, undefined);
  expect(first.used.some(([name]) => name === "setSessionRule")).toBe(true);
  const [, key, rule] = first.used.find(([name]) => name === "setSessionRule");
  const again = reanalyse(result, { [key]: rule });
  const second = both(again, undefined);
  expect(second.html).not.toBe(first.html);
});

test("pages of messages and pages of orders", () => {
  const result = analyse(many(450));
  expect(result.errors).toEqual([]);
  for (const view of [
    { orderId: null, filters: {}, page: 1, orderPage: 1 },
    { orderId: null, filters: {}, page: 3, orderPage: 2 },
    { orderId: null, filters: {}, page: 5, orderPage: 3 },
    { orderId: null, filters: {}, page: 99, orderPage: 99 },
    { orderId: "B300", orderMessage: null, filters: {}, page: 1, orderPage: 2 },
    { orderId: null, filters: { msgType: "ExecutionReport" }, page: 2, orderPage: 2 },
  ]) {
    const { used } = both(result, view);
    expect(used.some(([name]) => name === "setPage")).toBe(view.orderId == null);
    expect(used.some(([name]) => name === "setOrderPage")).toBe(true);
  }
});

test("an order export, a log over the limit, an empty paste and a paste without messages", () => {
  const exported = analyse(EXPORT);
  expect(exported.reader.id).toBe("delimited");
  both(exported, undefined);
  both(exported, { orderId: "K1", filters: {} });
  both(exported, { orderId: null, filters: { account: "ACC1" } });
  const line = `${fixmsg(m("0", "A", "B"))}\n`;
  const over = analyse(line.repeat(10_001));
  expect(over.ok).toBe(false);
  expect(both(over, undefined).html).toContain("10001 message candidates");
  both(analyse(""), undefined);
  both(analyse("nothing to read here"), { orderId: null, filters: {} });
});

test("draw replaces what was drawn before and keeps the headings", () => {
  page();
  const headings = all("#timeline > :first-child, #decode > :first-child").map((n) => n.outerHTML);
  draw(structuredClone(present(analyse(RICH), undefined)), {});
  const first = q("main").innerHTML;
  draw(structuredClone(present(analyse(many(3)), undefined)), {});
  draw(structuredClone(present(analyse(RICH), undefined)), {});
  expect(q("main").innerHTML).toBe(first);
  expect(all("#timeline > :first-child, #decode > :first-child").map((n) => n.outerHTML)).toEqual(headings);
});

test("draw without handlers draws the same and its controls do nothing", () => {
  const result = analyse(RICH);
  page();
  render(result, { orderId: "C1", filters: {} }, {});
  const withHandlers = q("main").innerHTML;
  page();
  draw(structuredClone(present(result, { orderId: "C1", filters: {} })));
  expect(q("main").innerHTML).toBe(withHandlers);
  for (const b of all("#summary button, #timeline button, #decode button")) b.click();
});

test("draw reads only what it is given: the same copy draws the same page after the result has gone", () => {
  let result = analyse(RICH);
  const view = { orderId: "C1", orderMessage: null, filters: {}, page: 1 };
  page();
  render(result, view, {});
  const expected = q("main").innerHTML;
  const copy = structuredClone(present(result, view));
  // empty the result in place: a draw that still looked into it would now differ or throw
  for (const key of Object.keys(result)) {
    if (Array.isArray(result[key])) result[key].length = 0;
    else if (result[key] instanceof Map || result[key] instanceof Set) result[key].clear();
  }
  result = null;
  page();
  draw(copy, {});
  expect(q("main").innerHTML).toBe(expected);
});
