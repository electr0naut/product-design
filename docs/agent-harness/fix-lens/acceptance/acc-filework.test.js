// @vitest-environment jsdom
// FXL-64: the work of the file worker (design sections 54, 55, 57). A file is opened, read in pieces, analysed
// from core records, and each view is answered with what `present` gives, the messages of the page read
// again from the file. What is drawn from those answers is the page the same log gives when pasted.
// The files here are objects with `name`, `size` and `slice(a, b).arrayBuffer()`, which is all the work may
// use of a file; they record what was read. Runs from the repo root.
import { test, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { analyse, reanalyse } from "../src/analyse.js";
import { render, draw } from "../src/render.js";
import { filterOptions } from "../src/filters.js";
import { createFileWork } from "../src/filework.js";
import { PIECE_BYTES, createPieceReader } from "../src/pieces.js";

vi.setConfig({ testTimeout: 120_000 });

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
function fileOf(bytes, name = "session.log") {
  const reads = [];
  return {
    name,
    size: bytes.length,
    reads,
    slice(start = 0, end = bytes.length) {
      const from = Math.min(Math.max(start, 0), bytes.length);
      const to = Math.min(Math.max(end, from), bytes.length);
      return { arrayBuffer: async () => { reads.push([from, to]); return bytes.slice(from, to).buffer; } };
    },
  };
}
function worker(options) {
  const posts = [];
  const work = createFileWork((message) => posts.push(structuredClone(message)), options);
  return { posts, work, of: (type) => posts.filter((p) => p.type === type) };
}
async function opened(bytes, name) {
  const w = worker();
  const file = fileOf(bytes, name);
  await w.work.handle({ type: "open", files: [file] });
  return { ...w, file };
}

const HTML = readFileSync("index.html", "utf8");
const page = () => { document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, ""); };
const q = (sel) => document.querySelector(sel);
const all = (sel) => [...document.querySelectorAll(sel)];
// a place in a paste is a character position, in a file a line and a column; everything else is the same
const placeless = (html) => html.replace(/ at (position \d+|line \d+, column \d+)/g, " at PLACE");
function seen() {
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

test("open: progress through the steps, then ready with the file and its figures", async () => {
  const bytes = utf8(SMALL);
  const w = await opened(bytes, "small.log");
  expect(w.posts.map((p) => (p.type === "progress" ? p.step : p.type))).toEqual(
    ["Reading", "Reading", "Sessions", "Orders", "Preparing the page", "ready"]);
  expect(w.posts[0]).toEqual({ type: "progress", step: "Reading", bytesRead: 0, bytesTotal: bytes.length, messages: 0 });
  for (const p of w.posts.slice(1, 5)) {
    expect(p).toEqual({ type: "progress", step: p.step, bytesRead: bytes.length, bytesTotal: bytes.length, messages: 3 });
  }
  expect(w.posts[5]).toEqual({ type: "ready", file: "small.log", bytes: bytes.length, messages: 3 });
});

test("generated logs: every view drawn from the file's answer is the page the pasted log gives", async () => {
  let compared = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const text = generated(seed);
    const paste = analyse(text);
    const w = await opened(utf8(text));
    expect(w.of("ready").length, `seed ${seed}`).toBe(1);
    for (const view of viewsOf(paste)) {
      expect(await shown(w, view), `seed ${seed} view ${JSON.stringify(view)}`).toEqual(pasted(paste, view));
      compared++;
    }
    expect(w.of("failed"), `seed ${seed}`).toEqual([]);
  }
  expect(compared).toBeGreaterThan(400);
});

test("a log of several pages: each page of messages and of orders, and filters on it", async () => {
  const text = generated(77, 1500);
  const paste = analyse(text);
  expect(paste.decoded.length).toBeGreaterThan(900);
  const w = await opened(utf8(text));
  const views = [undefined, { page: 1 }, { page: 3 }, { page: 5, orderPage: 2 }, { page: 99, orderPage: 99 }, ...viewsOf(paste)];
  for (const view of views) {
    expect(await shown(w, view), `view ${JSON.stringify(view)}`).toEqual(pasted(paste, view));
  }
});

test("text outside ASCII: a UTF-8 file gives the page of the pasted text", async () => {
  const word = (w) => ({ "No such symbol": "Símbolo não existe", ACC3: "Société", ZZZ: "ÅÄÖ", bye: "tschüß" }[w] ?? w);
  for (let seed = 600; seed < 612; seed++) {
    const text = generated(seed, 60, word);
    const paste = analyse(text);
    const w = await opened(utf8(text));
    for (const view of viewsOf(paste).slice(0, 8)) {
      expect(await shown(w, view), `seed ${seed} view ${JSON.stringify(view)}`).toEqual(pasted(paste, view));
    }
  }
});

test("a value is shown as UTF-8 when its bytes are UTF-8 and as ISO-8859-1 otherwise, value by value", async () => {
  // one message whose account is UTF-8 and whose text is a single byte per character
  const fields = [[35, "D"], [49, "CLI"], [56, "BRK"], [34, "1"], [52, "20261202-09:00:00"], [11, "C1"], [1, "ACCOUNT"],
    [55, "AAA"], [54, "1"], [38, "100"], [40, "2"], [44, "10"], [60, "20261202-09:00:00"], [58, "TEXT"]];
  const line = fixmsg(fields);
  const at = (word) => line.indexOf(word);
  const bytes = [...utf8(line.slice(0, at("ACCOUNT"))), ...utf8("Société"), ...utf8(line.slice(at("ACCOUNT") + 7, at("TEXT"))),
    ...latin1("Gr\xfc\xdfe"), ...utf8(line.slice(at("TEXT") + 4))];
  // BodyLength and CheckSum are counted on the bytes of the file
  const text = String.fromCharCode(...bytes);
  const body = text.slice(text.indexOf("|35="), text.indexOf("10=")).length - 1;
  const headed = text.replace(/\|9=\d+\|/, `|9=${body}|`).replace(/10=\d{3}\|$/, "");
  let sum = 0;
  for (const ch of headed.replaceAll("|", S)) sum += ch.charCodeAt(0);
  const whole = latin1(`${headed}10=${String(sum % 256).padStart(3, "0")}|\n`);
  const w = await opened(whole);
  expect(w.of("ready")[0].messages).toBe(1);
  await shown(w, undefined);
  expect(all(".error, .malformed").length).toBe(0);
  const values = all("#decode td, #decode dd, #decode span").map((e) => e.textContent);
  expect(values).toContain("Société");
  expect(values).toContain("Grüße");
  expect(q("main").textContent).not.toContain("SociÃ");
  expect(q("main").textContent).not.toContain("�");
});

test("a malformed message of a file is placed by line and column, counted in bytes", async () => {
  const good = MSG(1);
  const bad = MSG(2).replace(/10=\d{3}\|$/, "10=999|");
  const short = "8=FIX.4.4|9=12|35=0|49=A|56=B";
  const text = `first line\r\n${good}\r\n\r\nlög: ${bad}\rnext ${short}\n`;
  const w = await opened(utf8(text));
  expect(w.of("ready")[0].messages).toBe(3);
  await shown(w, undefined);
  const main = q("main").textContent;
  // line 4 starts "lög: ": the o-umlaut is two bytes, so the message starts in column 7
  const sumColumn = 7 + bad.lastIndexOf("10=");
  expect(main).toContain(`Message 2: CheckSum mismatch at line 4, column ${sumColumn}`);
  expect(main).toMatch(/Message 3: [^\n]*? at line 5, column \d+/);
  expect(main).not.toMatch(/at position \d/);
  const paste = analyse(text);
  expect(paste.errors.map((e) => e.rule)).toEqual(["checksum", paste.errors[1].rule]);
  expect(await shown(w, undefined)).toEqual(pasted(paste, undefined));
});

test("a file is read a piece at a time through slice, in order, each byte once after the first look", async () => {
  const size = PIECE_BYTES * 2 + 1000;
  const text = noise(size - SMALL.length) + SMALL;
  const w = await opened(utf8(text));
  expect(w.of("ready")).toEqual([{ type: "ready", file: "session.log", bytes: size, messages: 3 }]);
  const [first, ...pieces] = w.file.reads;
  expect(first).toEqual([0, 65_536]);
  expect(pieces).toEqual([[0, PIECE_BYTES], [PIECE_BYTES, PIECE_BYTES * 2], [PIECE_BYTES * 2, size]]);
});

test("a view reads only the messages of its page again", async () => {
  const lines = [];
  for (let n = 1; n <= 3000; n++) lines.push(MSG(n, n % 500 === 0 ? [[1, "RARE"]] : [[1, "COMMON"], [5001, "x".repeat(200)]]));
  const text = lines.join("\n");
  const w = await opened(utf8(text));
  const paste = analyse(text);
  const lengths = lines.map((l) => l.length);
  for (const [view, numbers] of [
    [{ filters: { account: "RARE" } }, [500, 1000, 1500, 2000, 2500, 3000]],
    [{ page: 2 }, Array.from({ length: 200 }, (_, i) => 201 + i)],
  ]) {
    w.file.reads.length = 0;
    expect(await shown(w, view)).toEqual(pasted(paste, view));
    const read = w.file.reads.reduce((sum, [from, to]) => sum + to - from, 0);
    const needed = numbers.reduce((sum, n) => sum + lengths[n - 1], 0);
    expect(read).toBeGreaterThanOrEqual(needed);
    expect(read).toBeLessThanOrEqual(needed + 4096);
  }
});

test("progress while reading: at the start, at the end, and between not more often than every 100 ms", async () => {
  const bytes = utf8(noise(PIECE_BYTES * 4 + 5000));
  for (const [step, least, most] of [[0, 2, 2], [25, 2, 4], [1000, 4, 6]]) {
    let clock = 0;
    const w = worker({ now: () => (clock += step) });
    await w.work.handle({ type: "open", files: [fileOf(bytes)] });
    const reading = w.of("progress").filter((p) => p.step === "Reading");
    expect(reading.length, `clock step ${step}`).toBeGreaterThanOrEqual(least);
    expect(reading.length, `clock step ${step}`).toBeLessThanOrEqual(most);
    expect(reading[0].bytesRead).toBe(0);
    expect(reading.at(-1).bytesRead).toBe(bytes.length);
    for (const [i, p] of reading.entries()) {
      expect(p.bytesTotal).toBe(bytes.length);
      if (i > 0) expect(p.bytesRead).toBeGreaterThan(reading[i - 1].bytesRead);
    }
    expect(w.of("ready").length).toBe(1);
  }
});

test("files that are not text are refused by name after a look at their first 65,536 bytes", async () => {
  const rest = Array.from(utf8(SMALL));
  const cases = [
    [[0x1f, 0x8b, 0x08, 0, ...rest], "day.log.gz", "day.log.gz is a gzip file. FIX Lens cannot read it yet."],
    [[0xd4, 0xc3, 0xb2, 0xa1, 2, 0, 4, 0, ...rest], "a.pcap", "a.pcap is a network capture. FIX Lens cannot read it yet."],
    [[0xa1, 0xb2, 0xc3, 0xd4, 0, 2, 0, 4, ...rest], "b.pcap", "b.pcap is a network capture. FIX Lens cannot read it yet."],
    [[0x4d, 0x3c, 0xb2, 0xa1, ...rest], "c.pcap", "c.pcap is a network capture. FIX Lens cannot read it yet."],
    [[0xa1, 0xb2, 0x3c, 0x4d, ...rest], "d.pcap", "d.pcap is a network capture. FIX Lens cannot read it yet."],
    [[0x0a, 0x0d, 0x0d, 0x0a, 0x1c, 0, 0, 0, ...rest], "e.pcapng", "e.pcapng is a network capture. FIX Lens cannot read it yet."],
    [[...rest, 0, ...rest], "core.bin", "core.bin is not a text file."],
    [[...utf8(noise(65_535)), 0, ...rest], "<b>late</b>.log", "<b>late</b>.log is not a text file."],
  ];
  for (const [bytes, name, reason] of cases) {
    const w = await opened(Uint8Array.from(bytes), name);
    expect(w.posts, name).toEqual([{ type: "refused", reason, file: name, bytes: bytes.length, messages: 0 }]);
    expect(w.file.reads, name).toEqual([[0, Math.min(65_536, bytes.length)]]);
  }
  // a zero byte after the first 65,536 does not make a file binary
  const late = await opened(Uint8Array.from([...utf8(noise(65_536)), 0, 0x0a, ...rest]), "late.log");
  expect(late.of("refused")).toEqual([]);
  expect(late.of("ready")[0].messages).toBe(3);
  // a text file that only starts like a line break is text
  const breaks = await opened(utf8(`\n\r\n${SMALL}`));
  expect(breaks.of("ready")[0].messages).toBe(3);
});

test("more than 500,000 messages: refused as soon as the limit is passed, with the figures so far", async () => {
  const line = "8=FIX.4.4|9=5|35=0|10=000|\n";
  const bytes = utf8(line.repeat(900_000));
  const w = await opened(bytes, "big.log");
  expect(w.of("ready")).toEqual([]);
  expect(w.of("failed")).toEqual([]);
  const [refused] = w.of("refused");
  expect(w.posts.at(-1)).toBe(refused);
  expect(refused.file).toBe("big.log");
  expect(refused.messages).toBeGreaterThan(500_000);
  expect(refused.messages).toBeLessThan(900_000);
  expect(refused.reason).toBe(`Log has ${refused.bytes} bytes and ${refused.messages} message candidates; split the log into smaller chunks.`);
  // 500,001 lines end inside the fourth piece; the fifth is never asked for
  const passedIn = Math.floor((500_001 * line.length) / PIECE_BYTES);
  expect(Math.max(...w.file.reads.map(([from]) => from))).toBe(passedIn * PIECE_BYTES);
  expect(refused.bytes).toBe((passedIn + 1) * PIECE_BYTES);
});

test("more than 1,073,741,824 bytes: refused when the byte that passes the limit is read", async () => {
  const size = 1_073_741_824 + 10;
  const piece = new Uint8Array(PIECE_BYTES).fill(0x0a);
  const reads = [];
  const file = {
    name: "huge.log",
    size,
    slice(start, end) {
      const to = Math.min(end, size);
      return { arrayBuffer: async () => { reads.push([start, to]); return piece.slice(0, to - start).buffer; } };
    },
  };
  const w = worker();
  await w.work.handle({ type: "open", files: [file] });
  const [refused] = w.of("refused");
  expect(w.posts.at(-1)).toBe(refused);
  expect(refused).toEqual({ type: "refused", file: "huge.log", bytes: size, messages: 0,
    reason: `Log has ${size} bytes and 0 message candidates; split the log into smaller chunks.` });
  expect(w.of("ready")).toEqual([]);
  expect(reads.at(-1)).toEqual([1_073_741_824, size]);
});

test("a session rule: analysed again with progress, and the views follow it, there and back", async () => {
  let compared = 0;
  for (let seed = 400; seed < 440; seed++) {
    const text = generated(seed);
    const paste = analyse(text);
    const pair = paste.pairs.find((p) => p.basis !== "single");
    if (!pair) continue;
    const rules = { [pair.key]: pair.rule === "comp" ? "sub" : "comp" };
    const again = reanalyse(paste, rules);
    const w = await opened(utf8(text));
    const before = w.posts.length;
    await w.work.handle({ type: "rules", sessionRules: rules });
    expect(w.posts.slice(before).map((p) => (p.type === "progress" ? p.step : p.type)), `seed ${seed}`).toEqual(
      ["Sessions", "Orders", "Preparing the page", "ready"]);
    for (const view of viewsOf(again).slice(0, 10)) {
      expect(await shown(w, view), `seed ${seed} view ${JSON.stringify(view)}`).toEqual(pasted(again, view));
    }
    await w.work.handle({ type: "rules", sessionRules: {} });
    expect(await shown(w, undefined), `seed ${seed} back`).toEqual(pasted(paste, undefined));
    expect(w.of("failed")).toEqual([]);
    compared++;
  }
  expect(compared).toBeGreaterThan(8);
});

test("a file without messages: ready with none, and the page says so in the words of a file", async () => {
  for (const text of ["", "nothing here\njust lines\n"]) {
    const w = await opened(utf8(text), "empty.log");
    expect(w.of("ready")).toEqual([{ type: "ready", file: "empty.log", bytes: utf8(text).length, messages: 0 }]);
    await shown(w, undefined);
    expect(q("#decode").textContent).toContain("No FIX messages found in the file.");
    expect(q("main").textContent).not.toContain("pasted");
  }
});

test("what goes wrong is posted as failed with its text, and the work goes on with the next file", async () => {
  const w = worker();
  await expect(w.work.handle({ type: "view", view: undefined, id: 1 })).resolves.toBeUndefined();
  expect(w.posts.map((p) => p.type)).toEqual(["failed"]);
  expect(typeof w.posts[0].text).toBe("string");
  expect(w.posts[0].text.length).toBeGreaterThan(0);

  const gone = { name: "gone.log", size: 100, slice: () => ({ arrayBuffer: async () => { throw new Error("The file could not be read: gone.log"); } }) };
  await expect(w.work.handle({ type: "open", files: [gone] })).resolves.toBeUndefined();
  expect(w.posts.at(-1)).toEqual({ type: "failed", text: "The file could not be read: gone.log" });
  expect(w.of("ready")).toEqual([]);

  await w.work.handle({ type: "no such message" });
  expect(w.posts.at(-1).type).toBe("failed");
  expect(w.posts.at(-1).text).toContain("no such message");

  await w.work.handle({ type: "open", files: [fileOf(utf8(SMALL))] });
  expect(w.posts.at(-1).type).toBe("ready");
  expect(await shown(w, undefined)).toEqual(pasted(analyse(SMALL), undefined));
});

test("a file that breaks while a page is read again: failed, not a page", async () => {
  const bytes = utf8(SMALL);
  let broken = false;
  const file = {
    name: "moved.log",
    size: bytes.length,
    slice: (a, b) => ({ arrayBuffer: async () => { if (broken) throw new Error("moved.log has changed"); return bytes.slice(a, b).buffer; } }),
  };
  const w = worker();
  await w.work.handle({ type: "open", files: [file] });
  broken = true;
  await w.work.handle({ type: "view", view: undefined, id: 7 });
  expect(w.posts.at(-1)).toEqual({ type: "failed", text: "moved.log has changed" });
  expect(w.of("presented")).toEqual([]);
});

test("messages are answered in the order they came, each after the one before is done", async () => {
  const text = generated(5);
  const w = worker();
  const file = fileOf(utf8(text));
  const done = [
    w.work.handle({ type: "open", files: [file] }),
    w.work.handle({ type: "view", view: undefined, id: "a" }),
    w.work.handle({ type: "view", view: { page: 2 }, id: "b" }),
  ];
  expect(w.of("ready")).toEqual([]);
  await Promise.all(done);
  const order = w.posts.filter((p) => p.type !== "progress").map((p) => p.id ?? p.type);
  expect(order).toEqual(["ready", "a", "b"]);
});

test("a second file takes the place of the first", async () => {
  const one = generated(8);
  const two = generated(9);
  const w = worker();
  await w.work.handle({ type: "open", files: [fileOf(utf8(one), "one.log")] });
  await w.work.handle({ type: "open", files: [fileOf(utf8(two), "two.log")] });
  expect(w.of("ready").map((r) => r.file)).toEqual(["one.log", "two.log"]);
  expect(await shown(w, undefined)).toEqual(pasted(analyse(two), undefined));
  // and a refused file leaves nothing of the one before to show
  await w.work.handle({ type: "open", files: [fileOf(Uint8Array.from([0x1f, 0x8b, 1, 2]), "x.gz")] });
  await w.work.handle({ type: "view", view: undefined, id: "after" });
  expect(w.posts.at(-1).type).toBe("failed");
});

test("what is posted can cross to the page: plain data, and one page whatever the size of the file", async () => {
  const lines = (count) => Array.from({ length: count }, (_, i) => MSG(i + 1, [[1, `A${i % 5}`]])).join("\n");
  const posts = [];
  const sizes = [];
  for (const count of [400, 8000]) {
    const work = createFileWork((message) => posts.push(message));
    await work.handle({ type: "open", files: [fileOf(utf8(lines(count)))] });
    await work.handle({ type: "view", view: { page: 1 }, id: count });
    sizes.push(JSON.stringify(posts.at(-1).presented).length);
  }
  for (const message of posts) expect(structuredClone(message)).toEqual(message);
  expect(sizes[1]).toBeLessThan(sizes[0] * 1.1);
});

test("20,000 messages: opened in good time, and a page of them in under 2 seconds", async () => {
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
  const bytes = utf8(lines.join("\n"));
  const w = worker();
  let started = performance.now();
  await w.work.handle({ type: "open", files: [fileOf(bytes)] });
  expect(performance.now() - started).toBeLessThan(30_000);
  expect(w.of("ready")[0].messages).toBe(20_000);
  for (const view of [{ page: 50 }, { orderId: "C4000" }, { filters: { account: "ACC" }, page: 3, orderPage: 9 }]) {
    started = performance.now();
    await w.work.handle({ type: "view", view, id: 1 });
    expect(performance.now() - started, JSON.stringify(view)).toBeLessThan(2_000);
    expect(w.posts.at(-1).type).toBe("presented");
  }
});

test("pieces: each candidate has the column of its first byte in its line, whatever the cut", () => {
  for (let seed = 1; seed <= 60; seed++) {
    const text = generated(seed, 40).replaceAll("\n", seed % 3 === 0 ? "\r" : "\n").replace(/^8=FIX/gm, (m, at) => (at % 4 === 0 ? `log é: ${m}` : m));
    const bytes = utf8(text);
    const single = String.fromCharCode(...bytes);
    for (const size of [1, 7, 4096]) {
      const reader = createPieceReader();
      const candidates = [];
      for (let at = 0; at < bytes.length; at += size) candidates.push(...reader.push(bytes.slice(at, at + size)).candidates);
      candidates.push(...reader.end().candidates);
      expect(candidates.length).toBeGreaterThan(10);
      for (const c of candidates) {
        const lineStart = Math.max(single.lastIndexOf("\n", c.offset - 1), single.lastIndexOf("\r", c.offset - 1)) + 1;
        expect(c.column, `seed ${seed} size ${size} message ${c.number}`).toBe(c.offset - lineStart + 1);
      }
    }
  }
});
