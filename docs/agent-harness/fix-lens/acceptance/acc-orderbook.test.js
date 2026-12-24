// FXL-57: the order book without its checks (PRD v2.0 AC-089, AC-090, AC-095 to AC-097; design v2.0 section 47).
// Every expected figure was worked by hand from the messages written here. Runs from the repo root.
import { test, expect } from "vitest";
import { analyse, reanalyse } from "../src/interpret.js";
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
const end = (text, comp, sub) => {
  const [c, s] = text.split("/");
  return [[comp, c], ...(s === undefined ? [] : [[sub, s]])];
};
const m = (type, from, to, ...extra) => [[35, type], ...end(from, 49, 50), ...end(to, 56, 57), ...extra];
const read = (...rows) => {
  const r = analyse(rows.map((row) => fixmsg(row)).join("\n"));
  expect(r.errors).toEqual([]);
  return r;
};
// An order of CLI at BRK: ClOrdID C1, OrderID O1.
const order = (...extra) => m("D", "CLI", "BRK", [11, "C1"], [55, "AAA"], [54, "1"], [38, "100"], ...extra);
const rep = (execId, execType, ...extra) => m("8", "BRK", "CLI", [11, "C1"], [37, "O1"], [17, execId], [150, execType], ...extra);
const fill = (execId, qty, px, ...extra) => rep(execId, "F", [32, qty], [31, px], ...extra);
const one = (...rows) => {
  const r = read(...rows);
  expect(r.orders.length).toBe(1);
  return r.orders[0];
};
const figures = (o) => [o.filled, o.avgPx, o.base];
const exact = (text) => ({ text, rounded: false });
const about = (text) => ({ text, rounded: true });

test("an order from its request to its last fill: the whole item", () => {
  const r = read(
    order(),
    rep("E1", "0", [39, "0"], [14, "0"]),
    fill("E2", "40", "10", [39, "1"], [14, "40"]),
    fill("E3", "60", "10.5", [39, "2"], [14, "100"]),
  );
  // 40 x 10 + 60 x 10.5 = 1030, over 100 is 10.3.
  expect(r.orders).toEqual([{
    ids: ["C1", "O1"], sessions: [1], numbers: [1, 2, 3, 4], terms: 1,
    state: { word: "filled", shown: r.decoded[3].order.shown.status, rejReason: null, text: null, asOf: 4 },
    tif: null, ended: null, filled: "100", avgPx: exact("10.3"), base: null,
    // These short messages leave required fields out; the order counts the findings of its four messages.
    findings: r.decoded.reduce((sum, d) => sum + d.findings.length, 0),
  }]);
  expect(r.decoded[3].order.shown.status).not.toBe("2");
});

test("orders follow the groups, one item each, and analyse keeps what the reader gave", () => {
  const r = read(
    order(),
    m("D", "CLI", "BRK", [11, "C2"], [55, "BBB"], [54, "2"], [38, "5"]),
    m("8", "BRK", "CLI", [11, "C2"], [37, "O2"], [17, "X1"], [150, "F"], [32, "5"], [31, "2"]),
    m("0", "CLI", "BRK"),
  );
  const groups = orderGroups(r.decoded);
  expect(r.orders.map((o) => [o.ids, o.numbers, o.sessions])).toEqual(groups.map((g) => [[...g.clOrdIds, ...g.orderIds], g.numbers, g.sessions]));
  expect(r.orders.map((o) => [o.ids, o.state, ...figures(o)])).toEqual([
    [["C1"], null, "0", null, null],
    [["C2", "O2"], { word: null, shown: null, rejReason: null, text: null, asOf: 3 }, "5", exact("2"), null],
  ]);
  expect(orderBook(r.decoded, groups).orders).toEqual(r.orders);
  expect(analyse("nothing here").orders).toEqual([]);
});

test("orderBook does not change what it reads", () => {
  const r = read(order(), fill("E1", "40", "10"), rep("E2", "H", [19, "E1"]));
  const groups = orderGroups(r.decoded);
  const before = JSON.stringify([r.decoded, groups]);
  orderBook(r.decoded, groups);
  expect(JSON.stringify([r.decoded, groups])).toBe(before);
});

test("terms: the first new order that is not a repeat, else the first record that is not a repeat", () => {
  // The replace request's TimeInForce is not the order's.
  const a = one(rep("E1", "0", [59, "4"]), order([59, "3"]), m("G", "CLI", "BRK", [11, "C2"], [41, "C1"], [59, "4"]));
  expect([a.terms, a.tif]).toEqual([2, "ioc"]);
  const b = one(rep("E1", "0", [59, "4"]), rep("E2", "0", [59, "3"]));
  expect([b.terms, b.tif]).toEqual([1, "fok"]);
  const c = one(rep("E1", "0"), order());
  expect([c.terms, c.tif]).toEqual([2, null]);
  const d = one(order([59, "1"]));
  expect([d.terms, d.tif]).toEqual([1, null]);
});

test("state: the last report that is not a status report", () => {
  const r = read(
    order(),
    rep("E1", "0", [39, "0"]),
    rep("E2", "F", [39, "1"], [32, "10"], [31, "5"], [58, "a note"]),
    rep("E3", "I", [39, "2"]),
    m("F", "CLI", "BRK", [11, "C2"], [41, "C1"]),
  );
  expect(r.decoded[3].order.kind).toBe("status");
  expect(r.orders[0].state).toEqual({ word: "partiallyFilled", shown: r.decoded[2].order.shown.status, rejReason: null, text: null, asOf: 3 });
  // Only status reports: no state.
  expect(one(order(), rep("E1", "I", [39, "0"])).state).toBe(null);
});

test("state: a rejected order shows its reason and its text", () => {
  const r = read(order(), rep("E1", "8", [39, "8"], [103, "1"], [58, "no such symbol"]));
  const facts = r.decoded[1].order;
  expect(facts.shown.rejReason).not.toBe("1");
  expect(r.orders[0].state).toEqual({ word: "rejected", shown: facts.shown.status, rejReason: facts.shown.rejReason, text: "no such symbol", asOf: 2 });
  const bare = one(order(), rep("E1", "8", [39, "8"]));
  expect(bare.state).toMatchObject({ word: "rejected", rejReason: null, text: null });
});

test("fills: the quantity is their sum and the average is exact", () => {
  // 0.1 x 0.1 + 0.2 x 0.4 = 0.09, over 0.3 is 0.3.
  expect(figures(one(order(), fill("E1", "0.1", "0.1"), fill("E2", "0.2", "0.4")))).toEqual(["0.3", exact("0.3"), null]);
  // 1 x 10 + 2 x 11 = 32, over 3 is 10.666..., rounded at the eighth place.
  expect(figures(one(order(), fill("E1", "1", "10"), fill("E2", "2", "11")))).toEqual(["3", about("10.66666667"), null]);
  // A price may be zero or negative; 5 x 0 + 5 x -1 = -5, over 10.
  expect(figures(one(order(), fill("E1", "5", "0"), fill("E2", "5", "-1")))).toEqual(["10", exact("-0.5"), null]);
  expect(figures(one(order(), rep("E1", "0")))).toEqual(["0", null, null]);
});

test("fills: a fill without an ExecID is counted, each one on its own", () => {
  const noId = (qty, px) => m("8", "BRK", "CLI", [11, "C1"], [37, "O1"], [150, "F"], [32, qty], [31, px]);
  // 10 x 1 + 10 x 3 = 40, over 20.
  expect(figures(one(order(), noId("10", "1"), noId("10", "3")))).toEqual(["20", exact("2"), null]);
});

test("a trade cancel removes its execution, once", () => {
  const o = one(
    order(),
    fill("E1", "40", "10"),
    fill("E2", "60", "11"),
    rep("E3", "H", [19, "E1"]),
    rep("E4", "H", [19, "E1"]),
  );
  expect(figures(o)).toEqual(["60", exact("11"), null]);
  expect(figures(one(order(), fill("E1", "40", "10"), rep("E2", "H", [19, "E1"])))).toEqual(["0", null, null]);
});

test("a trade correction sets the quantity and price, and its own ExecID then names the execution", () => {
  const rows = [order(), fill("E1", "40", "10"), fill("E2", "10", "20"), rep("E3", "G", [19, "E1"], [32, "30"], [31, "12"])];
  // 30 x 12 + 10 x 20 = 560, over 40 is 14.
  expect(figures(one(...rows))).toEqual(["40", exact("14"), null]);
  // A second correction through the first one's ExecID: 20 x 5 + 10 x 20 = 300, over 30 is 10.
  expect(figures(one(...rows, rep("E4", "G", [19, "E3"], [32, "20"], [31, "5"])))).toEqual(["30", exact("10"), null]);
  // A cancel through the correction's ExecID removes it; a later correction of it does nothing.
  expect(figures(one(...rows, rep("E4", "H", [19, "E3"]), rep("E5", "G", [19, "E1"], [32, "7"], [31, "7"])))).toEqual(["10", exact("20"), null]);
});

test("the same execution on another feed is counted once", () => {
  const copy = (execId, ...extra) => m("8", "BRK", "DROP", [11, "C1"], [37, "O1"], [17, execId], [150, "F"], ...extra);
  const o = one(
    order(),
    fill("E1", "40", "10"),
    copy("E1", [32, "40"], [31, "10"]),
    fill("E2", "60", "11"),
    copy("E2", [32, "60"], [31, "11"]),
  );
  // 400 + 660 = 1060, over 100.
  expect(figures(o)).toEqual(["100", exact("10.6"), null]);
  expect(o.sessions.length).toBe(2);
  // The same ExecID from another executing party, or for another order, is another execution.
  const r = read(
    order(),
    fill("E1", "40", "10"),
    m("D", "CLI", "BRK", [11, "C2"], [55, "AAA"], [54, "1"], [38, "100"]),
    m("8", "BRK", "CLI", [11, "C2"], [37, "O2"], [17, "E1"], [150, "F"], [32, "7"], [31, "3"]),
  );
  expect(r.orders.map(figures)).toEqual([["40", exact("10"), null], ["7", exact("3"), null]]);
});

test("a fill without a usable quantity or price starts the order again at its CumQty and AvgPx", () => {
  for (const bad of [[[32, "0"], [31, "10"]], [[32, "-5"], [31, "10"]], [[31, "10"]], [[32, "10"]], [[32, "ten"], [31, "10"]], [[32, "10"], [31, "1e1"]]]) {
    const o = one(
      order(),
      fill("E1", "40", "10"),
      rep("E2", "F", ...bad, [14, "50"], [6, "10"]),
      fill("E3", "10", "13"),
    );
    // The base is 50 at 10; 50 x 10 + 10 x 13 = 630, over 60 is 10.5.
    expect([bad, ...figures(o)]).toEqual([bad, "60", exact("10.5"), 3]);
  }
});

test("a cancel or a correction of an execution that is not in the log starts the order again", () => {
  for (const type of ["H", "G"]) {
    const o = one(
      order(),
      fill("E1", "40", "10"),
      rep("E2", type, [19, "E0"], [32, "5"], [31, "5"], [14, "30"], [6, "9"]),
      fill("E3", "30", "11"),
    );
    // The base is 30 at 9; 270 + 330 = 600, over 60 is 10.
    expect([type, ...figures(o)]).toEqual([type, "60", exact("10"), 3]);
  }
  // No ExecRefID at all: the same.
  expect(figures(one(order(), rep("E1", "H", [14, "0"], [6, "0"])))).toEqual(["0", null, 2]);
});

test("a correction without a usable quantity or price starts the order again", () => {
  const o = one(order(), fill("E1", "40", "10"), rep("E2", "G", [19, "E1"], [32, "0"], [31, "10"], [14, "35"], [6, "8"]));
  expect(figures(o)).toEqual(["35", exact("8"), 3]);
});

test("a cancel of an execution that was set aside starts the order again once more", () => {
  const o = one(
    order(),
    fill("E1", "40", "10"),
    rep("E2", "F", [14, "50"], [6, "10"]),
    fill("E3", "10", "13"),
    rep("E4", "H", [19, "E1"], [14, "20"], [6, "12"]),
    fill("E5", "20", "14"),
  );
  // The base moves to #5: 20 at 12; E3 is set aside with it. 240 + 280 = 520, over 40 is 13.
  expect(figures(o)).toEqual(["40", exact("13"), 5]);
});

test("an order whose first messages are not in the log starts at its first report (AC-095)", () => {
  // No new order before the first report, and its CumQty is above what the log's fills give.
  const a = one(fill("E1", "10", "10", [14, "50"], [6, "9"]), fill("E2", "10", "12"));
  // 50 x 9 + 10 x 12 = 570, over 60 is 9.5.
  expect(figures(a)).toEqual(["60", exact("9.5"), 1]);
  const b = one(rep("E1", "0", [14, "30"], [6, "9.5"]), fill("E2", "10", "10"));
  // 285 + 100 = 385, over 40 is 9.625.
  expect(figures(b)).toEqual(["40", exact("9.625"), 1]);
  // The request is in the log, or the first report agrees with its own fill, or has no CumQty: no base.
  expect(figures(one(order(), fill("E1", "10", "10", [14, "50"], [6, "9"])))).toEqual(["10", exact("10"), null]);
  expect(figures(one(fill("E1", "10", "10", [14, "10"], [6, "10"])))).toEqual(["10", exact("10"), null]);
  expect(figures(one(fill("E1", "10", "10")))).toEqual(["10", exact("10"), null]);
  // Only the first report is asked.
  expect(figures(one(rep("E1", "0", [14, "0"]), fill("E2", "10", "10", [14, "50"], [6, "9"])))).toEqual(["10", exact("10"), null]);
  // The request that stands after the report does not count as the start.
  expect(figures(one(fill("E1", "10", "10", [14, "50"], [6, "9"]), order()))).toEqual(["50", exact("9"), 1]);
});

test("a base without a CumQty ends the fills of the order; one without an AvgPx leaves no average", () => {
  const a = one(order([59, "3"]), fill("E1", "40", "10"), rep("E2", "F"), fill("E3", "10", "13"), rep("E4", "4", [39, "4"]));
  expect([...figures(a), a.ended, a.state.word]).toEqual([null, null, 3, null, "cancelled"]);
  const b = one(order(), fill("E1", "40", "10"), rep("E2", "F", [14, "50"]), fill("E3", "10", "13"));
  expect(figures(b)).toEqual(["60", null, 3]);
  const c = one(order(), fill("E1", "40", "10"), rep("E2", "F", [14, "x"], [6, "10"]), rep("E3", "H", [19, "E9"], [14, "5"], [6, "1"]));
  expect(figures(c)).toEqual([null, null, 3]);
});

test("reports that do not count are not walked", () => {
  // An unsupported version.
  const r = analyse([fixmsg(order()), fixmsg(fill("E1", "40", "10"), "FIX.4.1"), fixmsg(fill("E2", "5", "2"))].join("\n"));
  expect(r.decoded[1].order.counts).toBe(false);
  expect(r.orders.map(figures)).toEqual([["5", exact("2"), null]]);
  // A repeat: the same message again, marked as a possible duplicate.
  const seq = (row, n, ...extra) => [...row.slice(0, 3), [34, String(n)], ...extra, ...row.slice(3)];
  const again = read(
    seq(order(), 1),
    seq(fill("E1", "40", "10", [39, "1"]), 1),
    seq(rep("E2", "4", [39, "4"]), 2),
    seq(fill("E1", "40", "10", [39, "1"]), 1, [43, "Y"]),
  );
  expect(again.decoded[3].repeats).toBe(2);
  expect(again.orders.map((o) => [o.numbers, o.state.asOf, o.state.word, ...figures(o)])).toEqual([[[1, 2, 3, 4], 3, "cancelled", "40", exact("10"), null]]);
});

test("how an IOC or FOK order ended", () => {
  const ended = (tif, ...rows) => one(order([59, tif]), ...rows).ended;
  expect(ended("3", fill("E1", "100", "10", [39, "2"]))).toBe("filled in full");
  expect(ended("4", fill("E1", "100", "10", [39, "2"]))).toBe("filled in full");
  expect(ended("3", fill("E1", "40", "10", [39, "1"]), rep("E2", "4", [39, "4"]))).toBe("filled in part, the rest cancelled");
  expect(ended("3", fill("E1", "40", "10", [39, "1"]), rep("E2", "C", [39, "C"]))).toBe("filled in part, the rest cancelled");
  expect(ended("3", rep("E1", "4", [39, "4"]))).toBe("cancelled without a fill");
  expect(ended("4", rep("E1", "C", [39, "C"]))).toBe("cancelled without a fill");
  // A fill that was cancelled is no fill.
  expect(ended("3", fill("E1", "40", "10", [39, "1"]), rep("E2", "H", [19, "E1"], [39, "0"]), rep("E3", "4", [39, "4"]))).toBe("cancelled without a fill");
  // Still open, rejected, without a state, or not IOC or FOK: nothing.
  expect(ended("3", fill("E1", "40", "10", [39, "1"]))).toBe(null);
  expect(ended("3", rep("E1", "8", [39, "8"]))).toBe(null);
  expect(ended("3")).toBe(null);
  expect(ended("1", fill("E1", "100", "10", [39, "2"]))).toBe(null);
  expect(ended("0", rep("E1", "4", [39, "4"]))).toBe(null);
});

test("findings counts the findings on the order's messages", () => {
  const r = read(order(), fill("E1", "ten", "10"), fill("E2", "5", "2", [9999, ""]));
  const counted = r.decoded.reduce((sum, d) => sum + d.findings.length, 0);
  expect(counted).toBeGreaterThan(1);
  expect(r.orders[0].findings).toBe(counted);
});

test("reading the pair again computes the orders again", () => {
  const desk = (n, symbol) => [
    m("A", `CLI/DESK${n}`, "BRK", [98, "0"], [108, "30"]),
    m("A", "BRK", `CLI/DESK${n}`, [98, "0"], [108, "30"]),
    m("D", `CLI/DESK${n}`, "BRK", [11, "1"], [55, symbol], [54, "1"], [38, "100"]),
    m("8", "BRK", `CLI/DESK${n}`, [11, "1"], [37, `O-${n}`], [17, `E${n}`], [150, "F"], [32, String(n * 10)], [31, "2"]),
  ];
  const r = read(...desk(1, "AAA"), ...desk(2, "BBB"));
  expect(r.orders.map((o) => [o.numbers, o.sessions, o.filled])).toEqual([[[3, 4], [1], "10"], [[7, 8], [2], "20"]]);
  const joined = reanalyse(r, { [r.pairs[0].key]: "comp" });
  expect(joined.orders.map((o) => [o.numbers, o.sessions, o.filled])).toEqual([[[3, 4, 7, 8], [1], "30"]]);
});

test("the delimited reader's rows have orders too", () => {
  const r = analyse([
    "Time,Event,Client Order Id,Orig_ClOrdID,OrderID,ExecID,ExecRefID,Symbol,Side,Qty,Price,FillQty,FillPrice,CumQty,Leaves-Qty,AvgPx,Account,Client,Venue,Comment",
    "09:00:01,New,K1,,,,,VOD.L,Buy,100,101.5,,,,,,ACC1,DESK,XLON,",
    "09:00:02,Ack,K1,,V9,,,VOD.L,Buy,100,101.5,,,0,100,,,DESK,XLON,",
    "09:00:03,Partial Fill,K1,,V9,E1,,VOD.L,Buy,,,40,101.5,40,60,101.5,,DESK,XLON,",
    "09:00:04,Trade,K1,,V9,E2,,VOD.L,Buy,,,60,101.74,100,0,101.644,,DESK,XLON,",
  ].join("\n"));
  expect(r.reader.id).toBe("delimited");
  // 40 x 101.5 + 60 x 101.74 = 10164.4, over 100 is 101.644.
  expect(r.orders).toEqual([{
    ids: ["K1", "V9"], sessions: [""], numbers: [1, 2, 3, 4], terms: 1,
    state: { word: null, shown: "Trade", rejReason: null, text: null, asOf: 4 },
    tif: null, ended: null, filled: "100", avgPx: exact("101.644"), base: null, findings: 0,
  }]);
  expect(reanalyse(r, {})).toBe(r);
});

test("9,000 fills of one order are read in under 1 second", () => {
  const rows = [order()];
  for (let i = 1; i <= 9000; i += 1) rows.push(i % 3 === 0 ? rep(`E${i}`, "H", [19, `E${i - 1}`]) : fill(`E${i}`, "1", "2"));
  const r = read(...rows);
  const groups = orderGroups(r.decoded);
  // The fastest of three reads is measured: one read alone fails on time when the machine is busy.
  let took = Infinity;
  let orders;
  for (let run = 0; run < 3; run += 1) {
    const start = performance.now();
    ({ orders } = orderBook(r.decoded, groups));
    took = Math.min(took, performance.now() - start);
  }
  // 6,000 fills, 3,000 of them cancelled.
  expect(figures(orders[0])).toEqual(["3000", exact("2"), null]);
  expect(took).toBeLessThan(1000);
}, 60000);
