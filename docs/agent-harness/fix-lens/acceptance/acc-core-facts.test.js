// FXL-44: the order story and the trading summary read order facts only (PRD v2.0 US-019, AC-101; design v2.0 section 35).
// The records are written by hand and have no FIX fields at all, so a module that still looks for a tag finds nothing.
// Every figure was worked by hand. Runs from the repo root.
import { test, expect } from "vitest";
import { analyse } from "../src/interpret.js";
import { orderGroups, findOrder } from "../src/orders.js";
import { tradeSummary, leftOutFills } from "../src/summary.js";

const NONE = {
  kind: "other", client: null, executor: null, clOrdId: null, origClOrdId: null, orderId: null, execId: null, execRefId: null,
  symbol: null, side: null, orderQty: null, price: null, lastQty: null, lastPx: null, cumQty: null, leavesQty: null, avgPx: null,
  account: null, counts: true,
};
// rec(number, facts): a record as any reader could give it. No `fields`.
const rec = (number, order) => ({ number, label: `Row ${number}`, order: order === null ? null : { ...NONE, ...order } });
const P = { client: "CLI", executor: "BRK" };
const side = (orders, orderedQty, fills, filledQty, notional, pricedQty) => ({ orders, orderedQty: String(orderedQty), fills, filledQty: String(filledQty), notional: String(notional), pricedQty: String(pricedQty) });
const ZERO = side(0, 0, 0, 0, 0, 0);

test("orderGroups: records are grouped by the identifiers in their order facts", () => {
  const g = orderGroups([
    rec(1, { ...P, kind: "new", clOrdId: "C1" }),
    rec(2, { ...P, kind: "acknowledgement", clOrdId: "C1", orderId: "O1" }),
    rec(3, { ...P, kind: "replaceRequest", clOrdId: "C2", origClOrdId: "C1" }),
    rec(4, { ...P, kind: "fill", orderId: "O1" }),
    rec(5, { ...P, kind: "new", clOrdId: "C9" }),
  ]);
  expect(g).toEqual([{ clOrdIds: ["C1", "C2"], orderIds: ["O1"], numbers: [1, 2, 3, 4], sessions: [""] }, { clOrdIds: ["C9"], orderIds: [], numbers: [5], sessions: [""] }]);
  expect(findOrder(g, "O1")).toBe(g[0]);
  expect(findOrder(g, "C1", 5)).toBe(g[1]);
});

test("orderGroups: a record without order facts, or with no identifier, is in no group", () => {
  const g = orderGroups([rec(1, null), rec(2, { ...P, kind: "other" }), rec(3, { ...P, clOrdId: "" }), rec(4, { ...P, clOrdId: "C1" })]);
  expect(g).toEqual([{ clOrdIds: ["C1"], orderIds: [], numbers: [4], sessions: [""] }]);
});

test("orderGroups: a ClOrdID belongs to its client and an OrderID to its executor", () => {
  const g = orderGroups([
    rec(1, { client: "A", executor: "X", clOrdId: "C1" }),
    rec(2, { client: "B", executor: "X", clOrdId: "C1" }),
    rec(3, { client: "A", executor: "X", clOrdId: "C1", orderId: "O1" }),
    rec(4, { client: "D", executor: "Y", orderId: "O1" }),
    rec(5, { client: "E", executor: "X", orderId: "O1" }),
  ]);
  expect(g.map((x) => x.numbers)).toEqual([[1, 3, 5], [2], [4]]);
});

test("orderGroups: fields are not read, whatever they say", () => {
  const fields = [{ tag: 35, value: "D" }, { tag: 49, value: "ZZZ" }, { tag: 56, value: "YYY" }, { tag: 11, value: "WRONG" }, { tag: 37, value: "WRONG" }];
  const g = orderGroups([
    { ...rec(1, { ...P, clOrdId: "C1" }), fields },
    { ...rec(2, { ...P, clOrdId: "C2" }), fields },
    { ...rec(3, null), fields },
  ]);
  expect(g).toEqual([{ clOrdIds: ["C1"], orderIds: [], numbers: [1], sessions: [""] }, { clOrdIds: ["C2"], orderIds: [], numbers: [2], sessions: [""] }]);
});

const BOOK = [
  rec(1, { ...P, kind: "new", clOrdId: "C1", symbol: "VOD.L", side: "buy", orderQty: "100" }),
  rec(2, { ...P, kind: "fill", clOrdId: "C1", orderId: "O1", execId: "E1", symbol: "VOD.L", side: "buy", lastQty: "40", lastPx: "10" }),
  rec(3, { ...P, kind: "fill", clOrdId: "C1", orderId: "O1", execId: "E2", symbol: "VOD.L", side: "buy", lastQty: "60", lastPx: "11" }),
  rec(4, { ...P, kind: "new", clOrdId: "C2", symbol: "BP.L", side: "sell", orderQty: "7.5" }),
  rec(5, { ...P, kind: "fill", clOrdId: "C2", orderId: "O2", execId: "E3", symbol: "BP.L", side: "sell", lastQty: "7.5", lastPx: "2" }),
  rec(6, null),
];

test("tradeSummary: orders and fills are summed from the order facts", () => {
  expect(tradeSummary(BOOK)).toEqual({ unmatched: 0, rows: [
    { symbol: "BP.L", buy: ZERO, sell: side(1, 7.5, 1, 7.5, 15, 7.5) },
    { symbol: "VOD.L", buy: side(1, 100, 2, 100, 1060, 100), sell: ZERO },
  ] });
});

test("tradeSummary: only the records shown are summed", () => {
  expect(tradeSummary(BOOK, new Set([1, 2]))).toEqual({ unmatched: 0, rows: [{ symbol: "VOD.L", buy: side(1, 100, 1, 40, 400, 40), sell: ZERO }] });
});

test("tradeSummary: a record that does not count is left out, order or fill", () => {
  const twice = [...BOOK, rec(7, { ...BOOK[0].order, counts: false }), rec(8, { ...BOOK[1].order, execId: "E9", counts: false })];
  expect(tradeSummary(twice)).toEqual(tradeSummary(BOOK));
});

test("tradeSummary: the same ExecID again from the same executor and order is counted once; from another executor it is another fill", () => {
  const fill = (number, executor) => rec(number, { client: "CLI", executor, kind: "fill", orderId: "O1", execId: "E1", symbol: "X", side: "buy", lastQty: "10", lastPx: "2" });
  expect(tradeSummary([fill(1, "BRK"), fill(2, "BRK")]).rows).toEqual([{ symbol: "X", buy: side(0, 0, 1, 10, 20, 10), sell: ZERO }]);
  expect(tradeSummary([fill(1, "BRK"), fill(2, "VEN")]).rows).toEqual([{ symbol: "X", buy: side(0, 0, 2, 20, 40, 20), sell: ZERO }]);
});

test("tradeSummary: a trade cancel takes its fill out and a trade correct replaces its figures, wherever they stand", () => {
  const base = { ...P, orderId: "O1", symbol: "X", side: "buy" };
  const s = tradeSummary([
    rec(1, { ...base, kind: "tradeCorrect", execId: "E3", execRefId: "E1", lastQty: "8", lastPx: "3" }),
    rec(2, { ...base, kind: "fill", execId: "E1", lastQty: "10", lastPx: "2" }),
    rec(3, { ...base, kind: "fill", execId: "E2", lastQty: "5", lastPx: "4" }),
    rec(4, { ...base, kind: "tradeCancel", execId: "E4", execRefId: "E2" }),
    rec(5, { ...base, kind: "tradeCancel", execId: "E5", execRefId: "NOPE" }),
  ]);
  expect(s).toEqual({ unmatched: 1, rows: [{ symbol: "X", buy: side(0, 0, 1, 8, 24, 8), sell: ZERO }] });
});

test("tradeSummary: a fill without a symbol, a side or a quantity above zero adds nothing", () => {
  const base = { ...P, kind: "fill", orderId: "O1", symbol: "X", side: "buy", lastQty: "10", lastPx: "2" };
  const s = tradeSummary([
    rec(1, { ...base, execId: "E1", symbol: null }), rec(2, { ...base, execId: "E2", side: null }),
    rec(3, { ...base, execId: "E3", lastQty: "0" }), rec(4, { ...base, execId: "E4", lastQty: null }),
    rec(5, { ...base, execId: "E5", lastPx: null }),
  ]);
  expect(s.rows).toEqual([{ symbol: "X", buy: side(0, 0, 1, 10, 0, 0), sell: ZERO }]);
});

test("leftOutFills: a fill or correction whose quantity or price is not a number is left out and counted", () => {
  const base = { ...P, kind: "fill", orderId: "O1", symbol: "X", side: "buy", lastQty: "10", lastPx: "2" };
  const records = [
    rec(1, { ...base, execId: "E1" }),
    rec(2, { ...base, execId: "E2", lastQty: "ten" }),
    rec(3, { ...base, execId: "E3", lastPx: "1e3" }),
    rec(4, { ...base, kind: "tradeCorrect", execId: "E4", execRefId: "E1", lastQty: "x" }),
    rec(5, { ...base, kind: "tradeCancel", execId: "E5", execRefId: "E1", lastQty: "x" }),
    rec(6, { ...base, kind: "acknowledgement", execId: "E6", lastQty: "x" }),
    rec(7, null),
  ];
  expect(leftOutFills(records)).toBe(3);
  expect(leftOutFills(records, new Set([1, 2]))).toBe(1);
  expect(tradeSummary(records)).toEqual({ unmatched: 0, rows: [] });
});

test("tradeSummary and leftOutFills: fields are not read, whatever they say", () => {
  const fields = [{ tag: 35, value: "8" }, { tag: 150, value: "F" }, { tag: 55, value: "WRONG" }, { tag: 54, value: "2" }, { tag: 32, value: "abc" },
    { tag: 31, value: "9" }, { tag: 17, value: "E1" }, { tag: 37, value: "O1" }, { tag: 8, value: "FIX.4.4" }];
  const records = [{ ...BOOK[0], fields, supported: true }, { ...BOOK[1], fields, supported: true }, { ...rec(9, null), fields, supported: true }];
  expect(tradeSummary(records)).toEqual({ unmatched: 0, rows: [{ symbol: "VOD.L", buy: side(1, 100, 1, 40, 400, 40), sell: ZERO }] });
  expect(leftOutFills(records)).toBe(0);
});

const S = "\x01";
const enc = new TextEncoder();
function fixmsg(begin, fields) {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${enc.encode(body).length}${S}`;
  let sum = 0;
  for (const b of enc.encode(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}

test("a FIX log gives the same groups, summary and left-out count when every record's fields are taken away", () => {
  const row = (type, from, to, seq, extra, begin = "FIX.4.4") => fixmsg(begin, [[35, type], [49, from], [56, to], [34, String(seq)], ...extra]);
  const r = analyse([
    row("D", "CLI", "BRK", 1, [[11, "C1"], [55, "VOD.L"], [54, "1"], [38, "100"]]),
    row("8", "BRK", "CLI", 1, [[11, "C1"], [37, "O1"], [17, "E1"], [150, "F"], [55, "VOD.L"], [54, "1"], [32, "40"], [31, "10.5"]]),
    row("8", "BRK", "CLI", 2, [[11, "C1"], [37, "O1"], [17, "E2"], [150, "F"], [55, "VOD.L"], [54, "1"], [32, "abc"], [31, "10.5"]]),
    row("G", "CLI", "BRK", 2, [[11, "C2"], [41, "C1"], [55, "VOD.L"], [54, "1"], [38, "120"]]),
    row("8", "BRK", "CLI", 3, [[11, "C2"], [37, "O1"], [17, "E3"], [150, "H"], [19, "E1"], [55, "VOD.L"], [54, "1"]]),
    row("D", "CLI", "BRK", 3, [[11, "C7"], [55, "BP.L"], [54, "2"], [38, "5"]], "FIX.4.2"),
    row("8", "BRK", "CLI", 4, [[11, "C7"], [37, "O7"], [17, "E7"], [20, "0"], [150, "2"], [55, "BP.L"], [54, "2"], [32, "5"], [31, "2"]], "FIX.4.2"),
    row("9", "BRK", "CLI", 5, [[11, "C8"], [37, "NONE"]]),
    row("0", "CLI", "BRK", 4, []),
  ].join("\n"));
  expect(r.errors).toEqual([]);
  const bare = r.decoded.map(({ fields: _, ...rest }) => rest);
  // The FIX 4.2 messages are another session than the FIX 4.4 ones (design section 25), so C7 is in session 2.
  const groups = orderGroups(bare);
  expect(groups).toEqual([{ clOrdIds: ["C1", "C2"], orderIds: ["O1"], numbers: [1, 2, 3, 4, 5], sessions: [1] },
    { clOrdIds: ["C7"], orderIds: ["O7"], numbers: [6, 7], sessions: [2] }, { clOrdIds: ["C8"], orderIds: [], numbers: [8], sessions: [1] }]);
  expect(orderGroups(r.decoded)).toEqual(groups);
  const summary = tradeSummary(bare);
  expect(summary).toEqual({ unmatched: 0, rows: [
    { symbol: "BP.L", buy: ZERO, sell: side(1, 5, 1, 5, 10, 5) },
    { symbol: "VOD.L", buy: side(1, 100, 0, 0, 0, 0), sell: ZERO },
  ] });
  expect(tradeSummary(r.decoded)).toEqual(summary);
  expect(leftOutFills(bare)).toBe(1);
  expect(leftOutFills(r.decoded)).toBe(1);
});
