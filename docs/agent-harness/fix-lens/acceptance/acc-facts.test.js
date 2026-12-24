// FXL-43: what the FIX reader says about each record (PRD v2.0 US-019, AC-100; design v2.0 sections 34 and 36).
// Every expected value was read by hand from the messages written here. Runs from the repo root.
import { test, expect } from "vitest";
import { analyse, reanalyse } from "../src/interpret.js";
import { facts } from "../src/facts.js";

const S = "\x01";
const enc = new TextEncoder();
function fixmsg(begin, fields) {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${enc.encode(body).length}${S}`;
  let sum = 0;
  for (const b of enc.encode(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
// row(type, from, to, seq, extra, begin): one message; the time is 10:00 plus seq seconds.
const row = (type, from, to, seq, extra = [], begin = "FIX.4.4") =>
  fixmsg(begin, [[35, type], [49, from], [56, to], [34, String(seq)], [52, `20261129-10:00:${String(seq).padStart(2, "0")}`], ...extra]);
const read = (...lines) => {
  const r = analyse(lines.join("\n"));
  expect(r.errors).toEqual([]);
  return r;
};
const NEW = [[11, "C1"], [1, "ACC1"], [55, "VOD.L"], [54, "1"], [38, "100"], [40, "2"], [44, "101.50"]];
const ORDER_KEYS = ["account", "avgPx", "clOrdId", "client", "counts", "cumQty", "execId", "execRefId", "executor", "kind",
  "lastPx", "lastQty", "leavesQty", "orderId", "orderQty", "origClOrdId", "price", "side", "symbol"];

test("the result says which reader read it, what the page may draw and which filters it offers", () => {
  const r = read(row("0", "CLI", "BRK", 1));
  expect(r.reader).toMatchObject({ id: "fix", name: "FIX log", noun: ["message", "messages"] });
  expect(r.has).toEqual({ sequence: true, sessions: true, findings: true, groups: true });
  expect(r.filters.map((f) => f.key)).toEqual(["account", "senderCompId", "senderSubId", "targetCompId", "targetSubId"]);
  expect(r.filters.map((f) => f.label)).toEqual(["Account", "SenderCompID", "SenderSubID", "TargetCompID", "TargetSubID"]);
});

test("a log over the limit and an empty text still name the reader", () => {
  const big = analyse(Array.from({ length: 10001 }, (_, i) => row("0", "A", "B", i + 1)).join("\n"));
  expect(big.ok).toBe(false);
  expect(big.reader.id).toBe("fix");
  expect(big.filters.length).toBe(5);
  const none = analyse("nothing here");
  expect(none.ok).toBe(true);
  expect(none.reader.id).toBe("fix");
  expect(none.has.sessions).toBe(true);
  expect(none.decoded).toEqual([]);
});

test("head: the time without its date, the two parties and the sequence number, as strings", () => {
  const r = read(row("0", "CLI", "BRK", 7));
  expect(r.decoded[0].head).toEqual({ time: "10:00:07", from: "CLI", to: "BRK", seq: "7" });
});

test("head: what the message does not carry is null", () => {
  const r = analyse(fixmsg("FIX.4.4", [[35, "0"], [49, "CLI"]]));
  expect(r.decoded.length).toBe(1);
  expect(r.decoded[0].head).toEqual({ time: null, from: "CLI", to: null, seq: null });
});

test("filterValues: one entry per filter, null when the field is absent", () => {
  const r = read(
    fixmsg("FIX.4.4", [[35, "D"], [49, "CLI"], [56, "BRK"], [50, "DESK1"], [57, "EU"], [34, "1"], [52, "20261129-10:00:01"], ...NEW]),
    row("0", "BRK", "CLI", 1),
  );
  expect(r.decoded[0].filterValues).toEqual({ account: "ACC1", senderCompId: "CLI", senderSubId: "DESK1", targetCompId: "BRK", targetSubId: "EU" });
  expect(r.decoded[1].filterValues).toEqual({ account: null, senderCompId: "BRK", senderSubId: null, targetCompId: "CLI", targetSubId: null });
});

test("order facts of a new order: the keys of section 34, every value the string of the log", () => {
  const { order } = read(row("D", "CLI", "BRK", 1, NEW)).decoded[0];
  expect(Object.keys(order).sort()).toEqual(expect.arrayContaining(ORDER_KEYS));
  expect(order).toMatchObject({
    kind: "new", client: "CLI", executor: "BRK", clOrdId: "C1", origClOrdId: null, orderId: null, execId: null, execRefId: null,
    symbol: "VOD.L", side: "buy", orderQty: "100", price: "101.50", lastQty: null, lastPx: null, cumQty: null, leavesQty: null,
    avgPx: null, account: "ACC1", counts: true,
  });
});

test("order facts of a report: the parties are swapped, and the figures stay strings", () => {
  const fill = [[11, "C1"], [37, "O1"], [17, "E1"], [150, "F"], [39, "1"], [55, "VOD.L"], [54, "2"], [38, "100"], [32, "40"], [31, "101.5000"],
    [14, "40"], [151, "60"], [6, "101.50"]];
  const { order } = read(row("8", "BRK", "CLI", 1, fill)).decoded[0];
  expect(order).toMatchObject({
    kind: "fill", client: "CLI", executor: "BRK", clOrdId: "C1", orderId: "O1", execId: "E1", symbol: "VOD.L", side: "sell",
    orderQty: "100", lastQty: "40", lastPx: "101.5000", cumQty: "40", leavesQty: "60", avgPx: "101.50",
  });
});

test("kind: requests and the cancel reject", () => {
  const r = read(
    row("D", "CLI", "BRK", 1, [[11, "C1"]]),
    row("F", "CLI", "BRK", 2, [[11, "C2"], [41, "C1"]]),
    row("G", "CLI", "BRK", 3, [[11, "C3"], [41, "C1"]]),
    row("9", "BRK", "CLI", 1, [[11, "C2"], [41, "C1"], [37, "O1"]]),
    row("H", "CLI", "BRK", 4, [[11, "C1"]]),
  );
  expect(r.decoded.map((d) => d.order.kind)).toEqual(["new", "cancelRequest", "replaceRequest", "cancelReject", "statusRequest"]);
  expect(r.decoded[1].order).toMatchObject({ clOrdId: "C2", origClOrdId: "C1", client: "CLI", executor: "BRK" });
  expect(r.decoded[3].order).toMatchObject({ client: "CLI", executor: "BRK", orderId: "O1" });
});

test("kind: execution reports of FIX 4.4", () => {
  const rep = (seq, execType) => row("8", "BRK", "CLI", seq, [[37, "O1"], [17, `E${seq}`], [150, execType]]);
  const r = read(rep(1, "0"), rep(2, "F"), rep(3, "4"), rep(4, "5"), rep(5, "H"), rep(6, "G"), rep(7, "I"), rep(8, "8"));
  expect(r.decoded.map((d) => d.order.kind))
    .toEqual(["acknowledgement", "fill", "cancelled", "replaced", "tradeCancel", "tradeCorrect", "status", "other"]);
});

test("kind: execution reports of FIX 4.2 go by ExecTransType first", () => {
  const rep = (seq, extra) => row("8", "BRK", "CLI", seq, [[37, "O1"], [17, `E${seq}`], ...extra], "FIX.4.2");
  const r = read(rep(1, [[20, "0"], [150, "0"]]), rep(2, [[20, "0"], [150, "1"]]), rep(3, [[20, "0"], [150, "2"]]),
    rep(4, [[20, "1"], [150, "2"], [19, "E3"]]), rep(5, [[20, "2"], [150, "2"], [19, "E3"]]), rep(6, [[20, "3"], [150, "2"]]));
  expect(r.decoded.map((d) => d.order.kind)).toEqual(["acknowledgement", "fill", "fill", "tradeCancel", "tradeCorrect", "status"]);
  expect(r.decoded[3].order.execRefId).toBe("E3");
});

test("side: buy and sell, and null for a side that is neither or absent", () => {
  const r = read(...["1", "3", "2", "4", "5", "6", "7"].map((v, i) => row("D", "CLI", "BRK", i + 1, [[11, `C${i}`], [54, v]])),
    row("D", "CLI", "BRK", 8, [[11, "C9"]]));
  expect(r.decoded.map((d) => d.order.side)).toEqual(["buy", "buy", "sell", "sell", "sell", "sell", null, null]);
});

test("OrderID NONE is no identifier: orderId is null", () => {
  const r = read(row("9", "BRK", "CLI", 1, [[11, "C1"], [37, "NONE"]]), row("9", "BRK", "CLI", 2, [[11, "C2"], [37, "None"]]));
  expect(r.decoded.map((d) => d.order.orderId)).toEqual([null, "None"]);
});

test("a message that is not about an order has no order facts", () => {
  const r = read(row("A", "CLI", "BRK", 1, [[98, "0"], [108, "30"]]), row("0", "CLI", "BRK", 2), row("3", "BRK", "CLI", 1, [[45, "2"]]));
  expect(r.decoded.map((d) => d.order)).toEqual([null, null, null]);
});

test("a message of another type that carries an order identifier has order facts of kind other", () => {
  const r = read(row("j", "BRK", "CLI", 1, [[45, "2"], [372, "D"], [380, "3"], [11, "C1"]]));
  expect(r.decoded[0].order).toMatchObject({ kind: "other", clOrdId: "C1" });
});

test("counts: false for an unsupported version and for a repeat, true otherwise", () => {
  const first = row("D", "CLI", "BRK", 1, NEW);
  const r = read(first, first, row("D", "CLI", "BRK", 2, NEW, "FIX.4.1"), row("D", "CLI", "BRK", 2, [[11, "C2"], [55, "X"], [54, "1"], [38, "5"]]));
  expect(r.decoded.map((d) => d.repeats)).toEqual([null, 1, null, null]);
  expect(r.decoded.map((d) => d.order.counts)).toEqual([true, false, false, true]);
});

test("reanalyse keeps the reader keys and the facts of every record", () => {
  const r = read(row("A", "CLI", "BRK", 1, [[98, "0"], [108, "30"], [50, "D1"]]), row("D", "CLI", "BRK", 2, [...NEW, [50, "D2"]]));
  const again = reanalyse(r, { [r.pairs[0].key]: r.pairs[0].rule === "comp" ? "sub" : "comp" });
  expect(again.reader).toEqual(r.reader);
  expect(again.has).toEqual(r.has);
  expect(again.filters).toEqual(r.filters);
  expect(again.decoded.map((d) => [d.head, d.order, d.filterValues])).toEqual(r.decoded.map((d) => [d.head, d.order, d.filterValues]));
});

test("facts(message) gives the same head, order facts and filter values as analyse puts on the record", () => {
  const r = read(row("D", "CLI", "BRK", 1, NEW), row("0", "BRK", "CLI", 1));
  for (const record of r.decoded) {
    const { head: _h, order: _o, filterValues: _f, ...message } = record;
    const f = facts(message);
    expect(f.head).toEqual(record.head);
    expect(f.order).toEqual(record.order);
    expect(f.filterValues).toEqual(record.filterValues);
  }
});

test("the keys a record had before are all still there, with the same values", () => {
  const r = read(row("D", "CLI", "BRK", 1, NEW));
  const d = r.decoded[0];
  expect(Object.keys(d)).toEqual(expect.arrayContaining(["number", "label", "beginString", "supported", "fields", "findings", "groups",
    "session", "direction", "repeats", "head", "order", "filterValues"]));
  expect(d.fields.map((f) => [f.tag, f.value]).slice(0, 4)).toEqual([[8, "FIX.4.4"], [9, d.fields[1].value], [35, "D"], [49, "CLI"]]);
  expect(d.fields.find((f) => f.tag === 54)).toMatchObject({ name: "Side", value: "1", enumName: "Buy", known: true });
});
