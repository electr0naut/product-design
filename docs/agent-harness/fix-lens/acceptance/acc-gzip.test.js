// @vitest-environment jsdom
// FXL-68: gzip files (design section 64). A file whose first two bytes are 1F 8B is decompressed in the worker
// and read as the log it holds, alone or in a set with other files; its messages are read again from the
// decompressed bytes kept by the worker, not from the file. A damaged gzip file stops the reading and is
// named. The gzip files here are made with Node's zlib. Runs from the repo root.
import { test, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { gzipSync, createGzip } from "node:zlib";
import { analyse, reanalyse } from "../src/interpret.js";
import { render, draw } from "../src/render.js";
import { filterOptions } from "../src/filters.js";
import { createFileWork } from "../src/filework.js";
import { PIECE_BYTES, createPieceReader } from "../src/pieces.js";

vi.setConfig({ testTimeout: 300_000 });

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

// a file as the work may use it; `reads` lists every slice whose bytes were asked for
function fileOf(bytes, name = "session.log", lastModified = 1_764_000_000_000) {
  const reads = [];
  return {
    name,
    size: bytes.length,
    lastModified,
    reads,
    slice(start = 0, end = bytes.length) {
      const from = Math.min(Math.max(start, 0), bytes.length);
      const to = Math.min(Math.max(end, from), bytes.length);
      return { arrayBuffer: async () => { reads.push([from, to]); return bytes.slice(from, to).buffer; } };
    },
  };
}
function worker() {
  const posts = [];
  const work = createFileWork((message) => posts.push(structuredClone(message)), { now: () => 0 });
  return { posts, work, of: (type) => posts.filter((p) => p.type === type) };
}
async function openedSet(files) {
  const w = worker();
  await w.work.handle({ type: "open", files });
  return w;
}
const HTML = readFileSync("index.html", "utf8");
const page = () => { document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, ""); };
const q = (sel) => document.querySelector(sel);
const all = (sel) => [...document.querySelectorAll(sel)];
// a place in a file is a line and a column, with the file's name first when there are several files
const placeless = (html) => html.replace(/ at (position \d+|([^<>,]+, )?line \d+, column \d+)/g, " at PLACE");
// a set's cards name their file and line, and a set has a File filter (FXL-69): the one file has neither
function seen() {
  for (const place of all("p.card-place")) place.remove();
  for (const label of all("label.filter")) if (label.querySelector("span")?.textContent === "File") label.remove();
  return {
    html: placeless(q("main").innerHTML),
    selects: all("select").map((s) => [s.selectedIndex, s.disabled]),
    checks: all("input[type=checkbox]").map((c) => c.checked),
    buttons: all("button").map((b) => b.disabled),
  };
}
function pasted(result, view) {
  page();
  render(result, view, {});
  return seen();
}
let asked = 0;
async function shown(w, view) {
  const id = (asked += 1);
  const before = w.posts.length;
  await w.work.handle({ type: "view", view, id });
  const answers = w.posts.slice(before);
  expect(answers.map((a) => [a.type, a.id])).toEqual([["presented", id]]);
  page();
  draw(answers[0].presented, {});
  return seen();
}
// the views worth comparing for a result: none, pages, each filter with its first values, some orders
function viewsOf(result) {
  const views = [undefined, { page: 2 }, { page: 99, orderPage: 2 }, { filters: { findings: true } }];
  for (const [key, values] of Object.entries(filterOptions(result.decoded))) {
    for (const value of values.slice(0, 2)) views.push({ filters: { [key]: value } });
  }
  for (const order of (result.orders ?? []).slice(0, 3)) {
    const record = result.decoded.find((r) => r.number === order.numbers[0]);
    const id = record?.order?.clOrdId ?? record?.order?.orderId;
    if (id) views.push({ orderId: id }, { orderId: id, orderMessage: order.numbers[0] });
  }
  views.push({ orderId: "no such order" });
  return views;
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

const MSG = (n, extra = []) => fixmsg([[35, "0"], [49, "CLI"], [56, "BRK"], [34, String(n)], [52, "20261202-09:00:00"], ...extra]);
const SMALL = [1, 2, 3].map((n) => MSG(n)).join("\n") + "\n";
const noise = (bytes) => "a line of a log that holds no message at all\n".repeat(Math.ceil(bytes / 45)).slice(0, bytes);

const join = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};
// cut bytes at `count - 1` distinct places into files with names and times that do not follow the cuts
function cut(bytes, count, rnd) {
  const places = new Set();
  while (places.size < count - 1) places.add(1 + rnd(bytes.length - 1));
  const ends = [...places].sort((a, b) => a - b).concat(bytes.length);
  let from = 0;
  return ends.map((to, i) => {
    const file = fileOf(bytes.slice(from, to), `part-${(i * 7 + 3) % 10}-${i}.log`, 1_764_000_000_000 + rnd(1000) * 1000);
    from = to;
    return file;
  });
}
const shuffle = (list, rnd) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = rnd(i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};
const bytesOf = async (file) => new Uint8Array(await file.slice(0, file.size).arrayBuffer());
async function inOrder(files, ready) {
  const named = new Map(files.map((f) => [f.name, f]));
  const parts = [];
  for (const { name } of ready.files) parts.push(await bytesOf(named.get(name)));
  return join(...parts);
}
const T = (n, extra = []) => fixmsg([[35, "0"], [49, "CLI"], [56, "BRK"], [34, String(n)], ...extra]);
const at = (time) => [[52, time]];

const gz = (bytes, level = 6) => new Uint8Array(gzipSync(bytes, { level }));
const views = (text) => viewsOf(analyse(new TextDecoder().decode(text)));
const damagedOf = (file, others) => ({ type: "refused", reason: `${file.name} is damaged and cannot be read`, file: file.name,
  bytes: file.size, messages: 0, damaged: true, others });
async function repeatedGzip(chunk, times) {
  const zip = createGzip({ level: 1 });
  const out = [];
  zip.on("data", (d) => out.push(d));
  const done = new Promise((resolve, reject) => { zip.on("end", resolve); zip.on("error", reject); });
  for (let i = 0; i < times; i++) if (!zip.write(chunk)) await new Promise((resolve) => zip.once("drain", resolve));
  zip.end();
  await done;
  return new Uint8Array(Buffer.concat(out));
}

test("a gzip file shows in every view what the log it holds shows", async () => {
  let compared = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const plain = utf8(generated(seed, 150));
    const packed = gz(plain, [1, 6, 9][seed % 3]);
    const w = await openedSet([fileOf(packed, `day-${seed}.log.gz`)]);
    const one = await openedSet([fileOf(plain, `day-${seed}.log`)]);
    expect(w.of("refused"), `seed ${seed}`).toEqual([]);
    expect(w.of("ready")[0], `seed ${seed}`).toMatchObject({ type: "ready", file: `day-${seed}.log.gz`, bytes: packed.length,
      messages: one.of("ready")[0].messages, duplicates: [] });
    for (const view of views(plain)) {
      expect(await shown(w, view), `seed ${seed} view ${JSON.stringify(view)}`).toEqual(await shown(one, view));
      compared++;
    }
  }
  expect(compared).toBeGreaterThan(100);
});

test("gzip is known by its first two bytes, not by its name", async () => {
  const plain = utf8(SMALL);
  const packed = await openedSet([fileOf(gz(plain), "session.log")]);
  expect(packed.of("ready")[0]).toMatchObject({ file: "session.log", messages: 3 });
  const named = await openedSet([fileOf(plain, "session.log.gz")]);
  expect(named.of("ready")[0]).toMatchObject({ file: "session.log.gz", bytes: plain.length, messages: 3 });
  const one = await openedSet([fileOf(plain)]);
  expect(await shown(packed, undefined)).toEqual(await shown(one, undefined));
});

test("a page of a gzip file is read again from what was decompressed, not from the file", async () => {
  const plain = utf8(generated(21, 1500));
  const file = fileOf(gz(plain), "big.log.gz");
  const w = await openedSet([file]);
  const one = await openedSet([fileOf(plain, "big.log")]);
  const before = file.reads.length;
  for (const view of [undefined, { page: 2 }, { page: 4 }, ...views(plain).slice(0, 12)]) {
    expect(await shown(w, view), JSON.stringify(view)).toEqual(await shown(one, view));
  }
  expect(file.reads.length).toBe(before);
});

test("gzip and plain files in one set: ordered by the decompressed first piece and read as one log", async () => {
  let compared = 0;
  for (let seed = 30; seed < 42; seed++) {
    const rnd = random(seed);
    const files = cut(utf8(generated(seed, 160)), 3, rnd);
    const plain = new Map();
    const set = [];
    for (const [i, file] of files.entries()) {
      const bytes = await bytesOf(file);
      plain.set(file.name, bytes);
      set.push(i === seed % 3 || rnd(2) ? fileOf(gz(bytes), file.name, file.lastModified) : file);
    }
    const w = await openedSet(shuffle(set, rnd));
    const [ready] = w.of("ready");
    expect(ready, `seed ${seed}`).toBeDefined();
    expect(ready.bytes).toBe(set.reduce((n, f) => n + f.size, 0));
    const whole = join(...ready.files.map((f) => plain.get(f.name)));
    const one = await openedSet([fileOf(whole, "whole.log")]);
    expect(ready.messages, `seed ${seed}`).toBe(one.of("ready")[0].messages);
    for (const view of views(whole).slice(0, 12)) {
      expect(await shown(w, view), `seed ${seed} view ${JSON.stringify(view)}`).toEqual(await shown(one, view));
      compared++;
    }
  }
  expect(compared).toBeGreaterThan(100);
  // the first time of a gzip file is taken from its decompressed first piece
  const texts = [
    ["a.log", false, `${T(1, at("20261202-09:00:05"))}\n`],
    ["b.log.gz", true, `${T(1, at("20261202-09:00:01"))}\n`],
    ["c.log.gz", true, noise(PIECE_BYTES) + `${T(1, at("20261202-06:00:00"))}\n`],
  ];
  const w = await openedSet(texts.map(([name, zip, text]) => fileOf(zip ? gz(utf8(text)) : utf8(text), name)));
  expect(w.of("ready")[0].files.map((f) => f.name)).toEqual(["b.log.gz", "a.log", "c.log.gz"]);
});

test("a message cut between a gzip file and the next is one message, read again from both", async () => {
  const order = fixmsg([[35, "D"], [49, "CLI"], [56, "BRK"], [34, "2"], [52, "20261202-09:00:02"], [11, "CUT1"], [55, "AAA"], [54, "1"], [38, "100"], [40, "2"], [44, "10"], [60, "20261202-09:00:02"]]);
  const text = `${T(1, at("20261202-09:00:01"))}\n${order}\n${T(3, at("20261202-09:00:03"))}\n`;
  const bytes = utf8(text);
  const split = text.indexOf(order) + 30;
  const a = fileOf(gz(bytes.slice(0, split)), "a.log.gz");
  const b = fileOf(bytes.slice(split), "b.log");
  const w = await openedSet([b, a]);
  expect(w.of("ready")[0].files).toEqual([
    { name: "a.log.gz", bytes: a.size, messages: 2, first: "20261202-09:00:01", last: "20261202-09:00:02" },
    { name: "b.log", bytes: b.size, messages: 1, first: "20261202-09:00:03", last: "20261202-09:00:03" },
  ]);
  const one = await openedSet([fileOf(bytes, "whole.log")]);
  for (const view of [undefined, { orderId: "CUT1" }, { orderId: "CUT1", orderMessage: 2 }]) {
    expect(await shown(w, view), JSON.stringify(view)).toEqual(await shown(one, view));
  }
});

test("a malformed message of a gzip file is placed in that file", async () => {
  const bad = T(2, at("20261202-09:00:02")).replace(/10=\d{3}\|$/, "10=999|");
  const a = fileOf(utf8(`${T(1, at("20261202-09:00:01"))}\n`), "a.log");
  const b = fileOf(gz(utf8(`x\n${bad}\n`)), "b.log.gz");
  const w = await openedSet([a, b]);
  await shown(w, undefined);
  expect(q("main").textContent).toContain(`Message 2: CheckSum mismatch at b.log.gz, line 2, column ${1 + bad.lastIndexOf("10=")}`);
});

test("progress and ready count a gzip file by its size as stored", async () => {
  const plain = utf8(generated(4, 400));
  const file = fileOf(gz(plain), "p.log.gz");
  const w = await openedSet([file]);
  const progress = w.of("progress");
  for (const p of progress) expect(p.bytesTotal).toBe(file.size);
  const reading = progress.filter((p) => p.step === "Reading");
  expect(reading[0].bytesRead).toBe(0);
  expect(reading.at(-1).bytesRead).toBe(file.size);
  expect(w.of("ready")[0]).toMatchObject({ bytes: file.size, files: [{ name: "p.log.gz", bytes: file.size }] });
});

test("a damaged gzip file stops the reading and is named, with the number of other files", async () => {
  const packed = gz(utf8(generated(11, 3000)));
  const flip = (at) => { const b = packed.slice(); b[at] ^= 0xff; return b; };
  const cases = {
    "crc.log.gz": flip(packed.length - 6),
    "middle.log.gz": flip(Math.floor(packed.length * 0.75)),
    "start.log.gz": flip(12),
    "cut.log.gz": packed.slice(0, Math.floor(packed.length / 2)),
    "head.log.gz": packed.slice(0, 10),
  };
  const others = [fileOf(utf8(`${T(1, at("20261202-09:00:01"))}\n`), "a.log"), fileOf(gz(utf8(SMALL)), "b.log.gz")];
  for (const [name, bytes] of Object.entries(cases)) {
    const file = fileOf(bytes, name);
    const alone = await openedSet([file]);
    expect(alone.of("ready"), name).toEqual([]);
    expect(alone.of("refused"), name).toEqual([damagedOf(file, 0)]);
    expect(alone.posts.at(-1), name).toEqual(damagedOf(file, 0));
    const w = await openedSet(name === "cut.log.gz" ? [file, ...others] : [...others, file]);
    expect(w.of("ready"), name).toEqual([]);
    expect(w.posts.at(-1), name).toEqual(damagedOf(file, 2));
    // nothing of the set can be shown
    await w.work.handle({ type: "view", view: undefined, id: "after" });
    expect(w.posts.at(-1).type, name).toBe("failed");
    // the others alone are read
    await w.work.handle({ type: "open", files: others });
    expect(w.posts.at(-1), name).toMatchObject({ type: "ready", file: "2 files", messages: 4 });
  }
});

test("what a gzip file holds is looked at as any file is: a file that is not text is refused", async () => {
  const bin = fileOf(gz(Uint8Array.from([...utf8(SMALL), 0, ...utf8(SMALL)])), "core.gz");
  const w = await openedSet([bin]);
  expect(w.posts).toEqual([{ type: "refused", reason: "core.gz is not a text file.", file: "core.gz", bytes: bin.size, messages: 0 }]);
  // a capture is still refused in the words of step 1
  const cap = fileOf(Uint8Array.from([0xd4, 0xc3, 0xb2, 0xa1, 2, 0, 4, 0, ...utf8(SMALL)]), "a.pcap");
  expect((await openedSet([cap])).posts).toEqual([{ type: "refused", reason: "a.pcap is a network capture. FIX Lens cannot read it yet.",
    file: "a.pcap", bytes: cap.size, messages: 0 }]);
});

test("more than 500,000 messages in a gzip file: refused as soon as the limit is passed", async () => {
  const line = "8=FIX.4.4|9=5|35=0|10=000|\n";
  const file = fileOf(gz(utf8(line.repeat(900_000))), "big.log.gz");
  const w = await openedSet([file]);
  expect(w.of("ready")).toEqual([]);
  const refused = w.posts.at(-1);
  expect(refused).toMatchObject({ type: "refused", file: "big.log.gz" });
  expect(refused.messages).toBeGreaterThan(500_000);
  expect(refused.messages).toBeLessThan(900_000);
  expect(refused.reason).toBe(`Log has ${refused.bytes} bytes and ${refused.messages} message candidates; split the log into smaller chunks.`);
});

test("a small gzip file that expands past 1,073,741,824 bytes is refused while it expands", async () => {
  const lines = new Uint8Array(PIECE_BYTES).fill(0x0a);
  const packed = await repeatedGzip(lines, 260);
  expect(packed.length).toBeLessThan(64 * 1024 * 1024);
  const w = await openedSet([fileOf(packed, "bomb.log.gz")]);
  expect(w.of("ready")).toEqual([]);
  const refused = w.posts.at(-1);
  expect(refused).toMatchObject({ type: "refused", file: "bomb.log.gz", messages: 0 });
  expect(refused.bytes).toBeGreaterThan(1_073_741_824);
  expect(refused.bytes).toBeLessThanOrEqual(1_073_741_824 + PIECE_BYTES);
  expect(refused.reason).toBe(`Log has ${refused.bytes} bytes and 0 message candidates; split the log into smaller chunks.`);
});
