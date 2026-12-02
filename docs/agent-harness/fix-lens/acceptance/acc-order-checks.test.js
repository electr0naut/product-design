// @vitest-environment jsdom
// FXL-58: the checks of an order's reports against its fills (PRD v2.0 AC-093, AC-094, AC-090; design v2.0
// section 47). Every expected text was worked by hand from the messages written here. Runs from the repo root.
import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { analyse } from "../src/analyse.js";
import { orderGroups } from "../src/orders.js";
import { orderBook } from "../src/orderbook.js";
import { render } from "../src/render.js";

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
const order = (...extra) => m("D", "CLI", "BRK", [11, "C1"], [55, "AAA"], [54, "1"], [38, "100"], ...extra);
const rep = (execId, execType, ...extra) => m("8", "BRK", "CLI", [11, "C1"], [37, "O1"], [17, execId], [150, execType], ...extra);
const fill = (execId, qty, px, ...extra) => rep(execId, "F", [32, qty], [31, px], ...extra);
const RULES = ["cum_qty", "avg_px", "cum_down", "leaves_qty", "status_qty", "fok_partial"];
// The order findings of every message that has one or a note: { number: [[rule, text, from], ...] } and the notes.
const found = (r) => Object.fromEntries(r.decoded
  .map((d) => [d.number, d.findings.filter((f) => RULES.includes(f.rule)).map((f) => [f.rule, f.text, f.from])])
  .filter(([, list]) => list.length > 0));
const notes = (r) => Object.fromEntries(r.decoded.filter((d) => "notes" in d).map((d) => [d.number, d.notes]));
const check = (rows, findings, noted = {}) => {
  const r = read(...rows);
  expect([found(r), notes(r)]).toEqual([findings, noted]);
  return r;
};

test("an order whose reports agree with its fills has no order finding and no note", () => {
  const r = check([
    order(),
    rep("E1", "0", [39, "0"], [14, "0"], [151, "100"], [6, "0"]),
    fill("E2", "40", "10", [39, "1"], [14, "40"], [151, "60"], [6, "10"]),
    fill("E3", "60", "10.5", [39, "2"], [14, "100"], [151, "0"], [6, "10.3"]),
  ], {});
  expect(r.has.findings).toBe(true);
  expect(r.orders[0].findings).toBe(r.decoded.reduce((sum, d) => sum + d.findings.length, 0));
});

test("cum_qty: CumQty against the sum of the fills so far", () => {
  const r = check([order(), fill("E1", "40", "10", [14, "40"]), fill("E2", "60", "10.5", [14, "90"]), rep("E3", "0", [14, "100"])], {
    3: [["cum_qty", "CumQty is 90; the fills give 100 (#2, #3).", [2, 3]]],
  });
  // The finding is the last of the message's findings, has no tag and no position, and the order counts it.
  expect(r.decoded[2].findings.at(-1)).toEqual({ rule: "cum_qty", tag: null, index: null, text: "CumQty is 90; the fills give 100 (#2, #3).", from: [2, 3] });
  expect(r.orders[0].findings).toBe(r.decoded.reduce((sum, d) => sum + d.findings.length, 0));
  // Before any fill, and with decimals that a float would get wrong.
  check([order(), rep("E1", "0", [14, "5"])], { 2: [["cum_qty", "CumQty is 5; the fills give 0 (no fills).", []]] });
  check([order(), fill("E1", "0.1", "1"), fill("E2", "0.2", "1", [14, "0.3"]), fill("E3", "0.7", "1", [14, "1.00"])], {});
});

test("cum_qty: the same figures are a finding when the order's request is in the log, and a base without it", () => {
  check([order(), fill("E1", "10", "10", [14, "50"], [6, "9"])], {
    2: [["cum_qty", "CumQty is 50; the fills give 10 (#2).", [2]], ["avg_px", "AvgPx is 9; the fills give 10 (#2).", [2]]],
  });
  check([fill("E1", "10", "10", [14, "50"], [6, "9"])], {}, { 1: ["Not checked: the order's first messages are not in the log."] });
});

test("avg_px: within the last decimal place the report shows", () => {
  // 1 x 10 + 2 x 11 = 32, over 3 is 10.666...
  const fills = [order(), fill("E1", "1", "10"), fill("E2", "2", "11")];
  for (const ok of ["10.67", "10.66", "10.7", "10.6", "11", "10.666666666667"]) check([...fills, rep("E3", "0", [6, ok])], {});
  check([...fills, rep("E3", "0", [6, "10.68"])], { 4: [["avg_px", "AvgPx is 10.68; the fills give ≈10.66666667 (#2, #3).", [2, 3]]] });
  check([...fills, rep("E3", "0", [6, "10.65"])], { 4: [["avg_px", "AvgPx is 10.65; the fills give ≈10.66666667 (#2, #3).", [2, 3]]] });
  check([...fills, rep("E3", "0", [6, "12"])], { 4: [["avg_px", "AvgPx is 12; the fills give ≈10.66666667 (#2, #3).", [2, 3]]] });
  // An exact average is written in full, without the sign.
  check([order(), fill("E1", "40", "10"), fill("E2", "60", "10.5", [6, "10.5"])], { 3: [["avg_px", "AvgPx is 10.5; the fills give 10.3 (#2, #3).", [2, 3]]] });
  // Without fills the average is zero.
  check([order(), rep("E1", "0", [6, "0.00"])], {});
  check([order(), rep("E1", "0", [6, "5"])], { 2: [["avg_px", "AvgPx is 5; the fills give 0 (no fills).", []]] });
});

test("cum_down: CumQty goes down only by a trade cancel or correction", () => {
  check([order(), fill("E1", "40", "10", [14, "40"]), rep("E2", "0", [14, "30"])], {
    3: [["cum_qty", "CumQty is 30; the fills give 40 (#2).", [2]], ["cum_down", "CumQty went down from 40 (#2) to 30 without a trade cancel or correction.", [2]]],
  });
  check([order(), fill("E1", "40", "10", [14, "40"]), rep("E2", "H", [19, "E1"], [14, "0"])], {});
  check([order(), fill("E1", "40", "10", [14, "40"]), rep("E2", "G", [19, "E1"], [32, "30"], [31, "10"], [14, "30"])], {});
  // The report before it must have a CumQty to compare with.
  check([order(), fill("E1", "40", "10", [14, "40"]), rep("E2", "0"), fill("E3", "1", "10", [14, "41"])], {});
});

test("leaves_qty: OrderQty minus CumQty, from the report's own OrderQty or the order's", () => {
  check([order(), fill("E1", "40", "10", [39, "1"], [14, "40"], [151, "50"])], {
    2: [["leaves_qty", "LeavesQty is 50; OrderQty 100 minus CumQty 40 gives 60.", [1]]],
  });
  check([order(), fill("E1", "40", "10", [39, "1"], [14, "40"], [151, "60"], [38, "120"])], {
    2: [["leaves_qty", "LeavesQty is 60; OrderQty 120 minus CumQty 40 gives 80.", []]],
  });
  check([order(), fill("E1", "40", "10", [39, "1"], [14, "40"], [151, "60.0"])], {});
  // Without a CumQty, a decimal LeavesQty, an order quantity or an OrdStatus there is nothing to compare.
  check([order(), fill("E1", "40", "10", [39, "1"], [151, "50"])], {});
  check([order(), fill("E1", "40", "10", [39, "1"], [14, "40"], [151, "many"])], {});
  check([m("D", "CLI", "BRK", [11, "C1"], [55, "AAA"], [54, "1"]), fill("E1", "40", "10", [39, "1"], [14, "40"], [151, "50"])], {});
  check([order(), fill("E1", "40", "10", [14, "40"], [151, "50"])], {});
});

test("leaves_qty: zero for an order that is cancelled, rejected, expired or done for the day", () => {
  for (const status of ["4", "8", "C", "3"]) {
    const rows = [order(), rep("E1", "0", [39, status], [14, "0"], [151, "100"])];
    const shown = read(...rows).decoded[1].order.shown.status;
    expect(shown).not.toBe(status);
    check(rows, { 2: [["leaves_qty", `LeavesQty is 100; it is 0 for an order that is ${shown}.`, []]] });
    check([order(), rep("E1", "0", [39, status], [14, "0"], [151, "0"])], {});
  }
});

test("status_qty: Filled and PartiallyFilled agree with the quantities", () => {
  check([order(), fill("E1", "90", "10", [39, "2"], [14, "90"])], {
    2: [["status_qty", "OrdStatus is Filled, but CumQty 90 is not OrderQty 100.", [1]]],
  });
  check([order(), fill("E1", "90", "10", [39, "2"], [14, "90"], [38, "90"], [151, "0"])], {});
  check([order(), fill("E1", "100", "10", [39, "2"], [14, "100"], [151, "10"])], {
    2: [["leaves_qty", "LeavesQty is 10; OrderQty 100 minus CumQty 100 gives 0.", [1]], ["status_qty", "OrdStatus is Filled, but LeavesQty is 10.", []]],
  });
  check([order(), rep("E1", "0", [39, "1"], [14, "0"])], { 2: [["status_qty", "OrdStatus is PartiallyFilled, but CumQty is 0.", []]] });
  check([order(), rep("E1", "0", [39, "1"])], {});
  check([order(), rep("E1", "0", [39, "2"])], {});
});

test("after a replace that changes OrderQty, a report without its own OrderQty is not checked against it", () => {
  const replace = (qty) => m("G", "CLI", "BRK", [11, "C2"], [41, "C1"], [55, "AAA"], [54, "1"], ...(qty ? [[38, qty]] : []));
  const NOTE = "LeavesQty and OrdStatus not checked against OrderQty: it changed by a replace.";
  check([order(), replace("150"), rep("E1", "5", [39, "5"], [14, "0"], [151, "150"])], {}, { 3: [NOTE] });
  check([order(), replace("150"), fill("E1", "150", "1", [39, "2"], [14, "150"])], {}, { 3: [NOTE] });
  // With its own OrderQty it is checked; a replace of something else, or the report before it, changes nothing.
  check([order(), replace("150"), rep("E1", "5", [39, "5"], [14, "0"], [151, "100"], [38, "150"])], {
    3: [["leaves_qty", "LeavesQty is 100; OrderQty 150 minus CumQty 0 gives 150.", []]],
  });
  check([order(), replace("100"), rep("E1", "5", [39, "5"], [14, "0"], [151, "100"])], {});
  check([order(), replace(null), rep("E1", "5", [39, "5"], [14, "0"], [151, "100"])], {});
  check([order(), rep("E1", "0", [39, "0"], [14, "0"], [151, "100"]), replace("150")], {});
  // A report that needs no order quantity gets no note.
  check([order(), replace("150"), rep("E1", "4", [39, "4"], [14, "0"], [151, "0"])], {});
});

test("a report at which the order starts again says why, and is not checked against the fills", () => {
  check([order(), fill("E1", "40", "10"), rep("E2", "F", [14, "50"], [6, "99"]), fill("E3", "10", "13", [14, "70"], [6, "10.5"])], {
    // The base is 50 at 99: 4950 + 130 = 5080, over 60 is 84.666...
    4: [["cum_qty", "CumQty is 70; the fills give 60 (#3 for 50, #4).", [3, 4]], ["avg_px", "AvgPx is 10.5; the fills give ≈84.66666667 (#3 for 50, #4).", [3, 4]]],
  }, { 3: ["Not checked: this fill has no usable quantity or price."] });
  check([order(), rep("E1", "H", [19, "E0"], [14, "30"], [6, "9"]), rep("E2", "0", [14, "30"], [6, "9"]), rep("E3", "0", [14, "31"])], {
    4: [["cum_qty", "CumQty is 31; the fills give 30 (#2 for 30).", [2]]],
  }, { 2: ["Not checked: it cancels or corrects an execution that is not in the log before it."] });
  // The other checks are still made at that report.
  check([order(), rep("E1", "G", [19, "E0"], [32, "1"], [31, "1"], [39, "1"], [14, "30"], [151, "60"])], {
    2: [["leaves_qty", "LeavesQty is 60; OrderQty 100 minus CumQty 30 gives 70.", [1]]],
  }, { 2: ["Not checked: it cancels or corrects an execution that is not in the log before it."] });
});

test("a base without a CumQty ends the checks against the fills, a base without an AvgPx the average's", () => {
  // After #3 nothing is compared with the fills, and nothing more starts the order again; CumQty still may not go down.
  check([order(), fill("E1", "40", "10", [14, "40"]), rep("E2", "F"), fill("E3", "10", "13", [14, "30"], [6, "1"]), rep("E4", "H", [19, "E9"], [14, "30"]), rep("E5", "0", [14, "20"])], {
    6: [["cum_down", "CumQty went down from 30 (#5) to 20 without a trade cancel or correction.", [5]]],
  }, { 3: ["Not checked: this fill has no usable quantity or price."] });
  check([order(), fill("E1", "40", "10"), rep("E2", "F", [14, "50"]), fill("E3", "10", "13", [14, "61"], [6, "1"])], {
    4: [["cum_qty", "CumQty is 61; the fills give 60 (#3 for 50, #4).", [3, 4]]],
  }, { 3: ["Not checked: this fill has no usable quantity or price."] });
});

test("after ten fills the list says how many more", () => {
  const rows = [order()];
  for (let i = 1; i <= 12; i += 1) rows.push(fill(`E${i}`, "1", "1"));
  rows.push(rep("E13", "0", [14, "13"]));
  check(rows, {
    14: [["cum_qty", "CumQty is 13; the fills give 12 (#2, #3, #4, #5, #6, #7, #8, #9, #10, #11 and 2 more).", [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]]],
  });
  // A cancelled fill is not in the list.
  check([order(), fill("E1", "1", "1"), fill("E2", "2", "1"), rep("E3", "H", [19, "E1"], [14, "3"])], {
    4: [["cum_qty", "CumQty is 3; the fills give 2 (#3).", [3]]],
  });
});

test("fok_partial: a FOK order filled in part has the finding on its last fill", () => {
  const fok = order([59, "4"]);
  check([fok, fill("E1", "30", "10", [39, "1"]), fill("E2", "10", "10", [39, "1"]), rep("E3", "4", [39, "4"])], {
    3: [["fok_partial", "A FOK order was filled in part: 40 of 100.", [2, 3]]],
  });
  check([fok, fill("E1", "100", "10", [39, "2"])], {});
  check([fok, rep("E1", "4", [39, "4"])], {});
  check([fok, fill("E1", "40", "10"), rep("E2", "H", [19, "E1"])], {});
  check([order([59, "3"]), fill("E1", "40", "10", [39, "1"]), rep("E2", "4", [39, "4"])], {});
});

test("a report that is not walked is not checked", () => {
  // The same execution on another feed, with figures of its own.
  check([order(), fill("E1", "40", "10", [14, "40"]), m("8", "BRK", "DROP", [11, "C1"], [37, "O1"], [17, "E1"], [150, "F"], [32, "40"], [31, "10"], [14, "999"], [6, "1"])], {});
  // An unsupported version, and values that are not decimals.
  const r = analyse([fixmsg(order()), fixmsg(fill("E1", "40", "10", [14, "999"]), "FIX.4.1")].join("\n"));
  expect([found(r), notes(r)]).toEqual([{}, {}]);
  check([order(), fill("E1", "40", "10", [14, "x"], [6, "y"], [151, "z"], [39, "1"])], {});
});

test("orderBook gives the findings and notes by message number and changes nothing", () => {
  const r = read(order(), fill("E1", "40", "10", [14, "41"]), rep("E2", "H", [19, "E0"], [14, "0"]));
  const groups = orderGroups(r.decoded);
  const before = JSON.stringify([r.decoded, groups]);
  const book = orderBook(r.decoded, groups);
  expect(JSON.stringify([r.decoded, groups])).toBe(before);
  expect([...book.findings]).toEqual([[2, [{ rule: "cum_qty", tag: null, index: null, text: "CumQty is 41; the fills give 40 (#2).", from: [2] }]]]);
  expect([...book.notes]).toEqual([[3, ["Not checked: it cancels or corrects an execution that is not in the log before it."]]]);
  // analyse has added them once; the order counts the findings of section 18 and its own.
  expect(book.orders[0].findings).toBe(r.decoded.reduce((sum, d) => sum + d.findings.length, 0) + 1);
  expect(r.decoded[0]).not.toHaveProperty("notes");
});

test("the delimited reader: the checks that need no OrdStatus are made, and the page counts the findings", () => {
  const r = analyse([
    "Time,Event,Client Order Id,OrderID,ExecID,Symbol,Side,Qty,FillQty,FillPrice,CumQty,Leaves-Qty,AvgPx,Client,Venue",
    "09:00:01,New,K1,,,VOD.L,Buy,100,,,,,,DESK,XLON",
    "09:00:02,Partial Fill,K1,V9,E1,VOD.L,Buy,,40,10,40,60,10,DESK,XLON",
    "09:00:03,Trade,K1,V9,E2,VOD.L,Buy,,50,11,95,77,10.7,DESK,XLON",
    "09:00:04,Canceled,K1,V9,,VOD.L,Buy,,,,,5,,DESK,XLON",
  ].join("\n"));
  expect(r.reader.id).toBe("delimited");
  expect(r.has.findings).toBe(true);
  // 400 + 550 = 950, over 90 is 10.555...; LeavesQty is not checked without an OrdStatus.
  expect(r.decoded.map((d) => (d.findings ?? []).map((f) => [f.rule, f.text, f.from]))).toEqual([
    [],
    [],
    [["cum_qty", "CumQty is 95; the fills give 90 (#2, #3).", [2, 3]], ["avg_px", "AvgPx is 10.7; the fills give ≈10.55555556 (#2, #3).", [2, 3]]],
    [],
  ]);
  expect(r.orders[0].findings).toBe(2);
  const html = readFileSync("index.html", "utf8");
  document.documentElement.innerHTML = html.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, "");
  render(r, { orderId: null, orderMessage: null, filters: {}, page: 1 }, {});
  expect([...document.querySelectorAll("div.stats > span")].map((n) => n.textContent.trim()).at(-1)).toBe("1 with findings");
  expect([...document.querySelectorAll("#decode > article.card ul.findings li")].map((n) => n.textContent.trim())).toEqual([
    "CumQty is 95; the fills give 90 (#2, #3).", "AvgPx is 10.7; the fills give ≈10.55555556 (#2, #3).",
  ]);
});

test("9,000 reports of one order are checked in under 1 second", () => {
  const rows = [order()];
  for (let i = 1; i <= 9000; i += 1) rows.push(fill(`E${i}`, "1", "2", [14, String(i)], [6, "2"], [39, "1"]));
  const r = read(...rows);
  const groups = orderGroups(r.decoded);
  // The best of three: the suite runs beside tests that read very large files, and one slow turn
  // of a busy machine is not a slow order book.
  let book;
  let took = Infinity;
  for (let turn = 0; turn < 3; turn += 1) {
    const start = performance.now();
    book = orderBook(r.decoded, groups);
    took = Math.min(took, performance.now() - start);
  }
  expect([book.orders[0].filled, book.findings.size]).toEqual(["9000", 0]);
  expect(took).toBeLessThan(1000);
}, 60000);
