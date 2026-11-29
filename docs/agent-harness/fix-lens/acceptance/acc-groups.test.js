// FXL-35: repeating groups are read as the dictionary defines them (PRD v2.0 AC-069, AC-071, AC-072;
// design v2.0 section 19). Every place and finding below was worked by hand from the design and the group
// definitions of the pinned dictionary. Positions are counted in the message as built here: 8 is field 0,
// 9 is field 1, then 35, 49, 56, 34, 52, so the body starts at field 7.
import { test, expect } from "vitest";
import { splitMessages } from "../src/framing.js";
import { readGroups } from "../src/groups.js";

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
function message(type, body, begin = "FIX.4.4") {
  const pairs = body.trim().split(/\s+/).filter(Boolean).map((p) => p.split("="));
  const found = splitMessages(fixmsg(begin, [[35, type], [49, "A"], [56, "B"], [34, "1"], [52, T], ...pairs]));
  expect(found.length).toBe(1);
  return found[0];
}
// One word per body field and the trailer: "448@1/2*" is tag 448 at depth 1 in entry 2, starting the entry;
// "55@0" is tag 55 outside every group.
function place(word) {
  const [, depth, entry, star] = /^\d+@(\d+)(?:\/(\d+))?(\*?)$/.exec(word);
  return { depth: Number(depth), entry: entry === undefined ? null : Number(entry), starts: star === "*" };
}
const OUTSIDE = { depth: 0, entry: null, starts: false };
function read(type, body, begin) {
  const m = message(type, body, begin);
  const result = readGroups(m);
  expect(Object.keys(result).sort()).toEqual(["findings", "rows"]);
  expect(result.rows.length).toBe(m.fields.length);
  expect(result.rows.slice(0, 7)).toEqual(Array(7).fill(OUTSIDE));
  return result;
}
function expectRead(type, body, places, findings, begin) {
  const result = read(type, body, begin);
  const words = places.trim().split(/\s+/);
  expect(words.map((w) => Number(w.split("@")[0]))).toEqual([...body.trim().split(/\s+/).map((p) => Number(p.split("=")[0])), 10]);
  expect(result.rows.slice(7)).toEqual(words.map(place));
  expect(result.findings).toEqual(findings);
}
const PARTY_FIRST = "A NoPartyIDs entry must start with PartyID (448)";
const count = (tag, index, text) => ({ rule: "group_count", tag, index, text });

test("two entries of a group, each starting at the group's first field", () => {
  expectRead("D", `11=C1 453=2 448=P1 447=D 452=1 448=P2 447=D 452=3 ${TAIL}`,
    "11@0 453@0 448@1/1* 447@1/1 452@1/1 448@1/2* 447@1/2 452@1/2 55@0 54@0 60@0 38@0 40@0 10@0", []);
});

test("a group inside an entry is read the same way, and its entries are numbered from 1 in each parent entry", () => {
  expectRead("D", `11=C1 453=2 448=P1 447=D 452=1 802=2 523=S1 803=1 523=S2 803=2 448=P2 447=D 452=3 802=1 523=S3 ${TAIL}`,
    "11@0 453@0 448@1/1* 447@1/1 452@1/1 802@1/1 523@2/1* 803@2/1 523@2/2* 803@2/2 448@1/2* 447@1/2 452@1/2 802@1/2 523@2/1* 55@0 54@0 60@0 38@0 40@0 10@0", []);
});

test("a group of the standard header is read too", () => {
  expectRead("0", `627=2 628=H1 629=${T} 628=H2 630=5`, "627@0 628@1/1* 629@1/1 628@1/2* 630@1/2 10@0", []);
});

test("FIX 4.2: the allocations of a NewOrderSingle", () => {
  expectRead("D", `11=C1 21=1 78=2 79=AC1 80=60 79=AC2 80=40 ${TAIL}`,
    "11@0 21@0 78@0 79@1/1* 80@1/1 79@1/2* 80@1/2 55@0 54@0 60@0 38@0 40@0 10@0", [], "FIX.4.2");
});

test("a group that ends the message closes at the trailer", () => {
  expectRead("D", `11=C1 ${TAIL} 453=1 448=P1 447=D`, "11@0 55@0 54@0 60@0 38@0 40@0 453@0 448@1/1* 447@1/1 10@0", []);
});

test("the count is not the number of entries found", () => {
  expectRead("D", `11=C1 453=3 448=P1 447=D 448=P2 ${TAIL}`,
    "11@0 453@0 448@1/1* 447@1/1 448@1/2* 55@0 54@0 60@0 38@0 40@0 10@0",
    [count(453, 8, "NoPartyIDs (453) says 3, 2 entries found")]);
  expectRead("D", `11=C1 ${TAIL} 453=2 448=P1`, "11@0 55@0 54@0 60@0 38@0 40@0 453@0 448@1/1* 10@0",
    [count(453, 13, "NoPartyIDs (453) says 2, 1 entry found")]);
  expectRead("D", `11=C1 453=1 ${TAIL}`, "11@0 453@0 55@0 54@0 60@0 38@0 40@0 10@0",
    [count(453, 8, "NoPartyIDs (453) says 1, 0 entries found")]);
});

test("a count that agrees, a count of zero with no entry, and a count that is not digits give no count finding", () => {
  expectRead("D", `11=C1 453=0 ${TAIL}`, "11@0 453@0 55@0 54@0 60@0 38@0 40@0 10@0", []);
  expectRead("D", `11=C1 453=02 448=P1 448=P2 ${TAIL}`, "11@0 453@0 448@1/1* 448@1/2* 55@0 54@0 60@0 38@0 40@0 10@0", []);
  expectRead("D", `11=C1 453=x 448=P1 ${TAIL}`, "11@0 453@0 448@1/1* 55@0 54@0 60@0 38@0 40@0 10@0", []);
  expectRead("D", `11=C1 453=-1 448=P1 ${TAIL}`, "11@0 453@0 448@1/1* 55@0 54@0 60@0 38@0 40@0 10@0", []);
});

test("the count of a nested group is checked in each parent entry", () => {
  expectRead("D", `11=C1 453=2 448=P1 802=2 523=S1 448=P2 802=1 523=S2 523=S3 ${TAIL}`,
    "11@0 453@0 448@1/1* 802@1/1 523@2/1* 448@1/2* 802@1/2 523@2/1* 523@2/2* 55@0 54@0 60@0 38@0 40@0 10@0",
    [count(802, 10, "NoPartySubIDs (802) says 2, 1 entry found"), count(802, 13, "NoPartySubIDs (802) says 1, 2 entries found")]);
});

test("an entry that does not start with the group's first field", () => {
  expectRead("D", `11=C1 453=2 447=D 448=P1 452=1 448=P2 ${TAIL}`,
    "11@0 453@0 447@1/1* 448@1/2* 452@1/2 448@1/3* 55@0 54@0 60@0 38@0 40@0 10@0",
    [count(453, 8, "NoPartyIDs (453) says 2, 3 entries found"), { rule: "group_first", tag: 447, index: 9, text: PARTY_FIRST }]);
});

test("a member that repeats inside one entry starts a new entry, with a finding", () => {
  expectRead("D", `11=C1 453=2 448=P1 447=D 447=D 452=3 ${TAIL}`,
    "11@0 453@0 448@1/1* 447@1/1 447@1/2* 452@1/2 55@0 54@0 60@0 38@0 40@0 10@0",
    [{ rule: "group_first", tag: 447, index: 11, text: PARTY_FIRST }]);
});

test("a nested group whose entry does not start with its first field", () => {
  expectRead("D", `11=C1 453=1 448=P1 802=1 803=4 523=S ${TAIL}`,
    "11@0 453@0 448@1/1* 802@1/1 803@2/1* 523@2/2* 55@0 54@0 60@0 38@0 40@0 10@0",
    [count(802, 10, "NoPartySubIDs (802) says 1, 2 entries found"),
      { rule: "group_first", tag: 803, index: 11, text: "A NoPartySubIDs entry must start with PartySubID (523)" }]);
});

test("a count field that starts an entry out of place gets both findings, group_first before group_count", () => {
  expectRead("D", `11=C1 453=1 802=2 523=S1 448=P1 ${TAIL}`,
    "11@0 453@0 802@1/1* 523@2/1* 448@1/2* 55@0 54@0 60@0 38@0 40@0 10@0",
    [count(453, 8, "NoPartyIDs (453) says 1, 2 entries found"),
      { rule: "group_first", tag: 802, index: 9, text: PARTY_FIRST },
      count(802, 9, "NoPartySubIDs (802) says 2, 1 entry found")]);
});

test("a group field before its count field, and one after the group has closed, are outside it", () => {
  const outside = (tag, index, label) => ({ rule: "group_outside", tag, index, text: `${label} belongs to the NoPartyIDs group and appears outside it` });
  expectRead("D", `11=C1 448=P0 453=1 448=P1 ${TAIL}`, "11@0 448@0 453@0 448@1/1* 55@0 54@0 60@0 38@0 40@0 10@0",
    [outside(448, 8, "PartyID (448)")]);
  expectRead("D", `11=C1 453=1 448=P1 55=ACME 447=D 447=D 54=1 60=${T} 38=100 40=1`,
    "11@0 453@0 448@1/1* 55@0 447@0 447@0 54@0 60@0 38@0 40@0 10@0",
    [outside(447, 11, "PartyIDSource (447)"), outside(447, 12, "PartyIDSource (447)")]);
});

test("a field of a nested group with no count field stays in the entry it stands in, with a finding", () => {
  expectRead("D", `11=C1 453=1 448=P1 523=S1 447=D ${TAIL}`,
    "11@0 453@0 448@1/1* 523@1/1 447@1/1 55@0 54@0 60@0 38@0 40@0 10@0",
    [{ rule: "group_outside", tag: 523, index: 10, text: "PartySubID (523) belongs to the NoPartySubIDs group and appears outside it" }]);
});

test("a venue's own tag inside an entry does not end the group; a tag that is not the message's is a finding there", () => {
  expectRead("D", `11=C1 453=2 448=P1 5001=x 447=D 448=P2 20001=y 4999=z 1=ACC 452=1 ${TAIL}`,
    "11@0 453@0 448@1/1* 5001@1/1 447@1/1 448@1/2* 20001@1/2 4999@1/2 1@0 452@0 55@0 54@0 60@0 38@0 40@0 10@0",
    [{ rule: "not_in_message", tag: 4999, index: 14, text: "Unknown tag 4999 is not defined for NewOrderSingle in FIX.4.4" },
      { rule: "group_outside", tag: 452, index: 16, text: "PartyRole (452) belongs to the NoPartyIDs group and appears outside it" }]);
});

test("a tag that joins a nested entry is at that entry's depth", () => {
  expectRead("D", `11=C1 453=1 448=P1 802=1 523=S1 9001=v 803=1 ${TAIL}`,
    "11@0 453@0 448@1/1* 802@1/1 523@2/1* 9001@2/1 803@2/1 55@0 54@0 60@0 38@0 40@0 10@0", []);
});

test("right after a count field there is no entry to join: the tag stays a level down", () => {
  expectRead("D", `11=C1 453=1 5001=x 448=P1 802=1 5002=y 523=S1 ${TAIL}`,
    "11@0 453@0 5001@0 448@1/1* 802@1/1 5002@1/1 523@2/1* 55@0 54@0 60@0 38@0 40@0 10@0", []);
});

test("a count field that appears again opens its group again", () => {
  expectRead("D", `11=C1 453=1 448=P1 55=ACME 453=1 448=P2 448=P3 54=1 60=${T} 38=100 40=1`,
    "11@0 453@0 448@1/1* 55@0 453@0 448@1/1* 448@1/2* 54@0 60@0 38@0 40@0 10@0",
    [count(453, 11, "NoPartyIDs (453) says 1, 2 entries found")]);
});

test("a field that the group requires in each entry and that an entry does not have", () => {
  const missing = (tag, label, index, n) => ({ rule: "required_missing", tag, index, text: `${label} is required in each NoOrders entry and is missing from entry ${n}` });
  expectRead("E", `66=L1 394=1 68=2 73=2 11=A 67=1 54=1 11=B 55=X 60=${T}`,
    "66@0 394@0 68@0 73@0 11@1/1* 67@1/1 54@1/1 11@1/2* 55@1/2 60@1/2 10@0",
    [missing(67, "ListSeqNo (67)", 14, 2), missing(54, "Side (54)", 14, 2)]);
  expectRead("E", `66=L1 394=1 68=2 73=2 11=A 54= 11=B 67=2 54=2`,
    "66@0 394@0 68@0 73@0 11@1/1* 54@1/1 11@1/2* 67@1/2 54@1/2 10@0",
    [missing(67, "ListSeqNo (67)", 11, 1)]);
});

test("an entry that starts out of place and lacks the first field: group_first, then what is missing", () => {
  expectRead("E", `66=L1 394=1 68=1 73=1 67=1 54=1`, "66@0 394@0 68@0 73@0 67@1/1* 54@1/1 10@0",
    [{ rule: "group_first", tag: 67, index: 11, text: "A NoOrders entry must start with ClOrdID (11)" },
      { rule: "required_missing", tag: 11, index: 11, text: "ClOrdID (11) is required in each NoOrders entry and is missing from entry 1" }]);
});

test("a group the dictionary does not define for the message is not opened (AC-072)", () => {
  const not = (tag, index, label, where) => ({ rule: "not_in_message", tag, index, text: `${label} is not defined for ${where}` });
  expectRead("0", "453=2 448=P1 448=P2 5000=2 5001=a 5001=b", "453@0 448@0 448@0 5000@0 5001@0 5001@0 10@0",
    [not(453, 7, "NoPartyIDs (453)", "Heartbeat in FIX.4.4"), not(448, 8, "PartyID (448)", "Heartbeat in FIX.4.4"), not(448, 9, "PartyID (448)", "Heartbeat in FIX.4.4")]);
  expectRead("D", `11=C1 21=1 453=1 448=P1 ${TAIL}`, "11@0 21@0 453@0 448@0 55@0 54@0 60@0 38@0 40@0 10@0",
    [not(453, 9, "Unknown tag 453", "NewOrderSingle in FIX.4.2"), not(448, 10, "Unknown tag 448", "NewOrderSingle in FIX.4.2")], "FIX.4.2");
});

test("a MsgType the version does not define, and an unsupported version, are all outside groups with no finding", () => {
  expectRead("ZZ", "453=2 448=P1 448=P2 4999=x", "453@0 448@0 448@0 4999@0 10@0", []);
  expectRead("D", "453=2 448=P1 448=P2 4999=x", "453@0 448@0 448@0 4999@0 10@0", [], "FIX.4.1");
});

test("readGroups does not change the message it reads", () => {
  const m = message("D", `11=C1 453=2 447=D 448=P1 523=S ${TAIL}`);
  const before = JSON.stringify(m);
  readGroups(m);
  expect(JSON.stringify(m)).toBe(before);
});

test("10,000 messages with two groups each are read in under 1 second", () => {
  const m = message("D", `11=C1 453=2 448=P1 447=D 452=1 802=1 523=S1 448=P2 447=D 452=3 78=2 79=A1 80=60 79=A2 80=40 ${TAIL}`);
  const t = performance.now();
  let entries = 0;
  for (let i = 0; i < 10000; i++) entries += readGroups(m).rows.filter((r) => r.starts).length;
  expect(entries).toBe(50000);
  expect(performance.now() - t).toBeLessThan(1000);
});
