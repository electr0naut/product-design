// FXL-61: a log read in pieces of bytes (PRD v3.0 AC-108, AC-111; design sections 53 and 54).
// The whole log framed at once is the oracle; counts are computed here, independently of the product.
import { test, expect } from "vitest";
import { splitMessages, checkMessage } from "../src/framing.js";
import { createPieceReader, PIECE_BYTES, FILE_LIMITS } from "../src/pieces.js";

const SOH = "\x01";
// one character per byte
const textOf = (bytes) => Array.from(bytes, (b) => String.fromCharCode(b)).join("");
const bytesOf = (text) => Uint8Array.from(text, (c) => c.charCodeAt(0));
const utf8 = (text) => textOf(new TextEncoder().encode(text));

// a message whose counts are right for its bytes; `text` already has one character per byte
function build(fields, sep = SOH, fix = {}) {
  const body = fields.map(([t, v]) => `${t}=${v}${SOH}`).join("");
  const length = fix.length ?? body.length;
  const head = `8=FIX.4.4${SOH}9=${length}${SOH}`;
  const sum = fix.sum ?? [...head + body].reduce((a, c) => a + c.charCodeAt(0), 0) % 256;
  return (head + body + `10=${String(sum).padStart(3, "0")}${SOH}`).replaceAll(SOH, sep);
}
const HB = (seq, text = "x") => [[35, "0"], [49, "A"], [56, "B"], [34, String(seq)], [58, text]];

function whole(text) {
  return splitMessages(text).map((c) => ({
    number: c.number,
    offset: c.start,
    length: c.end - c.start,
    fields: c.fields,
    error: checkMessage(c, text, { bytes: true }),
  }));
}
function lineAt(text, offset) {
  let line = 1;
  for (let i = 0; i < offset; i++) {
    if (text[i] === "\n" || (text[i] === "\r" && text[i + 1] !== "\n")) line++;
  }
  return line;
}
// read `text` cut at the given sizes (the last size repeats); every result is kept
function read(text, sizes, limits) {
  const reader = limits ? createPieceReader(limits) : createPieceReader();
  const bytes = bytesOf(text);
  const results = [];
  for (let at = 0, i = 0; at < bytes.length; i++) {
    const size = sizes[Math.min(i, sizes.length - 1)];
    results.push(reader.push(bytes.slice(at, at + size)));
    at += size;
  }
  results.push(reader.end());
  return { reader, results, candidates: results.flatMap((r) => r.candidates) };
}
// `column` comes with FXL-64 and is tested there
const plain = (candidates) => candidates.map(({ line, column, ...rest }) => rest);

function random(seed) {
  let s = seed >>> 0;
  return (n) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return Math.floor((s / 4294967296) * n);
  };
}
function generated(seed) {
  const rnd = random(seed);
  const pick = (list) => list[rnd(list.length)];
  const seps = [SOH, "|", "^A", "<SOH>"];
  const words = ["x", "plain text", "Soci\xe9t\xe9", utf8("Société"), "\x80\x93\x9f", "a=b", "8=F", "10=1"];
  const parts = [];
  for (let n = 0, count = 5 + rnd(40); n < count; n++) {
    const sep = pick(seps);
    const kind = rnd(12);
    let line;
    if (kind < 5) line = build(HB(n, pick(words)), sep);
    else if (kind === 5) line = build(HB(n), sep, { length: 3 });
    else if (kind === 6) line = build(HB(n), sep, { sum: 7 });
    else if (kind === 7) line = build(HB(n), sep) + build(HB(n + 1), sep);
    else if (kind === 8) line = `09:00:0${rnd(10)} out: ` + build(HB(n, pick(words)), sep) + " trailing";
    else if (kind === 9) line = build(HB(n), "|").replace("8=FIX.4.4|9=", "9=").replace("9=", "");
    else if (kind === 10) line = pick(["", "", "noise without a message", "8=FIX", "8=FIX.4.4|9=5|35=0", "35=0|10=000|"]);
    else line = build(HB(n), sep).slice(0, 10 + rnd(30));
    parts.push(line + pick(["\n", "\n", "\r\n", "\r", "\n\n", "\r\r", "\r\n\r\n"]));
  }
  let text = parts.join("");
  if (rnd(2)) text = text.replace(/[\r\n]+$/, "");
  return { text, rnd };
}

test("the piece size and the limits for a file", () => {
  expect(PIECE_BYTES).toBe(4_194_304);
  expect(FILE_LIMITS).toEqual({ bytes: 1_073_741_824, messages: 500_000 });
});

test("a log pushed whole and ended gives what the whole log gives", () => {
  const text = [build(HB(1)), build(HB(2), "|"), "noise", build(HB(3), "^A", { sum: 1 })].join("\n") + "\n";
  const { candidates } = read(text, [text.length]);
  expect(candidates.length).toBe(3);
  expect(plain(candidates)).toEqual(whole(text));
  expect(candidates.map((c) => c.error?.rule ?? null)).toEqual([null, null, "checksum"]);
});

test("generated logs cut at one byte give what the whole log gives", () => {
  for (let seed = 1; seed <= 25; seed++) {
    const { text } = generated(seed);
    expect(plain(read(text, [1]).candidates), `seed ${seed}`).toEqual(whole(text));
  }
});

test("generated logs cut at generated sizes give what the whole log gives", () => {
  for (let seed = 100; seed < 400; seed++) {
    const { text, rnd } = generated(seed);
    const sizes = Array.from({ length: 1 + rnd(30) }, () => 1 + rnd(1 + rnd(200)));
    const got = read(text, sizes).candidates;
    expect(plain(got), `seed ${seed}`).toEqual(whole(text));
    expect(got.map((c) => c.line), `seed ${seed}`).toEqual(got.map((c) => lineAt(text, c.offset)));
  }
});

test("generated logs have candidates of every kind", () => {
  const rules = new Set();
  let valid = 0;
  for (let seed = 100; seed < 400; seed++) {
    for (const c of whole(generated(seed).text)) c.error ? rules.add(c.error.rule) : valid++;
  }
  expect(valid).toBeGreaterThan(1000);
  for (const rule of ["no_begin_string", "header_order", "missing_checksum", "body_length", "checksum"]) {
    expect(rules.has(rule), rule).toBe(true);
  }
});

test("numbers run over the whole log and no candidate is given twice", () => {
  const text = Array.from({ length: 40 }, (_, i) => build(HB(i + 1), "|")).join("\r\n") + "\r\n";
  for (const size of [1, 7, 64, 333, text.length]) {
    const { candidates, results } = read(text, [size]);
    expect(candidates.map((c) => c.number), `size ${size}`).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));
    expect(results.at(-1).candidates, `size ${size}`).toEqual([]);
  }
});

test("offset, length and line of each candidate, and field positions in the whole log", () => {
  const first = build(HB(1), "|");
  const second = build(HB(2), "|");
  const third = build(HB(3));
  const text = `header line\r\n${first}\r\n\r\nlog: ${second} ${third}\rtail`;
  for (const size of [1, 5, 50, text.length]) {
    const { candidates } = read(text, [size]);
    expect(candidates.map((c) => [c.number, c.offset, c.line]), `size ${size}`).toEqual([
      [1, 13, 2],
      [2, 13 + first.length + 4 + 5, 4],
      [3, 13 + first.length + 4 + 5 + second.length + 1, 4],
    ]);
    expect(candidates[0].length).toBe(first.length);
    expect(text.slice(candidates[2].offset, candidates[2].offset + candidates[2].length)).toBe(third);
    for (const c of candidates) {
      for (const f of c.fields) expect(text.startsWith(`${f.tag}=${f.value}`, f.position)).toBe(true);
    }
  }
});

test("lines are counted by LF, CR LF and CR, also when a CR LF is cut in two", () => {
  const m = (n) => build(HB(n), "|");
  const text = `${m(1)}\r\n${m(2)}\r${m(3)}\n\n\r\r\n${m(4)}`;
  const cut = m(1).length + 1;
  for (const sizes of [[cut, 1, 400], [cut], [1], [3], [text.length]]) {
    expect(read(text, sizes).candidates.map((c) => c.line), `sizes ${sizes}`).toEqual([1, 2, 3, 7]);
  }
});

test("a message cut anywhere inside is one candidate, given once its line is complete", () => {
  const message = build(HB(1, "a long value ".repeat(20)));
  const text = `${message}\n${build(HB(2))}\n`;
  for (let cut = 1; cut < message.length; cut += 17) {
    const reader = createPieceReader();
    const bytes = bytesOf(text);
    expect(reader.push(bytes.slice(0, cut)), `cut ${cut}`).toEqual({ candidates: [], refused: null });
    const rest = reader.push(bytes.slice(cut));
    expect(rest.candidates.map((c) => [c.number, c.error]), `cut ${cut}`).toEqual([[1, null], [2, null]]);
    expect(reader.end()).toEqual({ candidates: [], refused: null });
  }
});

test("a log without any line break is framed at the end", () => {
  const text = build(HB(1), "|") + build(HB(2), "|") + build(HB(3), "|");
  const { results, candidates } = read(text, [10]);
  expect(results.slice(0, -1).every((r) => r.candidates.length === 0)).toBe(true);
  expect(plain(candidates)).toEqual(whole(text));
  expect(candidates.length).toBe(3);
});

test("a last message without a line break after it comes with end", () => {
  const text = `${build(HB(1))}\n${build(HB(2))}`;
  const reader = createPieceReader();
  expect(reader.push(bytesOf(text)).candidates.map((c) => c.number)).toEqual([1]);
  expect(reader.end().candidates.map((c) => [c.number, c.error])).toEqual([[2, null]]);
});

test("a CR at the end of a piece waits for what follows it", () => {
  const one = build(HB(1), "|");
  const reader = createPieceReader();
  expect(reader.push(bytesOf(`${one}\r`)).candidates).toEqual([]);
  const next = reader.push(bytesOf(`\n${build(HB(2), "|")}\r${build(HB(3), "|")}\r`));
  // the cut is after the last line feed; what follows it has no line feed yet and waits
  expect(next.candidates.map((c) => [c.number, c.line])).toEqual([[1, 1]]);
  const third = reader.push(bytesOf("x"));
  expect(third.candidates.map((c) => [c.number, c.line])).toEqual([[2, 2], [3, 3]]);
  expect(reader.end()).toEqual({ candidates: [], refused: null });
});

test("an empty log, and empty pieces", () => {
  const reader = createPieceReader();
  expect(reader.end()).toEqual({ candidates: [], refused: null });
  const other = createPieceReader();
  expect(other.push(new Uint8Array(0))).toEqual({ candidates: [], refused: null });
  expect(other.push(bytesOf(`${build(HB(1))}\n`)).candidates.length).toBe(1);
  expect(other.push(new Uint8Array(0))).toEqual({ candidates: [], refused: null });
  expect(other.end()).toEqual({ candidates: [], refused: null });
});

test("every byte value comes through as one character with that code", () => {
  const all = Array.from({ length: 256 }, (_, b) => b).filter((b) => b !== 1 && b !== 10 && b !== 13);
  const value = textOf(all);
  const text = `${build(HB(1, value))}\n`;
  const { candidates } = read(text, [9]);
  expect(candidates.length).toBe(1);
  expect(candidates[0].error).toBe(null);
  const got = candidates[0].fields.find((f) => f.tag === 58).value;
  expect(Array.from(got, (c) => c.charCodeAt(0))).toEqual(all);
});

test("lengths are checked on the bytes: text in UTF-8 and text in single bytes are both right", () => {
  const single = build(HB(1, "Soci\xe9t\xe9 G\xe9n\xe9rale"), "|");
  const multi = build(HB(2, utf8("Société Générale")), "|");
  expect(multi.length).toBe(single.length + 4);
  const { candidates } = read(`${single}\n${multi}\n`, [11]);
  expect(candidates.map((c) => c.error)).toEqual([null, null]);
  expect(candidates[1].fields.find((f) => f.tag === 58).value).toBe(utf8("Société Générale"));
});

test("a file whose BodyLength counts characters where the bytes are UTF-8 is wrong", () => {
  const body = HB(1, utf8("Société"));
  const right = build(body, "|");
  const length = Number(right.match(/\|9=(\d+)\|/)[1]);
  const wrong = build(body, "|", { length: length - 2 });
  const { candidates } = read(`${wrong}\n`, [5]);
  expect(candidates[0].error.rule).toBe("body_length");
  expect(candidates[0].error.text).toBe(
    `Message 1: BodyLength (9) says ${length - 2}, actual ${length} at position ${wrong.indexOf("9=") + 1}`);
});

test("checkMessage with bytes counts one per character and never as UTF-8", () => {
  const text = "8=FIX.4.4|9=16|35=0|34=1|58=é|10=000|";
  const sum = (bytes) => bytes.reduce((a, b) => a + b, 0) % 256;
  const wire = (t) => t.slice(0, t.indexOf("10=")).replaceAll("|", SOH);
  const asUtf8 = text.replace("10=000", `10=${String(sum([...new TextEncoder().encode(wire(text))])).padStart(3, "0")}`);
  const [c] = splitMessages(asUtf8);
  expect(checkMessage(c, asUtf8)).toBe(null);
  expect(checkMessage(c, asUtf8, {})).toBe(null);
  expect(checkMessage(c, asUtf8, { bytes: false })).toBe(null);
  expect(checkMessage(c, asUtf8, { bytes: true })).toEqual({
    number: 1, position: 11, rule: "body_length", text: "Message 1: BodyLength (9) says 16, actual 15 at position 11",
  });
  const single = "8=FIX.4.4|9=15|35=0|34=1|58=é|10=000|";
  const asSingle = single.replace("10=000", `10=${String(sum([...wire(single)].map((ch) => ch.charCodeAt(0)))).padStart(3, "0")}`);
  const [d] = splitMessages(asSingle);
  expect(checkMessage(d, asSingle, { bytes: true })).toBe(null);
  expect(checkMessage(d, asSingle)).toBe(null);
});

test("checkMessage with bytes reports a wrong CheckSum counted on the bytes", () => {
  const good = build(HB(1, "\xe9"), "|");
  const bad = build(HB(1, "\xe9"), "|", { sum: (Number(good.slice(-4, -1)) + 1) % 256 });
  const [c] = splitMessages(bad);
  expect(checkMessage(c, bad, { bytes: true })).toEqual({
    number: 1, position: bad.indexOf("10=") + 1, rule: "checksum",
    text: `Message 1: CheckSum mismatch at position ${bad.indexOf("10=") + 1}`,
  });
});

test("an error carries the number and the place in the whole log", () => {
  const text = `${build(HB(1), "|")}\n${build(HB(2), "|")}\n${build(HB(3), "|", { sum: 3 })}\n`;
  const at = text.lastIndexOf("10=") + 1;
  for (const size of [1, 40, text.length]) {
    const { candidates } = read(text, [size]);
    expect(candidates[2].error, `size ${size}`).toEqual({
      number: 3, position: at, rule: "checksum", text: `Message 3: CheckSum mismatch at position ${at}`,
    });
  }
});

test("more messages than the limit: refused at once, with the figures so far, and nothing given", () => {
  const line = `${build(HB(1), "|")}\n`;
  const reader = createPieceReader({ bytes: 1_000_000, messages: 5 });
  expect(reader.push(bytesOf(line.repeat(5))).refused).toBe(null);
  const over = reader.push(bytesOf(line.repeat(3)));
  expect(over.candidates).toEqual([]);
  expect(over.refused).toEqual({
    bytes: line.length * 8,
    messages: 8,
    warning: `Log has ${line.length * 8} bytes and 8 message candidates; split the log into smaller chunks.`,
  });
  expect(reader.push(bytesOf(line))).toEqual(over);
  expect(reader.end()).toEqual(over);
});

test("exactly the limit of messages is read; one more with end is refused", () => {
  const line = `${build(HB(1), "|")}\n`;
  const at = createPieceReader({ bytes: 1_000_000, messages: 5 });
  expect(at.push(bytesOf(line.repeat(5))).candidates.length).toBe(5);
  expect(at.end()).toEqual({ candidates: [], refused: null });
  const over = createPieceReader({ bytes: 1_000_000, messages: 5 });
  over.push(bytesOf(line.repeat(5) + line.trimEnd()));
  const end = over.end();
  expect(end.candidates).toEqual([]);
  expect(end.refused.messages).toBe(6);
  expect(end.refused.bytes).toBe(line.length * 6 - 1);
});

test("more bytes than the limit: refused on the piece that passes it, before any line break", () => {
  const reader = createPieceReader({ bytes: 100, messages: 5 });
  expect(reader.push(bytesOf("a".repeat(100)))).toEqual({ candidates: [], refused: null });
  const over = reader.push(bytesOf("b"));
  expect(over).toEqual({
    candidates: [],
    refused: { bytes: 101, messages: 0, warning: "Log has 101 bytes and 0 message candidates; split the log into smaller chunks." },
  });
  expect(reader.end()).toEqual(over);
});

test("exactly the limit of bytes is read", () => {
  const line = `${build(HB(1), "|")}\n`;
  const reader = createPieceReader({ bytes: line.length * 2, messages: 5 });
  expect(reader.push(bytesOf(line)).candidates.length).toBe(1);
  expect(reader.push(bytesOf(line)).candidates.length).toBe(1);
  expect(reader.end()).toEqual({ candidates: [], refused: null });
});

test("a piece over the byte limit gives none of its messages", () => {
  const line = `${build(HB(1), "|")}\n`;
  const reader = createPieceReader({ bytes: line.length + 5, messages: 5 });
  const over = reader.push(bytesOf(line.repeat(2)));
  expect(over.candidates).toEqual([]);
  expect(over.refused.bytes).toBe(line.length * 2);
  expect(over.refused.messages).toBe(0);
});

test("two readers do not share anything", () => {
  const a = createPieceReader();
  const b = createPieceReader();
  a.push(bytesOf(`${build(HB(1))}\n${build(HB(2))}`));
  expect(b.push(bytesOf(`${build(HB(9), "|")}\n`)).candidates.map((c) => [c.number, c.offset, c.line])).toEqual([[1, 0, 1]]);
  expect(a.end().candidates.map((c) => c.number)).toEqual([2]);
});

test("a piece of the full size with 20,000 messages is framed in good time", () => {
  const line = `${build(HB(1, "x".repeat(150)), "|")}\n`;
  const count = Math.floor(PIECE_BYTES / line.length);
  const piece = bytesOf(line.repeat(count));
  expect(count).toBeGreaterThan(20_000);
  const reader = createPieceReader();
  const started = performance.now();
  const got = reader.push(piece);
  const more = reader.push(piece);
  const elapsed = performance.now() - started;
  expect(got.candidates.length).toBe(count);
  expect(more.candidates.at(-1).number).toBe(count * 2);
  expect(more.candidates.at(-1).offset).toBe(piece.length * 2 - line.length);
  expect(more.candidates.at(-1).line).toBe(count * 2);
  expect(got.candidates.every((c) => c.error === null)).toBe(true);
  expect(elapsed).toBeLessThan(20_000);
}, 60000); // the limit is the 20 seconds above, not the runner's five
