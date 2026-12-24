// FXL-50: rejects name their message, the tag or message type, and the reason (PRD v2.0 AC-087; design
// v2.0 section 29). Worked by hand; names and meanings were read from the dictionary of each version.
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
const now = () => { tick += 1; return `10:${String(Math.floor(tick / 60) % 60).padStart(2, "0")}:${String(tick % 60).padStart(2, "0")}`; };
const c = (type, seq, extra = [], begin) => at(now(), type, "CLI", "BRK", seq, extra, begin);
const b = (type, seq, extra = [], begin) => at(now(), type, "BRK", "CLI", seq, extra, begin);
const order = (seq, begin) => c("D", seq, [[11, `ORD${seq}`], [21, "1"], [55, "ABC"], [54, "1"], [60, "20261130-10:00:00"], [38, "100"], [40, "1"]], begin);
const sessionReject = (seq, extra, begin) => b("3", seq, extra, begin);
const businessReject = (seq, extra, begin) => b("j", seq, extra, begin);
const rejects = (r) => r.timeline.filter((e) => e.name === "SessionReject" || e.name === "BusinessReject");
const last = (r) => rejects(r).at(-1);
// 1 Logon, 2 Logon, 3 heartbeat (CLI 2), 4 order (CLI 3)
const open = (begin) => [c("A", 1, LOGON, begin), b("A", 1, LOGON, begin), c("0", 2, [], begin), order(3, begin)];

test("a SessionReject: the message, the tag with its name, the reason and the text", () => {
  const r = run(...open(), sessionReject(2, [[45, "3"], [371, "38"], [372, "D"], [373, "5"], [58, "bad qty"]]));
  const e = last(r);
  expect(e).toMatchObject({ number: 5, name: "SessionReject", kind: "session", repeats: null, refNumber: 4 });
  expect(e.detail).toBe("rejects #4 (NewOrder); tag 38 OrderQty; reason: ValueIsIncorrect; bad qty");
  expect(r.sessions[0].rejects).toBe(1);
});

test("a BusinessReject: the message, the message type, the reason and the text", () => {
  const r = run(...open(), businessReject(2, [[45, "3"], [372, "D"], [380, "3"], [58, "not here"]]));
  const e = last(r);
  expect(e).toMatchObject({ number: 5, name: "BusinessReject", refNumber: 4 });
  expect(e.detail).toBe("rejects #4 (NewOrder); message type D; reason: UnsupportedMessageType; not here");
});

test("a number nobody carried is said so, written as an integer", () => {
  const r = run(...open(), sessionReject(2, [[45, "9"], [58, "what"]]), businessReject(3, [[45, "009"]]), sessionReject(4, [[45, "003"]]));
  expect(rejects(r).map((e) => [e.refNumber, e.detail])).toEqual([
    [null, "rejects number 9, which is not in this log; what"],
    [null, "rejects number 9, which is not in this log"],
    [4, "rejects #4 (NewOrder)"],
  ]);
});

test("the number is looked up in the other direction of the reject's own session", () => {
  const r = run(
    ...open(),
    /* 5 */ at(now(), "0", "CL2", "BRK", 5),
    /* 6 */ b("0", 2), /* 7 */ b("0", 3), /* 8 */ b("0", 4),
    /* 9 */ sessionReject(5, [[45, "4"]]),
    /* 10 */ sessionReject(6, [[45, "5"]]),
    /* 11 */ c("3", 4, [[45, "3"]]),
  );
  expect(rejects(r).map((e) => [e.number, e.refNumber, e.detail])).toEqual([
    [9, null, "rejects number 4, which is not in this log"],
    [10, null, "rejects number 5, which is not in this log"],
    [11, 7, "rejects #7 (Heartbeat)"],
  ]);
});

test("the numbers are those carried when the reject is read: since the last return to 1, and not later ones", () => {
  const r = run(
    ...open(),
    /* 5 */ sessionReject(2, [[45, "4"]]),
    /* 6 */ c("0", 4),
    /* 7 */ c("5", 5), /* 8 */ b("5", 3),
    /* 9 */ c("A", 1, LOGON), /* 10 */ b("A", 1, LOGON),
    /* 11 */ c("1", 2, [[112, "X"]]),
    /* 12 */ sessionReject(2, [[45, "2"]]),
    /* 13 */ sessionReject(3, [[45, "3"]]),
  );
  expect(rejects(r).map((e) => [e.number, e.refNumber, e.detail])).toEqual([
    [5, null, "rejects number 4, which is not in this log"],
    [12, 11, "rejects #11 (TestRequest)"],
    [13, null, "rejects number 3, which is not in this log"],
  ]);
});

test("the first message that carried a number is the one named", () => {
  const r = run(...open(), c("0", 3, [[58, "same number again"]]), sessionReject(2, [[45, "3"]]));
  expect(names(r, 5)).toEqual(["SequenceTooLow", "Heartbeat"]);
  expect(last(r).refNumber).toBe(4);
});

test("the name is that of the message's own event, or its MsgType when it has none", () => {
  const fill = b("8", 2, [[37, "O1"], [11, "ORD3"], [17, "E1"], [150, "F"], [39, "2"], [55, "ABC"], [54, "1"], [38, "100"], [32, "100"], [31, "5"], [151, "0"], [14, "100"], [6, "5"]]);
  const r = run(
    ...open(), /* 5 */ fill, /* 6 */ c("B", 4, [[148, "news"]]), /* 7 */ c("4", 5, [[123, "Y"], [36, "7"]]), /* 8 */ c("0", 9),
    /* 9 */ c("3", 10, [[45, "2"]]),
    /* 10 */ sessionReject(3, [[45, "4"]]), /* 11 */ sessionReject(4, [[45, "5"]]), /* 12 */ sessionReject(5, [[45, "9"]]), /* 13 */ sessionReject(6, [[45, "1"]]),
  );
  const kind = r.timeline.find((e) => e.number === 5 && e.kind === "order").name;
  expect(rejects(r).map((e) => [e.number, e.refNumber, e.detail])).toEqual([
    [9, 5, `rejects #5 (${kind})`],
    [10, 6, "rejects #6 (B)"],
    [11, 7, "rejects #7 (GapFill)"],
    [12, 8, "rejects #8 (Heartbeat)"],
    [13, 1, "rejects #1 (Logon)"],
  ]);
  expect(names(r, 8)).toEqual(["SequenceGap", "Heartbeat"]);
});

test("each part is there only when its tag is there and not empty", () => {
  const d = (...extra) => last(run(...open(), sessionReject(2, extra))).detail;
  expect(d()).toBe(null);
  expect(d([58, "only text"])).toBe("only text");
  expect(d([373, "1"])).toBe("reason: RequiredTagMissing");
  expect(d([371, "55"])).toBe("tag 55 Symbol");
  expect(d([371, "55"], [58, "t"])).toBe("tag 55 Symbol; t");
  expect(d([45, "3"], [373, "1"])).toBe("rejects #4 (NewOrder); reason: RequiredTagMissing");
  const j = (...extra) => last(run(...open(), businessReject(2, extra))).detail;
  expect(j()).toBe(null);
  expect(j([372, "D"])).toBe("message type D");
  expect(j([380, "1"], [58, "t"])).toBe("reason: UnknownID; t");
});

test("a RefSeqNum that is not digits only names nothing", () => {
  for (const bad of ["x", "-3", "3.0", "3a"]) {
    const e = last(run(...open(), sessionReject(2, [[45, bad], [58, "t"]])));
    expect([e.refNumber, e.detail]).toEqual([null, "t"]);
  }
  const none = last(run(...open(), sessionReject(2, [[371, "38"]])));
  expect([none.refNumber, none.detail]).toEqual([null, "tag 38 OrderQty"]);
});

test("what the dictionary does not know is written as it came", () => {
  const d = (...extra) => last(run(...open(), sessionReject(2, extra))).detail;
  expect(d([371, "9999"])).toBe("tag 9999");
  expect(d([371, "abc"])).toBe("tag abc");
  expect(d([371, "038"])).toBe("tag 038 OrderQty");
  expect(d([373, "77"])).toBe("reason: 77");
  expect(last(run(...open(), businessReject(2, [[380, "77"]]))).detail).toBe("reason: 77");
  const old = last(run(...open("FIX.4.3"), sessionReject(2, [[45, "3"], [371, "38"], [373, "5"], [58, "t"]], "FIX.4.3")));
  expect([old.refNumber, old.detail]).toEqual([4, "rejects #4 (NewOrder); tag 38; reason: 5; t"]);
});

test("names and meanings are those of the reject's own version", () => {
  const d = (begin, ...extra) => last(run(...open(begin), sessionReject(2, extra, begin))).detail;
  expect(d("FIX.4.4", [371, "448"], [373, "99"])).toBe("tag 448 PartyID; reason: Other");
  expect(d("FIX.4.2", [371, "448"], [373, "99"])).toBe("tag 448; reason: 99");
  expect(d("FIX.4.2", [371, "38"], [373, "5"])).toBe("tag 38 OrderQty; reason: ValueIsIncorrect");
});

test("a SessionReject does not read 372 and 380; a BusinessReject does not read 371 and 373", () => {
  expect(last(run(...open(), sessionReject(2, [[372, "D"], [380, "3"]]))).detail).toBe(null);
  expect(last(run(...open(), businessReject(2, [[371, "38"], [373, "5"]]))).detail).toBe(null);
});

test("a reject that is a repeat names nothing; only rejects have refNumber", () => {
  const reject = sessionReject(2, [[45, "3"], [58, "t"]]);
  const r = run(...open(), reject, reject, b("3", 2, [[45, "3"], [43, "Y"], [122, "20261130-09:00:00"], [58, "t"]]));
  expect(rejects(r).map((e) => [e.number, e.repeats, e.refNumber, e.detail])).toEqual([
    [5, null, 4, "rejects #4 (NewOrder); t"], [6, 5, null, null], [7, 5, null, null],
  ]);
  expect(r.sessions[0].rejects).toBe(1);
  for (const e of r.timeline) expect(Object.hasOwn(e, "refNumber")).toBe(e.name === "SessionReject" || e.name === "BusinessReject");
});
