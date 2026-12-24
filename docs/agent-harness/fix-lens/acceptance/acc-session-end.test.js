// FXL-49: logouts, the clean end, restarts and RestartWithoutLogout (PRD v2.0 AC-085, AC-086; design v2.0
// section 29). Worked by hand. CLI opens the session, so CLI is end a and the session's id is 1.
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
let tick = 0;
// The clock moves one second per message, so no two messages are identical unless a test repeats one.
const now = () => { tick += 1; return `10:${String(Math.floor(tick / 60) % 60).padStart(2, "0")}:${String(tick % 60).padStart(2, "0")}`; };
const c = (type, seq, extra = [], time = now()) => at(time, type, "CLI", "BRK", seq, extra);
const b = (type, seq, extra = [], time = now()) => at(time, type, "BRK", "CLI", seq, extra);
const logons = (r) => named(r, "Logon").map((e) => [e.number, e.detail]);
const rwl = (r) => named(r, "RestartWithoutLogout").map((e) => [e.number, e.detail]);

test("a Logout's detail is its Text, when it has one", () => {
  const r = run(c("A", 1, LOGON), b("A", 1, LOGON), c("5", 2, [[58, "End of day"]]), b("5", 2), c("5", 3, [[1409, "0"]]));
  expect(named(r, "Logout").map((e) => e.detail)).toEqual(["End of day", null, null]);
});

test("cleanEnd: both directions have messages and the last of each is a Logout", () => {
  const clean = (...lines) => run(...lines).sessions[0].cleanEnd;
  expect(clean(c("A", 1, LOGON), b("A", 1, LOGON), c("5", 2), b("5", 2))).toBe(true);
  expect(clean(c("A", 1, LOGON), b("A", 1, LOGON), b("5", 2), c("0", 2), c("5", 3))).toBe(true);
  expect(clean(c("5", 9), b("5", 4))).toBe(true);
  expect(clean(c("A", 1, LOGON), b("A", 1, LOGON), c("5", 2), b("0", 2))).toBe(false);
  expect(clean(c("A", 1, LOGON), c("5", 2))).toBe(false);
  expect(clean(c("A", 1, LOGON), b("A", 1, LOGON), c("5", 2), b("5", 2), c("0", 3))).toBe(false);
  expect(clean(c("A", 1, LOGON), b("A", 1, LOGON))).toBe(false);
});

test("cleanEnd: a copy of an earlier message after the Logouts does not spoil it", () => {
  const beat = c("0", 2);
  const r = run(c("A", 1, LOGON), b("A", 1, LOGON), beat, c("5", 3), b("5", 2), beat);
  expect(of(r, 6)[0].repeats).toBe(3);
  expect(r.sessions[0].cleanEnd).toBe(true);
});

test("cleanEnd is per session", () => {
  const r = run(c("A", 1, LOGON), b("A", 1, LOGON), at(now(), "A", "CL2", "BRK", 1, LOGON), c("5", 2), b("5", 2), at(now(), "5", "BRK", "CL2", 1));
  expect(r.sessions.map((s) => s.cleanEnd)).toEqual([true, false]);
});

test("the first Logon and its answer are not restarts", () => {
  const r = run(c("A", 1, LOGON), b("A", 1, LOGON), c("0", 2), b("0", 2));
  expect(logons(r)).toEqual([[1, null], [2, null]]);
  expect(r.sessions[0].restarts).toBe(0);
  expect(rwl(r)).toEqual([]);
  const flagged = run(c("A", 1, [...LOGON, [141, "Y"]]), b("A", 1, [...LOGON, [141, "Y"]]));
  expect(logons(flagged)).toEqual([[1, null], [2, null]]);
});

test("a new Logon after the Logouts is a restart; its answer is not", () => {
  const r = run(c("A", 1, LOGON), b("A", 1, LOGON), c("5", 2), b("5", 2), c("A", 1, LOGON), b("A", 1, LOGON));
  expect(logons(r)).toEqual([[1, null], [2, null], [5, "restart; numbers back to 1"], [6, null]]);
  expect(r.sessions[0].restarts).toBe(1);
  expect(rwl(r)).toEqual([]);
  expect(Object.keys(own(r, 5, "Logon")).sort()).toEqual(Object.keys(own(r, 1, "Logon")).sort());
});

test("numbers continued, and numbers that went somewhere else", () => {
  const open = () => [c("A", 1, LOGON), b("A", 1, LOGON), c("0", 2), c("5", 3), b("5", 2)];
  expect(logons(run(...open(), c("A", 4, LOGON))).at(-1)).toEqual([6, "restart; numbers continued"]);
  const high = run(...open(), c("A", 20, LOGON));
  expect(logons(high).at(-1)).toEqual([6, "restart; numbers went to 20, expected 4"]);
  expect(names(high, 6)).toEqual(["SequenceGap", "Logon"]);
  const low = run(...open(), c("A", 2, LOGON));
  expect(logons(low).at(-1)).toEqual([6, "restart; numbers went to 2, expected 4"]);
  expect(names(low, 6)).toEqual(["SequenceTooLow", "Logon"]);
  const answered = run(...open(), b("A", 3, LOGON), c("A", 4, LOGON));
  expect(logons(answered).slice(-2)).toEqual([[6, "restart; numbers continued"], [7, null]]);
});

test("ResetSeqNumFlag: the numbers are back to 1 whatever the number, and the flag is named", () => {
  const open = () => [c("A", 1, LOGON), b("A", 1, LOGON), c("5", 2), b("5", 2)];
  expect(logons(run(...open(), c("A", 1, [...LOGON, [141, "Y"]]))).at(-1)).toEqual([5, "restart; numbers back to 1; ResetSeqNumFlag set"]);
  expect(logons(run(...open(), c("A", 5, [...LOGON, [141, "Y"]]))).at(-1)).toEqual([5, "restart; numbers back to 1; ResetSeqNumFlag set"]);
  expect(logons(run(...open(), c("A", 3, [...LOGON, [141, "N"]]))).at(-1)).toEqual([5, "restart; numbers continued"]);
});

test("a Logon marked as a possible duplicate does not take the numbers back to 1", () => {
  const dup = [[43, "Y"], [122, "20261130-09:00:00"]];
  // number 1 was a Heartbeat, so the Logon is not a resent copy of it (FXL-40)
  const r = run(c("0", 1), b("0", 1), c("0", 2), c("0", 3), c("A", 1, [...LOGON, ...dup]));
  expect(names(r, 5)).toEqual(["Resent", "RestartWithoutLogout", "Logon"]);
  expect(logons(r).at(-1)).toEqual([5, "restart; numbers went to 1, expected 4"]);
  const flagged = run(c("0", 1), b("0", 1), c("0", 2), c("0", 3), c("A", 4, [...LOGON, ...dup, [141, "Y"]]));
  expect(logons(flagged).at(-1)).toEqual([5, "restart; numbers continued; ResetSeqNumFlag set"]);
});

test("daily reset: back to 1 on a later date than the message before it", () => {
  const open = (last) => [c("A", 1, LOGON, "20261129-22:00:00"), b("A", 1, LOGON, "20261129-22:00:01"), c("5", 2, [], "20261129-22:00:02"), b("5", 2, [], last)];
  const end = (...lines) => logons(run(...lines)).at(-1)[1];
  expect(end(...open("20261129-22:00:03"), c("A", 1, LOGON, "20261130-06:00:00"))).toBe("restart; numbers back to 1; daily reset");
  expect(end(...open("20261129-22:00:03"), c("A", 1, [...LOGON, [141, "Y"]], "20261201-06:00:00"))).toBe("restart; numbers back to 1; ResetSeqNumFlag set; daily reset");
  expect(end(...open("20261129-22:00:03"), c("A", 1, LOGON, "20261129-23:59:59"))).toBe("restart; numbers back to 1");
  expect(end(...open("20261129-22:00:03"), c("A", 3, LOGON, "20261130-06:00:00"))).toBe("restart; numbers continued");
  expect(end(...open("20261129-22:00:03"), c("A", 1, LOGON, "20261130-06:00"))).toBe("restart; numbers back to 1");
  expect(end(...open("20261129-25:00:03"), c("A", 1, LOGON, "20261130-06:00:00"))).toBe("restart; numbers back to 1");
  expect(end(...open(null), c("A", 1, LOGON, "20261130-06:00:00"))).toBe("restart; numbers back to 1");
  expect(end(...open("20261130-22:00:03"), c("A", 1, LOGON, "20261129-23:00:00"))).toBe("restart; numbers back to 1");
});

test("daily reset looks at the message before it on the session, of either direction", () => {
  const r = run(
    c("A", 1, LOGON, "20261129-22:00:00"), b("A", 1, LOGON, "20261129-22:00:01"), c("5", 2, [], "20261129-22:00:02"),
    b("5", 2, [], "20261130-00:00:01"), c("A", 1, LOGON, "20261130-06:00:00"),
  );
  expect(logons(r).at(-1)).toEqual([5, "restart; numbers back to 1"]);
});

test("a restart after a message that is not a Logout: RestartWithoutLogout, right before the Logon", () => {
  const r = run(c("A", 1, LOGON, "10:00:00"), b("A", 1, LOGON, "10:00:01"), c("0", 2, [], "10:00:02"), c("A", 3, LOGON, "10:00:03"), b("A", 2, LOGON, "10:00:04"));
  expect(of(r, 4)).toEqual([
    { ...NULLS, number: 4, sendingTime: "20261130-10:00:03", sender: "CLI", target: "BRK", seqNum: "3", session: 1,
      kind: "session", name: "RestartWithoutLogout", detail: "the session's last message, #3, was not a Logout" },
    { ...NULLS, number: 4, sendingTime: "20261130-10:00:03", sender: "CLI", target: "BRK", seqNum: "3", session: 1,
      kind: "session", name: "Logon", detail: "restart; numbers continued" },
  ]);
  expect(names(r, 5)).toEqual(["Logon"]);
  expect(own(r, 5, "Logon").detail).toBe(null);
  expect(r.sessions[0].restarts).toBe(1);
});

test("with a sequence event too, the order is: sequence event, RestartWithoutLogout, Logon", () => {
  const r = run(c("A", 1, LOGON), b("A", 1, LOGON), b("0", 2), c("A", 9, LOGON));
  expect(names(r, 4)).toEqual(["SequenceGap", "RestartWithoutLogout", "Logon"]);
  expect(rwl(r)).toEqual([[4, "the session's last message, #3, was not a Logout"]]);
});

test("a Logout from one side is enough for the restart not to be without a Logout", () => {
  const r = run(c("A", 1, LOGON), b("A", 1, LOGON), b("5", 2), c("A", 1, LOGON));
  expect(rwl(r)).toEqual([]);
  expect(logons(r).at(-1)).toEqual([4, "restart; numbers back to 1"]);
});

test("three Logons in a row: first, reply, restart; a fourth answers the third", () => {
  const r = run(c("A", 1, LOGON), b("A", 1, LOGON), c("A", 2, LOGON), b("A", 2, LOGON));
  expect(logons(r)).toEqual([[1, null], [2, null], [3, "restart; numbers continued"], [4, null]]);
  expect(rwl(r)).toEqual([[3, "the session's last message, #2, was not a Logout"]]);
  expect(r.sessions[0].restarts).toBe(1);
});

test("two Logons in a row from one side: the second is a restart", () => {
  const r = run(c("A", 1, LOGON), c("A", 1, LOGON), b("A", 1, LOGON));
  expect(logons(r)).toEqual([[1, null], [2, "restart; numbers back to 1"], [3, null]]);
  expect(rwl(r)).toEqual([[2, "the session's last message, #1, was not a Logout"]]);
});

test("a restart that is the first message of its direction has no expected number to compare with", () => {
  const seven = run(c("0", 1), c("0", 2), b("A", 7, LOGON));
  expect(logons(seven)).toEqual([[3, "restart"]]);
  expect(rwl(seven)).toEqual([[3, "the session's last message, #2, was not a Logout"]]);
  expect(logons(run(c("0", 1), c("0", 2), b("A", 1, LOGON)))).toEqual([[3, "restart; numbers back to 1"]]);
  expect(logons(run(c("0", 1), c("0", 2), b("A", 7, [...LOGON, [141, "Y"]])))).toEqual([[3, "restart; numbers back to 1; ResetSeqNumFlag set"]]);
  expect(logons(run(c("0", 1), c("0", 2), c("A", "x", LOGON)))).toEqual([[3, "restart"]]);
});

test("restarts are counted per session, and another session's Logon in between changes nothing", () => {
  const r = run(
    c("A", 1, LOGON), at(now(), "A", "CL2", "BRK", 1, LOGON), b("A", 1, LOGON), at(now(), "A", "BRK", "CL2", 1, LOGON),
    at(now(), "5", "CL2", "BRK", 2), at(now(), "A", "CL2", "BRK", 1, LOGON), at(now(), "0", "BRK", "CL2", 2), at(now(), "A", "CL2", "BRK", 2, LOGON),
  );
  expect(logons(r)).toEqual([[1, null], [2, null], [3, null], [4, null], [6, "restart; numbers back to 1"], [8, "restart; numbers continued"]]);
  expect(rwl(r)).toEqual([[8, "the session's last message, #7, was not a Logout"]]);
  expect(r.sessions.map((s) => s.restarts)).toEqual([0, 2]);
});

test("repeats take no part: a copied Logon or Logout has no detail, counts nothing and is nobody's message before", () => {
  const first = c("A", 1, LOGON);
  const beat = c("0", 2);
  const out = b("5", 2, [[58, "bye"]]);
  const r = run(first, b("A", 1, LOGON), beat, c("5", 3), out, beat, first, out, c("A", 1, LOGON));
  expect([6, 7, 8].map((n) => of(r, n).map((e) => [e.name, e.repeats, e.detail]))).toEqual([[["Heartbeat", 3, null]], [["Logon", 1, null]], [["Logout", 5, null]]]);
  expect(logons(r).at(-1)).toEqual([9, "restart; numbers back to 1"]);
  expect(rwl(r)).toEqual([]);
  expect(r.sessions[0].restarts).toBe(1);
  const copied = run(first, b("A", 1, LOGON), beat, first);
  expect(r.sessions[0].cleanEnd).toBe(false);
  expect(copied.sessions[0].restarts).toBe(0);
  expect(rwl(copied)).toEqual([]);
});
