// FXL-31: only plain decimal numbers count in the trading summary, and reports left out for that reason
// are counted (PRD v2.0 AC-068; design v2.0 section 21). Every figure was worked by hand.
import { test, expect } from "vitest";
import { analyse } from "../src/interpret.js";
import { tradeSummary, leftOutFills } from "../src/summary.js";

const S = "\x01";
function fixmsg(begin, fields) {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${new TextEncoder().encode(body).length}${S}`;
  const sum = [...new TextEncoder().encode(head + body)].reduce((a, b) => a + b, 0) % 256;
  return (head + body + `10=${String(sum).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
// One message per entry: a string "35=8 37=O1 ..." or a list of [tag, value] pairs (for values with spaces).
const pairs = (line) => (typeof line === "string" ? line.trim().split(/\s+/).map((p) => p.split("=")) : line);
const decodedOf = (lines, begin = "FIX.4.4") => {
  const r = analyse(lines.map((line) => fixmsg(begin, pairs(line))).join("\n"));
  expect(r.errors).toEqual([]);
  expect(r.decoded.length).toBe(lines.length);
  return r.decoded;
};
const both = (lines, shown, begin) => {
  const decoded = decodedOf(lines, begin);
  return { ...tradeSummary(decoded, shown), leftOut: leftOutFills(decoded, shown) };
};
const side = (orders, orderedQty, fills, filledQty, notional, pricedQty) => ({ orders, orderedQty: String(orderedQty), fills, filledQty: String(filledQty), notional: String(notional), pricedQty: String(pricedQty) });
const ZERO = side(0, 0, 0, 0, 0, 0);
const row = (buy) => [{ symbol: "ACME", buy, sell: ZERO }];
const FILL = "150=F 55=ACME 54=1";
const ORDER = "35=D 11=C1 55=ACME 54=1 38=100";
const GOOD = `35=8 37=O1 17=G1 ${FILL} 32=50 31=10`;

const NOT_NUMBERS = ["0x10", "1e3", "1E3", "0b11", "0o17", "+100", "Infinity", "NaN", "1,000", "1_000", "abc", "10-", "1.2.3", ".", "-", "-.", "١٠"];

test.each(NOT_NUMBERS)("a fill with LastQty %s is left out and counted", (value) => {
  expect(both([ORDER, `35=8 37=O1 17=E1 ${FILL} 32=${value} 31=10`, GOOD]))
    .toEqual({ rows: row(side(1, 100, 1, 50, 500, 50)), unmatched: 0, leftOut: 1 });
});

test.each(NOT_NUMBERS)("a fill with LastPx %s is left out whole, not counted as a fill without a price", (value) => {
  expect(both([ORDER, `35=8 37=O1 17=E1 ${FILL} 32=100 31=${value}`, GOOD]))
    .toEqual({ rows: row(side(1, 100, 1, 50, 500, 50)), unmatched: 0, leftOut: 1 });
});

test("a value with spaces round it is not a number", () => {
  const fill = (qty, px) => [["35", "8"], ["37", "O1"], ["17", `E${qty}${px}`], ["150", "F"], ["55", "ACME"], ["54", "1"], ["32", qty], ["31", px]];
  expect(both([ORDER, fill(" 100 ", "10"), fill("100", " 10"), fill("100 ", "10"), GOOD]))
    .toEqual({ rows: row(side(1, 100, 1, 50, 500, 50)), unmatched: 0, leftOut: 3 });
});

test("plain decimal forms still count: a trailing point, a leading point, leading zeros, a negative price", () => {
  expect(both([
    `35=8 37=O1 17=E1 ${FILL} 32=100. 31=.5`,
    `35=8 37=O1 17=E2 ${FILL} 32=.5 31=10.`,
    `35=8 37=O1 17=E3 ${FILL} 32=007 31=-2`,
    `35=8 37=O1 17=E4 ${FILL} 32=1.50 31=0`,
  ])).toEqual({ rows: row(side(0, 0, 4, 109, 41, 109)), unmatched: 0, leftOut: 0 });
});

test("an empty or missing LastQty, a zero and a negative one make no execution and are not counted as left out", () => {
  for (const qty of ["32=", "", "32=0", "32=-5", "32=-0", "32=0.0"]) {
    expect(both([ORDER, `35=8 37=O1 17=E1 ${FILL} ${qty} 31=10`, GOOD]), qty)
      .toEqual({ rows: row(side(1, 100, 1, 50, 500, 50)), unmatched: 0, leftOut: 0 });
  }
});

test("an empty or missing LastPx gives a fill without a price, not a left-out one", () => {
  for (const px of ["31=", ""]) {
    expect(both([ORDER, `35=8 37=O1 17=E1 ${FILL} 32=100 ${px}`, GOOD]), px)
      .toEqual({ rows: row(side(1, 100, 2, 150, 500, 50)), unmatched: 0, leftOut: 0 });
  }
});

test("an OrderQty that is not a plain decimal adds nothing and is not counted as left out", () => {
  for (const qty of ["1e3", "0x10", "+100", "Infinity", "abc"]) {
    expect(both([`35=D 11=C1 55=ACME 54=1 38=${qty}`, "35=D 11=C2 55=ACME 54=1 38=25."]), qty)
      .toEqual({ rows: row(side(2, 25, 0, 0, 0, 0)), unmatched: 0, leftOut: 0 });
  }
});

test("a trade cancel is never left out, whatever its LastQty and LastPx", () => {
  expect(both([
    ORDER,
    `35=8 37=O1 17=E1 ${FILL} 32=100 31=10`,
    "35=8 37=O1 17=E2 19=E1 150=H 55=ACME 54=1 32=abc 31=0x10",
  ])).toEqual({ rows: row(side(1, 100, 0, 0, 0, 0)), unmatched: 0, leftOut: 0 });
});

test("a correction that is left out changes nothing, is counted, and is not unmatched", () => {
  for (const figures of ["32=80 31=abc", "32=1e2 31=9", "32=0x50 31=0x9"]) {
    expect(both([
      ORDER,
      `35=8 37=O1 17=E1 ${FILL} 32=100 31=10`,
      `35=8 37=O1 17=E2 19=E1 150=G 55=ACME 54=1 ${figures}`,
    ]), figures).toEqual({ rows: row(side(1, 100, 1, 100, 1000, 100)), unmatched: 0, leftOut: 1 });
  }
});

test("a left-out correction that names no execution in the log is unmatched as well, and makes no execution", () => {
  expect(both([ORDER, "35=8 37=O1 17=E2 19=NONE 150=G 55=ACME 54=1 32=80 31=abc"]))
    .toEqual({ rows: row(side(1, 100, 0, 0, 0, 0)), unmatched: 1, leftOut: 1 });
});

test("a left-out fill is not remembered: a cancel that names it is unmatched", () => {
  expect(both([
    ORDER,
    `35=8 37=O1 17=E1 ${FILL} 32=1e2 31=10`,
    "35=8 37=O1 17=E2 19=E1 150=H 55=ACME 54=1",
  ])).toEqual({ rows: row(side(1, 100, 0, 0, 0, 0)), unmatched: 1, leftOut: 1 });
});

test("a left-out report sent again is counted each time", () => {
  const bad = `35=8 37=O1 17=E1 ${FILL} 32=100 31=1e1`;
  expect(both([bad, bad, bad])).toEqual({ rows: [], unmatched: 0, leftOut: 3 });
});

test("only fills and corrections are counted: other reports and other messages are not", () => {
  expect(both([
    "35=8 37=O1 17=E1 150=0 55=ACME 54=1 32=abc 31=abc",
    "35=8 37=O1 17=E2 150=4 55=ACME 54=1 32=abc",
    "35=8 37=O1 17=E3 150=I 55=ACME 54=1 32=abc",
    "35=8 37=O1 17=E4 55=ACME 54=1 32=abc",
    "35=AE 571=T1 55=ACME 32=abc 31=abc",
    "35=D 11=C1 55=ACME 54=1 38=abc 44=abc",
  ])).toEqual({ rows: row(side(1, 0, 0, 0, 0, 0)), unmatched: 0, leftOut: 0 });
});

test("the count follows the messages shown, like the rest of the summary", () => {
  const lines = [
    ORDER,
    `35=8 37=O1 17=E1 ${FILL} 32=0x1 31=10`,
    `35=8 37=O1 17=E2 ${FILL} 32=100 31=ten`,
    `35=8 37=O1 17=E3 ${FILL} 32=1e2 31=10`,
    GOOD,
  ];
  const decoded = decodedOf(lines);
  expect(leftOutFills(decoded)).toBe(3);
  expect(leftOutFills(decoded, undefined)).toBe(3);
  expect(leftOutFills(decoded, new Set([1, 3, 5]))).toBe(1);
  expect(leftOutFills(decoded, new Set([1, 5]))).toBe(0);
  expect(leftOutFills(decoded, new Set())).toBe(0);
  expect(leftOutFills([])).toBe(0);
  expect(tradeSummary(decoded, new Set([1, 3, 5]))).toEqual({ rows: row(side(1, 100, 1, 50, 500, 50)), unmatched: 0 });
});

test("FIX 4.2: fills and corrections by ExecTransType and ExecType", () => {
  expect(both([
    "35=8 37=O1 17=E1 20=0 150=2 55=ACME 54=2 32=100 31=10",
    "35=8 37=O1 17=E2 20=0 150=1 55=ACME 54=2 32=1e2 31=10",
    "35=8 37=O1 17=E3 20=2 19=E1 150=2 55=ACME 54=2 32=90 31=0x9",
    "35=8 37=O1 17=E4 20=1 19=E1 150=2 55=ACME 54=2 32=zz 31=zz",
    "35=8 37=O1 17=E5 20=3 150=2 55=ACME 54=2 32=zz 31=zz",
  ], undefined, "FIX.4.2")).toEqual({ rows: [], unmatched: 0, leftOut: 2 });
});

test("a message of an unsupported version is not counted", () => {
  expect(both([`35=8 37=O1 17=E1 ${FILL} 32=abc 31=10`, "35=8 37=O1 17=E2 150=2 55=ACME 54=1 32=abc 31=10"], undefined, "FIX.4.1"))
    .toEqual({ rows: [], unmatched: 0, leftOut: 0 });
});

test("the result of tradeSummary keeps its two keys, and the count is a whole number", () => {
  const decoded = decodedOf([ORDER, `35=8 37=O1 17=E1 ${FILL} 32=abc 31=10`]);
  expect(Object.keys(tradeSummary(decoded)).sort()).toEqual(["rows", "unmatched"]);
  const n = leftOutFills(decoded);
  expect(typeof n).toBe("number");
  expect(Number.isInteger(n)).toBe(true);
});

test("10,000 reports, one in four left out, in under 1 second", () => {
  const lines = [];
  for (let i = 0; i < 10000; i++) lines.push(`35=8 37=O${i % 50} 17=E${i} ${FILL} 32=${i % 4 === 0 ? "1e2" : "10"} 31=2`);
  const decoded = decodedOf(lines);
  const t = performance.now();
  const s = tradeSummary(decoded);
  const n = leftOutFills(decoded);
  expect(performance.now() - t).toBeLessThan(1000);
  expect(n).toBe(2500);
  expect(s.rows).toEqual(row(side(0, 0, 7500, 75000, 150000, 75000)));
});
