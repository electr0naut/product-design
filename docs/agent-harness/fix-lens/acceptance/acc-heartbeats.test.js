// FXL-48: late heartbeats and test requests (PRD v2.0 AC-083, AC-084; design v2.0 section 29). Every time
// difference was worked by hand. CLI opens the session, so CLI is end a and the session's id is 1.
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
// at(time, type, from, to, seq, extra, begin): time is "HH:MM:SS[.sss]" on 2026-11-30, or a whole
// SendingTime when it holds a "-", or null for a message without tag 52.
function at(time, type, from, to, seq, extra = [], begin = "FIX.4.4") {
  const fields = [[35, type], [49, from], [56, to], [34, String(seq)]];
  if (time !== null) fields.push([52, time.includes("-") ? time : `20261130-${time}`]);
  return fixmsg(begin, [...fields, ...extra]);
}
const LOGON = [[98, "0"], [108, "30"]];
const logon = (n) => [[98, "0"], ...(n === null ? [] : [[108, String(n)]])];
const run = (...lines) => { const r = analyse(lines.join("\n")); expect(r.errors).toEqual([]); return r; };
const named = (r, name) => r.timeline.filter((e) => e.name === name);
const of = (r, n) => r.timeline.filter((e) => e.number === n);
const names = (r, n) => of(r, n).map((e) => e.name);
const own = (r, n, name) => { const list = of(r, n).filter((e) => e.name === name); expect(list.length).toBe(1); return list[0]; };
const NULLS = { clOrdId: null, orderId: null, origClOrdId: null, execRefId: null, repeats: null };
const hb = (time, from, to, seq, extra = []) => at(time, "0", from, to, seq, extra);
const OPEN = [at("10:00:00.000", "A", "CLI", "BRK", 1, LOGON), at("10:00:00.000", "A", "BRK", "CLI", 1, LOGON)];
const late = (r) => named(r, "HeartbeatLate");
const N1 = "No Logon in the log, so late heartbeats are not checked.";
const N2 = "The Logon has no usable HeartBtInt (108), so late heartbeats are not checked.";
const N3 = (n) => n === 1 ? "1 message has no readable SendingTime (52) and is not checked for late heartbeats."
  : `${n} messages have no readable SendingTime (52) and are not checked for late heartbeats.`;

test("exactly 1.2 intervals is not late; one millisecond more is", () => {
  const r = run(...OPEN, hb("10:00:36.000", "BRK", "CLI", 2), hb("10:01:12.001", "BRK", "CLI", 3));
  expect(r.timeline.map((e) => `${e.number} ${e.name}`)).toEqual(["1 Logon", "2 Logon", "3 Heartbeat", "4 HeartbeatLate", "4 Heartbeat"]);
  expect(late(r)[0]).toEqual({
    ...NULLS, number: 4, sendingTime: "20261130-10:01:12.001", sender: "BRK", target: "CLI", seqNum: "3", session: 1,
    kind: "session", name: "HeartbeatLate", detail: "nothing from BRK between 10:00:36.000 and 10:01:12.001; the interval is 30 s",
  });
  expect(r.sessions[0].late).toBe(1);
});

test("times without milliseconds are written as they stand", () => {
  const r = run(at("10:00:00", "A", "CLI", "BRK", 1, LOGON), hb("10:00:36", "CLI", "BRK", 2), hb("10:01:13", "CLI", "BRK", 3));
  expect(late(r).map((e) => [e.number, e.detail])).toEqual([[3, "nothing from CLI between 10:00:36 and 10:01:13; the interval is 30 s"]]);
});

test("the interval is that of the last Logon before the message, of either direction", () => {
  const r = run(...OPEN, hb("10:00:20", "BRK", "CLI", 2), at("10:00:21", "A", "CLI", "BRK", 2, logon(10)), hb("10:00:33", "BRK", "CLI", 3));
  expect(late(r).map((e) => [e.number, e.detail])).toEqual([[5, "nothing from BRK between 10:00:20 and 10:00:33; the interval is 10 s"]]);
  const kept = run(...OPEN, hb("10:00:20", "BRK", "CLI", 2), hb("10:00:33", "BRK", "CLI", 3));
  expect(late(kept)).toEqual([]);
});

test.each([["0"], ["abc"], ["1.5"], ["-5"], [null]])("a Logon whose 108 is %s stops the check until a Logon with a usable one", (bad) => {
  const r = run(
    ...OPEN, hb("10:00:20", "BRK", "CLI", 2),
    at("10:00:21", "A", "CLI", "BRK", 2, logon(bad)),
    hb("10:02:00", "BRK", "CLI", 3),
    at("10:02:01", "A", "CLI", "BRK", 3, logon(10)),
    hb("10:02:14", "BRK", "CLI", 4),
  );
  expect(late(r).map((e) => [e.number, e.detail])).toEqual([[7, "nothing from BRK between 10:02:00 and 10:02:14; the interval is 10 s"]]);
  expect(r.sessions[0].heartbeat).toEqual({ interval: 30, note: null });
});

test("a silence that ends with a Logon is not a late heartbeat", () => {
  const r = run(...OPEN, at("10:05:00", "A", "CLI", "BRK", 2, LOGON), at("10:05:00", "A", "BRK", "CLI", 2, LOGON));
  expect(late(r)).toEqual([]);
  expect(r.sessions[0].late).toBe(0);
});

test("each direction is timed on its own: the other direction and another session do not hide a silence", () => {
  const r = run(
    ...OPEN,
    at("10:00:05", "A", "CL2", "BRK", 1, LOGON), at("10:00:05", "A", "BRK", "CL2", 1, LOGON),
    hb("10:00:10", "CLI", "BRK", 2), hb("10:00:15", "BRK", "CL2", 2), hb("10:00:20", "CLI", "BRK", 3),
    hb("10:00:30", "CLI", "BRK", 4), hb("10:00:35", "BRK", "CL2", 3), hb("10:00:40", "CLI", "BRK", 5),
    hb("10:00:40", "BRK", "CLI", 2),
  );
  expect(late(r).map((e) => [e.number, e.session, e.detail])).toEqual([[11, 1, "nothing from BRK between 10:00:00.000 and 10:00:40; the interval is 30 s"]]);
  expect(r.sessions.map((s) => s.late)).toEqual([1, 0]);
});

test.each([
  ["20261130-10:00"], ["20260230-10:00:00"], ["20261130-24:00:00"], ["20261130-10:00:00.1234"], [null],
  ["20261130-10:60:00"], ["20261130-10:00:60"], ["20261300-10:00:00"], ["20250229-10:00:00"], ["21000229-10:00:00"],
  ["20261130-10:00:00.12"], ["2026113-10:00:00"], ["20261100-10:00:00"],
])("a pair with the unreadable time %s is not checked, and nothing is carried across it", (bad) => {
  const r = run(...OPEN, hb(bad, "BRK", "CLI", 2), hb("10:05:00", "BRK", "CLI", 3), hb("10:05:20", "BRK", "CLI", 4));
  expect(late(r)).toEqual([]);
  expect(r.sessions[0].heartbeat).toEqual({ interval: 30, note: N3(1) });
});

test("dates are real dates: 29 February of a leap year, and midnight between two days", () => {
  const day = (time, type, from, to, seq, extra) => at(time, type, from, to, seq, extra);
  const r = run(
    day("20240229-23:59:50", "A", "CLI", "BRK", 1, LOGON), day("20240229-23:59:50", "A", "BRK", "CLI", 1, LOGON),
    day("20240301-00:00:30", "0", "BRK", "CLI", 2), day("20240301-00:00:26", "0", "CLI", "BRK", 2),
  );
  expect(late(r).map((e) => [e.number, e.detail])).toEqual([[3, "nothing from BRK between 23:59:50 and 00:00:30; the interval is 30 s"]]);
  expect(r.sessions[0].heartbeat.note).toBe(null);
  const century = run(day("20000229-10:00:00", "A", "CLI", "BRK", 1, LOGON), day("20000229-10:00:37", "0", "CLI", "BRK", 2));
  expect(late(century).length).toBe(1);
});

test("a message earlier than the one before it is not late", () => {
  const r = run(...OPEN, hb("10:00:30", "BRK", "CLI", 2), hb("10:00:10", "BRK", "CLI", 3), hb("10:00:40", "BRK", "CLI", 4));
  expect(late(r)).toEqual([]);
});

test("it stands after the message's sequence event and before its own event", () => {
  const r = run(...OPEN, hb("10:01:00", "BRK", "CLI", 5));
  expect(names(r, 3)).toEqual(["SequenceGap", "HeartbeatLate", "Heartbeat"]);
  const low = run(...OPEN, hb("10:00:10", "BRK", "CLI", 2), hb("10:00:20", "BRK", "CLI", 3), hb("10:01:00", "BRK", "CLI", 2, [[58, "again"]]));
  expect(names(low, 5)).toEqual(["SequenceTooLow", "HeartbeatLate", "Heartbeat"]);
});

test("a message with no event of its own still gets one", () => {
  const r = run(...OPEN, at("10:01:00", "B", "BRK", "CLI", 2, [[148, "news"]]));
  expect(of(r, 3)).toEqual([{
    ...NULLS, number: 3, sendingTime: "20261130-10:01:00", sender: "BRK", target: "CLI", seqNum: "2", session: 1,
    kind: "session", name: "HeartbeatLate", detail: "nothing from BRK between 10:00:00.000 and 10:01:00; the interval is 30 s",
  }]);
});

test("an identical copy is skipped: it neither ends a silence nor starts one", () => {
  const first = hb("10:00:30", "BRK", "CLI", 2);
  const r = run(...OPEN, first, hb("10:00:50", "BRK", "CLI", 3), first, hb("10:01:20", "BRK", "CLI", 4));
  expect(of(r, 5)[0].repeats).toBe(3);
  expect(late(r)).toEqual([]);
});

test("a resent copy is skipped: it does not hide the silence around it", () => {
  const r = run(
    ...OPEN, hb("10:00:30", "BRK", "CLI", 2), hb("10:00:50", "BRK", "CLI", 3),
    hb("10:00:51", "BRK", "CLI", 2, [[43, "Y"], [122, "20261130-10:00:30"]]),
    hb("10:01:27", "BRK", "CLI", 4),
  );
  expect(own(r, 5, "Heartbeat").repeats).toBe(3);
  expect(late(r).map((e) => [e.number, e.detail])).toEqual([[6, "nothing from BRK between 10:00:50 and 10:01:27; the interval is 30 s"]]);
});

test("a copy of a Logon sets no interval", () => {
  const second = at("10:00:21", "A", "CLI", "BRK", 2, logon(10));
  const r = run(...OPEN, second, at("10:00:22", "A", "BRK", "CLI", 2, LOGON), hb("10:00:30", "BRK", "CLI", 3), second, hb("10:00:45", "BRK", "CLI", 4));
  expect(late(r)).toEqual([]);
});

test("session.heartbeat: the interval of the first Logon with a usable 108, and no note when all is readable", () => {
  expect(run(...OPEN, hb("10:00:10", "BRK", "CLI", 2)).sessions[0].heartbeat).toEqual({ interval: 30, note: null });
  const r = run(at("10:00:00", "A", "CLI", "BRK", 1, logon("x")), at("10:00:00", "A", "BRK", "CLI", 1, logon(45)), at("10:00:01", "A", "CLI", "BRK", 2, logon(10)));
  expect(r.sessions[0].heartbeat).toEqual({ interval: 45, note: null });
});

test("session.heartbeat: the three notes, the first that holds", () => {
  const h = (...lines) => run(...lines).sessions[0].heartbeat;
  expect(h(hb("10:00:00", "CLI", "BRK", 1), hb("10:00:10", "BRK", "CLI", 1))).toEqual({ interval: null, note: N1 });
  expect(h(hb(null, "CLI", "BRK", 1), hb("bad", "BRK", "CLI", 1))).toEqual({ interval: null, note: N1 });
  expect(h(at("10:00:00", "A", "CLI", "BRK", 1, logon(null)), at("10:00:00", "A", "BRK", "CLI", 1, logon(0)))).toEqual({ interval: null, note: N2 });
  expect(h(at("10:00:00", "A", "CLI", "BRK", 1, logon(null)), hb(null, "BRK", "CLI", 1))).toEqual({ interval: null, note: N2 });
  expect(h(...OPEN, hb(null, "BRK", "CLI", 2), hb("20261130-1:00:00", "CLI", "BRK", 2))).toEqual({ interval: 30, note: N3(2) });
  expect(h(...OPEN, hb(null, "BRK", "CLI", 2))).toEqual({ interval: 30, note: N3(1) });
});

test("session.heartbeat: a copy is not counted among the messages without a readable time", () => {
  const blind = hb(null, "BRK", "CLI", 2);
  expect(run(...OPEN, blind, blind).sessions[0].heartbeat).toEqual({ interval: 30, note: N3(1) });
});

test("every session has its own heartbeat and its own count of late heartbeats", () => {
  const r = run(
    ...OPEN, hb("10:00:00", "CL2", "BRK", 1), hb("10:00:40", "BRK", "CLI", 2), hb("10:02:00", "CL2", "BRK", 2), hb("10:02:00", "BRK", "CLI", 3),
  );
  expect(r.sessions.map((s) => [s.heartbeat, s.late])).toEqual([[{ interval: 30, note: null }, 2], [{ interval: null, note: N1 }, 0]]);
});

const tr = (time, from, to, seq, id) => at(time, "1", from, to, seq, id === undefined ? [] : [[112, id]]);
const beat = (time, from, to, seq, id) => hb(time, from, to, seq, id === undefined ? [] : [[112, id]]);

test("a TestRequest is answered by the first Heartbeat of the other direction with its TestReqID", () => {
  const r = run(
    ...OPEN,
    /* 3 */ beat("10:00:01", "BRK", "CLI", 2, "T1"),
    /* 4 */ tr("10:00:02", "CLI", "BRK", 2, "T1"),
    /* 5 */ beat("10:00:03", "CLI", "BRK", 3, "T1"),
    /* 6 */ beat("10:00:04", "BRK", "CLI", 3, "T2"),
    /* 7 */ beat("10:00:05", "BRK", "CL2", 1, "T1"),
    /* 8 */ beat("10:00:06", "BRK", "CLI", 4),
    /* 9 */ beat("10:00:07", "BRK", "CLI", 5, "T1"),
    /* 10 */ beat("10:00:08", "BRK", "CLI", 6, "T1"),
  );
  expect(own(r, 4, "TestRequest").detail).toBe("answered by #9");
  expect([3, 5, 6, 7, 8, 9, 10].map((n) => own(r, n, "Heartbeat").detail)).toEqual([null, null, null, null, null, "answers #4", null]);
  expect(Object.keys(own(r, 4, "TestRequest")).sort()).toEqual(Object.keys(own(r, 1, "Logon")).sort());
});

test("not answered, and no TestReqID", () => {
  const r = run(...OPEN, tr("10:00:02", "CLI", "BRK", 2, "T1"), tr("10:00:03", "BRK", "CLI", 2), beat("10:00:04", "BRK", "CLI", 3, "T9"), beat("10:00:05", "CLI", "BRK", 3));
  expect(own(r, 3, "TestRequest").detail).toBe("not answered in this log");
  expect(own(r, 4, "TestRequest").detail).toBe("no TestReqID (112)");
  expect(own(r, 5, "Heartbeat").detail).toBe(null);
  expect(own(r, 6, "Heartbeat").detail).toBe(null);
});

test("two TestRequests with one TestReqID and one Heartbeat: both are answered, and it names the first", () => {
  const r = run(...OPEN, tr("10:00:02", "CLI", "BRK", 2, "T1"), tr("10:00:03", "CLI", "BRK", 3, "T1"), beat("10:00:04", "BRK", "CLI", 2, "T1"));
  expect([3, 4].map((n) => own(r, n, "TestRequest").detail)).toEqual(["answered by #5", "answered by #5"]);
  expect(own(r, 5, "Heartbeat").detail).toBe("answers #3");
});

test("both directions ask and answer, each matched on its own", () => {
  const r = run(...OPEN, tr("10:00:02", "CLI", "BRK", 2, "X"), tr("10:00:03", "BRK", "CLI", 2, "X"), beat("10:00:04", "CLI", "BRK", 3, "X"), beat("10:00:05", "BRK", "CLI", 3, "X"));
  expect([3, 4].map((n) => own(r, n, "TestRequest").detail)).toEqual(["answered by #6", "answered by #5"]);
  expect([5, 6].map((n) => own(r, n, "Heartbeat").detail)).toEqual(["answers #4", "answers #3"]);
});

test("repeats take no part: a copied TestRequest has no detail and a copied Heartbeat answers nothing", () => {
  const early = beat("10:00:01", "BRK", "CLI", 2, "T1");
  const asked = tr("10:00:02", "CLI", "BRK", 2, "T1");
  const r = run(...OPEN, early, asked, asked, early);
  expect(of(r, 4).map((e) => [e.name, e.repeats, e.detail])).toEqual([["TestRequest", null, "not answered in this log"]]);
  expect(of(r, 5).map((e) => [e.name, e.repeats, e.detail])).toEqual([["TestRequest", 4, null]]);
  expect(of(r, 6).map((e) => [e.name, e.repeats, e.detail])).toEqual([["Heartbeat", 3, null]]);
  expect(late(r)).toEqual([]);
});
