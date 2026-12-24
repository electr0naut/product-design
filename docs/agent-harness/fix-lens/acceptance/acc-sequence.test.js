// FXL-39: sequence numbers per session and direction (PRD v2.0 US-015: AC-077 to AC-080; design v2.0 section 26).
// Every expected event was worked by hand from sections 7 and 26. No two messages here are identical, and no
// log has a ResendRequest except where only its count is read.
import { test, expect } from "vitest";
import { analyse } from "../src/interpret.js";
import { splitMessages } from "../src/framing.js";
import { sessions } from "../src/sessions.js";
import { timeline } from "../src/timeline.js";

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
// the events that are not a plain Heartbeat or Logon without detail, as [message number, name, detail]
const told = (r) => r.timeline.filter((e) => !(["Heartbeat", "Logon", "TestRequest"].includes(e.name) && e.detail === null && e.repeats === null)).map((e) => [e.number, e.name, e.detail]);
const names = (r) => r.timeline.map((e) => `${e.number}:${e.name}`).join(" ");
const run = (...lines) => { const r = analyse(log(...lines)); expect(r.errors).toEqual([]); return r; };

test("a number below the expected one without PossDupFlag is SequenceTooLow, and the expected number stays (AC-078)", () => {
  const r = run(hb(1), hb(2), hb(3), hb(2), hb(4), hb(5));
  expect(told(r)).toEqual([[4, "SequenceTooLow", "expected 4, received 2"]]);
  expect(names(r)).toBe("1:Heartbeat 2:Heartbeat 3:Heartbeat 4:SequenceTooLow 4:Heartbeat 5:Heartbeat 6:Heartbeat");
  const low = r.timeline[3];
  expect(low).toMatchObject({ number: 4, kind: "session", name: "SequenceTooLow", sender: "CLI", target: "BRK", seqNum: "2", session: 1, repeats: null });
  expect(low.sendingTime).toBe(r.timeline[4].sendingTime);
});

test("a PossDup message with a lower number is Resent and changes nothing; its own event says which message it repeats (AC-079)", () => {
  const r = run(hb(1), hb(2), hb(3), hb(2, DUP), hb(4));
  expect(names(r)).toBe("1:Heartbeat 2:Heartbeat 3:Heartbeat 4:Resent 4:Heartbeat 5:Heartbeat");
  expect(r.timeline[3]).toMatchObject({ number: 4, kind: "session", name: "Resent", detail: "repeats #2", repeats: null, seqNum: "2", session: 1 });
  expect(r.timeline[4]).toMatchObject({ number: 4, name: "Heartbeat", detail: null, repeats: 2 });
  expect(r.timeline.filter((e) => e.number !== 4).every((e) => e.repeats === null)).toBe(true);
});

test("a PossDup message whose number the log has not shown is Resent but repeats nothing", () => {
  const r = run(hb(5), hb(3, DUP), hb(6));
  expect(told(r)).toEqual([[2, "Resent", "number 3 is not in this log before it"]]);
  expect(r.timeline.map((e) => e.repeats)).toEqual([null, null, null, null]);
});

test("a PossDup message with the expected number takes it (AC-079)", () => {
  expect(told(run(hb(1), hb(2), hb(3, DUP), hb(4)))).toEqual([]);
  expect(told(run(hb(1), hb(2), hb(3, DUP), hb(5)))).toEqual([[4, "SequenceGap", "expected 4, received 5"]]);
  // and it is then among the numbers carried
  const r = run(hb(1), hb(2, DUP), hb(2, DUP), hb(3));
  expect(told(r)).toEqual([[3, "Resent", "repeats #2"], [3, "Heartbeat", null]]);
  expect(r.timeline[3].repeats).toBe(2);
});

test("a PossDup message above the expected number is a gap and takes the number", () => {
  expect(told(run(hb(1), hb(9, DUP), hb(10)))).toEqual([[2, "SequenceGap", "expected 2, received 9"]]);
  // the first message of a direction never makes an event, with or without PossDupFlag
  expect(told(run(hb(5, DUP), hb(6), hb(7)))).toEqual([]);
});

test("a SequenceReset whose NewSeqNo is not above the expected number does not move it, and says so (AC-080)", () => {
  const gapFill = (seq, next, extra = []) => m("4", "CLI", "BRK", seq, [[123, "Y"], [36, String(next)], ...extra]);
  const reset = (seq, next, extra = []) => m("4", "CLI", "BRK", seq, [[36, String(next)], ...extra]);
  expect(told(run(hb(1), hb(2), hb(3), gapFill(4, 3), hb(4)))).toEqual([[4, "GapFill", "NewSeqNo 3 is not above the expected 4; the expected number does not move"]]);
  expect(told(run(hb(1), hb(2), hb(3), gapFill(4, 4), hb(4)))).toEqual([[4, "GapFill", "NewSeqNo 4 is not above the expected 4; the expected number does not move"]]);
  expect(told(run(hb(1), hb(2), hb(3), reset(1, 2), hb(4)))).toEqual([[4, "Reset", "NewSeqNo 2 is not above the expected 4; the expected number does not move"]]);
  // above it, both move it
  expect(told(run(hb(1), hb(2), hb(3), gapFill(4, 7), hb(7)))).toEqual([[4, "GapFill", null]]);
  expect(told(run(hb(1), hb(2), hb(3), reset(1, 10), hb(9), hb(10)))).toEqual([[4, "Reset", null], [5, "SequenceTooLow", "expected 10, received 9"]]);
  // a Reset is never a sequence event itself, whatever its own number and with PossDupFlag too
  expect(told(run(hb(1), hb(2), reset(50, 20, DUP), hb(20)))).toEqual([[3, "Reset", null]]);
});

test("a GapFill above the expected number is itself a gap; one below it changes nothing whatever its NewSeqNo", () => {
  const gapFill = (seq, next, extra = []) => m("4", "CLI", "BRK", seq, [[123, "Y"], [36, String(next)], ...extra]);
  expect(told(run(hb(1), gapFill(5, 8), hb(8)))).toEqual([[2, "SequenceGap", "expected 2, received 5"], [2, "GapFill", null]]);
  expect(told(run(hb(1), hb(2), hb(3), gapFill(2, 9), hb(4)))).toEqual([[4, "SequenceTooLow", "expected 4, received 2"], [4, "GapFill", null]]);
  expect(told(run(hb(1), hb(2), hb(3), gapFill(2, 9, DUP), hb(4)))).toEqual([[4, "Resent", "number 2 is not in this log before it"], [4, "GapFill", null]]);
  // without a usable NewSeqNo a GapFill takes its own number like any message
  expect(told(run(hb(1), m("4", "CLI", "BRK", 2, [[123, "Y"]]), hb(3)))).toEqual([[2, "GapFill", null]]);
});

test("numbers are followed per session: two desks of one pair that each log on do not disturb each other (AC-077)", () => {
  const r = run(
    m("A", "CLI/D1", "BRK", 1, LOGON), m("A", "CLI/D2", "BRK", 1, LOGON), hb(2, [], "CLI/D1"), hb(2, [], "CLI/D2"),
    hb(3, [], "CLI/D1"), hb(5, [], "CLI/D2"), hb(4, [], "CLI/D1"), hb(1, [], "BRK", "CLI/D2"), hb(3, [], "BRK", "CLI/D1"), hb(4, [], "BRK", "CLI/D1"),
  );
  expect(r.sessions.length).toBe(2);
  expect(told(r)).toEqual([[6, "SequenceGap", "expected 3, received 5"]]);
  expect(r.timeline.map((e) => e.session).join("")).toBe("12121221211");
});

test("the same CompIDs on two versions are followed apart", () => {
  const r = run(hb(1), hb(2), m("0", "CLI", "BRK", 1, [], "FIX.4.2"), m("0", "CLI", "BRK", 2, [], "FIX.4.2"), hb(3), m("0", "CLI", "BRK", 4, [], "FIX.4.2"));
  expect(told(r)).toEqual([[6, "SequenceGap", "expected 3, received 4"]]);
  expect(r.timeline.find((e) => e.name === "SequenceGap").session).toBe(2);
});

test("the rule chosen for a pair changes how its numbers are read", () => {
  const text = log(hb(1, [], "CLI/D1"), hb(1, [], "CLI/D2"), hb(2, [], "CLI/D1"), hb(2, [], "CLI/D2"));
  const k = JSON.stringify(["FIX.4.4", "BRK", "CLI"]);
  expect(told(analyse(text))).toEqual([]);
  expect(told(analyse(text, { [k]: "comp" }))).toEqual([[2, "SequenceTooLow", "expected 2, received 1"], [4, "SequenceTooLow", "expected 3, received 2"]]);
  expect(told(analyse(text, { [k]: "sub" }))).toEqual([]);
});

test("a Logon that returns the numbers to 1 also forgets the numbers carried", () => {
  const r = run(hb(1), hb(2), hb(3), m("A", "CLI", "BRK", 1, LOGON), hb(2), hb(3), hb(4), hb(3, DUP), hb(5));
  // the two events of message 4 came with FXL-49 (section 29): a restart with no Logout before it
  expect(told(r)).toEqual([[4, "RestartWithoutLogout", "the session's last message, #3, was not a Logout"], [4, "Logon", "restart; numbers back to 1"], [8, "Resent", "repeats #6"], [8, "Heartbeat", null]]);
  expect(r.timeline.find((e) => e.number === 8 && e.name === "Heartbeat").repeats).toBe(6);
  // a PossDup Logon numbered 1 does not return them
  const d = run(hb(1), hb(2), hb(3), m("A", "CLI", "BRK", 1, [...LOGON, ...DUP]), hb(4));
  expect(told(d)).toEqual([[4, "Resent", "number 1 is not in this log before it"], [4, "RestartWithoutLogout", "the session's last message, #3, was not a Logout"], [4, "Logon", "restart; numbers went to 1, expected 4"]]);
  expect(d.timeline.map((e) => e.name).join(" ")).toBe("Heartbeat Heartbeat Heartbeat Resent RestartWithoutLogout Logon Heartbeat");
});

test("every event has the same keys, with the id of its session", () => {
  const order = m("D", "CLI", "BRK", 4, [[11, "C1"], [55, "ACME"], [54, "1"], [38, "100"], [40, "1"], [60, "20261129-10:00:00"]]);
  const r = run(hb(1), hb(3), hb(2), order, hb(1, [], "OTH", "BRK"), hb(1, DUP, "OTH", "BRK"));
  expect(names(r)).toBe("1:Heartbeat 2:SequenceGap 2:Heartbeat 3:SequenceTooLow 3:Heartbeat 4:NewOrder 5:Heartbeat 6:Resent 6:Heartbeat");
  for (const e of r.timeline) {
    expect(Object.keys(e).sort(), `${e.number} ${e.name}`).toEqual(["clOrdId", "detail", "execRefId", "kind", "name", "number", "orderId", "origClOrdId",
      "repeats", "sender", "sendingTime", "seqNum", "session", "target"]);
  }
  expect(r.timeline.map((e) => e.session)).toEqual([1, 1, 1, 1, 1, 1, 2, 2, 2]);
  expect(r.timeline.map((e) => e.repeats)).toEqual([null, null, null, null, null, null, null, null, 5]);
  expect(r.timeline[5]).toMatchObject({ kind: "order", name: "NewOrder", clOrdId: "C1", orderId: null, origClOrdId: null, execRefId: null, detail: null });
  expect(r.timeline.filter((e) => ["SequenceGap", "SequenceTooLow", "Resent"].includes(e.name)).map((e) => e.kind)).toEqual(["session", "session", "session"]);
});

test("each session counts its gaps, low numbers, resend requests and rejects", () => {
  const r = run(
    hb(1), hb(3), hb(2), m("2", "CLI", "BRK", 4, [[7, "2"], [16, "2"]]), m("3", "CLI", "BRK", 5, [[45, "1"]]),
    m("j", "BRK", "CLI", 1, [[45, "1"], [372, "D"], [380, "3"]]), m("9", "BRK", "CLI", 2, [[11, "C1"], [37, "NONE"], [41, "C0"], [39, "8"], [434, "1"]]),
    hb(1, [], "OTH", "BRK"), hb(2, [], "OTH", "BRK"), hb(7, [], "BRK", "CLI"),
  );
  const counts = (s) => [s.gaps, s.tooLow, s.resends, s.rejects];
  expect(r.sessions.map(counts)).toEqual([[2, 1, 1, 2], [0, 0, 0, 0]]);
  expect(r.timeline.filter((e) => e.name === "SequenceGap").map((e) => [e.number, e.detail])).toEqual([[2, "expected 2, received 3"], [10, "expected 3, received 7"]]);
});

test("timeline(messages) works without the sessions, and takes them as a second argument", () => {
  const text = log(hb(1, [], "CLI/D1"), hb(1, [], "CLI/D2"), hb(2, [], "CLI/D1"), hb(2, [], "CLI/D2"), "8=FIX.4.4|9=5|35=0|10=000|");
  const valid = splitMessages(text).slice(0, 4);
  const k = JSON.stringify(["FIX.4.4", "BRK", "CLI"]);
  expect(timeline(valid)).toEqual(analyse(text).timeline);
  expect(timeline(valid, sessions(valid, { [k]: "comp" }))).toEqual(analyse(text, { [k]: "comp" }).timeline);
  expect(timeline(valid, sessions(valid, { [k]: "comp" })).length).toBe(6);
  expect(timeline(valid).length).toBe(4);
  expect(timeline([])).toEqual([]);
});

test("a number that is not digits is not checked and makes no sequence event", () => {
  expect(told(run(hb(1), hb("x"), hb(""), hb(2), hb(4)))).toEqual([[5, "SequenceGap", "expected 3, received 4"]]);
});
