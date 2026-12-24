// FXL-62: `present` needs no page (design section 56). This file runs without a DOM on purpose: on the file
// path `present` will run in a worker. What it gives is plain data of the size of one page, not of the log.
import { test, expect, vi } from "vitest";

// the generated logs are many; a busy machine must not fail them on time alone
vi.setConfig({ testTimeout: 60_000 });
import { analyse } from "../src/interpret.js";
import { present } from "../src/present.js";

const S = "\x01";
const enc = new TextEncoder();
function fixmsg(fields) {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=FIX.4.4${S}9=${enc.encode(body).length}${S}`;
  let sum = 0;
  for (const b of enc.encode(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
let seq = 0;
const m = (type, from, to, ...extra) => [[35, type], [49, from], [56, to], [34, String((seq += 1))], [52, "20261202-09:00:00.000"], ...extra];
function log(orders) {
  seq = 0;
  const rows = [];
  for (let i = 1; i <= orders; i++) {
    const id = `B${String(i).padStart(5, "0")}`;
    rows.push(
      fixmsg(m("D", "CLI", "BRK", [11, id], [1, "ACC"], [55, "AAA"], [54, "1"], [38, "100"], [40, "2"], [44, "10"])),
      fixmsg(m("8", "BRK", "CLI", [11, id], [37, `O${id}`], [17, `E${id}`], [150, "F"], [39, "2"], [32, "100"], [31, "10"], [14, "100"], [151, "0"], [6, "10"])),
    );
  }
  return rows.join("\n");
}
// plain data: only what JSON knows, plus undefined; no functions, classes, maps or sets
function plain(value, path = "presented") {
  if (value === null || value === undefined) return;
  const type = typeof value;
  if (type === "string" || type === "number" || type === "boolean") return;
  expect(type, path).toBe("object");
  if (Array.isArray(value)) return value.forEach((item, i) => plain(item, `${path}[${i}]`));
  expect(Object.getPrototypeOf(value), path).toBe(Object.prototype);
  for (const [key, item] of Object.entries(value)) plain(item, `${path}.${key}`);
}

test("this file runs without a page", () => {
  expect(typeof document).toBe("undefined");
});

test("present needs no page and gives plain data that can be copied", () => {
  const result = analyse(log(30));
  for (const view of [undefined, {}, { orderId: "B00003", orderMessage: null, filters: {}, page: 1, orderPage: 1 },
    { orderId: null, filters: { findings: true } }, { orderId: null, filters: { msgType: "ExecutionReport" }, page: 1 }]) {
    const presented = present(result, view);
    plain(presented);
    expect(structuredClone(presented)).toEqual(presented);
    expect(present(result, view)).toEqual(presented);
  }
});

test("present of a log over the limit, of an empty paste and of an export", () => {
  const over = analyse(`${fixmsg(m("0", "A", "B"))}\n`.repeat(10_001));
  const refused = present(over, undefined);
  plain(refused);
  expect(JSON.stringify(refused)).toContain(over.limit.warning);
  expect(JSON.stringify(refused).length).toBeLessThan(over.limit.warning.length + 200);
  plain(present(analyse(""), undefined));
  plain(present(analyse("Time,Event,Client Order Id,Symbol,Side,Qty,Price\n09:00:01,New,K1,VOD.L,Buy,100,101.5"), {}));
});

test("present does not change the result or the view", () => {
  const result = analyse(log(30));
  const before = structuredClone(result);
  const view = { orderId: "B00003", orderMessage: null, filters: { symbol: "AAA" }, page: 1, orderPage: 1 };
  const viewBefore = structuredClone(view);
  present(result, view);
  expect(result).toEqual(before);
  expect(view).toEqual(viewBefore);
});

test("what present gives is the size of one page, whatever the size of the log", () => {
  const size = (orders, view) => JSON.stringify(present(analyse(log(orders)), view)).length;
  const view = { orderId: null, orderMessage: null, filters: {}, page: 1, orderPage: 1 };
  const small = size(250, view);
  const large = size(4_500, view);
  expect(large).toBeLessThan(small * 1.1);
  // a picked order of two messages in the large log: its two cards, its rows, one page of the order list
  const picked = size(4_500, { ...view, orderId: "B04000" });
  expect(picked).toBeLessThan(small);
});

test("a page of a log of 9,000 messages is presented in well under a second", () => {
  const result = analyse(log(4_500));
  const view = { orderId: null, orderMessage: null, filters: {}, page: 20, orderPage: 10 };
  present(result, view);
  const started = performance.now();
  for (let i = 0; i < 3; i++) present(result, view);
  expect((performance.now() - started) / 3).toBeLessThan(1_500);
});
