// @vitest-environment jsdom
// FXL-84: reading files (design section 83; AC-183 to AC-186): a line longer than 256 MiB is refused, an error
// nobody expected is told in the page's own words, every member of a gzip file is read, and the note about an
// earlier file goes when a pasted log is shown. The file work of `src/filework.js` and the page of `index.html`
// run by `src/main.js` with a stand-in for `Worker` answered by hand. Runs from the repo root.
import { test, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import zlib from "node:zlib";
import { setLanguage } from "../src/i18n/index.js";

vi.setConfig({ testTimeout: 300_000 });

const UNEXPECTED = "FIX Lens could not read the log because of an unexpected error.";
const UNEXPECTED_ES = "FIX Lens no ha podido leer el log por un error inesperado.";
const TOO_LONG = "A line of the log is longer than 268,435,456 bytes; FIX Lens does not read lines that long.";
const TOO_LONG_ES = "Una l\u00ednea del log tiene m\u00e1s de 268,435,456 bytes; FIX Lens no lee l\u00edneas tan largas.";
const LIMIT = 268_435_456;

// ---- a stand-in for DecompressionStream that behaves as the browsers' does ----
// Node's own reads every member of a gzip file; the browsers' reads one member, fails on any byte after it
// (in the same write, after giving that write's output, or in a later write) and never says where the member
// ended. The file work must read every member with this one.
function headerLength(bytes) {
  if (bytes.length < 10) return null;
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b || bytes[2] !== 8) throw new TypeError('The compressed data was not valid.');
  const flags = bytes[3];
  if (flags & 0xe0) throw new TypeError('The compressed data was not valid.');
  let at = 10;
  if (flags & 4) {
    if (bytes.length < at + 2) return null;
    at += 2 + bytes[at] + bytes[at + 1] * 256;
  }
  for (const bit of [8, 16]) {
    if (!(flags & bit)) continue;
    const end = bytes.indexOf(0, at);
    if (end === -1) return null;
    at = end + 1;
  }
  if (flags & 2) at += 2;
  return at <= bytes.length ? at : null;
}

class OneMemberGzip {
  constructor(format) {
    if (format !== 'gzip') throw new TypeError(`Unsupported format: ${format}`);
    let stored = Buffer.alloc(0);
    let given = 0;
    let ended = false;
    const inflate = (controller, last) => {
      const head = headerLength(stored);
      if (head === null) {
        if (last) throw new TypeError('The compressed data was not valid.');
        return;
      }
      let result;
      try {
        result = zlib.inflateRawSync(stored.subarray(head), { finishFlush: zlib.constants.Z_SYNC_FLUSH, info: true });
      } catch {
        throw new TypeError('The compressed data was not valid.');
      }
      const { buffer, engine } = result;
      if (buffer.length > given) controller.enqueue(new Uint8Array(buffer.subarray(given)));
      given = buffer.length;
      const used = head + engine.bytesWritten;
      // The deflate data ended when the engine left input unread or the trailer is whole.
      let complete = false;
      try {
        zlib.inflateRawSync(stored.subarray(head, used));
        complete = true;
      } catch { /* not at its end yet */ }
      if (!complete) {
        if (last) throw new TypeError('The compressed data was not valid.');
        return;
      }
      if (stored.length < used + 8) {
        if (last) throw new TypeError('The compressed data was not valid.');
        return;
      }
      const crc = stored.readUInt32LE(used);
      const size = stored.readUInt32LE(used + 4);
      if (crc !== zlib.crc32(buffer) || size !== buffer.length % 2 ** 32) throw new TypeError('The compressed data was not valid.');
      ended = true;
      if (stored.length > used + 8) throw new TypeError('Junk found after end of compressed data.');
    };
    const stream = new TransformStream({
      transform(chunk, controller) {
        if (ended) {
          if (chunk.length) throw new TypeError('Junk found after end of compressed data.');
          return;
        }
        stored = Buffer.concat([stored, Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength)]);
        inflate(controller, false);
      },
      flush(controller) {
        if (!ended) inflate(controller, true);
        if (!ended) throw new TypeError('The compressed data was not valid.');
      },
    });
    this.readable = stream.readable;
    this.writable = stream.writable;
  }
}

const nativeGzip = globalThis.DecompressionStream;
afterEach(() => {
  globalThis.DecompressionStream = nativeGzip;
  setLanguage("en");
  location.hash = "";
});
// the file work as a page's worker loads it, with the stand-in in place when asked for
async function fileWork(oneMember = false, options = undefined) {
  if (oneMember) globalThis.DecompressionStream = OneMemberGzip;
  vi.resetModules();
  const { createFileWork } = await import("../src/filework.js");
  const answers = [];
  const work = createFileWork((answer) => answers.push(answer), options);
  return { answers, open: async (file, language) => {
    await work.handle({ type: "open", files: [file], ...(language ? { language } : {}) });
    return answers.at(-1);
  }, handle: async (message) => { await work.handle(message); return answers.at(-1); } };
}

const S = "\x01";
const utf8 = (text) => new TextEncoder().encode(text);
function fixmsg(fields) {
  const body = fields.map(([tag, v]) => `${tag}=${v}${S}`).join("");
  const head = `8=FIX.4.4${S}9=${utf8(body).length}${S}`;
  let sum = 0;
  for (const b of utf8(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
const hb = (seq, text = "x") => fixmsg([[35, "0"], [49, "A"], [56, "B"], [34, seq], [52, "20261207-10:00:00"], [112, text]]);
function virtualFile(size, bytesAt, name = "long.log") {
  const reads = [];
  return { name, size, reads, slice: (start = 0, end = size) => { reads.push([start, end]); return { arrayBuffer: async () => bytesAt(start, end).buffer }; } };
}
const stored = (buffer, name = "x.log.gz") => {
  const bytes = new Uint8Array(buffer);
  return virtualFile(bytes.length, (start, end) => bytes.slice(start, end), name);
};
const gz = (text) => zlib.gzipSync(Buffer.from(text));

// ---------- a line longer than 256 MiB ----------

const MIB = 1_048_576;
// the ticket: after the refusal no read of the file goes beyond its first 335,544,320 bytes
const NO_FURTHER = LIMIT + 64 * MIB;
// A file that fails any read beyond NO_FURTHER, so that a build which reads on is told at once.
function guarded(size, bytesAt) {
  return virtualFile(size, (start, end) => {
    if (end > NO_FURTHER) throw new Error("read beyond the first 335,544,320 bytes");
    return bytesAt(start, end);
  });
}
// One mebibyte of the letter A, a line feed, a line of `LIMIT + extra` letters, a carriage return, one
// heartbeat and a line feed, then `rest` more letters.
function aroundTheLimit(extra, rest = 0) {
  const tail = utf8(`${hb(1)}\n`);
  const line = LIMIT + extra;
  const cr = MIB + 1 + line;
  return guarded(cr + 1 + tail.length + rest, (start, end) => {
    const bytes = new Uint8Array(end - start).fill(65);
    if (MIB >= start && MIB < end) bytes[MIB - start] = 10;
    if (cr >= start && cr < end) bytes[cr - start] = 13;
    for (let at = Math.max(start, cr + 1); at < Math.min(end, cr + 1 + tail.length); at++) bytes[at - start] = tail[at - cr - 1];
    return bytes;
  });
}
const furthest = (file) => Math.max(...file.reads.map(([, end]) => end));

// regression guard: passes before FXL-84 too (a build with a smaller limit, or one that counts wrongly, fails it)
test("a line of 268,435,456 bytes is read, counted from the last line end, LF or CR", async () => {
  const { open } = await fileWork();
  // were the line feed or the carriage return not a line end, or the line counted from the start of the
  // file, this would be a line longer than the limit
  expect(await open(aroundTheLimit(0))).toMatchObject({ type: "ready", messages: 1 });
});

test("one byte more and the file is refused with the page's text, and is not read to its end", async () => {
  const { open } = await fileWork();
  const file = aroundTheLimit(1, 128 * MIB);
  const refused = await open(file);
  expect(refused).toMatchObject({ type: "refused", reason: TOO_LONG, file: "long.log" });
  expect(refused.damaged).not.toBe(true);
  expect(furthest(file)).toBeLessThanOrEqual(NO_FURTHER);
  expect(await open(aroundTheLimit(1, 128 * MIB), "es")).toMatchObject({ type: "refused", reason: TOO_LONG_ES });
});

test("a long line in the middle of a real log, and a file of one line of 1 GiB", async () => {
  const { open } = await fileWork();
  const head = utf8(`${hb(1)}\n${hb(2)}\n`);
  const log = guarded(head.length + LIMIT + 1 + 128 * MIB, (start, end) => {
    const bytes = new Uint8Array(end - start).fill(65);
    for (let i = start; i < Math.min(end, head.length); i++) bytes[i - start] = head[i];
    return bytes;
  });
  expect(await open(log)).toMatchObject({ type: "refused", reason: TOO_LONG });
  const one = guarded(1024 * MIB, (start, end) => new Uint8Array(end - start).fill(65));
  expect(await open(one)).toMatchObject({ type: "refused", reason: TOO_LONG });
  expect(furthest(one)).toBeLessThanOrEqual(NO_FURTHER);
});

test("a gzip file that expands to one long line is refused with the same text", async () => {
  const { open } = await fileWork();
  const bytes = zlib.gzipSync(Buffer.alloc(LIMIT + 1, 65));
  expect(await open(stored(bytes))).toMatchObject({ type: "refused", reason: TOO_LONG });
  expect(await open(stored(bytes), "es")).toMatchObject({ type: "refused", reason: TOO_LONG_ES });
});

// ---------- an error nobody expected ----------

test("the file work tells an engine error in the page's words, in the language of the page", async () => {
  const { open } = await fileWork();
  const broken = virtualFile(100, () => { throw new RangeError("Invalid string length"); }, "broken.log");
  expect(await open(broken)).toEqual({ type: "failed", text: UNEXPECTED });
  expect(await open(broken, "es")).toEqual({ type: "failed", text: UNEXPECTED_ES });
  const late = virtualFile(100, () => { throw new Error("camera storage disconnected"); }, "late.gz");
  expect(await open(late)).toEqual({ type: "failed", text: UNEXPECTED });
});

// regression guard: passes before FXL-84 too
test("what the file work refuses in its own words keeps its text", async () => {
  const { handle } = await fileWork();
  expect(await handle({ type: "view" })).toEqual({ type: "failed", text: "No file is ready." });
  expect(await handle({ type: "open", files: [] })).toEqual({ type: "failed", text: "Open at least one file." });
  expect(await handle({ type: "bogus" })).toEqual({ type: "failed", text: "Unknown message type: bogus" });
});

// ---- the page, with a stand-in for Worker answered by hand ----
let workers = [];
let failPosts = false;
let failStart = false;
class FakeWorker {
  constructor() {
    if (failStart) throw new Error("SecurityError: engine text of the constructor");
    this.posted = [];
    this.terminated = false;
    this.onmessage = null;
    this.onerror = null;
    this.listeners = [];
    workers.push(this);
  }
  addEventListener(type, listener) { this.listeners.push([type, listener]); }
  postMessage(message) {
    if (failPosts) throw new Error("DataCloneError: engine text of the post");
    this.posted.push(message);
  }
  terminate() { this.terminated = true; }
  answer(data) {
    this.onmessage?.({ data });
    for (const [type, listener] of this.listeners) if (type === "message") listener({ data });
  }
  fail(message) {
    const event = { message, preventDefault() {} };
    this.onerror?.(event);
    for (const [type, listener] of this.listeners) if (type === "error") listener(event);
  }
}
const HTML = readFileSync("index.html", "utf8");
const q = (sel) => document.querySelector(sel);
const all = (sel) => [...document.querySelectorAll(sel)];
let hung = [];
for (const target of [document, document.documentElement, window]) {
  const add = target.addEventListener.bind(target);
  target.addEventListener = (type, listener, options) => {
    hung.push(() => target.removeEventListener(type, listener, options));
    add(type, listener, options);
  };
}
async function boot(hash = "", startFails = false) {
  for (const off of hung) off();
  hung = [];
  document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, "");
  workers = [];
  failPosts = false;
  failStart = startFails;
  globalThis.Worker = FakeWorker;
  window.Worker = FakeWorker;
  window.matchMedia = () => ({ matches: false, media: "", onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } });
  location.hash = hash;
  vi.resetModules();
  await import("../src/main.js");
}
function choose(...files) {
  const input = q("#file-input");
  Object.defineProperty(input, "files", { value: files, configurable: true });
  input.dispatchEvent(new Event("change", { bubbles: true }));
  return workers.at(-1);
}
function paste(log) {
  q("#paste").value = log;
  q("#decode-button").click();
}
const aFile = (name = "a.log") => stored(utf8(`${hb(1)}\n`), name);
const note = () => (q("#file-note").hidden ? null : q("#file-note").textContent);

test("the page tells a worker's error in its own words, not the engine's", async () => {
  for (const [hash, text] of [["", UNEXPECTED], ["#lang=es", UNEXPECTED_ES]]) {
    await boot(hash);
    choose(aFile()).fail("Uncaught RangeError: Invalid string length");
    expect(note()).toBe(text);
    expect(document.body.textContent).not.toContain("Invalid string length");
  }
});

test("the page tells an error of handing the files to the worker in its own words", async () => {
  for (const [hash, text] of [["", UNEXPECTED], ["#lang=es", UNEXPECTED_ES]]) {
    await boot(hash);
    failPosts = true;
    choose(aFile());
    expect(note()).toBe(text);
    expect(document.body.textContent).not.toContain("engine text");
    // the worker cannot be started, neither with the page nor when a file is opened
    await boot(hash, true);
    expect(note()).toBeNull();
    choose(aFile());
    expect(note()).toBe(text);
    expect(document.body.textContent).not.toContain("engine text");
  }
});

// ---------- every member of a gzip file ----------

test("with a one-member engine, a gzip file of several members is read whole", async () => {
  const { open } = await fileWork(true);
  const [a, b, c] = [1, 2, 3].map((seq) => gz(`${hb(seq)}\n`));
  const one = hb(1);
  const cases = {
    "one member": [Buffer.concat([a]), 1],
    "two members": [Buffer.concat([a, b]), 2],
    "three members": [Buffer.concat([a, b, c]), 3],
    "an empty member between two": [Buffer.concat([a, gz(""), b]), 2],
    "an empty member last": [Buffer.concat([a, b, gz("")]), 2],
    "one message stored across two members": [Buffer.concat([gz(one.slice(0, 20)), gz(`${one.slice(20)}\n${hb(2)}\n`)]), 2],
    "400 members": [Buffer.concat(Array.from({ length: 400 }, (_, i) => gz(`${hb(i + 1)}\n`))), 400],
  };
  for (const [name, [bytes, messages]] of Object.entries(cases)) {
    expect(await open(stored(bytes)), name).toMatchObject({ type: "ready", messages, bytes: bytes.length });
  }
});

test("members larger than what is fed to the engine at once, and members of other makes, are read whole", async () => {
  const { open, handle } = await fileWork(true);
  let seed = 7;
  const random = () => (seed = (seed * 1103515245 + 12345) >>> 0);
  const lines = (from, count) => Array.from({ length: count }, (_, i) => hb(from + i, `r${random()}${random()}${random()}`)).join("\n") + "\n";
  const big = [gz(lines(1, 20_000)), gz(lines(20_001, 20_000))];
  expect(big[0].length).toBeGreaterThan(200_000);
  expect(await open(stored(Buffer.concat(big)))).toMatchObject({ type: "ready", messages: 40_000 });
  // a member with a name in its header, a stored (not deflated) member, and a member whose data holds 1F 8B
  const named = Buffer.concat([Buffer.from([0x1f, 0x8b, 8, 8, 0, 0, 0, 0, 0, 3]), Buffer.from("a.log\0"), gz(`${hb(1)}\n`).subarray(10)]);
  const plain = zlib.gzipSync(Buffer.from(`${hb(2)}\n`), { level: 0 });
  const magic = zlib.gzipSync(Buffer.concat([Buffer.from(hb(3, "y")), Buffer.from("\n")]), { level: 0 });
  const withMagic = zlib.gzipSync(Buffer.from(`${hb(4, "\x1f\x8b\x08\x1f")}\n`, "latin1"), { level: 0 });
  expect(withMagic.includes(Buffer.from([0x1f, 0x8b]), 10)).toBe(true);
  const mixed = Buffer.concat([named, plain, withMagic, magic]);
  expect(await open(stored(mixed))).toMatchObject({ type: "ready", messages: 4, bytes: mixed.length });
  // and what is read is the log: the last card of the file is the last message
  const view = await handle({ type: "view", id: 1, view: { orderId: null, orderMessage: null, filters: {}, page: 1, orderPage: 1 } });
  expect(view.type).toBe("presented");
  expect(view.presented.cards).toHaveLength(4);
});

// regression guard: passes before FXL-84 too
test("with a one-member engine, damage in or after any member still refuses the file as damaged", async () => {
  const { open } = await fileWork(true);
  const [a, b] = [1, 2].map((seq) => gz(`${hb(seq)}\n`));
  const flipped = (member) => { const copy = Buffer.from(member); copy[copy.length - 6] ^= 0xff; return copy; };
  const cases = {
    "text after the member": Buffer.concat([a, Buffer.from("junk")]),
    "a member's first bytes and nothing else": Buffer.concat([a, Buffer.from([0x1f, 0x8b, 8, 0, 1, 2, 3])]),
    "one byte 1F": Buffer.concat([a, Buffer.from([0x1f])]),
    "a second member cut short": Buffer.concat([a, b.subarray(0, b.length - 5)]),
    "a second member with a wrong check": Buffer.concat([a, flipped(b)]),
    "a first member with a wrong check": Buffer.concat([flipped(a), b]),
    "a first member cut short in its last bytes, and a second": Buffer.concat([a.subarray(0, a.length - 3), b]),
    "a first member cut short in its data, and a second": Buffer.concat([a.subarray(0, a.length - 20), b]),
  };
  for (const [name, bytes] of Object.entries(cases)) {
    expect(await open(stored(bytes)), name).toMatchObject({ type: "refused", reason: "x.log.gz is damaged and cannot be read", damaged: true });
  }
});

// ---------- the note of an earlier file ----------

test("a pasted log takes away the note about a file that was refused before", async () => {
  await boot();
  choose(aFile()).answer({ type: "refused", reason: "a.log is not a text file", file: "a.log", bytes: 10, messages: 0 });
  expect(note()).toBe("a.log is not a text file");
  paste(hb(1));
  expect(all("#decode .card")).toHaveLength(1);
  expect(q("#file-note").hidden).toBe(true);
  expect(q("#file-note").textContent).toBe("");
});

test("and the note about a file that failed", async () => {
  await boot();
  choose(aFile()).answer({ type: "failed", text: UNEXPECTED });
  expect(note()).toBe(UNEXPECTED);
  paste(hb(1));
  expect(all("#decode .card")).toHaveLength(1);
  expect(q("#file-note").hidden).toBe(true);
  expect(q("#file-note").textContent).toBe("");
  // a worker that broke
  choose(aFile()).fail("boom");
  expect(note()).toBe(UNEXPECTED);
  paste(hb(2));
  expect(q("#file-note").hidden).toBe(true);
});

// ---------- counting stops one past the limit (AC-195) ----------

const TOO_LARGE = (bytes, messages) => `Log has ${bytes} bytes and ${messages} message candidates; split the log into smaller chunks.`;

test("a file of 900,000 messages: the count in the refusal stops at 500,001", async () => {
  const line = utf8("8=FIX.4.4|9=5|35=0|\n");
  const block = new Uint8Array(line.length * 4096);
  for (let at = 0; at < block.length; at += line.length) block.set(line, at);
  const bytesAt = (start, end) => {
    const bytes = new Uint8Array(end - start);
    for (let at = 0; at < bytes.length;) {
      const from = (start + at) % block.length;
      const part = block.subarray(from, Math.min(block.length, from + bytes.length - at));
      bytes.set(part, at);
      at += part.length;
    }
    return bytes;
  };
  const file = virtualFile(900_000 * line.length, bytesAt, "many.log");
  const { open } = await fileWork();
  const answer = await open(file);
  expect(answer.type).toBe("refused");
  expect(answer.messages).toBe(500_001);
  expect(answer.reason).toBe(TOO_LARGE(answer.bytes, 500_001));
  expect(answer.bytes).toBeLessThan(file.size);
});

test("one line of 600,000 messages: the same, at the end of the file", async () => {
  const one = utf8("8=FIX.4.4|9=5|35=0|10=000|");
  const block = new Uint8Array(one.length * 4096);
  for (let at = 0; at < block.length; at += one.length) block.set(one, at);
  const size = 600_000 * one.length;
  const file = virtualFile(size, (start, end) => {
    const bytes = new Uint8Array(end - start);
    for (let at = 0; at < bytes.length;) {
      const from = (start + at) % block.length;
      const part = block.subarray(from, Math.min(block.length, from + bytes.length - at));
      bytes.set(part, at);
      at += part.length;
    }
    return bytes;
  }, "oneline.log");
  const { open } = await fileWork();
  const answer = await open(file);
  expect(answer).toMatchObject({ type: "refused", bytes: size, messages: 500_001, reason: TOO_LARGE(size, 500_001) });
});

test("the piece reader and a pasted log stop counting in the same way", async () => {
  vi.resetModules();
  const { createPieceReader } = await import("../src/pieces.js");
  const { checkLimits } = await import("../src/limits.js");
  const { analyse } = await import("../src/interpret.js");
  const line = `${hb(1)}\n`;
  const reader = createPieceReader({ bytes: 1_000_000, messages: 5 });
  expect(reader.push(utf8(line.repeat(3))).refused).toBeNull();
  // two are left: the push of ten is counted up to the third of them
  expect(reader.push(utf8(line.repeat(10))).refused).toEqual({ bytes: line.length * 13, messages: 6, warning: TOO_LARGE(line.length * 13, 6) });
  const exact = createPieceReader({ bytes: 1_000_000, messages: 5 });
  expect(exact.push(utf8(line.repeat(5))).candidates).toHaveLength(5);
  expect(exact.end().refused).toBeNull();
  // a pasted log: 10,000 are read, 10,001 and more are refused as 10,001
  const tiny = "8=FIX.4.4|9=5|35=0|10=000|\n";
  for (const count of [10_001, 25_000]) {
    const text = tiny.repeat(count);
    expect(checkLimits(text)).toEqual({ ok: false, bytes: text.length, messages: 10_001, warning: TOO_LARGE(text.length, 10_001) });
    expect(analyse(text).limit).toEqual({ ok: false, bytes: text.length, messages: 10_001, warning: TOO_LARGE(text.length, 10_001) });
  }
  const fits = tiny.repeat(10_000);
  expect(checkLimits(fits)).toEqual({ ok: true, bytes: fits.length, messages: 10_000, warning: null });
  expect(analyse(fits).decoded.length + analyse(fits).errors.length).toBe(10_000);
});

// ---------- many gzip files: what is expanded before the read counts towards the byte limit (AC-196) ----------

test("eight gzip files and a limit of 20 MiB: refused as soon as the starts expanded pass the limit", async () => {
  // text that does not compress well, so that the start of a file is more than its first 65,536 bytes
  let state = 0x9e3779b9;
  const hex = "0123456789abcdef";
  const chars = [];
  for (let i = 0; i < 4_500_000; i++) {
    state ^= state << 13; state >>>= 0; state ^= state >>> 17; state ^= state << 5; state >>>= 0;
    chars.push(i % 81 === 80 ? "\n" : hex[state & 15]);
  }
  const packed = new Uint8Array(zlib.gzipSync(Buffer.from(chars.join("")), { level: 1 }));
  expect(packed.length).toBeGreaterThan(1_000_000);
  const eight = () => Array.from({ length: 8 }, (_, i) => virtualFile(packed.length, (start, end) => packed.slice(start, end), `part${i}.log.gz`));
  const limits = { bytes: 20 * MIB, messages: 500_000 };
  const files = eight();
  const { answers, handle } = await fileWork(false, { limits });
  await handle({ type: "open", files });
  // 4,194,304 bytes of each file are expanded to put the files in order: the sixth takes the total past 20 MiB
  const expanded = 6 * 4 * MIB;
  expect(answers.at(-1)).toEqual({ type: "refused", file: "8 files", bytes: expanded, messages: 0, reason: TOO_LARGE(expanded, 0) });
  // (the count says where the work stopped: a build that expands the start of all eight says 33,554,432)
  // in the language of the page
  const es = await fileWork(false, { limits });
  await es.handle({ type: "open", files: eight(), language: "es" });
  expect(es.answers.at(-1).reason).toBe(`El log tiene ${expanded} bytes y 0 posibles mensajes; div\u00eddalo en partes m\u00e1s peque\u00f1as.`);
  expect(es.answers.at(-1).file).toBe("8 archivos");
  // with the limit of the page the same files are read: 36,000,000 bytes are far below 1 GiB
  const whole = await fileWork();
  await whole.handle({ type: "open", files: eight() });
  expect(whole.answers.at(-1)).toMatchObject({ type: "ready", bytes: 8 * packed.length });
  // files that are not gzip do not count: nothing of them is kept
  const plain = Array.from({ length: 8 }, (_, i) => virtualFile(4_500_000, (start, end) => new Uint8Array(end - start).fill(65), `plain${i}.log`));
  const open = await fileWork(false, { limits: { bytes: 40 * MIB, messages: 500_000 } });
  await open.handle({ type: "open", files: plain });
  expect(open.answers.at(-1)).toMatchObject({ type: "ready", bytes: 8 * 4_500_000 });
});
