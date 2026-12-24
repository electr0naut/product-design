// FXL-63: core records (design section 55). A log read in pieces into core records and analysed from them
// gives what the same log gives when pasted: sessions, timeline, orders, summary, findings and filters,
// value for value. The logs are generated here; nothing is taken from the product but the two paths.
import { test, expect, vi } from "vitest";

// the generated logs are many; a busy machine must not fail them on time alone
vi.setConfig({ testTimeout: 60_000 });
import { serialize } from "node:v8";
import { analyse, analyseRecords, reanalyse } from "../src/interpret.js";
import { createPieceReader } from "../src/pieces.js";
import { coreRecord, valueOf, identityOf, textOf, KEPT_TAGS } from "../src/core.js";
import { tradeSummary, leftOutFills } from "../src/summary.js";
import { orderGroups } from "../src/orders.js";
import { filterOptions, applyFilters } from "../src/filters.js";

const S = "\x01";
const utf8 = (text) => new TextEncoder().encode(text);
const latin1 = (text) => Uint8Array.from(text, (c) => c.charCodeAt(0));
function fixmsg(fields, begin = "FIX.4.4", bytesOf = utf8) {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${bytesOf(body).length}${S}`;
  let sum = 0;
  for (const b of bytesOf(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}

// the file path: bytes, pieces, core records, analysis
function records(bytes, size = 4096) {
  const reader = createPieceReader();
  const candidates = [];
  for (let at = 0; at < bytes.length; at += size) candidates.push(...reader.push(bytes.slice(at, at + size)).candidates);
  candidates.push(...reader.end().candidates);
  return {
    candidates,
    records: candidates.filter((c) => c.error === null).map(coreRecord),
    errors: candidates.filter((c) => c.error !== null).map((c) => c.error),
  };
}
const viaFile = (bytes, rules, size) => { const r = records(bytes, size); return analyseRecords(r.records, r.errors, rules); };

const RECORD_KEYS = ["number", "label", "beginString", "supported", "findings", "session", "direction", "repeats",
  "head", "order", "filterValues", "notes", "also", "answer", "answers"];
const picked = (record) => Object.fromEntries(RECORD_KEYS.filter((k) => Object.hasOwn(record, k)).map((k) => [k, record[k]]));
function same(file, paste, where, { places = true } = {}) {
  expect(file.ok, where).toBe(true);
  expect(file.sessions, `${where} sessions`).toEqual(paste.sessions);
  expect(file.pairs, `${where} pairs`).toEqual(paste.pairs);
  expect(file.timeline, `${where} timeline`).toEqual(paste.timeline);
  expect(file.orders, `${where} orders`).toEqual(paste.orders);
  expect(file.decoded.map(picked), `${where} records`).toEqual(paste.decoded.map(picked));
  expect(file.errors.map((e) => (places ? e : [e.number, e.rule])), `${where} errors`)
    .toEqual(paste.errors.map((e) => (places ? e : [e.number, e.rule])));
  expect([file.reader, file.has, file.filters], `${where} reader`).toEqual([paste.reader, paste.has, paste.filters]);
  expect(tradeSummary(file.decoded), `${where} summary`).toEqual(tradeSummary(paste.decoded));
  expect(leftOutFills(file.decoded), `${where} left out`).toBe(leftOutFills(paste.decoded));
  expect(orderGroups(file.decoded), `${where} groups`).toEqual(orderGroups(paste.decoded));
  const options = filterOptions(paste.decoded);
  expect(filterOptions(file.decoded), `${where} options`).toEqual(options);
  for (const [key, values] of Object.entries(options)) {
    for (const value of values.slice(0, 3)) {
      expect(applyFilters(file.decoded, { [key]: value }).map((r) => r.number), `${where} ${key}=${value}`)
        .toEqual(applyFilters(paste.decoded, { [key]: value }).map((r) => r.number));
    }
  }
}

function random(seed) {
  let s = seed >>> 0;
  return (n) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return Math.floor((s / 4294967296) * n);
  };
}
// A log of sessions and orders that go right and wrong in every way the analysis knows about. It is not
// a believable log; it is one that reaches the code.
function generated(seed, count = 70, word = (w) => w) {
  const rnd = random(seed);
  const pick = (list) => list[rnd(list.length)];
  const chance = (n) => rnd(n) === 0;
  const begin = pick(["FIX.4.4", "FIX.4.4", "FIX.4.2", "FIX.4.2", "FIX.4.4", "FIX.4.3"]);
  const seqs = new Map();
  let clock = 9 * 3600;
  const lines = [];
  const orders = [];
  let execs = 0;
  const time = () => {
    clock += chance(12) ? 45 + rnd(60) : rnd(3);
    const p = (n) => String(n).padStart(2, "0");
    return `20261202-${p(Math.floor(clock / 3600) % 24)}:${p(Math.floor(clock / 60) % 60)}:${p(clock % 60)}${chance(2) ? ".250" : ""}`;
  };
  const ends = [["CLI", "BRK"], ["CLI", "BRK"], ["BRK", "CLI"], ["DESK", "BRK"], ["BRK", "DROP"]];
  function head(type, from, to, extra = []) {
    const key = `${from}>${to}`;
    let seq = (seqs.get(key) ?? 0) + 1;
    if (chance(25)) seq += 2;
    if (chance(40)) seq = Math.max(1, seq - 3);
    seqs.set(key, seq);
    const subs = from === "DESK" || chance(15) ? [[50, pick(["D1", "D2"])]] : [];
    const dup = chance(30) ? [[43, "Y"], [122, time()]] : [];
    return [[35, type], [49, from], [56, to], ...subs, [34, chance(60) ? "x" : String(seq)], ...dup, ...(chance(50) ? [] : [[52, time()]]), ...extra];
  }
  const add = (type, from, to, extra, version = begin) => lines.push(fixmsg(head(type, from, to, extra), version));
  const qty = () => pick(["100", "100", "40", "60", "2.5", "abc", "0"]);
  const px = () => pick(["10", "10.5", "11", "0.3333", "x", "101.25"]);
  for (let n = 0; n < count; n++) {
    const [from, to] = pick(ends);
    const kind = rnd(30);
    const o = orders.length && !chance(6) ? pick(orders) : null;
    if (kind === 0) add("A", from, to, [[98, "0"], [108, pick(["30", "5", "0", "abc"])], ...(chance(3) ? [[141, "Y"]] : [])]);
    else if (kind === 1) add("0", from, to, chance(2) ? [[112, pick(["T1", "T2"])]] : []);
    else if (kind === 2) add("1", from, to, [[112, pick(["T1", "T2", "T3"])]]);
    else if (kind === 3) add("2", from, to, [[7, String(1 + rnd(5))], [16, pick(["0", "9"])]]);
    else if (kind === 4) add("4", from, to, [[36, String(5 + rnd(20))], ...(chance(2) ? [[123, "Y"]] : [])]);
    else if (kind === 5) add("3", from, to, [[45, String(1 + rnd(9))], [371, "55"], [372, "D"], [373, pick(["1", "5", "99"])], [58, word("Required tag missing")]]);
    else if (kind === 6) add("j", from, to, [[45, String(1 + rnd(9))], [372, "D"], [380, pick(["3", "4"])], [58, word("Not supported")]]);
    else if (kind === 7) add("5", from, to, chance(2) ? [[58, word("bye")]] : []);
    else if (kind === 8) lines.push(pick(["noise line", "", "8=FIX.4.4|9=5|35=0|10=000|", "8=FIX.4.4|9=12|35=0|49=A|56=B", "35=0|10=000|"]));
    else if (kind === 9 && lines.length) lines.push(pick(lines));
    else if (kind <= 14 || o === null) {
      const id = `C${orders.length + 1}`;
      const order = { id, from: pick(["CLI", "DESK"]), symbol: pick(["AAA", "BBB", word("ZZZ")]), side: pick(["1", "2", "5"]), cum: 0, version: begin };
      orders.push(order);
      add("D", order.from, "BRK", [[11, id], [1, pick(["ACC1", "ACC2", word("ACC3")])], [55, order.symbol], [54, order.side], [38, "100"],
        [40, pick(["1", "2"])], [44, px()], ...(chance(5) ? [[59, "4"]] : []), [60, time()],
        ...(chance(6) ? [[453, "2"], [448, "P1"], [447, "D"], [452, "1"], [448, "P2"], [447, "D"], [452, "3"]] : []),
        ...(chance(8) ? [[5001, "custom"], [9999, "more"]] : [])]);
    } else if (kind <= 22) {
      const q = qty();
      const p = px();
      if (/^[0-9.]+$/.test(q)) o.cum += Number(q);
      execs += 1;
      const execId = chance(10) ? `E${Math.max(1, execs - 1)}` : `E${execs}`;
      const type = pick(["F", "F", "F", "0", "4", "5", "8", "H", "G", "I", "F"]);
      const old = o.version === "FIX.4.2";
      const typed = old
        ? [[20, type === "H" ? "1" : type === "G" ? "2" : type === "I" ? "3" : "0"], [150, type === "F" ? pick(["1", "2"]) : pick(["0", "4", "5", "8"])]]
        : [[150, type]];
      const refs = type === "H" || type === "G" ? [[19, `E${1 + rnd(Math.max(1, execs))}`]] : [];
      const report = [[11, o.id], ...(chance(8) ? [] : [[37, chance(12) ? "NONE" : `O-${o.id}`]]), [17, execId], ...typed, ...refs,
        [39, pick(["0", "1", "2", "4", "8", "C", "Z"])], [55, o.symbol], [54, o.side],
        ...(type === "0" || type === "4" ? [] : [[32, q], [31, p]]),
        [14, chance(6) ? "7" : String(o.cum)], [151, String(Math.max(0, 100 - o.cum))], [6, p],
        ...(type === "8" ? [[103, pick(["1", "3", "99"])], [58, word("No such symbol")]] : []),
        ...(chance(9) ? [[790, "S1"]] : [])];
      add("8", "BRK", o.from, report, o.version);
      if (chance(5)) add("8", "BRK", "DROP", report, o.version);
    } else if (kind === 23) add("F", o.from, "BRK", [[11, `X${n}`], [41, o.id], [55, o.symbol], [54, o.side], [38, "100"]], o.version);
    else if (kind === 24) add("9", "BRK", o.from, [[11, `X${n}`], [41, o.id], [37, `O-${o.id}`], [39, "8"], [434, "1"], [58, word("Too late")]], o.version);
    else if (kind === 25) {
      const id = `R${n}`;
      add("G", o.from, "BRK", [[11, id], [41, o.id], [55, o.symbol], [54, o.side], [38, pick(["120", "100", "50"])], [40, "2"], [44, px()]], o.version);
      if (chance(2)) orders.push({ ...o, id });
    } else if (kind === 26) add("H", o.from, "BRK", [[11, o.id], [790, pick(["S1", "S2"])], [55, o.symbol], [54, o.side]], o.version);
    else if (kind === 27) add("D", o.from, "BRK", [[11, o.id], [55, o.symbol], [54, o.side], [38, "100"], [40, "2"], [44, "10"]], pick(["FIX.4.2", "FIX.4.4", "FIX.5.0"]));
    else add(pick(["0", "8", "D"]), from, to, [[11, ""], [37, "NONE"], [41, o.id]]);
  }
  return lines.join(pick(["\n", "\n", "\r\n"])) + (chance(2) ? "\n" : "");
}

test("the kept tags are those of the design", () => {
  expect([...KEPT_TAGS]).toEqual([1, 6, 7, 8, 11, 14, 16, 17, 19, 20, 31, 32, 34, 35, 36, 37, 38, 39, 40, 41, 43, 44, 45, 49,
    50, 52, 54, 55, 56, 57, 58, 59, 60, 103, 108, 112, 122, 123, 141, 142, 143, 150, 151, 371, 372, 373, 380, 790]);
});

test("generated logs give the same through the file path as when pasted", () => {
  for (let seed = 1; seed <= 220; seed++) {
    const text = generated(seed);
    same(viaFile(utf8(text)), analyse(text), `seed ${seed}`);
  }
});

test("the generated logs reach the analysis this file means to compare", () => {
  const names = new Set();
  const rules = new Set();
  const kinds = new Set();
  let also = 0, answers = 0, notes = 0, repeats = 0, unsupported = 0, errors = 0, pairs = 0, orders = 0;
  for (let seed = 1; seed <= 220; seed++) {
    const r = analyse(generated(seed));
    for (const e of r.timeline) names.add(e.name);
    for (const d of r.decoded) {
      for (const f of d.findings ?? []) rules.add(f.rule);
      if (d.order) kinds.add(d.order.kind);
      if (d.also?.length) also++;
      if (Object.hasOwn(d, "answer") || Object.hasOwn(d, "answers")) answers++;
      if (d.notes?.length) notes++;
      if (typeof d.repeats === "number") repeats++;
      if (d.supported === false) unsupported++;
    }
    errors += r.errors.length;
    pairs += r.pairs.filter((p) => p.basis !== "single").length;
    orders += r.orders.length;
  }
  for (const name of ["Acknowledgement", "BusinessReject", "CancelReject", "CancelRequest", "Cancelled", "Fill", "GapFill",
    "Heartbeat", "HeartbeatLate", "Logon", "Logout", "NewOrder", "OrderStatus", "OrderStatusRequest", "ReplaceRequest",
    "Replaced", "ResendRequest", "Resent", "Reset", "RestartWithoutLogout", "SequenceGap", "SequenceTooLow",
    "SessionReject", "TestRequest", "TradeCancel", "TradeCorrect"]) {
    expect(names.has(name), name).toBe(true);
  }
  for (const rule of ["avg_px", "bad_format", "cum_down", "cum_qty", "empty_value", "fok_partial", "leaves_qty", "not_in_code_set", "not_in_message", "required_missing", "status_qty"]) expect(rules.has(rule), rule).toBe(true);
  for (const kind of ["new", "fill", "tradeCancel", "tradeCorrect", "status", "acknowledgement", "cancelled", "replaced",
    "cancelRequest", "replaceRequest", "cancelReject", "statusRequest", "other"]) expect(kinds.has(kind), kind).toBe(true);
  for (const [what, n] of Object.entries({ also, answers, notes, repeats, unsupported, errors, pairs, orders })) {
    expect(n, what).toBeGreaterThan(10);
  }
});

test("the piece size does not matter", () => {
  for (let seed = 300; seed < 320; seed++) {
    const text = generated(seed);
    const paste = analyse(text);
    for (const size of [1, 97, 100_000]) same(viaFile(utf8(text), {}, size), paste, `seed ${seed} size ${size}`);
  }
});

test("a session rule: analysed with it from the records, and again with reanalyse", () => {
  let compared = 0;
  for (let seed = 400; seed < 520; seed++) {
    const text = generated(seed);
    const paste = analyse(text);
    const pair = paste.pairs.find((p) => p.basis !== "single");
    if (!pair) continue;
    const rules = { [pair.key]: pair.rule === "comp" ? "sub" : "comp" };
    const pasteAgain = reanalyse(paste, rules);
    const { records: recs, errors } = records(utf8(text));
    same(analyseRecords(recs, errors, rules), pasteAgain, `seed ${seed} rules`);
    const file = analyseRecords(recs, errors);
    same(reanalyse(file, rules), pasteAgain, `seed ${seed} reanalyse`);
    same(reanalyse(reanalyse(file, rules), {}), paste, `seed ${seed} back`);
    same(analyseRecords(recs, errors), paste, `seed ${seed} records unchanged`);
    compared++;
  }
  expect(compared).toBeGreaterThan(20);
});

test("text outside ASCII: a UTF-8 file and a single-byte file give what the pasted text gives", () => {
  const word = (w) => ({ "No such symbol": "Símbolo não existe", ACC3: "Société", ZZZ: "ÅÄÖ", bye: "tschüß" }[w] ?? w);
  for (let seed = 600; seed < 660; seed++) {
    const text = generated(seed, 60, word);
    const paste = analyse(text);
    same(viaFile(utf8(text)), paste, `seed ${seed} utf-8`, { places: false });
    // the same text with the counts made for one byte per character, as a single-byte file would have
    const single = text.split(/(\r\n|\n)/).map((line) => {
      if (!line.startsWith("8=FIX") || !/\|10=\d{3}\|$/.test(line) || !/\|9=\d+\|35=/.test(line)) return line;
      const fields = line.slice(0, -1).split("|").map((f) => [f.slice(0, f.indexOf("=")), f.slice(f.indexOf("=") + 1)]);
      if (fields.some(([t]) => !/^\d+$/.test(t))) return line;
      const rebuilt = fixmsg(fields.slice(2, -1), fields[0][1], latin1);
      return utf8(line).length === line.length ? line : rebuilt;
    }).join("");
    same(viaFile(latin1(single)), analyse(single), `seed ${seed} single bytes`, { places: false });
  }
  const line = fixmsg([[35, "D"], [49, "CLI"], [56, "BRK"], [34, "1"], [52, "20261202-09:00:00"], [11, "C1"], [1, "Société"], [55, "ÅÄÖ"], [54, "1"], [38, "100"], [40, "2"], [44, "10"], [60, "20261202-09:00:00"]]);
  const file = viaFile(utf8(line));
  expect(file.decoded[0].filterValues.account).toBe("Société");
  expect(file.decoded[0].order.symbol).toBe("ÅÄÖ");
  expect(file.errors).toEqual([]);
});

test("a core record: its place, its label, and neither fields nor groups", () => {
  const text = `noise\r\n${fixmsg([[35, "D"], [49, "CLI"], [56, "BRK"], [34, "1"], [11, "C1"], [55, "AAA"], [54, "1"], [38, "100"], [40, "2"], [453, "1"], [448, "P1"], [447, "D"], [452, "1"]])}\n${fixmsg([[35, "0"], [49, "CLI"], [56, "BRK"], [34, "2"]], "FIX.5.0")}\n`;
  const { candidates, records: recs } = records(utf8(text), 13);
  const paste = analyse(text);
  expect(recs.length).toBe(2);
  for (const [i, record] of recs.entries()) {
    expect([record.number, record.offset, record.length, record.line]).toEqual(
      [candidates[i].number, candidates[i].offset, candidates[i].length, candidates[i].line]);
    expect([record.label, record.beginString, record.supported, record.findings]).toEqual(
      [paste.decoded[i].label, paste.decoded[i].beginString, paste.decoded[i].supported, paste.decoded[i].findings]);
    expect(Object.hasOwn(record, "fields") || Object.hasOwn(record, "groups")).toBe(false);
  }
  expect(recs[0].line).toBe(2);
  expect(recs[1].supported).toBe(false);
  const analysed = analyseRecords(recs, []);
  for (const [i, record] of analysed.decoded.entries()) {
    expect(Object.hasOwn(record, "fields") || Object.hasOwn(record, "groups")).toBe(false);
    expect([record.number, record.offset, record.length, record.line]).toEqual([recs[i].number, recs[i].offset, recs[i].length, recs[i].line]);
  }
});

test("valueOf: the first value of a kept tag, null when it is not there, and an error for a tag that is not kept", () => {
  const text = fixmsg([[35, "D"], [49, "CLI"], [56, "BRK"], [34, "7"], [11, "C1"], [11, "C2"], [55, "AAA"], [54, "1"], [38, "100"], [40, "2"], [5001, "custom"], [58, ""]]);
  const [record] = records(utf8(text)).records;
  expect(valueOf(record, 11)).toBe("C1");
  expect(valueOf(record, 34)).toBe("7");
  expect(valueOf(record, 8)).toBe("FIX.4.4");
  expect(valueOf(record, 58)).toBe("");
  expect(valueOf(record, 790)).toBe(null);
  for (const tag of KEPT_TAGS) expect(() => valueOf(record, tag)).not.toThrow();
  for (const tag of [5001, 9, 10, 453, 0]) expect(() => valueOf(record, tag), `tag ${tag}`).toThrow(String(tag));
  // a message of the paste path answers for any tag, from its fields
  const [message] = analyse(text).messages;
  expect(valueOf(message, 11)).toBe("C1");
  expect(valueOf(message, 5001)).toBe("custom");
  expect(valueOf(message, 9)).toBe(text.match(/\|9=(\d+)\|/)[1]);
  expect(valueOf(message, 790)).toBe(null);
});

test("a core record does not grow with the fields that are not kept", () => {
  const base = [[35, "D"], [49, "CLI"], [56, "BRK"], [34, "1"], [11, "C1"], [55, "AAA"], [54, "1"], [38, "100"], [40, "2"]];
  const extra = Array.from({ length: 300 }, (_, i) => [5000 + i, "v".repeat(60)]);
  const [small] = records(utf8(fixmsg(base))).records;
  const [large] = records(utf8(fixmsg([...base, ...extra]))).records;
  expect(serialize(large).length).toBeLessThan(serialize(small).length + 64);
  const analysed = analyseRecords([large], []).decoded[0];
  expect(serialize(analysed).length).toBeLessThan(3_000);
});

test("messages without findings do not each carry a list of their own", () => {
  const line = (n) => fixmsg([[35, "0"], [49, "CLI"], [56, "BRK"], [34, String(n)], [52, "20261202-09:00:00"]]);
  const recs = records(utf8([1, 2, 3].map(line).join("\n"))).records;
  expect(recs.map((r) => r.findings)).toEqual([[], [], []]);
  expect(recs[0].findings).toBe(recs[1].findings);
  expect(recs[1].findings).toBe(recs[2].findings);
});

test("the identity: 32 hex characters, the same for the same fields, different for any difference", () => {
  const fields = [[35, "D"], [49, "CLI"], [56, "BRK"], [34, "1"], [11, "C1"], [55, "AAA"], [54, "1"], [38, "100"], [40, "2"], [5001, "x"]];
  const idOf = (list, begin) => identityOf(records(utf8(fixmsg(list, begin))).records[0]);
  const id = idOf(fields);
  expect(id).toMatch(/^[0-9a-f]{32}$/);
  expect(idOf(fields)).toBe(id);
  const swapped = [...fields.slice(0, 4), fields[5], fields[4], ...fields.slice(6)];
  const variants = [
    swapped,
    fields.map(([t, v]) => (t === 5001 ? [t, "y"] : [t, v])),
    fields.map(([t, v]) => (t === 5001 ? [5002, v] : [t, v])),
    [...fields, [5001, "x"]],
    fields.slice(0, -1),
    fields.map(([t, v]) => (t === 34 ? [t, "10"] : [t, v])),
    fields.map(([t, v]) => (t === 11 ? [t, "C1 "] : [t, v])),
  ];
  const ids = new Set([id, ...variants.map((v) => idOf(v)), idOf(fields, "FIX.4.2")]);
  expect(ids.size).toBe(variants.length + 2);
  // the same message in another delimiter form, on another line, is the same message
  const text = fixmsg(fields);
  const both = records(utf8(`${text}\n\n${text.replaceAll("|", S)}\n`)).records;
  expect(identityOf(both[1])).toBe(identityOf(both[0]));
  // a message of the paste path has its fields as identity, as before
  const [message] = analyse(text).messages;
  expect(identityOf(message)).toBe(JSON.stringify(message.fields.map(({ tag, value }) => [tag, value])));
});

test("60,000 different messages have 60,000 identities, each half different too, made in good time", () => {
  const lines = [];
  for (let i = 0; i < 60_000; i++) lines.push(`8=FIX.4.4|9=1|35=0|34=${i}|58=${i % 7}|10=000|`);
  const reader = createPieceReader();
  const candidates = [...reader.push(utf8(lines.join("\n"))).candidates, ...reader.end().candidates];
  expect(candidates.length).toBe(60_000);
  const started = performance.now();
  const ids = candidates.map((c) => identityOf(coreRecord(c)));
  const elapsed = performance.now() - started;
  expect(new Set(ids).size).toBe(60_000);
  expect(new Set(ids.map((id) => id.slice(0, 16))).size).toBe(60_000);
  expect(new Set(ids.map((id) => id.slice(16))).size).toBe(60_000);
  expect(ids.filter((id) => id.slice(0, 16) === id.slice(16))).toEqual([]);
  expect(elapsed).toBeLessThan(15_000);
});

test("textOf: UTF-8 when the bytes are UTF-8, otherwise the bytes as they are", () => {
  const bytes = (text) => Array.from(utf8(text), (b) => String.fromCharCode(b)).join("");
  expect(textOf("plain")).toBe("plain");
  expect(textOf("")).toBe("");
  expect(textOf(bytes("Société Générale €5 日本"))).toBe("Société Générale €5 日本");
  expect(textOf("Soci\xe9t\xe9")).toBe("Société");
  expect(textOf("\xc3")).toBe("\xc3");
  expect(textOf("ok \xc3\xa9 then \xff")).toBe("ok \xc3\xa9 then \xff");
});

test("repeats are found by identity: a copy of a message, with other messages between", () => {
  const a = fixmsg([[35, "D"], [49, "CLI"], [56, "BRK"], [34, "1"], [52, "20261202-09:00:00"], [11, "C1"], [55, "AAA"], [54, "1"], [38, "100"], [40, "2"], [44, "10"], [60, "20261202-09:00:00"], [5001, "one"]]);
  const b = a.replace("5001=one", "5001=two").replace(/10=\d{3}\|$/, "10=000|");
  const c = fixmsg([[35, "D"], [49, "CLI"], [56, "BRK"], [34, "1"], [52, "20261202-09:00:00"], [11, "C1"], [55, "AAA"], [54, "1"], [38, "100"], [40, "2"], [44, "10"], [60, "20261202-09:00:00"], [5001, "two"]]);
  const text = [a, c, a, c, b].join("\n");
  const file = viaFile(utf8(text));
  same(file, analyse(text), "repeats");
  expect(file.decoded.map((d) => d.repeats)).toEqual([null, null, 1, 2]);
});

test("20,000 messages are analysed from their records about as fast as when pasted", () => {
  const lines = [];
  for (let i = 1; i <= 5_000; i++) {
    const id = `C${i}`;
    const at = "20261202-09:00:00";
    lines.push(
      fixmsg([[35, "D"], [49, "CLI"], [56, "BRK"], [34, String(i * 2 - 1)], [52, at], [11, id], [1, "ACC"], [55, "AAA"], [54, "1"], [38, "100"], [40, "2"], [44, "10"], [60, at]]),
      fixmsg([[35, "8"], [49, "BRK"], [56, "CLI"], [34, String(i * 3 - 2)], [52, at], [11, id], [37, `O${i}`], [17, `A${i}`], [150, "0"], [39, "0"], [55, "AAA"], [54, "1"], [14, "0"], [151, "100"], [6, "0"]]),
      fixmsg([[35, "8"], [49, "BRK"], [56, "CLI"], [34, String(i * 3 - 1)], [52, at], [11, id], [37, `O${i}`], [17, `F${i}`], [150, "F"], [39, "2"], [55, "AAA"], [54, "1"], [32, "100"], [31, "10"], [14, "100"], [151, "0"], [6, "10"]]),
      fixmsg([[35, "0"], [49, "BRK"], [56, "CLI"], [34, String(i * 3)], [52, at]]),
    );
  }
  const text = lines.join("\n");
  // the best of three turns of each: one slow turn on a busy machine is not a slow analysis
  let paste;
  let file;
  let pasteTime = Infinity;
  let fileTime = Infinity;
  for (let turn = 0; turn < 3; turn += 1) {
    let started = performance.now();
    paste = analyse(lines.slice(0, 10_000).join("\n"));
    pasteTime = Math.min(pasteTime, performance.now() - started);
    started = performance.now();
    const { records: recs, errors } = records(utf8(text), 1 << 20);
    file = analyseRecords(recs, errors);
    fileTime = Math.min(fileTime, performance.now() - started);
  }
  expect(paste.ok).toBe(true);
  expect(file.decoded.length).toBe(20_000);
  expect(file.orders.length).toBe(5_000);
  // twice the messages of the paste: more than five times its time would mean something is not linear
  expect(fileTime).toBeLessThan(Math.max(pasteTime * 5, 8_000));
}, 120_000);
