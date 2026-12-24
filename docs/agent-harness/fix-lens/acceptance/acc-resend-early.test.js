// FXL-52: EndSeqNo 999999 means "to the latest" on FIX.4.2 and on the versions before it (PRD v2.0 AC-081;
// design v2.0 section 28, corrected on 2026-11-30). CLI asks; BRK answers. Runs are [from, to] pairs.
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
const DUP = [[43, "Y"], [122, "20261129-09:00:00"]];
const log = (...lines) => lines.join("\n");
const run = (...lines) => { const r = analyse(log(...lines)); expect(r.errors).toEqual([]); return r; };
// what BRK sends to CLI
const b = (seq, extra = [], begin) => m("0", "BRK", "CLI", seq, extra, begin);
const again = (seq, begin) => m("0", "BRK", "CLI", seq, DUP, begin);
// what CLI sends
const ask = (seq, from, to, extra = [], begin) => m("2", "CLI", "BRK", seq, [[7, String(from)], [16, String(to)], ...extra], begin);
const requests = (r) => r.timeline.filter((e) => e.name === "ResendRequest");
const only = (r) => { const list = requests(r); expect(list.length).toBe(1); return list[0]; };
const asked = (begin) => only(run(b(1, [], begin), b(6, [], begin), ask(1, 2, 999999, [], begin), again(2, begin), again(3, begin)));

test("999999 means to the latest on FIX.4.0 and FIX.4.1, as on FIX.4.2", () => {
  for (const begin of ["FIX.4.0", "FIX.4.1", "FIX.4.2"]) {
    const e = asked(begin);
    expect(e.resend).toEqual({ begin: 2, end: 999999, to: 6, resent: [[2, 3]], gapFilled: [], unanswered: [[4, 6]] });
    expect(e.detail).toBe("asked 2 to the latest (6); resent 2-3; not answered 4-6");
  }
});

test("999999 is a plain number on every other version", () => {
  for (const begin of ["FIX.4.3", "FIX.4.4", "FIX.5.0", "FIXT.1.1", "FIX.4.20", "FIX.4.1 "]) {
    const e = asked(begin);
    expect(e.resend).toEqual({ begin: 2, end: 999999, to: 999999, resent: [[2, 3]], gapFilled: [], unanswered: [[4, 999999]] });
    expect(e.detail).toBe("asked 2 to 999999; resent 2-3; not answered 4-999999");
  }
});

test("0 means to the latest on every version", () => {
  for (const begin of ["FIX.4.0", "FIX.4.1", "FIX.4.3"]) {
    const e = only(run(b(1, [], begin), b(6, [], begin), ask(1, 2, 0, [], begin), again(2, begin)));
    expect(e.resend).toEqual({ begin: 2, end: 0, to: 6, resent: [[2, 2]], gapFilled: [], unanswered: [[3, 6]] });
  }
});
