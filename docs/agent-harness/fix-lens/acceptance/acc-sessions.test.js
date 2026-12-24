// FXL-38: the sessions of a log (PRD v2.0 US-014: AC-074, AC-075; design v2.0 section 25). Every expected
// value was worked by hand from section 25. Parties are written `COMP`, `COMP/SUB` or `COMP/SUB@LOCATION`.
import { test, expect } from "vitest";
import { analyse, reanalyse } from "../src/interpret.js";
import { splitMessages } from "../src/framing.js";
import { sessions } from "../src/sessions.js";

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
const log = (...lines) => lines.join("\n");
const end = (text) => { const p = party(text); return { compId: p.comp, subId: p.sub, locationId: p.loc }; };
const key = (begin, x, y) => JSON.stringify([begin, ...[x, y].sort()]);
const brief = (r) => r.sessions.map((s) => [s.id, s.beginString, s.a, s.b, s.count.ab, s.count.ba]);
const places = (r) => r.decoded.map((d) => `${d.session}${d.direction}`).join(" ");

test("one pair in both directions is one session; a is the sender of its first message", () => {
  const r = analyse(log(m("A", "CLI", "BRK", 1, LOGON), m("A", "BRK", "CLI", 1, LOGON), m("0", "CLI", "BRK", 2), m("0", "CLI", "BRK", 3)));
  expect(r.errors).toEqual([]);
  expect(brief(r)).toEqual([[1, "FIX.4.4", end("CLI"), end("BRK"), 3, 1]]);
  expect(places(r)).toBe("1ab 1ba 1ab 1ab");
  expect(r.pairs.length).toBe(1);
  expect(r.pairs[0]).toMatchObject({ key: key("FIX.4.4", "BRK", "CLI"), beginString: "FIX.4.4", compIds: ["CLI", "BRK"], rule: "comp", basis: "single", breaks: null });
  expect(r.sessions[0].pair).toBe(r.pairs[0].key);
});

test("a session object has these keys, and the first and last SendingTime of its messages", () => {
  const lines = [m("0", "CLI", "BRK", 1), m("0", "BRK", "CLI", 1), m("0", "CLI", "BRK", 2)];
  const r = analyse(log(...lines));
  expect(Object.keys(r.sessions[0]).sort()).toEqual(["a", "b", "beginString", "cleanEnd", "count", "first", "gaps", "heartbeat", "id", "last",
    "late", "pair", "rejects", "resends", "restarts", "tooLow"]);
  const times = lines.map((l) => /\|52=([^|]+)\|/.exec(l)[1]);
  expect(r.sessions[0].first).toBe(times[0]);
  expect(r.sessions[0].last).toBe(times[2]);
  const none = analyse(fixmsg("FIX.4.4", [[35, "0"], [49, "A"], [56, "B"], [34, "1"]]));
  expect([none.sessions[0].first, none.sessions[0].last]).toEqual([null, null]);
});

test("the version is part of the pair: the same CompIDs on FIX.4.2 and FIX.4.4 are two sessions", () => {
  const r = analyse(log(m("0", "CLI", "BRK", 1), m("0", "CLI", "BRK", 1, [], "FIX.4.2"), m("0", "BRK", "CLI", 1, [], "FIX.4.2"), m("0", "CLI", "BRK", 2)));
  expect(r.pairs.map((p) => p.key)).toEqual([key("FIX.4.4", "BRK", "CLI"), key("FIX.4.2", "BRK", "CLI")]);
  expect(brief(r)).toEqual([[1, "FIX.4.4", end("CLI"), end("BRK"), 2, 0], [2, "FIX.4.2", end("CLI"), end("BRK"), 1, 1]]);
  expect(places(r)).toBe("1ab 2ab 2ba 1ab");
});

test("two pairs are two sessions, numbered in order of first appearance; compIds keep the order of the pair's first message", () => {
  const r = analyse(log(m("0", "ZED", "BRK", 1), m("0", "BRK", "ABC", 1), m("0", "BRK", "ZED", 1)));
  expect(r.pairs.map((p) => [p.key, p.compIds])).toEqual([[key("FIX.4.4", "BRK", "ZED"), ["ZED", "BRK"]], [key("FIX.4.4", "ABC", "BRK"), ["BRK", "ABC"]]]);
  expect(brief(r)).toEqual([[1, "FIX.4.4", end("ZED"), end("BRK"), 1, 1], [2, "FIX.4.4", end("BRK"), end("ABC"), 1, 0]]);
});

test("two Logons of a pair with different SubIDs separate it, and each reply joins its own session", () => {
  const r = analyse(log(
    m("A", "CLI/D1", "BRK", 1, LOGON), m("A", "BRK", "CLI/D1", 1, LOGON),
    m("A", "CLI/D2", "BRK", 1, LOGON), m("A", "BRK", "CLI/D2", 1, LOGON),
    m("0", "CLI/D2", "BRK", 2), m("0", "BRK", "CLI/D1", 2), m("0", "CLI/D1", "BRK", 2),
  ));
  expect(r.pairs.length).toBe(1);
  expect(r.pairs[0]).toMatchObject({ rule: "sub", basis: "logons", breaks: null, compIds: ["CLI", "BRK"],
    text: "Logons of this pair carry different SubIDs or LocationIDs, so each is its own session." });
  expect(brief(r)).toEqual([[1, "FIX.4.4", end("CLI/D1"), end("BRK"), 2, 2], [2, "FIX.4.4", end("CLI/D2"), end("BRK"), 2, 1]]);
  expect(places(r)).toBe("1ab 1ba 2ab 2ba 2ab 1ba 1ab");
  expect(r.sessions.map((s) => s.pair)).toEqual([r.pairs[0].key, r.pairs[0].key]);
});

test("a LocationID separates like a SubID, on either end", () => {
  const r = analyse(log(m("A", "CLI/D1@LON", "BRK", 1, LOGON), m("A", "CLI/D1@NYC", "BRK", 1, LOGON), m("0", "BRK", "CLI/D1@NYC", 1)));
  expect(r.pairs[0]).toMatchObject({ rule: "sub", basis: "logons" });
  expect(brief(r)).toEqual([[1, "FIX.4.4", end("CLI/D1@LON"), end("BRK"), 1, 0], [2, "FIX.4.4", end("CLI/D1@NYC"), end("BRK"), 1, 1]]);
  const target = analyse(log(m("A", "CLI", "BRK/X", 1, LOGON), m("A", "CLI", "BRK/Y", 1, LOGON)));
  expect(target.pairs[0].rule).toBe("sub");
  expect(target.sessions.map((s) => s.b)).toEqual([end("BRK/X"), end("BRK/Y")]);
});

test("a Logon reply that does not echo the SubID reads as different, so the pair separates", () => {
  const r = analyse(log(m("A", "CLI/D1", "BRK", 1, LOGON), m("A", "BRK", "CLI", 1, LOGON)));
  expect(r.pairs[0]).toMatchObject({ rule: "sub", basis: "logons" });
  expect(brief(r)).toEqual([[1, "FIX.4.4", end("CLI/D1"), end("BRK"), 1, 0], [2, "FIX.4.4", end("BRK"), end("CLI"), 1, 0]]);
});

test("Logons that agree keep the pair one session whatever SubIDs the other messages carry; the ends are then written without them", () => {
  const r = analyse(log(m("A", "CLI", "BRK", 1, LOGON), m("A", "BRK", "CLI", 1, LOGON), m("0", "CLI/T1", "BRK", 2), m("0", "CLI/T2@LON", "BRK", 3), m("0", "BRK", "CLI/T1", 2)));
  expect(r.pairs[0]).toMatchObject({ rule: "comp", basis: "logons", breaks: null,
    text: "The Logons of this pair carry the same SubIDs and LocationIDs, so it is one session." });
  expect(brief(r)).toEqual([[1, "FIX.4.4", end("CLI"), end("BRK"), 3, 2]]);
  const one = analyse(log(m("A", "CLI/T1", "BRK", 1, LOGON), m("0", "CLI/T2", "BRK", 2), m("0", "CLI/T3", "BRK", 9)));
  expect(one.pairs[0]).toMatchObject({ rule: "comp", basis: "logons" });
  expect(brief(one)).toEqual([[1, "FIX.4.4", end("CLI"), end("BRK"), 3, 0]]);
});

test("without Logons: the pair separates when the numbering then breaks less often", () => {
  // by CompID: 1 1 2 2 3 3 breaks three times; by SubID: 1 2 3 twice, never.
  const r = analyse(log(m("0", "CLI/D1", "BRK", 1), m("0", "CLI/D2", "BRK", 1), m("0", "CLI/D1", "BRK", 2), m("0", "CLI/D2", "BRK", 2), m("0", "CLI/D1", "BRK", 3), m("0", "CLI/D2", "BRK", 3)));
  expect(r.pairs[0]).toMatchObject({ rule: "sub", basis: "sequence", breaks: { comp: 3, sub: 0 },
    text: "No Logon for this pair. Read as one session its sequence numbers break 3 times; read by SubID and LocationID, 0 times. So each is its own session." });
  expect(brief(r)).toEqual([[1, "FIX.4.4", end("CLI/D1"), end("BRK"), 3, 0], [2, "FIX.4.4", end("CLI/D2"), end("BRK"), 3, 0]]);
  // one break is written "1 time"
  const single = analyse(log(m("0", "CLI/D1", "BRK", 1), m("0", "CLI/D2", "BRK", 1)));
  expect(single.pairs[0].breaks).toEqual({ comp: 1, sub: 0 });
  expect(single.pairs[0].text).toBe("No Logon for this pair. Read as one session its sequence numbers break 1 time; read by SubID and LocationID, 0 times. So each is its own session.");
});

test("without Logons: the pair stays one session when separating gives as many breaks or more", () => {
  // by CompID: 1 2 3 4, no break; by SubID: 1 3 and 2 4, two breaks.
  const r = analyse(log(m("0", "CLI/D1", "BRK", 1), m("0", "CLI/D2", "BRK", 2), m("0", "CLI/D1", "BRK", 3), m("0", "CLI/D2", "BRK", 4), m("0", "BRK", "CLI/D1", 1), m("0", "BRK", "CLI/D2", 2)));
  expect(r.pairs[0]).toMatchObject({ rule: "comp", basis: "sequence", breaks: { comp: 0, sub: 2 },
    text: "No Logon for this pair. Read as one session its sequence numbers break 0 times; read by SubID and LocationID, 2 times. So it is one session." });
  expect(brief(r)).toEqual([[1, "FIX.4.4", end("CLI"), end("BRK"), 4, 2]]);
  const tie = analyse(log(m("0", "CLI/D1", "BRK", 1), m("0", "CLI/D2", "BRK", 2)));
  expect(tie.pairs[0]).toMatchObject({ rule: "comp", basis: "sequence", breaks: { comp: 0, sub: 0 } });
});

test("a break is counted per direction, and PossDup messages and numbers that are not digits are passed over", () => {
  const r = analyse(log(
    m("0", "CLI/D1", "BRK", 1), m("0", "BRK", "CLI/D1", 1), m("0", "CLI/D2", "BRK", 2), m("0", "BRK", "CLI/D2", 2),
    m("0", "CLI/D1", "BRK", 1, [[43, "Y"], [122, "20261129-09:00:00"]]), m("0", "CLI/D2", "BRK", "x"), m("0", "CLI/D1", "BRK", 3),
  ));
  // by CompID: CLI sends 1 2 3 and BRK sends 1 2: no break. By SubID: D1 sends 1 3 (one break), D2 sends 2,
  // BRK sends 1 to D1 and 2 to D2 in separate sessions: no break.
  expect(r.pairs[0]).toMatchObject({ rule: "comp", basis: "sequence", breaks: { comp: 0, sub: 1 } });
});

test("the technician's choice wins over Logons and over the numbering", () => {
  const text = log(m("A", "CLI/D1", "BRK", 1, LOGON), m("A", "CLI/D2", "BRK", 1, LOGON), m("0", "OTH", "BRK", 1));
  const k = key("FIX.4.4", "BRK", "CLI");
  const r = analyse(text, { [k]: "comp" });
  expect(r.pairs[0]).toMatchObject({ key: k, rule: "comp", basis: "chosen", breaks: null, text: "You chose to read this pair as one session." });
  expect(r.pairs[1]).toMatchObject({ rule: "comp", basis: "single" });
  expect(brief(r)).toEqual([[1, "FIX.4.4", end("CLI"), end("BRK"), 2, 0], [2, "FIX.4.4", end("OTH"), end("BRK"), 1, 0]]);
  const flat = log(m("0", "CLI/D1", "BRK", 1), m("0", "CLI/D2", "BRK", 2));
  const s = analyse(flat, { [key("FIX.4.4", "BRK", "CLI")]: "sub" });
  expect(s.pairs[0]).toMatchObject({ rule: "sub", basis: "chosen", breaks: null, text: "You chose to separate this pair by SubID and LocationID." });
  expect(s.sessions.length).toBe(2);
  expect(analyse(flat, { [key("FIX.4.2", "BRK", "CLI")]: "sub" }).sessions.length).toBe(1);
});

test("reanalyse gives the analysis for other chosen rules without the text", () => {
  const text = log(m("A", "CLI/D1", "BRK", 1, LOGON), m("A", "CLI/D2", "BRK", 1, LOGON), m("0", "CLI/D1", "BRK", 2), "8=FIX.4.4|9=5|35=0|10=000|");
  const k = key("FIX.4.4", "BRK", "CLI");
  const first = analyse(text);
  expect(first.sessions.length).toBe(2);
  expect(places(first)).toBe("1ab 2ab 1ab");
  const again = reanalyse(first, { [k]: "comp" });
  expect(again).toEqual(analyse(text, { [k]: "comp" }));
  expect(again.sessions.length).toBe(1);
  expect(places(again)).toBe("1ab 1ab 1ab");
  expect(again.errors).toEqual(first.errors);
  expect(again.errors.length).toBe(1);
  expect(again.messages).toEqual(first.messages);
  expect(reanalyse(again, {})).toEqual(first);
  // the first result is not changed by it
  expect(first.sessions.length).toBe(2);
  expect(places(first)).toBe("1ab 2ab 1ab");
});

test("a missing CompID is the empty string, equal CompIDs are one direction, and every version has sessions", () => {
  const r = analyse(log(m("0", "-", "BRK", 1), m("0", "BRK", "-", 1), m("0", "SAME", "SAME", 1), m("0", "SAME", "SAME", 2), m("0", "CLI", "BRK", 1, [], "FIX.4.1")));
  expect(r.errors).toEqual([]);
  expect(brief(r)).toEqual([
    [1, "FIX.4.4", end(""), end("BRK"), 1, 1],
    [2, "FIX.4.4", end("SAME"), end("SAME"), 2, 0],
    [3, "FIX.4.1", end("CLI"), end("BRK"), 1, 0],
  ]);
  expect(r.pairs.map((p) => p.key)).toEqual([key("FIX.4.4", "", "BRK"), key("FIX.4.4", "SAME", "SAME"), key("FIX.4.1", "BRK", "CLI")]);
  expect(r.decoded[4].supported).toBe(false);
  expect(places(r)).toBe("1ab 1ba 2ab 2ab 3ab");
});

test("sessions(messages, chosen) returns the pairs, the sessions and the place of each message", () => {
  const text = log(m("0", "CLI", "BRK", 1), "8=FIX.4.4|9=5|35=0|10=000|", m("0", "BRK", "CLI", 1), m("0", "OTH", "BRK", 1));
  const found = splitMessages(text);
  const valid = [found[0], found[2], found[3]];
  const s = sessions(valid, {});
  expect(Object.keys(s).sort()).toEqual(["of", "pairs", "sessions"]);
  expect([...s.of.keys()]).toEqual([1, 3, 4]);
  expect(s.of.get(1)).toEqual({ session: 1, direction: "ab" });
  expect(s.of.get(3)).toEqual({ session: 1, direction: "ba" });
  expect(s.of.get(4)).toEqual({ session: 2, direction: "ab" });
  expect(sessions(valid).sessions).toEqual(s.sessions);
  const r = analyse(text);
  expect(r.sessions).toEqual(s.sessions);
  expect(r.pairs).toEqual(s.pairs);
});

test("analyse() keys: the result gains pairs and sessions, each decoded message gains session and direction", () => {
  const r = analyse(log(m("0", "CLI", "BRK", 1), "8=FIX.4.4|9=5|35=0|10=000|"));
  expect(Object.keys(r).sort()).toEqual(["decoded", "errors", "filters", "has", "limit", "messages", "ok", "orders", "pairs", "reader", "sessions", "timeline"]);
  expect(Object.keys(r.decoded[0])).toEqual(expect.arrayContaining(["beginString", "direction", "fields", "findings", "groups", "label", "number", "session", "supported"]));
  expect(r.errors.length).toBe(1);
  expect(r.sessions[0].count).toEqual({ ab: 1, ba: 0 });
  const big = analyse(Array.from({ length: 10001 }, (_, i) => fixmsg("FIX.4.4", [[35, "0"], [49, "A"], [56, "B"], [34, String(i + 1)]])).join("\n"));
  expect(big.ok).toBe(false);
  expect([big.pairs, big.sessions, big.decoded, big.timeline]).toEqual([[], [], [], []]);
  const none = analyse("nothing here");
  expect([none.ok, none.pairs, none.sessions]).toEqual([true, [], []]);
});
