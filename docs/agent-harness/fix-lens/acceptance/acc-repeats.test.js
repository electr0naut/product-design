// FXL-40: repeats (PRD v2.0 AC-082; design v2.0 section 27). A repeat is an identical copy of an earlier
// message of its session and direction, or a resent message whose original the log holds. Every expected
// value was worked by hand. The last five tests are the five tests of acc-restart.test.js that were retired
// before this ticket, with a SendingTime on every message: without one, a second Logon numbered 1 is an
// identical copy of the first and so no longer a restart.
import { test, expect } from "vitest";
import { analyse } from "../src/analyse.js";
import { orderGroups } from "../src/orders.js";
import { tradeSummary } from "../src/summary.js";

const S = "\x01";
const enc = new TextEncoder();
function fixmsg(begin, fields) {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${enc.encode(body).length}${S}`;
  let sum = 0;
  for (const b of enc.encode(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
const party = (text) => {
  const [rest, loc = ""] = text.split("@");
  const [comp, sub = ""] = rest.split("/");
  return { comp, sub, loc };
};
let clock = 0;
// m(type, from, to, seq, extra, begin): SendingTime moves one second per message, so no two are identical.
function m(type, from, to, seq, extra = [], begin = "FIX.4.4") {
  const f = party(from);
  const t = party(to);
  clock += 1;
  const time = `20261129-10:${String(Math.floor(clock / 60) % 60).padStart(2, "0")}:${String(clock % 60).padStart(2, "0")}`;
  const fields = [[35, type]];
  if (f.comp !== "-") fields.push([49, f.comp]);
  if (t.comp !== "-") fields.push([56, t.comp]);
  if (f.sub) fields.push([50, f.sub]);
  if (f.loc) fields.push([142, f.loc]);
  if (t.sub) fields.push([57, t.sub]);
  if (t.loc) fields.push([143, t.loc]);
  fields.push([34, String(seq)], [52, time], ...extra);
  return fixmsg(begin, fields);
}
const LOGON = [[98, "0"], [108, "30"]];
const DUP = [[43, "Y"], [122, "20261129-09:00:00"]];
const log = (...lines) => lines.join("\n");
const hb = (seq, extra = [], from = "CLI", to = "BRK") => m("0", from, to, seq, extra);
const order = (seq, id, extra = []) => m("D", "CLI", "BRK", seq, [[11, id], [55, "ACME"], [54, "1"], [38, "100"], [40, "2"], [44, "10"], [60, "20261129-10:00:00"], ...extra]);
const fill = (seq, id, exec, qty, extra = []) => m("8", "BRK", "CLI", seq, [[37, `O-${id}`], [11, id], ...(exec ? [[17, exec]] : []), [150, "F"], [39, "1"],
  [55, "ACME"], [54, "1"], [32, String(qty)], [31, "10"], [151, "0"], [14, String(qty)], [6, "10"], ...extra]);
const run = (...lines) => { const r = analyse(log(...lines)); expect(r.errors).toEqual([]); return r; };
const repeats = (r) => r.decoded.map((d) => d.repeats);
const names = (r) => r.timeline.map((e) => `${e.number}:${e.name}`).join(" ");
const side = (r, shown) => tradeSummary(r.decoded, shown).rows.map((row) => [row.symbol, row.buy.orders, row.buy.orderedQty, row.buy.fills, row.buy.filledQty]);

test("an identical second copy of a message repeats the first and takes no part in the sequence numbers", () => {
  const one = hb(1);
  const r = run(one, hb(2), one, hb(3), one);
  expect(repeats(r)).toEqual([null, null, 1, null, 1]);
  expect(names(r)).toBe("1:Heartbeat 2:Heartbeat 3:Heartbeat 4:Heartbeat 5:Heartbeat");
  expect(r.timeline.map((e) => e.repeats)).toEqual([null, null, 1, null, 1]);
  expect(r.timeline.map((e) => e.detail)).toEqual([null, null, null, null, null]);
  expect([r.sessions[0].gaps, r.sessions[0].tooLow]).toEqual([0, 0]);
});

test("a log that holds every message twice reads like the log once", () => {
  const lines = [m("A", "CLI", "BRK", 1, LOGON), m("A", "BRK", "CLI", 1, LOGON), hb(2), hb(2, [], "BRK", "CLI"), order(3, "C1"), fill(3, "C1", "E1", 100), hb(5)];
  const once = run(...lines);
  expect(once.timeline.filter((e) => e.name === "SequenceGap").map((e) => [e.number, e.detail])).toEqual([[7, "expected 4, received 5"]]);
  const sideBySide = run(...lines.flatMap((l) => [l, l]));
  expect(repeats(sideBySide)).toEqual([null, 1, null, 3, null, 5, null, 7, null, 9, null, 11, null, 13]);
  expect(sideBySide.timeline.filter((e) => e.name === "SequenceGap").map((e) => [e.number, e.detail])).toEqual([[13, "expected 4, received 5"]]);
  expect(sideBySide.timeline.length).toBe(15);
  const oneAfterTheOther = run(...lines, ...lines);
  expect(repeats(oneAfterTheOther)).toEqual([null, null, null, null, null, null, null, 1, 2, 3, 4, 5, 6, 7]);
  expect(oneAfterTheOther.timeline.filter((e) => ["SequenceGap", "SequenceTooLow", "Resent"].includes(e.name)).map((e) => e.number)).toEqual([7]);
  for (const r of [sideBySide, oneAfterTheOther]) {
    expect(side(r)).toEqual(side(once));
    expect(side(r)).toEqual([["ACME", 1, 100, 1, 100]]);
    expect([r.sessions[0].gaps, r.sessions[0].tooLow, r.sessions[0].count]).toEqual([1, 0, { ab: 8, ba: 6 }]);
  }
});

test("a copy must be the same in every field: another time, another checksum or another direction is another message", () => {
  const a = fixmsg("FIX.4.4", [[35, "0"], [49, "CLI"], [56, "BRK"], [34, "1"], [52, "20261129-10:00:00"]]);
  const later = fixmsg("FIX.4.4", [[35, "0"], [49, "CLI"], [56, "BRK"], [34, "1"], [52, "20261129-10:00:01"]]);
  const back = fixmsg("FIX.4.4", [[35, "0"], [49, "BRK"], [56, "CLI"], [34, "1"], [52, "20261129-10:00:00"]]);
  const reordered = fixmsg("FIX.4.4", [[35, "0"], [56, "BRK"], [49, "CLI"], [34, "1"], [52, "20261129-10:00:00"]]);
  const r = run(a, later, back, reordered, a.replaceAll("|", "\x01"));
  expect(repeats(r)).toEqual([null, null, null, null, 1]);
  expect(r.timeline.filter((e) => e.name === "SequenceTooLow").map((e) => e.number)).toEqual([2, 4]);
});

test("a message with no event of its own can be a repeat too", () => {
  const news = m("B", "BRK", "CLI", 1, [[148, "hello"], [33, "1"], [58, "text"]]);
  const r = run(news, news, hb(2, [], "BRK", "CLI"));
  expect(repeats(r)).toEqual([null, 1, null]);
  expect(names(r)).toBe("3:Heartbeat");
});

test("a resent message repeats the message that carried its number, when that has the same MsgType", () => {
  const r = run(hb(1), order(2, "C1"), hb(3), order(2, "C1", DUP), hb(2, DUP), hb(9, DUP), hb(10), hb(1, DUP));
  expect(repeats(r)).toEqual([null, null, null, 2, null, null, null, 1]);
  expect(r.timeline.filter((e) => e.name === "Resent").map((e) => e.number)).toEqual([4, 5, 8]);
  expect(r.timeline.find((e) => e.number === 4 && e.name === "NewOrder").repeats).toBe(2);
  expect(r.timeline.find((e) => e.number === 5 && e.name === "Heartbeat").repeats).toBe(null);
});

test("an identical copy is not among the numbers carried, so a later resend repeats the first message", () => {
  const one = hb(1);
  const r = run(one, hb(2), one, hb(1, DUP));
  expect(repeats(r)).toEqual([null, null, 1, 1]);
  expect(r.timeline.filter((e) => e.name === "Resent").map((e) => [e.number, e.detail])).toEqual([[4, "repeats #1"]]);
});

test("every decoded message has repeats, null when it repeats nothing", () => {
  const r = analyse(log(hb(1), hb(2), "8=FIX.4.4|9=5|35=0|10=001|"));
  expect([r.decoded.length, r.errors.length]).toEqual([2, 1]);
  for (const d of r.decoded) {
    expect(Object.keys(d)).toEqual(expect.arrayContaining(["beginString", "direction", "fields", "findings", "groups", "label", "number", "repeats", "session", "supported"]));
    expect(d.repeats).toBe(null);
  }
});

test("a repeated order is one order in the trading summary (FL-08)", () => {
  const first = order(1, "C1");
  const r = run(first, hb(2), order(1, "C1", DUP), first, order(3, "C2"));
  expect(repeats(r)).toEqual([null, null, 1, 1, null]);
  expect(side(r)).toEqual([["ACME", 2, 200, 0, 0]]);
  // shown: a repeat that is shown still counts for nothing
  expect(side(r, new Set([3, 4, 5]))).toEqual([["ACME", 1, 100, 0, 0]]);
  expect(side(r, new Set([3, 4]))).toEqual([]);
});

test("a repeated fill is one fill, also when it has no ExecID; a resent fill whose original is not in the log counts", () => {
  const noExecId = fill(2, "C1", null, 40);
  const r = run(order(1, "C1"), fill(1, "C1", "E1", 60), noExecId, noExecId, fill(1, "C1", "E9", 60, DUP), hb(2));
  expect(repeats(r)).toEqual([null, null, null, 3, 2, null]);
  expect(side(r)).toEqual([["ACME", 1, 100, 2, 100]]);
  const alone = run(fill(7, "C1", "E1", 60), fill(5, "C1", "E0", 25, DUP));
  expect(repeats(alone)).toEqual([null, null]);
  expect(side(alone)).toEqual([["ACME", 0, 0, 2, 85]]);
});

test("a repeated trade cancel or correction is not applied or counted twice", () => {
  const cancel = m("8", "BRK", "CLI", 3, [[37, "O-C1"], [11, "C1"], [150, "H"], [19, "E1"], [39, "0"], [55, "ACME"], [54, "1"], [32, "0"], [151, "100"], [14, "0"], [6, "0"]]);
  const stray = m("8", "BRK", "CLI", 4, [[37, "O-C1"], [11, "C1"], [150, "H"], [19, "ZZ"], [39, "0"], [55, "ACME"], [54, "1"], [32, "0"], [151, "100"], [14, "0"], [6, "0"]]);
  const r = run(order(1, "C1"), fill(1, "C1", "E1", 60), fill(2, "C1", "E2", 40), cancel, cancel, stray, stray);
  expect(repeats(r)).toEqual([null, null, null, null, 4, null, 6]);
  const s = tradeSummary(r.decoded);
  expect(s.rows.map((row) => [row.buy.fills, row.buy.filledQty])).toEqual([[1, 40]]);
  expect(s.unmatched).toBe(1);
});

test("a repeat stays in its order's group, and a list without repeats keys is summed as before", () => {
  const first = order(1, "C1");
  const r = run(first, first, fill(1, "C1", "E1", 100));
  expect(orderGroups(r.decoded).map((g) => g.numbers)).toEqual([[1, 2, 3]]);
  const bare = r.decoded.map(({ repeats: _, ...rest }) => rest);
  expect(tradeSummary(bare).rows.map((row) => [row.buy.orders, row.buy.orderedQty])).toEqual([[2, 200]]);
  expect(tradeSummary(r.decoded).rows.map((row) => [row.buy.orders, row.buy.orderedQty])).toEqual([[1, 100]]);
});

// The five retired tests of acc-restart.test.js, with a SendingTime on every message.
const timelineOf = (rows, begin = "FIX.4.4") => {
  const r = analyse(rows.map(([type, from, to, seq, ...extra]) => m(type, from, to, seq, extra, begin)).join("\n"));
  expect(r.errors).toEqual([]);
  expect(r.decoded.every((d) => d.repeats === null)).toBe(true);
  return r.timeline;
};
const gaps = (timeline) => timeline.filter((e) => e.name === "SequenceGap").map((e) => [e.number, e.detail]);
const firstSession = () => [["A", "A", "B", 1, ...LOGON], ...[2, 3, 4, 5, 6, 7].map((n) => ["0", "A", "B", n]), ["5", "A", "B", 8]];

test("restart: a gap after a Logon numbered 1 without ResetSeqNumFlag is found", () => {
  const t = timelineOf([...firstSession(), ["A", "A", "B", 1, ...LOGON], ["0", "A", "B", 2], ["0", "A", "B", 5]]);
  expect(gaps(t)).toEqual([[11, "expected 3, received 5"]]);
  expect(t.filter((e) => ["SequenceTooLow", "Resent"].includes(e.name))).toEqual([]);
});

test("restart: the same on FIX 4.2", () => {
  const t = timelineOf([...firstSession(), ["A", "A", "B", 1, ...LOGON], ["0", "A", "B", 2], ["0", "A", "B", 5]], "FIX.4.2");
  expect(gaps(t)).toEqual([[11, "expected 3, received 5"]]);
});

test("restart: a second restart is followed too", () => {
  const t = timelineOf([...firstSession(), ["A", "A", "B", 1, ...LOGON], ["0", "A", "B", 2], ["A", "A", "B", 1, ...LOGON], ["0", "A", "B", 3]]);
  expect(gaps(t)).toEqual([[12, "expected 2, received 3"]]);
});

test("restart: when the other side answers with its own Logon numbered 1, both directions restart", () => {
  const t = timelineOf([
    ["A", "A", "B", 1, ...LOGON], ["A", "B", "A", 1, ...LOGON], ["0", "A", "B", 2], ["0", "B", "A", 2], ["0", "B", "A", 3],
    ["A", "A", "B", 1, ...LOGON], ["A", "B", "A", 1, ...LOGON],
    ["0", "B", "A", 3],
    ["0", "A", "B", 4],
  ]);
  expect(gaps(t)).toEqual([[8, "expected 2, received 3"], [9, "expected 2, received 4"]]);
});

test("restart: ResetSeqNumFlag still restarts, with or without the number 1", () => {
  const withOne = timelineOf([...firstSession(), ["A", "A", "B", 1, [141, "Y"], ...LOGON], ["0", "A", "B", 3]]);
  expect(gaps(withOne)).toEqual([[10, "expected 2, received 3"]]);
  const withFour = timelineOf([...firstSession(), ["A", "A", "B", 4, [141, "Y"], ...LOGON], ["0", "A", "B", 5]]);
  expect(gaps(withFour)).toEqual([[9, "expected 1, received 4"]]);
});
