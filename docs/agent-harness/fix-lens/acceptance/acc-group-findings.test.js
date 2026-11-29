// FXL-36: the findings of a message use its repeating groups (PRD v2.0 AC-069, AC-071, AC-072; design v2.0
// section 19, "What this changes in section 18"). Every finding below was worked by hand from sections 18
// and 19 and the pinned dictionary. Positions are counted in the message as built here: 8 is field 0, 9 is
// field 1, then 35, 49, 56, 34, 52, so the body starts at field 7.
import { test, expect } from "vitest";
import { analyse } from "../src/analyse.js";
import { decode } from "../src/decode.js";
import { splitMessages } from "../src/framing.js";
import { readGroups } from "../src/groups.js";
import { validate } from "../src/validate.js";

const S = "\x01";
const enc = new TextEncoder();
function fixmsg(begin, fields) {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${enc.encode(body).length}${S}`;
  let sum = 0;
  for (const b of enc.encode(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
const T = "20261129-10:00:00";
const TAIL = `55=ACME 54=1 60=${T} 38=100 40=1`;
const text = (type, body, begin = "FIX.4.4") =>
  fixmsg(begin, [[35, type], [49, "A"], [56, "B"], [34, "1"], [52, T], ...body.trim().split(/\s+/).filter(Boolean).map((p) => p.split("="))]);
function findings(type, body, begin) {
  const found = splitMessages(text(type, body, begin));
  expect(found.length).toBe(1);
  return validate(found[0]);
}
const f = (rule, tag, index, text) => ({ rule, tag, index, text });
const PARTY_FIRST = "A NoPartyIDs entry must start with PartyID (448)";
const outside = (label) => `${label} belongs to the NoPartyIDs group and appears outside it`;

test("well-formed groups give no finding", () => {
  expect(findings("D", `11=C1 453=2 448=P1 447=D 452=1 802=1 523=S1 448=P2 447=D 452=3 ${TAIL}`)).toEqual([]);
  expect(findings("E", "66=L1 394=1 68=2 73=2 11=A 67=1 54=1 11=B 67=2 54=2")).toEqual([]);
  expect(findings("0", `627=2 628=H1 629=${T} 628=H2 629=${T}`)).toEqual([]);
  expect(findings("D", `11=C1 21=1 78=2 79=AC1 80=60 79=AC2 80=40 ${TAIL}`, "FIX.4.2")).toEqual([]);
});

test("the group findings of readGroups are among the findings of the message", () => {
  expect(findings("D", `11=C1 453=3 448=P1 447=D 448=P2 ${TAIL}`)).toEqual([f("group_count", 453, 8, "NoPartyIDs (453) says 3, 2 entries found")]);
  expect(findings("D", `11=C1 453=1 448=P1 55=ACME 447=D 447=D 54=1 60=${T} 38=100 40=1`))
    .toEqual([f("group_outside", 447, 11, outside("PartyIDSource (447)")), f("group_outside", 447, 12, outside("PartyIDSource (447)"))]);
});

test("a tag repeats without a finding in the entries of a group; duplicate_tag is for depth 0 only", () => {
  expect(findings("D", `11=C1 453=2 448=P1 447=D 448=P2 447=D ${TAIL} 11=C2`)).toEqual([f("duplicate_tag", 11, 18, "ClOrdID (11) appears more than once")]);
  expect(findings("D", `11=C1 453=1 448=P1 11=C2 447=D ${TAIL}`))
    .toEqual([f("duplicate_tag", 11, 10, "ClOrdID (11) appears more than once"), f("group_outside", 447, 11, outside("PartyIDSource (447)"))]);
});

test("a member that repeats inside one entry is group_first, never duplicate_tag", () => {
  expect(findings("D", `11=C1 453=2 448=P1 447=D 447=D 452=3 ${TAIL}`)).toEqual([f("group_first", 447, 11, PARTY_FIRST)]);
});

test("a count field that appears again is a duplicate, and its group is counted again", () => {
  expect(findings("D", `11=C1 453=1 448=P1 55=ACME 453=1 448=P2 448=P3 54=1 60=${T} 38=100 40=1`)).toEqual([
    f("duplicate_tag", 453, 11, "NoPartyIDs (453) appears more than once"),
    f("group_count", 453, 11, "NoPartyIDs (453) says 1, 2 entries found"),
  ]);
});

test("what a group requires is checked in every entry, after what the message requires", () => {
  expect(findings("E", `66=L1 68=2 73=2 11=A 67=1 54=1 11=B 55=X 60=${T}`)).toEqual([
    f("required_missing", 394, null, "BidType (394) is required in NewOrderList and is missing"),
    f("required_missing", 67, 13, "ListSeqNo (67) is required in each NoOrders entry and is missing from entry 2"),
    f("required_missing", 54, 13, "Side (54) is required in each NoOrders entry and is missing from entry 2"),
  ]);
  expect(findings("J", "70=AL1 71=0 78=2 79=AC1 80=60 79=AC2 53=100 54=1 55=ACME 6=10 75=20261129", "FIX.4.2"))
    .toEqual([f("required_missing", 80, 12, "AllocShares (80) is required in each NoAllocs entry and is missing from entry 2")]);
});

test("on one field: group_first, then group_count, then what is missing from the entry, then the value", () => {
  expect(findings("D", `11=C1 453=1 802=2 523=S1 448=P1 ${TAIL}`)).toEqual([
    f("group_count", 453, 8, "NoPartyIDs (453) says 1, 2 entries found"),
    f("group_first", 802, 9, PARTY_FIRST),
    f("group_count", 802, 9, "NoPartySubIDs (802) says 2, 1 entry found"),
  ]);
  expect(findings("D", `11=C1 453=1 447= 448=P1 ${TAIL}`)).toEqual([
    f("group_count", 453, 8, "NoPartyIDs (453) says 1, 2 entries found"),
    f("group_first", 447, 9, PARTY_FIRST),
    f("empty_value", 447, 9, "PartyIDSource (447) has no value"),
  ]);
  expect(findings("E", "66=L1 394=1 68=1 73=1 67=x 54=1")).toEqual([
    f("group_first", 67, 11, "A NoOrders entry must start with ClOrdID (11)"),
    f("required_missing", 11, 11, "ClOrdID (11) is required in each NoOrders entry and is missing from entry 1"),
    f("bad_format", 67, 11, "ListSeqNo (67) does not have the form of int"),
  ]);
});

test("on one field: not_in_message or group_outside, then the value", () => {
  expect(findings("D", `11=C1 453=1 448=P1 4999= 112=x 447=D ${TAIL}`)).toEqual([
    f("not_in_message", 4999, 10, "Unknown tag 4999 is not defined for NewOrderSingle in FIX.4.4"),
    f("empty_value", 4999, 10, "Unknown tag 4999 has no value"),
    f("not_in_message", 112, 11, "TestReqID (112) is not defined for NewOrderSingle in FIX.4.4"),
  ]);
  expect(findings("D", `11=C1 452=one 453=1 448=P1 ${TAIL}`)).toEqual([
    f("group_outside", 452, 8, outside("PartyRole (452)")),
    f("not_in_code_set", 452, 8, "PartyRole (452) has a value that is not in its code set"),
  ]);
});

test("values are checked inside entries, and a count that is not digits is only a bad value", () => {
  expect(findings("D", `11=C1 453=2 448=P1 447=? ${TAIL}`)).toEqual([
    f("group_count", 453, 8, "NoPartyIDs (453) says 2, 1 entry found"),
    f("not_in_code_set", 447, 10, "PartyIDSource (447) has a value that is not in its code set"),
  ]);
  expect(findings("D", `11=C1 453=x 448=P1 ${TAIL}`)).toEqual([f("bad_format", 453, 8, "NoPartyIDs (453) does not have the form of NumInGroup")]);
});

test("venue tags repeat anywhere without a finding", () => {
  expect(findings("D", `11=C1 5001=a 453=2 448=P1 5001=b 448=P2 5001=c 20001=d ${TAIL} 5001=e 20001=f`)).toEqual([]);
});

test("a group the message does not have is not opened: its tags are not of the message (AC-072)", () => {
  const not = (tag, index) => f("not_in_message", tag, index, `${tag === 453 ? "NoPartyIDs" : "PartyID"} (${tag}) is not defined for Heartbeat in FIX.4.4`);
  expect(findings("0", "453=2 448=P1 448=P2 5000=2 5001=a 5001=b")).toEqual([not(453, 7), not(448, 8), not(448, 9)]);
});

test("a MsgType the version does not define, and an unsupported version, get no group findings", () => {
  expect(findings("ZZ", "453=2 448=P1 448=P2 4999=x 11=a 11=b")).toEqual([f("not_in_code_set", 35, 2, "MsgType (35) has a value that is not in its code set")]);
  expect(findings("D", "453=2 448=P1 448=P2", "FIX.4.1")).toEqual([]);
});

test("analyse() adds groups to each decoded message: the rows of readGroups, one per field", () => {
  const log = [text("D", `11=C1 453=2 448=P1 447=D 448=P2 ${TAIL}`), text("0", ""), text("D", "453=1 448=P", "FIX.4.1"), "8=FIX.4.4|9=5|35=0|10=000|"].join("\n");
  const r = analyse(log);
  expect(Object.keys(r).sort()).toEqual(["decoded", "errors", "limit", "messages", "ok", "timeline"]);
  expect(r.errors.length).toBe(1);
  expect(r.decoded.length).toBe(3);
  const messages = splitMessages(log);
  for (const [i, d] of r.decoded.entries()) {
    expect(Object.keys(d).sort()).toEqual(["beginString", "fields", "findings", "groups", "label", "number", "supported"]);
    expect(d.groups.length).toBe(d.fields.length);
    expect(d.groups).toEqual(readGroups(messages[i]).rows);
    expect(d.findings).toEqual(validate(messages[i]));
  }
  const at = (d) => d.groups.map((g) => (g.depth === 0 ? "-" : `${g.depth}/${g.entry}${g.starts ? "*" : ""}`)).join(" ");
  expect(at(r.decoded[0])).toBe("- - - - - - - - - 1/1* 1/1 1/2* - - - - - -");
  expect(at(r.decoded[1])).toBe("- - - - - - - -");
  expect(at(r.decoded[2])).toBe("- - - - - - - - - -");
  expect(r.decoded[0].findings).toEqual([]);
});

test("decode() keeps its keys", () => {
  const log = text("0", "");
  expect(Object.keys(decode(splitMessages(log)[0], log)).sort()).toEqual(["beginString", "fields", "label", "number", "supported"]);
});
