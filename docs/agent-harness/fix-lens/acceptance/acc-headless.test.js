// FXL-30: a line that looks like FIX and has no BeginString is a malformed message (PRD v2.0 AC-073, the
// validation's finding FL-12; design v2.0 section 20). Expected values follow from the texts built here.
import { test, expect } from "vitest";
import { analyse } from "../src/interpret.js";
import { splitMessages, checkMessage } from "../src/framing.js";
import { checkLimits } from "../src/limits.js";

const S = "\x01";
function fixmsg(begin, fields) {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${new TextEncoder().encode(body).length}${S}`;
  const sum = [...new TextEncoder().encode(head + body)].reduce((a, b) => a + b, 0) % 256;
  return (head + body + `10=${String(sum).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
const T = "20261128-10:00:00.000";
const LOGON = fixmsg("FIX.4.4", [[35, "A"], [49, "CLI"], [56, "BRK"], [34, "1"], [52, T], [98, "0"], [108, "30"]]);
const ORDER = fixmsg("FIX.4.4", [[35, "D"], [49, "CLI"], [56, "BRK"], [34, "2"], [52, T], [11, "A1"], [55, "ACME"], [54, "1"], [60, T], [38, "100"], [40, "1"]]);
const BEAT = fixmsg("FIX.4.4", [[35, "0"], [49, "CLI"], [56, "BRK"], [34, "3"], [52, T]]);
const HEADLESS = ORDER.slice(ORDER.indexOf("|") + 1); // the order without its 8=FIX.4.4 field
const one = (line) => analyse(line);

test("the fixture of FL-12: the order without BeginString is the second message, malformed", () => {
  expect(HEADLESS.startsWith("9=")).toBe(true);
  const text = [LOGON, HEADLESS, BEAT].join("\n");
  const r = analyse(text);
  const at = LOGON.length + 2;
  expect(r.messages.map((m) => m.number)).toEqual([1, 3]);
  expect(r.errors).toEqual([{ number: 2, position: at, rule: "no_begin_string", text: `Message 2: no BeginString at position ${at}` }]);
  expect(r.decoded.map((d) => d.number)).toEqual([1, 3]);
});

test("the candidate is the whole line and has no fields", () => {
  const text = `${LOGON}\r\n${HEADLESS}\r\n${BEAT}`;
  const c = splitMessages(text);
  expect(c.length).toBe(3);
  const start = LOGON.length + 2;
  expect(c[1]).toEqual({ number: 2, start, end: start + HEADLESS.length, fields: [] });
  expect(text.slice(c[1].start, c[1].end)).toBe(HEADLESS);
  expect(checkMessage(c[1], text).rule).toBe("no_begin_string");
  expect(checkMessage(c[0], text)).toBeNull();
  expect(checkMessage(c[2], text)).toBeNull();
});

test("one character of 8=FIX damaged", () => {
  for (const line of [ORDER.replace("8=FIX", "8=FIY"), ORDER.replace("8=FIX", "8-FIX"), ORDER.replace("8=FIX", "B=FIX"), ORDER.replace("8=FIX.4.4", "8=fix.4.4")]) {
    const r = one(line);
    expect([line, r.messages.length, r.errors.map((e) => e.rule)]).toEqual([line, 0, ["no_begin_string"]]);
    expect(r.errors[0].position).toBe(1);
  }
});

test("each of the four delimiter forms, with and without the last delimiter, with text before and spaces after", () => {
  for (const form of ["|", S, "^A", "<SOH>"]) {
    const line = HEADLESS.replaceAll("|", form);
    const bare = line.slice(0, -form.length);
    for (const text of [line, bare, `${line}  \t`, `${bare} `, `2026-11-28 10:00:00.000 OUT ${line}`, `IN: ${bare}`]) {
      const r = one(text);
      expect([text, r.errors.map((e) => [e.rule, e.position, e.number])]).toEqual([text, [["no_begin_string", 1, 1]]]);
      expect(splitMessages(text)[0].end).toBe(text.length);
    }
  }
});

test("MsgType may be the first thing on the line", () => {
  expect(one("35=0|49=A|56=B|10=123|").errors.map((e) => e.rule)).toEqual(["no_begin_string"]);
  expect(one("35=0|10=000|").errors.map((e) => e.rule)).toEqual(["no_begin_string"]);
});

test("lines that are not messages stay ordinary text", () => {
  const lines = [
    "hello world", "", "   ", "9=5|49=A|56=B|10=123|", "135=D|49=A|10=123|", "x35=D|10=123|", "35=D|x10=123|", "35=D|110=123|",
    "35=D|10=12|", "35=D|10=1234|", "35=D|10=12a|", "35=D 10=123", "hello 35=D world 10=123|", "10=123|35=D|", "35=D|10=123|x",
    "35=D|10=123||", "35=D|10=123|^A", "35=D,10=123", "35 = D|10 = 123|", "448=FIXCLIENT|35=0|", "log 98=FIX.4.4|9=5|35=0|",
  ];
  for (const line of lines) {
    const r = one(line);
    expect([line, r.messages.length, r.errors.length, splitMessages(line).length]).toEqual([line, 0, 0, 0]);
  }
  const r = analyse(lines.join("\n"));
  expect([r.messages.length, r.errors.length]).toEqual([0, 0]);
});

test("a line that holds a candidate is read as before, whatever else is on it", () => {
  const text = `35=0|10=000| ${BEAT}`;
  const r = analyse(text);
  expect([r.messages.length, r.errors.length]).toEqual([1, 0]);
  expect(r.messages[0].start).toBe(text.indexOf("8=FIX"));
  const two = analyse(`${BEAT} 35=0|10=000|\n${BEAT}`);
  expect([two.messages.length, two.errors.length]).toEqual([2, 0]);
  const broken = analyse("8=FIX.4.4|9=5|35=0|");
  expect(broken.errors.map((e) => e.rule)).toEqual(["missing_checksum"]);
});

test("messages are numbered in the order of the log, headless lines included", () => {
  const text = [HEADLESS, LOGON, "noise", HEADLESS, `${BEAT}${BEAT}`, HEADLESS].join("\n");
  const r = analyse(text);
  expect(r.messages.map((m) => m.number)).toEqual([2, 4, 5]);
  expect(r.errors.map((e) => [e.number, e.rule])).toEqual([[1, "no_begin_string"], [3, "no_begin_string"], [6, "no_begin_string"]]);
  expect(splitMessages(text).map((c) => c.number)).toEqual([1, 2, 3, 4, 5, 6]);
  const starts = splitMessages(text).map((c) => c.start);
  expect(starts).toEqual([...starts].sort((a, b) => a - b));
});

test("headless lines count towards the limit of 10,000 messages", () => {
  const line = "35=0|49=A|56=B|10=123|";
  const at = Array.from({ length: 10000 }, () => line).join("\n");
  expect(checkLimits(at).ok).toBe(true);
  expect(analyse(at).errors.length).toBe(10000);
  const over = analyse(`${at}\n${line}`);
  expect([over.ok, over.limit.messages, over.errors.length]).toEqual([false, 10001, 0]);
});

test("10,000 lines of plain text are still quick", () => {
  const text = Array.from({ length: 10000 }, (_, i) => `2026-11-28 10:00:00 line ${i} 35=x and 10=12 or so|`).join("\n");
  const t0 = performance.now();
  const r = analyse(text);
  expect([r.messages.length, r.errors.length]).toEqual([0, 0]);
  expect(performance.now() - t0).toBeLessThan(1000);
});
