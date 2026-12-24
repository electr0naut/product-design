// FXL-34: a left-out TradeCorrect that names a cancelled execution is still known by its own ExecID
// (design section 13, "found, cancelled: nothing changes. Map its own key to cancelled"; section 21).
// Every figure was worked by hand.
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
const both = (lines, shown, begin = "FIX.4.4") => {
  const r = analyse(lines.map((line) => fixmsg(begin, line.trim().split(/\s+/).map((p) => p.split("=")))).join("\n"));
  expect(r.errors).toEqual([]);
  expect(r.decoded.length).toBe(lines.length);
  return { ...tradeSummary(r.decoded, shown), leftOut: leftOutFills(r.decoded, shown) };
};
const side = (orders, orderedQty, fills, filledQty, notional, pricedQty) => ({ orders, orderedQty: String(orderedQty), fills, filledQty: String(filledQty), notional: String(notional), pricedQty: String(pricedQty) });
const ZERO = side(0, 0, 0, 0, 0, 0);
const row = (buy) => [{ symbol: "ACME", buy, sell: ZERO }];
const REST = "55=ACME 54=1";
const ORDER = "35=D 11=C1 55=ACME 54=1 38=100";
const FILL = `35=8 37=O1 17=E1 150=F ${REST} 32=100 31=10`;
const CANCEL = `35=8 37=O1 17=E2 19=E1 150=H ${REST}`;
const NO_FILLS = row(side(1, 100, 0, 0, 0, 0));

test.each([["LastPx", "32=80 31=abc"], ["LastQty", "32=1e2 31=10"], ["both", "32=0x50 31=ten"]])(
  "a cancel that names a left-out correction of a cancelled fill is not unmatched (%s)",
  (_, numbers) => {
    expect(both([ORDER, FILL, CANCEL, `35=8 37=O1 17=E3 19=E1 150=G ${REST} ${numbers}`, `35=8 37=O1 17=E4 19=E3 150=H ${REST}`]))
      .toEqual({ rows: NO_FILLS, unmatched: 0, leftOut: 1 });
  },
);

test("a correction that names a left-out correction of a cancelled fill makes no fill and is not unmatched", () => {
  expect(both([ORDER, FILL, CANCEL, `35=8 37=O1 17=E3 19=E1 150=G ${REST} 32=80 31=abc`, `35=8 37=O1 17=E4 19=E3 150=G ${REST} 32=70 31=9`]))
    .toEqual({ rows: NO_FILLS, unmatched: 0, leftOut: 1 });
});

test("a left-out correction of a cancelled fill sent again is counted each time and never unmatched", () => {
  const bad = `35=8 37=O1 17=E3 19=E1 150=G ${REST} 32=80 31=abc`;
  expect(both([ORDER, FILL, CANCEL, bad, bad])).toEqual({ rows: NO_FILLS, unmatched: 0, leftOut: 2 });
});

test("FIX 4.2: a correction that names a left-out correction of a cancelled fill makes no fill", () => {
  const rest = "55=ACME 54=1";
  expect(both([
    "35=D 11=C1 55=ACME 54=1 38=100",
    `35=8 37=O1 17=E1 20=0 150=2 ${rest} 32=100 31=10`,
    `35=8 37=O1 17=E2 20=1 19=E1 150=2 ${rest}`,
    `35=8 37=O1 17=E3 20=2 19=E1 150=2 ${rest} 32=80 31=abc`,
    `35=8 37=O1 17=E4 20=2 19=E3 150=2 ${rest} 32=70 31=9`,
  ], undefined, "FIX.4.2")).toEqual({ rows: NO_FILLS, unmatched: 0, leftOut: 1 });
});

test("a left-out correction of a live fill stays as it is: a report that names it is unmatched", () => {
  expect(both([ORDER, FILL, `35=8 37=O1 17=E3 19=E1 150=G ${REST} 32=80 31=abc`, `35=8 37=O1 17=E4 19=E3 150=H ${REST}`]))
    .toEqual({ rows: row(side(1, 100, 1, 100, 1000, 100)), unmatched: 1, leftOut: 1 });
});
