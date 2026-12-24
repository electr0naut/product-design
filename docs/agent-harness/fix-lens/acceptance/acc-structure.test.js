// FXL-27: the dictionary carries the message structure (PRD v2.0 TR-001; design v2.0 section 17).
// Every expected value was computed in Python from the two pinned Orchestra files, independently of the product.
import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { lookup, enumName, baseType, messageDef, groupDef } from "../src/dictionary.js";
import fix42 from "../src/dictionary/fix42.js";
import fix44 from "../src/dictionary/fix44.js";

const DATA = { "FIX.4.2": fix42, "FIX.4.4": fix44 };
const EXPECTED = {"FIX.4.2": {"structure": "8c11797fa17da62b61e4a453cffe20ecebf38af904dccdbe081d14742af0189f", "bases": "128dd3c5564bdc9b7416b6262b808d03fca8e09c59a3cd378426ffdfba67018a", "messages": 46, "groups": 29, "D": {"name": "NewOrderSingle", "fields": [8, 9, 35, 49, 56, 115, 128, 90, 91, 34, 50, 142, 57, 143, 116, 144, 129, 145, 43, 97, 52, 122, 212, 213, 347, 369, 370, 11, 109, 76, 1, 78, 63, 64, 21, 18, 110, 111, 100, 386, 81, 55, 65, 48, 22, 167, 200, 205, 201, 202, 206, 231, 223, 207, 106, 348, 349, 107, 350, 351, 140, 54, 114, 60, 38, 152, 40, 44, 99, 15, 376, 377, 23, 117, 59, 168, 432, 126, 427, 12, 13, 47, 121, 120, 58, 354, 355, 193, 192, 77, 203, 204, 210, 211, 388, 389, 439, 440, 93, 89, 10], "required": [8, 9, 35, 49, 56, 34, 52, 11, 21, 55, 54, 60, 40, 10], "groups": {"78": "2039", "386": "2064"}}, "8": {"name": "ExecutionReport", "fields": [8, 9, 35, 49, 56, 115, 128, 90, 91, 34, 50, 142, 57, 143, 116, 144, 129, 145, 43, 97, 52, 122, 212, 213, 347, 369, 370, 37, 198, 11, 41, 109, 76, 382, 66, 17, 20, 19, 150, 39, 103, 378, 1, 63, 64, 55, 65, 48, 22, 167, 200, 205, 201, 202, 206, 231, 223, 207, 106, 348, 349, 107, 350, 351, 54, 38, 152, 40, 44, 99, 211, 388, 389, 15, 376, 377, 59, 168, 432, 126, 18, 47, 32, 31, 194, 195, 30, 336, 29, 151, 14, 6, 424, 425, 426, 427, 75, 60, 113, 12, 13, 381, 119, 120, 155, 156, 21, 110, 111, 77, 210, 58, 354, 355, 193, 192, 439, 440, 442, 93, 89, 10], "required": [8, 9, 35, 49, 56, 34, 52, 37, 17, 20, 150, 39, 55, 54, 151, 14, 6, 10], "groups": {"382": "2012"}}, "0": {"name": "Heartbeat", "fields": [8, 9, 35, 49, 56, 115, 128, 90, 91, 34, 50, 142, 57, 143, 116, 144, 129, 145, 43, 97, 52, 122, 212, 213, 347, 369, 370, 112, 93, 89, 10], "required": [8, 9, 35, 49, 56, 34, 52, 10], "groups": {}}, "A": {"name": "Logon", "fields": [8, 9, 35, 49, 56, 115, 128, 90, 91, 34, 50, 142, 57, 143, 116, 144, 129, 145, 43, 97, 52, 122, 212, 213, 347, 369, 370, 98, 108, 95, 96, 141, 383, 384, 93, 89, 10], "required": [8, 9, 35, 49, 56, 34, 52, 98, 108, 10], "groups": {"384": "2098"}}}, "FIX.4.4": {"structure": "01f5386ba1871d7113553e6286c6386ee8ba2318f36da35303ef9dcdba133a81", "bases": "590b6eb58aac878404a2d2b2355f1e078f7cc03f9680919ad3d705b7613819d4", "messages": 93, "groups": 91, "D": {"name": "NewOrderSingle", "fields": [8, 9, 35, 49, 56, 115, 128, 90, 91, 34, 50, 142, 57, 143, 116, 144, 129, 145, 43, 97, 52, 122, 212, 213, 347, 369, 627, 11, 526, 583, 453, 229, 75, 1, 660, 581, 589, 590, 591, 70, 78, 63, 64, 544, 635, 21, 18, 110, 111, 100, 386, 81, 55, 65, 48, 22, 454, 460, 461, 167, 762, 200, 541, 201, 224, 225, 239, 226, 227, 228, 255, 543, 470, 471, 472, 240, 202, 947, 206, 231, 223, 207, 106, 348, 349, 107, 350, 351, 691, 667, 875, 876, 864, 873, 874, 913, 914, 915, 918, 788, 916, 917, 919, 898, 711, 140, 54, 114, 60, 232, 854, 38, 152, 516, 468, 469, 40, 423, 44, 99, 218, 220, 221, 222, 662, 663, 699, 761, 235, 236, 701, 696, 697, 698, 15, 376, 377, 23, 117, 59, 168, 432, 126, 427, 12, 13, 479, 497, 528, 529, 582, 121, 120, 775, 58, 354, 355, 193, 192, 640, 77, 203, 210, 211, 835, 836, 837, 838, 840, 388, 389, 841, 842, 843, 844, 846, 847, 848, 849, 480, 481, 513, 494, 93, 89, 10], "required": [8, 9, 35, 49, 56, 34, 52, 11, 54, 60, 40, 10], "groups": {"627": "2085", "453": "1012", "78": "2039", "386": "2064", "454": "2071", "864": "2070", "711": "2066", "232": "1019"}}, "8": {"name": "ExecutionReport", "fields": [8, 9, 35, 49, 56, 115, 128, 90, 91, 34, 50, 142, 57, 143, 116, 144, 129, 145, 43, 97, 52, 122, 212, 213, 347, 369, 627, 37, 198, 526, 527, 11, 41, 583, 693, 790, 584, 911, 912, 453, 229, 382, 66, 548, 551, 549, 17, 19, 150, 39, 636, 103, 378, 1, 660, 581, 589, 590, 591, 63, 64, 544, 635, 55, 65, 48, 22, 454, 460, 461, 167, 762, 200, 541, 201, 224, 225, 239, 226, 227, 228, 255, 543, 470, 471, 472, 240, 202, 947, 206, 231, 223, 207, 106, 348, 349, 107, 350, 351, 691, 667, 875, 876, 864, 873, 874, 913, 914, 915, 918, 788, 916, 917, 919, 898, 711, 54, 232, 854, 38, 152, 516, 468, 469, 40, 423, 44, 99, 211, 835, 836, 837, 838, 840, 388, 389, 841, 842, 843, 844, 846, 839, 845, 847, 848, 849, 850, 15, 376, 377, 59, 168, 432, 126, 18, 528, 529, 582, 32, 652, 31, 651, 669, 194, 195, 30, 336, 625, 943, 29, 151, 14, 6, 424, 425, 426, 427, 75, 60, 113, 12, 13, 479, 497, 218, 220, 221, 222, 662, 663, 699, 761, 235, 236, 701, 696, 697, 698, 381, 157, 230, 158, 159, 738, 920, 921, 922, 258, 259, 260, 238, 237, 118, 119, 120, 155, 156, 21, 110, 111, 77, 210, 775, 58, 354, 355, 193, 192, 641, 442, 480, 481, 513, 494, 483, 515, 484, 485, 638, 639, 851, 518, 555, 797, 136, 93, 89, 10], "required": [8, 9, 35, 49, 56, 34, 52, 37, 17, 150, 39, 54, 151, 14, 6, 10], "groups": {"627": "2085", "453": "1012", "382": "2012", "454": "2071", "864": "2070", "711": "2066", "232": "1019", "518": "2011", "555": "2018", "136": "2035"}}, "0": {"name": "Heartbeat", "fields": [8, 9, 35, 49, 56, 115, 128, 90, 91, 34, 50, 142, 57, 143, 116, 144, 129, 145, 43, 97, 52, 122, 212, 213, 347, 369, 627, 112, 93, 89, 10], "required": [8, 9, 35, 49, 56, 34, 52, 10], "groups": {"627": "2085"}}, "A": {"name": "Logon", "fields": [8, 9, 35, 49, 56, 115, 128, 90, 91, 34, 50, 142, 57, 143, 116, 144, 129, 145, 43, 97, 52, 122, 212, 213, 347, 369, 627, 98, 108, 95, 96, 141, 789, 383, 384, 464, 553, 554, 93, 89, 10], "required": [8, 9, 35, 49, 56, 34, 52, 98, 108, 10], "groups": {"627": "2085", "384": "2098"}}}};
// Canonical JSON: keys sorted as strings, no whitespace (what Python's json.dumps(sort_keys=True) writes).
const canon = (v) => Array.isArray(v) ? `[${v.map(canon).join(",")}]`
  : v !== null && typeof v === "object" ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(",")}}`
  : JSON.stringify(v);
const sha = (v) => createHash("sha256").update(canon(v)).digest("hex");
const VERSIONS = ["FIX.4.2", "FIX.4.4"];

test("the whole structure of both versions is what the Orchestra files hold", () => {
  for (const v of VERSIONS) {
    const d = DATA[v];
    expect(Object.keys(d)).toEqual(["fields", "header", "trailer", "messages", "groups", "commit"]);
    expect([Object.keys(d.messages).length, Object.keys(d.groups).length]).toEqual([EXPECTED[v].messages, EXPECTED[v].groups]);
    expect(sha({ header: d.header, trailer: d.trailer, messages: d.messages, groups: d.groups })).toBe(EXPECTED[v].structure);
  }
});

test("a field with a code set carries the base type of the code set, and no other field has one", () => {
  for (const v of VERSIONS) {
    const bases = {};
    for (const [tag, f] of Object.entries(DATA[v].fields)) {
      expect("base" in f).toBe("enumValues" in f);
      if ("base" in f) bases[tag] = f.base;
    }
    expect(sha(bases)).toBe(EXPECTED[v].bases);
  }
});

test("the files are one JSON object without indentation, and the page does not grow", () => {
  const sizes = [];
  for (const [f, d] of [["src/dictionary/fix42.js", fix42], ["src/dictionary/fix44.js", fix44]]) {
    const t = readFileSync(f, "utf8");
    expect(t).toBe(`export default ${JSON.stringify(d)};\n`);
    sizes.push(Buffer.byteLength(t));
  }
  expect(sizes[0]).toBeLessThan(54701);
  expect(sizes[1]).toBeLessThan(157597);
});

test("messageDef joins the header, the message and the trailer", () => {
  for (const v of VERSIONS) {
    for (const type of ["D", "8", "0", "A"]) expect(messageDef(v, type)).toEqual(EXPECTED[v][type]);
  }
});

test("Symbol is required in a FIX 4.2 NewOrderSingle and not in a FIX 4.4 one, as the files mark it", () => {
  expect(messageDef("FIX.4.2", "D").required).toContain(55);
  expect(messageDef("FIX.4.4", "D").fields).toContain(55);
  expect(messageDef("FIX.4.4", "D").required).not.toContain(55);
  expect(messageDef("FIX.4.4", "D").required).not.toContain(38);
});

test("groups: count, first, members, nesting", () => {
  expect(groupDef("FIX.4.4", messageDef("FIX.4.4", "D").groups[453])).toEqual({ count: 453, first: 448, fields: [448, 447, 452, 802], required: [], groups: { 802: "2077" } });
  expect(groupDef("FIX.4.4", "2077")).toEqual({ count: 802, first: 523, fields: [523, 803], required: [], groups: {} });
  expect(groupDef("FIX.4.4", messageDef("FIX.4.4", "0").groups[627])).toEqual({ count: 627, first: 628, fields: [628, 629, 630], required: [], groups: {} });
  expect(groupDef("FIX.4.2", messageDef("FIX.4.2", "D").groups[78])).toEqual({ count: 78, first: 79, fields: [79, 80], required: [], groups: {} });
});

test("one count tag opens different groups in different messages", () => {
  const ids = new Set(Object.values(fix44.messages).map((m) => m.groups[78]).filter(Boolean));
  expect(ids.size).toBe(5);
  expect(groupDef("FIX.4.2", messageDef("FIX.4.2", "J").groups[78]).required).toEqual([80]);
});

test("no tag belongs to two places of one message", () => {
  for (const v of VERSIONS) {
    for (const type of Object.keys(DATA[v].messages)) {
      const def = messageDef(v, type);
      const seen = new Map(def.fields.map((t) => [t, "top"]));
      expect(seen.size).toBe(def.fields.length);
      const walk = (groups, done) => {
        for (const id of Object.values(groups)) {
          if (done.has(id)) continue;
          done.add(id);
          const g = groupDef(v, id);
          expect(g.fields[0]).toBe(g.first);
          for (const t of g.fields) {
            expect(seen.has(t) ? `${type}: ${t} in ${seen.get(t)} and ${id}` : null).toBeNull();
            seen.set(t, id);
          }
          for (const t of g.required) expect(g.fields).toContain(t);
          walk(g.groups, done);
        }
      };
      walk(def.groups, new Set());
    }
  }
});

test("baseType", () => {
  const rows = [[18, "MultipleValueString", "MultipleValueString"], [34, "SeqNum", "int"], [38, "Qty", "Qty"], [44, "Price", "Price"],
    [52, "UTCTimestamp", "UTCTimestamp"], [54, "char", "char"], [43, "Boolean", "Boolean"], [35, "String", "String"],
    [453, "NumInGroup", null], [552, "NumInGroup", null], [272, "UTCDateOnly", "UTCDate"], [78, "NumInGroup", "int"], [1128, null, null]];
  for (const [tag, in44, in42] of rows) expect([tag, baseType("FIX.4.4", tag), baseType("FIX.4.2", tag)]).toEqual([tag, in44, in42]);
  expect(lookup("FIX.4.4", 18).type).toBe("ExecInstCodeSet");
});

test("what is not there is null, names of Object.prototype included", () => {
  expect(messageDef("FIX.5.0", "D")).toBeNull();
  expect(messageDef("FIX.4.4", "ZZ")).toBeNull();
  expect(messageDef("FIX.4.2", "AE")).toBeNull();
  expect(messageDef("FIX.4.4", "AE").name).toBe("TradeCaptureReport");
  expect(groupDef("FIX.4.4", "999999")).toBeNull();
  expect(groupDef("FIX.5.0", "1012")).toBeNull();
  expect(baseType("FIX.5.0", 35)).toBeNull();
  for (const name of ["constructor", "toString", "__proto__", "hasOwnProperty"]) {
    expect(messageDef("FIX.4.4", name)).toBeNull();
    expect(messageDef(name, "D")).toBeNull();
    expect(groupDef("FIX.4.4", name)).toBeNull();
    expect(baseType("FIX.4.4", name)).toBeNull();
  }
});

test("lookup and enumName are as before", () => {
  expect(lookup("FIX.4.4", 35).name).toBe("MsgType");
  expect(enumName("FIX.4.4", 35, "8")).toBe("ExecutionReport");
  expect(enumName("FIX.4.2", 150, "F")).toBeNull();
  expect(lookup("FIX.4.2", 99999)).toBeNull();
});
