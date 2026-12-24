// FXL-56: more order facts and the OrderStatusRequest event (PRD v2.0 AC-089, AC-090, AC-092; design v2.0 section 46).
// Every expected value was read by hand from the messages written here. Runs from the repo root.
import { test, expect } from "vitest";
import { analyse } from "../src/interpret.js";

const S = "\x01";
const enc = new TextEncoder();
function fixmsg(begin, fields) {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${enc.encode(body).length}${S}`;
  let sum = 0;
  for (const b of enc.encode(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
const row = (type, from, to, seq, extra = [], begin = "FIX.4.4") =>
  fixmsg(begin, [[35, type], [49, from], [56, to], [34, String(seq)], [52, `20261130-10:00:${String(seq).padStart(2, "0")}`], ...extra]);
const read = (...lines) => {
  const r = analyse(lines.join("\n"));
  expect(r.errors).toEqual([]);
  return r;
};
const report = (seq, extra, begin) => row("8", "BRK", "CLI", seq, [[37, "O1"], [17, `E${seq}`], [150, "0"], ...extra], begin);

test("state: OrdStatus 39 in words, for each of its fifteen values in both versions", () => {
  const words = {
    0: "new", 1: "partiallyFilled", 2: "filled", 3: "doneForDay", 4: "cancelled", 5: "replaced", 6: "pendingCancel",
    7: "stopped", 8: "rejected", 9: "suspended", A: "pendingNew", B: "calculated", C: "expired",
    D: "acceptedForBidding", E: "pendingReplace",
  };
  for (const begin of ["FIX.4.4", "FIX.4.2"]) {
    const values = Object.keys(words);
    const r = read(...values.map((value, i) => report(i + 1, [[39, value]], begin)));
    expect(r.decoded.map((d) => d.order.state)).toEqual(values.map((value) => words[value]));
  }
});

test("state: null without 39 and for a value that is not an OrdStatus", () => {
  const r = read(report(1, []), report(2, [[39, "Z"]]), report(3, [[39, "10"]]), report(4, [[39, "a"]]), report(5, [[39, ""]]),
    row("D", "CLI", "BRK", 1, [[11, "C1"]]));
  expect(r.decoded.map((d) => d.order.state)).toEqual([null, null, null, null, null, null]);
});

test("tif: ioc for 59=3, fok for 59=4, null for anything else", () => {
  const order = (seq, extra) => row("D", "CLI", "BRK", seq, [[11, `C${seq}`], ...extra]);
  const r = read(order(1, [[59, "3"]]), order(2, [[59, "4"]]), order(3, [[59, "0"]]), order(4, [[59, "1"]]), order(5, [[59, "6"]]),
    order(6, []), order(7, [[59, "34"]]), report(1, [[59, "3"]]));
  expect(r.decoded.map((d) => d.order.tif)).toEqual(["ioc", "fok", null, null, null, null, null, "ioc"]);
});

test("statusReqId and text are the strings of 790 and 58, or null", () => {
  const r = read(
    row("H", "CLI", "BRK", 1, [[11, "C1"], [790, "REQ-7"]]),
    report(1, [[790, "REQ-7"], [58, "status as requested"]]),
    report(2, []),
    report(3, [[58, " two  spaces "]]),
  );
  expect(r.decoded.map((d) => [d.order.statusReqId, d.order.text])).toEqual([
    ["REQ-7", null], ["REQ-7", "status as requested"], [null, null], [null, " two  spaces "],
  ]);
});

test("shown.rejReason: the meaning of 103, or its value when the dictionary has none", () => {
  const r = read(
    report(1, [[39, "8"], [103, "1"]]),
    report(2, [[39, "8"], [103, "99"]]),
    report(3, [[39, "8"], [103, "77"]]),
    report(4, [[39, "8"]]),
    report(5, [[39, "8"], [103, "99"]], "FIX.4.2"),
    report(6, [[39, "8"], [103, "3"]], "FIX.4.2"),
  );
  expect(r.decoded.map((d) => d.order.shown.rejReason)).toEqual(["UnknownSymbol", "Other", "77", null, "99", "OrderExceedsLimit"]);
  // The other shown facts are still there.
  expect(Object.keys(r.decoded[0].order.shown).sort()).toEqual(["rejReason", "side", "status", "type"]);
});

test("an OrderStatusRequest is the client's message, of kind statusRequest, with or without an id", () => {
  const r = read(
    row("H", "CLI", "BRK", 1, [[11, "C1"], [37, "O1"], [55, "VOD.L"], [54, "1"]]),
    row("H", "CLI", "BRK", 2, [[790, "REQ-8"]]),
    row("H", "CLI", "BRK", 3, [[11, "C1"]], "FIX.4.2"),
  );
  expect(r.decoded.map((d) => d.order?.kind)).toEqual(["statusRequest", "statusRequest", "statusRequest"]);
  expect(r.decoded[0].order).toMatchObject({ report: false, client: "CLI", executor: "BRK", clOrdId: "C1", orderId: "O1", symbol: "VOD.L", side: "buy", statusReqId: null });
  expect(r.decoded[1].order).toMatchObject({ report: false, client: "CLI", executor: "BRK", clOrdId: null, orderId: null, statusReqId: "REQ-8" });
});

test("the answer to a status request keeps the kind status, and now says its state", () => {
  const r = read(
    row("8", "BRK", "CLI", 1, [[37, "O1"], [17, "E1"], [150, "I"], [39, "1"]]),
    fixmsg("FIX.4.2", [[35, "8"], [49, "BRK"], [56, "CLI"], [34, "2"], [37, "O1"], [17, "0"], [20, "3"], [150, "1"], [39, "1"]]),
  );
  expect(r.decoded.map((d) => [d.order.kind, d.order.state])).toEqual([["status", "partiallyFilled"], ["status", "partiallyFilled"]]);
});

test("the timeline gives a 35=H an order event named OrderStatusRequest, with its ids", () => {
  const r = read(
    row("D", "CLI", "BRK", 1, [[11, "C1"]]),
    row("H", "CLI", "BRK", 2, [[11, "C1"], [37, "O1"], [790, "REQ-7"]]),
    row("H", "CLI", "BRK", 3, [[11, "C9"]], "FIX.4.2"),
  );
  const events = r.timeline.filter((e) => e.number >= 2);
  expect(events.map((e) => [e.number, e.kind, e.name, e.clOrdId, e.orderId, e.origClOrdId])).toEqual([
    [2, "order", "OrderStatusRequest", "C1", "O1", null],
    [3, "order", "OrderStatusRequest", "C9", null, null],
  ]);
});

test("a session message never has order facts, whatever it carries", () => {
  const r = read(row("0", "CLI", "BRK", 1, [[790, "REQ-1"], [39, "8"], [58, "x"]]), row("A", "CLI", "BRK", 2, [[98, "0"], [108, "30"], [58, "hello"]]));
  expect(r.decoded.map((d) => d.order)).toEqual([null, null]);
});
