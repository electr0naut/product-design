// FXL-55: an order belongs to its session (PRD v2.0 AC-088; design v2.0 section 45).
// Every expected group follows from who sends each message and which session it is in; none comes from the product.
import { test, expect } from "vitest";
import { analyse, reanalyse } from "../src/interpret.js";
import { orderGroups } from "../src/orders.js";

const S = "\x01";
function fixmsg(fields) {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=FIX.4.4${S}9=${new TextEncoder().encode(body).length}${S}`;
  const sum = [...new TextEncoder().encode(head + body)].reduce((a, b) => a + b, 0) % 256;
  return (head + body + `10=${String(sum).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
// m(type, "COMP/SUB", "COMP/SUB", ...fields): the SubID is left out when there is none.
const end = (text, comp, sub) => {
  const [c, s] = text.split("/");
  return [[comp, c], ...(s === undefined ? [] : [[sub, s]])];
};
const m = (type, from, to, ...extra) => [[35, type], ...end(from, 49, 50), ...end(to, 56, 57), ...extra];
const read = (...rows) => {
  const r = analyse(rows.map(fixmsg).join("\n"));
  expect(r.errors).toEqual([]);
  return r;
};

// Two desks of one client log on separately and both number their orders from 1.
const DESKS = [
  m("A", "CLI/DESK1", "BRK", [98, "0"], [108, "30"]),
  m("A", "BRK", "CLI/DESK1", [98, "0"], [108, "30"]),
  m("A", "CLI/DESK2", "BRK", [98, "0"], [108, "30"]),
  m("A", "BRK", "CLI/DESK2", [98, "0"], [108, "30"]),
  m("D", "CLI/DESK1", "BRK", [11, "1"], [55, "AAA"], [54, "1"], [38, "100"]),
  m("D", "CLI/DESK2", "BRK", [11, "1"], [55, "BBB"], [54, "2"], [38, "50"]),
  m("8", "BRK", "CLI/DESK1", [11, "1"], [37, "O-1"], [17, "E1"], [150, "0"]),
  m("8", "BRK", "CLI/DESK2", [11, "1"], [37, "O-2"], [17, "E2"], [150, "0"]),
];

test("two desks of one client that reuse a ClOrdID have two orders", () => {
  const r = read(...DESKS);
  expect(r.pairs.map((p) => p.rule)).toEqual(["sub"]);
  expect(orderGroups(r.decoded)).toEqual([
    { clOrdIds: ["1"], orderIds: ["O-1"], numbers: [5, 7], sessions: [1] },
    { clOrdIds: ["1"], orderIds: ["O-2"], numbers: [6, 8], sessions: [2] },
  ]);
});

test("read as one session they are one order, and separated again they are two", () => {
  const r = read(...DESKS);
  const key = r.pairs[0].key;
  const one = reanalyse(r, { [key]: "comp" });
  expect(orderGroups(one.decoded)).toEqual([
    { clOrdIds: ["1"], orderIds: ["O-1", "O-2"], numbers: [5, 6, 7, 8], sessions: [1] },
  ]);
  const two = reanalyse(one, { [key]: "sub" });
  expect(orderGroups(two.decoded).map((g) => [g.numbers, g.sessions])).toEqual([[[5, 7], [1]], [[6, 8], [2]]]);
});

test("the same ClOrdID from the same CompIDs on one session is one order, as before", () => {
  const r = read(
    m("D", "CLI", "BRK", [11, "1"]),
    m("8", "BRK", "CLI", [11, "1"], [37, "O1"], [150, "0"]),
    m("F", "CLI", "BRK", [11, "2"], [41, "1"]),
  );
  expect(orderGroups(r.decoded)).toEqual([{ clOrdIds: ["1", "2"], orderIds: ["O1"], numbers: [1, 2, 3], sessions: [1] }]);
});

test("an OrigClOrdID is read in its session too", () => {
  // Desk 2 cancels its own order 1; that must not touch desk 1's order 1.
  const r = read(...DESKS, m("F", "CLI/DESK2", "BRK", [11, "2"], [41, "1"]));
  expect(orderGroups(r.decoded).map((g) => [g.clOrdIds, g.numbers])).toEqual([[["1"], [5, 7]], [["1", "2"], [6, 8, 9]]]);
});

test("an OrderID joins across sessions, and the group lists its sessions in order of first appearance", () => {
  // The drop copy comes first in the log, so its session is 1 and the order's own session is 2.
  const r = read(
    m("8", "BRK", "DROP", [11, "C1"], [37, "O1"], [17, "E1"], [150, "0"]),
    m("D", "CLI", "BRK", [11, "C1"]),
    m("8", "BRK", "CLI", [11, "C1"], [37, "O1"], [17, "E1"], [150, "0"]),
    m("8", "BRK", "DROP", [11, "C1"], [37, "O1"], [17, "E2"], [150, "F"]),
    m("8", "BRK", "CLI", [11, "C1"], [37, "O1"], [17, "E2"], [150, "F"]),
  );
  expect(orderGroups(r.decoded)).toEqual([{ clOrdIds: ["C1"], orderIds: ["O1"], numbers: [1, 2, 3, 4, 5], sessions: [1, 2] }]);
});

test("a report without the SubIDs of its order joins it only through an OrderID seen in the order's own session", () => {
  const r = read(
    ...DESKS,
    m("8", "BRK", "CLI", [11, "1"], [37, "O-1"], [17, "E3"], [150, "F"]),
    m("8", "BRK", "CLI", [11, "1"], [17, "E4"], [150, "F"]),
  );
  // 9 has no SubIDs, so it is in a third session; it joins desk 1's order through O-1.
  // 10 has only the ClOrdID, which in session 3 is nobody's yet but 9's: it joins 9, and so the same order.
  expect(orderGroups(r.decoded)).toEqual([
    { clOrdIds: ["1"], orderIds: ["O-1"], numbers: [5, 7, 9, 10], sessions: [1, 3] },
    { clOrdIds: ["1"], orderIds: ["O-2"], numbers: [6, 8], sessions: [2] },
  ]);
  const alone = read(...DESKS, m("8", "BRK", "CLI", [11, "1"], [17, "E4"], [150, "F"]));
  expect(orderGroups(alone.decoded).map((g) => [g.numbers, g.sessions])).toEqual([[[5, 7], [1]], [[6, 8], [2]], [[9], [3]]]);
});

test("records of a reader without sessions are in the session ''; a session on a record is what counts", () => {
  const rec = (number, session, order) => ({
    number, ...(session === undefined ? {} : { session }), order: { client: "CLI", executor: "BRK", clOrdId: null, origClOrdId: null, orderId: null, ...order },
  });
  expect(orderGroups([rec(1, undefined, { clOrdId: "C1" }), rec(2, undefined, { clOrdId: "C1" })])).toEqual([
    { clOrdIds: ["C1"], orderIds: [], numbers: [1, 2], sessions: [""] },
  ]);
  expect(orderGroups([
    rec(1, "x", { clOrdId: "C1" }), rec(2, "y", { clOrdId: "C1" }), rec(3, "y", { origClOrdId: "C1", clOrdId: "C2" }),
    rec(4, "x", { orderId: "O9" }), rec(5, "y", { orderId: "O9" }), rec(6, "x", { orderId: "O9" }),
  ])).toEqual([
    { clOrdIds: ["C1"], orderIds: [], numbers: [1], sessions: ["x"] },
    { clOrdIds: ["C1", "C2"], orderIds: [], numbers: [2, 3], sessions: ["y"] },
    { clOrdIds: [], orderIds: ["O9"], numbers: [4, 5, 6], sessions: ["x", "y"] },
  ]);
});

test("a session id and a client cannot be confused with one another", () => {
  // Session "a" with client "b,c" against session "a,b" with client "c", and the like.
  const rec = (number, session, client) => ({ number, session, order: { client, executor: "BRK", clOrdId: "C1", origClOrdId: null, orderId: null } });
  const pairs = [["a", "b,c"], ["a,b", "c"], ['a","b', "c"], ["a", 'b","c'], ["", "a"], ["a", ""]];
  const g = orderGroups(pairs.map(([session, client], i) => rec(i + 1, session, client)));
  expect(g.map((x) => x.numbers)).toEqual([[1], [2], [3], [4], [5], [6]]);
});
