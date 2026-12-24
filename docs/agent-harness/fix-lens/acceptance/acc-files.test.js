// @vitest-environment jsdom
// FXL-67: several files read as one log (design section 62, 65). The files of a set are put in order by the
// first SendingTime of their first piece, joined byte for byte and read as one log; what is shown is what
// the one file made of them in that order gives, apart from the places of malformed messages, which name
// their file when there is more than one. Runs from the repo root.
import { test, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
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

test("a generated log cut into two to five files: every view is the one file joined in the order announced", async () => {
  let compared = 0;
  for (let seed = 1; seed <= 16; seed++) {
    const rnd = random(seed * 31);
    const bytes = utf8(generated(seed, 120));
    const files = cut(bytes, 2 + rnd(4), rnd);
    const w = await openedSet(shuffle(files, rnd));
    const [ready] = w.of("ready");
    expect(ready, `seed ${seed}`).toBeDefined();
    expect(ready.files.map((f) => f.name).sort(), `seed ${seed}`).toEqual(files.map((f) => f.name).sort());
    const whole = await inOrder(files, ready);
    const one = await openedSet([fileOf(whole, "whole.log")]);
    const [single] = one.of("ready");
    expect(ready.bytes).toBe(bytes.length);
    expect(ready.messages, `seed ${seed}`).toBe(single.messages);
    expect(ready.files.reduce((n, f) => n + f.messages, 0), `seed ${seed}`).toBe(single.messages);
    for (const view of viewsOf(analyse(new TextDecoder().decode(whole)))) {
      expect(await shown(w, view), `seed ${seed} view ${JSON.stringify(view)}`).toEqual(await shown(one, view));
      compared++;
    }
    expect(w.of("failed"), `seed ${seed}`).toEqual([]);
  }
  expect(compared).toBeGreaterThan(160);
});

test("the order chosen does not depend on the order the files were given in", async () => {
  const bytes = utf8(generated(5, 200));
  const files = cut(bytes, 4, random(9));
  const orders = [];
  const permute = (list) => list.length <= 1 ? [list] : list.flatMap((x, i) => permute([...list.slice(0, i), ...list.slice(i + 1)]).map((r) => [x, ...r]));
  for (const given of permute(files)) {
    const w = await openedSet(given);
    orders.push(JSON.stringify(w.of("ready")[0].files));
  }
  expect(new Set(orders).size).toBe(1);
});

test("order: by the first SendingTime of a valid message in the first piece, files without one last, ties by name", async () => {
  const bad = T(9, at("20261202-07:00:00")).replace(/10=\d{3}\|$/, "10=999|");
  const texts = {
    "app.log.10": `${T(1)}\n`,
    "b.log": `${T(1, at("20261202-09:00:05"))}\n${T(2, at("20261202-08:00:00"))}\n`,
    "z.log": noise(PIECE_BYTES) + `${T(1, at("20261202-06:00:00"))}\n`,
    "c.log": `${T(1)}\n${T(2, at("20261202-09:00:05"))}\n`,
    "d.log": `${bad}\n${T(2, at("20261202-09:00:05.100"))}\n`,
    "app.log.2": "no messages here\n",
    "a.log": `${T(1, at("20261202-09:00:01.999"))}\n`,
  };
  const files = Object.entries(texts).map(([name, text]) => fileOf(utf8(text), name));
  const w = await openedSet(files);
  expect(w.of("ready")[0].files.map((f) => f.name)).toEqual(["a.log", "b.log", "c.log", "d.log", "app.log.2", "app.log.10", "z.log"]);
  // what is shown is the files joined in that order
  const ready = w.of("ready")[0];
  const one = await openedSet([fileOf(await inOrder(files, ready), "whole.log")]);
  expect(await shown(w, undefined)).toEqual(await shown(one, undefined));
});

test("a message cut by the end of a file is one message, read again from both files", async () => {
  const order = fixmsg([[35, "D"], [49, "CLI"], [56, "BRK"], [34, "2"], [52, "20261202-09:00:02"], [11, "CUT1"], [55, "AAA"], [54, "1"], [38, "100"], [40, "2"], [44, "10"], [60, "20261202-09:00:02"]]);
  const text = `${T(1, at("20261202-09:00:01"))}\r\n${order}\r\n${T(3, at("20261202-09:00:03"))}\r\n`;
  const bytes = utf8(text);
  const split = text.indexOf(order) + 40;
  const a = fileOf(bytes.slice(0, split), "a.log");
  const b = fileOf(bytes.slice(split), "b.log");
  const w = await openedSet([b, a]);
  const [ready] = w.of("ready");
  expect(ready).toMatchObject({ type: "ready", file: "2 files", bytes: bytes.length, messages: 3, duplicates: [] });
  expect(ready.files).toEqual([
    { name: "a.log", bytes: split, messages: 2, first: "20261202-09:00:01", last: "20261202-09:00:02" },
    { name: "b.log", bytes: bytes.length - split, messages: 1, first: "20261202-09:00:03", last: "20261202-09:00:03" },
  ]);
  const one = await openedSet([fileOf(bytes, "whole.log")]);
  expect(one.of("ready")[0].messages).toBe(3);
  a.reads.length = 0;
  b.reads.length = 0;
  for (const view of [undefined, { orderId: "CUT1" }, { orderId: "CUT1", orderMessage: 2 }]) {
    expect(await shown(w, view), JSON.stringify(view)).toEqual(await shown(one, view));
  }
  expect(q("main").textContent).not.toMatch(/malformed|at line/i);
  // the order's message was read again: its start from a.log, its end from b.log
  const start = text.indexOf(order);
  expect(a.reads).toContainEqual([start, split]);
  expect(b.reads).toContainEqual([0, start + order.length - split]);
});

test("a malformed message is placed in its own file by line and column, with the file's name", async () => {
  const bad = (n, time) => T(n, at(time)).replace(/10=\d{3}\|$/, "10=999|");
  const short = "8=FIX.4.4|9=12|35=0|49=A|56=B";
  // a.log does not end with a line break, so b.log's first line continues a.log's last in the joined log
  const aText = `${T(1, at("20261202-09:00:01"))}\n  ${bad(2, "20261202-09:00:02")}\nlast ${T(3)}`;
  const bText = `lög ${short}\n\n${bad(5, "20261202-09:00:05")}\n`;
  const places = async (text) => {
    const w = await openedSet([fileOf(utf8(text), "alone.log")]);
    await shown(w, undefined);
    return [...q("main").textContent.matchAll(/ at line (\d+), column (\d+)/g)].map((m) => `line ${m[1]}, column ${m[2]}`);
  };
  const inA = await places(aText);
  const inB = await places(bText);
  expect(inA.length).toBe(1);
  expect(inB.length).toBe(2);
  const w = await openedSet([fileOf(utf8(bText), "b.log"), fileOf(utf8(aText), "a.log")]);
  expect(w.of("ready")[0].files.map((f) => f.name)).toEqual(["a.log", "b.log"]);
  await shown(w, undefined);
  const main = q("main").textContent;
  expect(main).toContain(`Message 2: CheckSum mismatch at a.log, ${inA[0]}`);
  expect(main).toMatch(new RegExp(`Message 4: [^\\n]*? at b\\.log, ${inB[0]}`));
  expect(main).toContain(`Message 5: CheckSum mismatch at b.log, ${inB[1]}`);
  expect(inB[1]).toBe(`line 3, column ${1 + T(5, at("20261202-09:00:05")).lastIndexOf("10=")}`);
  expect(main).not.toMatch(/ at line \d/);
});

test("the same file chosen twice (name, size and last change) is read once, and named", async () => {
  const text = `${T(1, at("20261202-09:00:01"))}\n`;
  const a = fileOf(utf8(text), "a.log", 1000);
  const again = fileOf(utf8(text), "a.log", 1000);
  const changed = fileOf(utf8(text), "a.log", 2000);
  const b = fileOf(utf8(`${T(1, at("20261202-09:00:02"))}\n`), "b.log", 1000);
  const w = await openedSet([a, b, again, changed, b]);
  const [ready] = w.of("ready");
  expect(again.reads).toEqual([]);
  expect(ready.duplicates).toEqual(["a.log", "b.log"]);
  expect(ready.files.map((f) => f.name)).toEqual(["a.log", "a.log", "b.log"]);
  expect(ready).toMatchObject({ file: "3 files", messages: 3, bytes: a.size * 2 + b.size });
  const single = await openedSet([fileOf(utf8(text), "a.log")]);
  expect(single.of("ready")[0]).toMatchObject({ file: "a.log", duplicates: [], files: [{ name: "a.log", bytes: a.size, messages: 1, first: "20261202-09:00:01", last: "20261202-09:00:01" }] });
});

test("ready lists each file with its figures; a file without a SendingTime has none", async () => {
  const a = fileOf(utf8(`${T(1, at("20261202-09:00:01"))}\n${T(2)}\n${T(3, at("20261202-09:00:00.500"))}\nnoise\n`), "a.log");
  const b = fileOf(utf8(`${T(1)}\n${T(2)}\n`), "b.log");
  const w = await openedSet([b, a]);
  expect(w.of("ready")).toEqual([{
    type: "ready", file: "2 files", bytes: a.size + b.size, messages: 5, duplicates: [],
    files: [
      { name: "a.log", bytes: a.size, messages: 3, first: "20261202-09:00:01", last: "20261202-09:00:00.500" },
      { name: "b.log", bytes: b.size, messages: 2, first: null, last: null },
    ],
  }]);
  // with one file the list has its one entry and the file is named as in step 1
  const one = await openedSet([fileOf(utf8(SMALL), "small.log")]);
  expect(one.of("ready")[0]).toEqual({ type: "ready", file: "small.log", bytes: SMALL.length, messages: 3, duplicates: [],
    files: [{ name: "small.log", bytes: SMALL.length, messages: 3, first: "20261202-09:00:00", last: "20261202-09:00:00" }] });
});

test("progress covers the set and names the file being read", async () => {
  const a = fileOf(utf8(`${T(1, at("20261202-09:00:01"))}\n`.repeat(50)), "a.log");
  const b = fileOf(utf8(`${T(1, at("20261202-09:00:02"))}\n`.repeat(30)), "b.log");
  const w = await openedSet([b, a]);
  const total = a.size + b.size;
  const progress = w.of("progress");
  for (const p of progress) expect(p.bytesTotal).toBe(total);
  const reading = progress.filter((p) => p.step.startsWith("Reading"));
  expect(progress.slice(reading.length).map((p) => p.step)).toEqual(["Sessions", "Orders", "Preparing the page"]);
  expect(reading[0]).toEqual({ type: "progress", step: "Reading a.log", bytesRead: 0, bytesTotal: total, messages: 0 });
  const steps = reading.map((p) => p.step);
  expect(steps.every((s) => s === "Reading a.log" || s === "Reading b.log")).toBe(true);
  expect(steps.lastIndexOf("Reading a.log")).toBeLessThan(steps.indexOf("Reading b.log"));
  expect(reading.find((p) => p.step === "Reading b.log").bytesRead).toBe(a.size);
  expect(reading.at(-1)).toMatchObject({ bytesRead: total, messages: 80 });
  for (let i = 1; i < reading.length; i++) expect(reading[i].bytesRead).toBeGreaterThanOrEqual(reading[i - 1].bytesRead);
  // one file: the steps of step 1
  const one = await openedSet([fileOf(utf8(SMALL), "small.log")]);
  expect(one.of("progress").map((p) => p.step)).toEqual(["Reading", "Reading", "Sessions", "Orders", "Preparing the page"]);
});

test("more than 500,000 messages in the set: refused as soon as the limit is passed", async () => {
  const line = "8=FIX.4.4|9=5|35=0|10=000|\n";
  const a = fileOf(utf8(line.repeat(250_001)), "a.log");
  const b = fileOf(utf8(line.repeat(250_001)), "b.log");
  const w = await openedSet([a, b]);
  expect(w.of("ready")).toEqual([]);
  expect(w.of("failed")).toEqual([]);
  const refused = w.posts.at(-1);
  expect(refused.type).toBe("refused");
  expect(refused.file).toBe("2 files");
  expect(refused.messages).toBeGreaterThan(500_000);
  expect(refused.reason).toBe(`Log has ${refused.bytes} bytes and ${refused.messages} message candidates; split the log into smaller chunks.`);
  expect(refused.bytes).toBeGreaterThan(a.size);
  expect(refused.bytes).toBeLessThanOrEqual(a.size + b.size);
});

test("more than 1,073,741,824 bytes in the set: refused when the byte that passes the limit is read", async () => {
  const piece = new Uint8Array(PIECE_BYTES).fill(0x0a);
  const half = 536_870_917;
  const huge = (name) => {
    const reads = [];
    return {
      name, size: half, lastModified: 1, reads,
      slice(start, end) {
        const to = Math.min(end, half);
        return { arrayBuffer: async () => { reads.push([start, to]); return piece.slice(0, to - start).buffer; } };
      },
    };
  };
  const a = huge("a.log");
  const b = huge("b.log");
  const w = await openedSet([a, b]);
  const refused = w.posts.at(-1);
  expect(refused).toMatchObject({ type: "refused", file: "2 files", messages: 0 });
  expect(refused.reason).toBe(`Log has ${refused.bytes} bytes and 0 message candidates; split the log into smaller chunks.`);
  // the byte that passes the limit is in b.log's piece that starts at 127 pieces; the piece after is never asked for
  expect(b.reads.at(-1)).toEqual([127 * PIECE_BYTES, 128 * PIECE_BYTES]);
  expect(refused.bytes).toBe(half + 128 * PIECE_BYTES);
});

test("a file of the set that is not text refuses the set, by its name", async () => {
  const a = fileOf(utf8(SMALL), "a.log");
  const bin = fileOf(Uint8Array.from([...utf8(SMALL), 0, ...utf8(SMALL)]), "core.bin");
  const w = await openedSet([a, bin]);
  expect(w.posts).toEqual([{ type: "refused", reason: "core.bin is not a text file.", file: "core.bin", bytes: bin.size, messages: 0 }]);
});

test("a session rule on a set: the views follow it as they do for the one file", async () => {
  let compared = 0;
  for (let seed = 400; seed < 430 && compared < 5; seed++) {
    const text = generated(seed);
    const pair = analyse(text).pairs.find((p) => p.basis !== "single");
    if (!pair) continue;
    const rules = { [pair.key]: pair.rule === "comp" ? "sub" : "comp" };
    const files = cut(utf8(text), 3, random(seed));
    const w = await openedSet(files);
    const one = await openedSet([fileOf(await inOrder(files, w.of("ready")[0]), "whole.log")]);
    for (const x of [w, one]) await x.work.handle({ type: "rules", sessionRules: rules });
    expect(w.of("ready").at(-1).files).toEqual(w.of("ready")[0].files);
    for (const view of [undefined, { page: 2 }, { filters: { findings: true } }]) {
      expect(await shown(w, view), `seed ${seed}`).toEqual(await shown(one, view));
    }
    compared++;
  }
  expect(compared).toBe(5);
});

test("opening a set takes the place of the set before", async () => {
  const w = worker();
  const first = cut(utf8(generated(8)), 3, random(1));
  await w.work.handle({ type: "open", files: first });
  const two = generated(9);
  await w.work.handle({ type: "open", files: [fileOf(utf8(two), "two.log")] });
  expect(w.of("ready").map((r) => r.file)).toEqual(["3 files", "two.log"]);
  const one = await openedSet([fileOf(utf8(two), "two.log")]);
  expect(await shown(w, undefined)).toEqual(await shown(one, undefined));
});

test("order: the set is read again in the order given, with progress, and session rules are dropped", async () => {
  let compared = 0;
  for (let seed = 400; seed < 440 && compared < 4; seed++) {
    const text = generated(seed, 120);
    const pair = analyse(text).pairs.find((p) => p.basis !== "single");
    if (!pair) continue;
    const files = cut(utf8(text), 3, random(seed + 1));
    const w = await openedSet(files);
    const [first] = w.of("ready");
    await w.work.handle({ type: "rules", sessionRules: { [pair.key]: pair.rule === "comp" ? "sub" : "comp" } });
    const order = [2, 0, 1];
    const before = w.posts.length;
    await w.work.handle({ type: "order", order });
    const answers = w.posts.slice(before);
    const steps = answers.map((p) => (p.type === "progress" ? p.step : p.type));
    const names = order.map((i) => first.files[i].name);
    expect(steps[0], `seed ${seed}`).toBe(`Reading ${names[0]}`);
    expect(steps.slice(-4), `seed ${seed}`).toEqual(["Sessions", "Orders", "Preparing the page", "ready"]);
    expect(answers[0]).toMatchObject({ bytesRead: 0, bytesTotal: first.bytes, messages: 0 });
    const ready = answers.at(-1);
    expect(ready.files.map((f) => f.name), `seed ${seed}`).toEqual(names);
    expect(ready).toMatchObject({ file: "3 files", bytes: first.bytes, duplicates: [] });
    const one = await openedSet([fileOf(await inOrder(files, ready), "whole.log")]);
    expect(ready.messages).toBe(one.of("ready")[0].messages);
    for (const view of [undefined, { page: 2 }, ...viewsOf(analyse(new TextDecoder().decode(await inOrder(files, ready)))).slice(0, 8)]) {
      expect(await shown(w, view), `seed ${seed} view ${JSON.stringify(view)}`).toEqual(await shown(one, view));
    }
    // and back: the order of the time rule is an order like any other
    await w.work.handle({ type: "order", order: first.files.map((f) => names.indexOf(f.name)) });
    expect(w.of("ready").at(-1).files.map((f) => f.name)).toEqual(first.files.map((f) => f.name));
    expect(w.of("failed")).toEqual([]);
    compared++;
  }
  expect(compared).toBe(4);
});

test("order: what is not an order of the files is failed, and before a set there is nothing to order", async () => {
  const w = worker();
  await w.work.handle({ type: "order", order: [0] });
  expect(w.posts.map((p) => p.type)).toEqual(["failed"]);
  const files = cut(utf8(generated(3)), 3, random(3));
  await w.work.handle({ type: "open", files });
  for (const order of [[0, 1], [0, 1, 1], [0, 1, 3], [0, 1, 2, 3], ["0", 1, 2], null]) {
    const before = w.posts.length;
    await w.work.handle({ type: "order", order });
    expect(w.posts.slice(before).map((p) => p.type), JSON.stringify(order)).toEqual(["failed"]);
  }
});
