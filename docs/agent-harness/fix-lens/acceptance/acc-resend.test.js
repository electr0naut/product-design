// FXL-41: a ResendRequest matched to its answer (PRD v2.0 AC-081; design v2.0 section 28). Every expected
// range was worked by hand. CLI asks; BRK answers. Runs are [from, to] pairs, ascending.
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
const run = (...lines) => { const r = analyse(log(...lines)); expect(r.errors).toEqual([]); return r; };
// what BRK sends to CLI
const b = (seq, extra = [], begin) => m("0", "BRK", "CLI", seq, extra, begin);
const again = (seq, begin) => m("0", "BRK", "CLI", seq, DUP, begin);
const gapFill = (seq, next, extra = DUP, begin) => m("4", "BRK", "CLI", seq, [[123, "Y"], [36, String(next)], ...extra], begin);
// what CLI sends
const ask = (seq, from, to, extra = [], begin) => m("2", "CLI", "BRK", seq, [[7, String(from)], [16, String(to)], ...extra], begin);
const requests = (r) => r.timeline.filter((e) => e.name === "ResendRequest");
const only = (r) => { const list = requests(r); expect(list.length).toBe(1); return list[0]; };

test("a request answered in full by resent messages", () => {
  const r = run(b(1), b(2), b(6), ask(1, 3, 5), again(3), again(4), again(5), b(7));
  const e = only(r);
  expect(e.resend).toEqual({ begin: 3, end: 5, to: 5, resent: [[3, 5]], gapFilled: [], unanswered: [] });
  expect(e.detail).toBe("asked 3 to 5; resent 3-5");
  expect(e).toMatchObject({ number: 4, kind: "session", repeats: null, session: 1, seqNum: "1" });
});

test("resent, gap-filled and never answered, each as runs", () => {
  const r = run(b(1), b(20), ask(1, 5, 16), again(5), again(6), again(7), gapFill(8, 10), again(10), again(13), b(21));
  const e = only(r);
  expect(e.resend).toEqual({ begin: 5, end: 16, to: 16, resent: [[5, 7], [10, 10], [13, 13]], gapFilled: [[8, 9]], unanswered: [[11, 12], [14, 16]] });
  expect(e.detail).toBe("asked 5 to 16; resent 5-7, 10, 13; gap-filled 8-9; not answered 11-12, 14-16");
});

test("a request nobody answers, and a request for one number", () => {
  const none = only(run(b(1), b(9), ask(1, 2, 8), b(10)));
  expect(none.resend).toEqual({ begin: 2, end: 8, to: 8, resent: [], gapFilled: [], unanswered: [[2, 8]] });
  expect(none.detail).toBe("asked 2 to 8; not answered 2-8");
  const one = only(run(b(1), b(3), ask(1, 2, 2), again(2)));
  expect(one.resend).toEqual({ begin: 2, end: 2, to: 2, resent: [[2, 2]], gapFilled: [], unanswered: [] });
  expect(one.detail).toBe("asked 2 to 2; resent 2");
});

test("a GapFill fills from its own number to one below NewSeqNo, cut at the end of the range", () => {
  const whole = only(run(b(1), b(9), ask(1, 2, 8), gapFill(2, 9)));
  expect(whole.resend).toEqual({ begin: 2, end: 8, to: 8, resent: [], gapFilled: [[2, 8]], unanswered: [] });
  expect(whole.detail).toBe("asked 2 to 8; gap-filled 2-8");
  const beyond = only(run(b(1), b(9), ask(1, 2, 5), gapFill(4, 30)));
  expect(beyond.resend).toMatchObject({ gapFilled: [[4, 5]], unanswered: [[2, 3]] });
  // a GapFill counts with or without PossDupFlag; one that starts before the range counts for its part inside it
  const plain = only(run(b(1), b(9), ask(1, 2, 5), gapFill(2, 4, []), gapFill(1, 3), gapFill(6, 9)));
  expect(plain.resend).toMatchObject({ resent: [], gapFilled: [[2, 3]], unanswered: [[4, 5]] });
  // a GapFill without a NewSeqNo above its own number fills nothing
  const empty = only(run(b(1), b(9), ask(1, 2, 5), gapFill(3, 3), gapFill(4, 2), m("4", "BRK", "CLI", 5, [[123, "Y"], ...DUP])));
  expect(empty.resend).toMatchObject({ resent: [], gapFilled: [], unanswered: [[2, 5]] });
});

test("a number that is both resent and gap-filled counts as resent", () => {
  const e = only(run(b(1), b(9), ask(1, 2, 8), gapFill(2, 9), again(4), again(5)));
  expect(e.resend).toEqual({ begin: 2, end: 8, to: 8, resent: [[4, 5]], gapFilled: [[2, 3], [6, 8]], unanswered: [] });
  expect(e.detail).toBe("asked 2 to 8; resent 4-5; gap-filled 2-3, 6-8");
});

test("EndSeqNo 0 means to the latest: the highest number the other side had sent before the request", () => {
  const r = run(b(1), b(2), b(7), ask(1, 3, 0), again(3), again(4), gapFill(5, 7), again(7), b(8), b(9));
  const e = only(r);
  expect(e.resend).toEqual({ begin: 3, end: 0, to: 7, resent: [[3, 4], [7, 7]], gapFilled: [[5, 6]], unanswered: [] });
  expect(e.detail).toBe("asked 3 to the latest (7); resent 3-4, 7; gap-filled 5-6");
  // nothing higher than BeginSeqNo before the request: the range is that one number
  const early = only(run(b(1), ask(1, 4, 0), again(4), again(5)));
  expect(early.resend).toEqual({ begin: 4, end: 0, to: 4, resent: [[4, 4]], gapFilled: [], unanswered: [] });
  expect(early.detail).toBe("asked 4 to the latest (4); resent 4");
  const silent = only(run(ask(1, 4, 0)));
  expect(silent.resend).toEqual({ begin: 4, end: 0, to: 4, resent: [], gapFilled: [], unanswered: [[4, 4]] });
});

test("999999 means to the latest on FIX.4.2 only", () => {
  const v42 = only(run(b(1, [], "FIX.4.2"), b(6, [], "FIX.4.2"), ask(1, 2, 999999, [], "FIX.4.2"), again(2, "FIX.4.2"), again(3, "FIX.4.2")));
  expect(v42.resend).toEqual({ begin: 2, end: 999999, to: 6, resent: [[2, 3]], gapFilled: [], unanswered: [[4, 6]] });
  expect(v42.detail).toBe("asked 2 to the latest (6); resent 2-3; not answered 4-6");
  const v44 = only(run(b(1), b(6), ask(1, 2, 999999), again(2), again(3)));
  expect(v44.resend).toEqual({ begin: 2, end: 999999, to: 999999, resent: [[2, 3]], gapFilled: [], unanswered: [[4, 999999]] });
  expect(v44.detail).toBe("asked 2 to 999999; resent 2-3; not answered 4-999999");
});

test("a range that cannot be read", () => {
  const cases = [
    m("2", "CLI", "BRK", 1, [[16, "5"]]), m("2", "CLI", "BRK", 1, [[7, "2"]]), ask(1, 0, 5), ask(1, "x", 5), ask(1, 2, "x"), ask(1, 2, -1), ask(1, 5, 4), ask(1, "", 4),
  ];
  for (const line of cases) {
    const e = only(run(b(1), b(9), line, again(2)));
    expect(e.detail, line).toBe("the range asked cannot be read");
    expect(e.resend, line).toBe(undefined);
  }
});

test("only what the other side of the same session sends after the request is an answer", () => {
  const r = run(
    b(1), b(9), again(2), gapFill(3, 4),
    ask(1, 2, 6),
    m("0", "CLI", "BRK", 4, DUP), m("0", "BRK", "OTH", 5, DUP), m("0", "OTH", "CLI", 6, DUP), b(5), again(6),
  );
  expect(only(r).resend).toEqual({ begin: 2, end: 6, to: 6, resent: [[6, 6]], gapFilled: [], unanswered: [[2, 5]] });
});

test("each request is matched on its own, and requests of both sides are told apart", () => {
  const r = run(
    b(1), b(9), ask(1, 2, 4), ask(2, 3, 6), again(3), again(4), again(6),
    m("2", "BRK", "CLI", 10, [[7, "1"], [16, "2"]]), m("0", "CLI", "BRK", 1, DUP),
  );
  expect(requests(r).map((e) => [e.number, e.detail])).toEqual([
    [3, "asked 2 to 4; resent 3-4; not answered 2"],
    [4, "asked 3 to 6; resent 3-4, 6; not answered 5"],
    [8, "asked 1 to 2; resent 1; not answered 2"],
  ]);
});

test("answers stop where the other side's numbers return to 1", () => {
  const r = run(
    b(1), b(9), ask(1, 2, 6), again(2),
    m("A", "BRK", "CLI", 1, LOGON), again(3), m("0", "BRK", "CLI", 2), ask(2, 1, 0), again(1),
  );
  expect(requests(r).map((e) => [e.number, e.detail])).toEqual([
    [3, "asked 2 to 6; resent 2; not answered 3-6"],
    [8, "asked 1 to the latest (2); resent 1; not answered 2"],
  ]);
});

test("a repeated ResendRequest is not matched, and a huge range costs nothing", () => {
  const first = ask(1, 2, 3);
  const r = run(b(1), b(9), first, first, again(2));
  expect(requests(r).map((e) => [e.number, e.repeats, e.detail, e.resend === undefined])).toEqual([
    [3, null, "asked 2 to 3; resent 2; not answered 3", false], [4, 3, null, true],
  ]);
  expect(r.sessions[0].resends).toBe(1);
  const started = Date.now();
  const huge = only(run(b(1), b(9), ask(1, 1, 900000000000), again(5), gapFill(7, 800000000000)));
  expect(Date.now() - started).toBeLessThan(2000);
  expect(huge.resend).toEqual({ begin: 1, end: 900000000000, to: 900000000000, resent: [[5, 5]], gapFilled: [[7, 799999999999]],
    unanswered: [[1, 4], [6, 6], [800000000000, 900000000000]] });
  expect(huge.detail).toBe("asked 1 to 900000000000; resent 5; gap-filled 7-799999999999; not answered 1-4, 6, 800000000000-900000000000");
});

test("only ResendRequest events have resend, and nothing else in the timeline changes", () => {
  const lines = [b(1), b(5), ask(1, 2, 4), again(2), gapFill(3, 5), b(6)];
  const r = run(...lines);
  expect(r.timeline.map((e) => `${e.number}:${e.name}`).join(" ")).toBe("1:Heartbeat 2:SequenceGap 2:Heartbeat 3:ResendRequest 4:Resent 4:Heartbeat 5:Resent 5:GapFill 6:Heartbeat");
  expect(r.timeline.filter((e) => "resend" in e).map((e) => e.name)).toEqual(["ResendRequest"]);
  expect(only(r).detail).toBe("asked 2 to 4; resent 2; gap-filled 3-4");
  expect(r.decoded.map((d) => d.repeats)).toEqual([null, null, null, null, null, null]);
});
