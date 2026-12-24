// FXL-59: the same execution on two feeds, and status requests with their answers (PRD v2.0 AC-096, AC-092;
// design v2.0 section 48). Every expected number is the position of a message written here. Runs from the repo root.
import { test, expect } from "vitest";
import { analyse } from "../src/interpret.js";
import { orderGroups } from "../src/orders.js";
import { orderBook } from "../src/orderbook.js";

const S = "\x01";
const enc = new TextEncoder();
function fixmsg(fields, begin = "FIX.4.4") {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${enc.encode(body).length}${S}`;
  let sum = 0;
  for (const b of enc.encode(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
const m = (type, from, to, ...extra) => [[35, type], [49, from], [56, to], ...extra];
const read = (...rows) => {
  const r = analyse(rows.map((row) => fixmsg(row)).join("\n"));
  expect(r.errors).toEqual([]);
  return r;
};
const order = (id = "C1") => m("D", "CLI", "BRK", [11, id], [55, "AAA"], [54, "1"], [38, "100"]);
const rep = (to, execId, execType, ...extra) => m("8", "BRK", to, [11, "C1"], [37, "O1"], ...(execId ? [[17, execId]] : []), [150, execType], ...extra);
const fill = (to, execId, qty, px) => rep(to, execId, "F", [32, qty], [31, px]);
// Each message gets a text of its own, so that no two are the same message and none is read as a repeat.
let nth = 0;
const own = () => [58, `t${(nth += 1)}`];
const request = (id, clOrdId = "C1") => m("H", "CLI", "BRK", [11, clOrdId], [55, "AAA"], [54, "1"], ...(id ? [[790, id]] : []), own());
const status = (id) => rep("CLI", null, "I", [39, "1"], ...(id ? [[790, id]] : []), own());
const book = (r) => orderBook(r.decoded, orderGroups(r.decoded));
const prop = (r, key) => r.decoded.map((d) => (key in d ? d[key] : "-"));

test("also: each report of one execution names the others, in log order", () => {
  const r = read(
    order(),
    fill("CLI", "E1", "40", "10"),
    fill("DROP", "E1", "40", "10"),
    fill("CLI", "E2", "60", "11"),
    fill("AUDIT", "E1", "40", "10"),
  );
  expect([...book(r).also].sort(([a], [b]) => a - b)).toEqual([[2, [3, 5]], [3, [2, 5]], [5, [2, 3]]]);
  expect(prop(r, "also")).toEqual(["-", [3, 5], [2, 5], "-", [2, 3]]);
  // The first in the log is the one that counts: 40 x 10 + 60 x 11 = 1060, over 100.
  expect([r.orders[0].filled, r.orders[0].avgPx]).toEqual(["100", { text: "10.6", rounded: false }]);
});

test("also: only reports that count and have an ExecID take part, within their own order", () => {
  // No ExecID.
  expect(prop(read(order(), rep("CLI", null, "0"), rep("DROP", null, "0")), "also")).toEqual(["-", "-", "-"]);
  // The same ExecID on another order of the same executing party.
  const other = m("8", "BRK", "CLI", [11, "C2"], [37, "O2"], [17, "E1"], [150, "F"], [32, "5"], [31, "1"]);
  const two = read(order(), order("C2"), fill("CLI", "E1", "40", "10"), other);
  expect(two.orders.length).toBe(2);
  expect(prop(two, "also")).toEqual(["-", "-", "-", "-"]);
  // A copy in a version that is not supported does not count.
  const r = analyse([fixmsg(order()), fixmsg(fill("CLI", "E1", "40", "10")), fixmsg(fill("DROP", "E1", "40", "10"), "FIX.4.1")].join("\n"));
  expect(r.decoded[2].order.counts).toBe(false);
  expect(prop(r, "also")).toEqual(["-", "-", "-"]);
  expect(book(r).also.size).toBe(0);
});

test("answers: a status request is answered by the first status report after it with its OrdStatusReqID", () => {
  const r = read(
    order(),
    status("R1"),
    request("R1"),
    status("R2"),
    status("R1"),
    request("R2"),
    request("R3"),
    status("R1"),
  );
  expect(r.decoded.map((d) => d.order.kind)).toEqual(["new", "status", "statusRequest", "status", "status", "statusRequest", "statusRequest", "status"]);
  // #2 stands before the request; #4 answers nothing that asked before it; R2 and R3 are not answered.
  expect([...book(r).answers]).toEqual([[3, 5], [6, null], [7, null]]);
  expect(prop(r, "answer")).toEqual(["-", "-", 5, "-", "-", null, null, "-"]);
  expect(prop(r, "answers")).toEqual(["-", "-", "-", "-", 3, "-", "-", "-"]);
});

test("answers: a report answers one request only, and a request without an id takes a report without one", () => {
  const r = read(order(), request("R1"), request("R1"), status("R1"), status("R1"), status("R1"));
  expect([...book(r).answers]).toEqual([[2, 4], [3, 5]]);
  expect(prop(r, "answers")).toEqual(["-", "-", "-", 2, 3, "-"]);
  const bare = read(order(), request(null), status("R9"), status(null), request("R9"), status(null));
  expect([...book(bare).answers]).toEqual([[2, 4], [5, null]]);
  expect(prop(bare, "answers")).toEqual(["-", "-", "-", 2, "-", "-"]);
});

test("answers: only within the request's own order", () => {
  const otherStatus = m("8", "BRK", "CLI", [11, "C2"], [37, "O2"], [150, "I"], [39, "0"], [790, "R1"]);
  const r = read(order(), order("C2"), request("R1"), otherStatus, status("R1"));
  expect(r.orders.length).toBe(2);
  expect([...book(r).answers]).toEqual([[3, 5]]);
  expect(prop(r, "answers")).toEqual(["-", "-", "-", "-", 3]);
});

test("a status report is still not the order's state, and orderBook changes nothing", () => {
  const r = read(order(), rep("CLI", "E1", "0", [39, "0"]), request("R1"), status("R1"));
  expect(r.orders[0].state).toMatchObject({ word: "new", asOf: 2 });
  const groups = orderGroups(r.decoded);
  const before = JSON.stringify([r.decoded, groups]);
  orderBook(r.decoded, groups);
  expect(JSON.stringify([r.decoded, groups])).toBe(before);
});

test("9,000 copies and requests of one order are read in under 1 second", () => {
  const rows = [order()];
  for (let i = 1; i <= 3000; i += 1) rows.push(fill("CLI", `E${i}`, "1", "2"), fill("DROP", `E${i}`, "1", "2"), request(`R${i}`));
  const r = read(...rows);
  const groups = orderGroups(r.decoded);
  const start = performance.now();
  const result = orderBook(r.decoded, groups);
  const took = performance.now() - start;
  expect([result.orders[0].filled, result.also.size, result.answers.size]).toEqual(["3000", 6000, 3000]);
  expect(result.also.get(2)).toEqual([3]);
  expect(took).toBeLessThan(1000);
});
