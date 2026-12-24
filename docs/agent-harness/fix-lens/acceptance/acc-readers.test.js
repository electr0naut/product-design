// @vitest-environment jsdom
// FXL-46: readers (PRD v2.0 US-019, AC-100, AC-102, AC-105; design v2.0 sections 33, 34 and 36).
// A second reader is written here and added to the list, to show that the core and the page take any reader.
// Runs from the repo root.
import { test, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { analyse, reanalyse } from "../src/interpret.js";
import { READERS, readerFor } from "../src/readers/index.js";
import { render } from "../src/render.js";

const S = "\x01";
const enc = new TextEncoder();
function fixmsg(begin, fields, sep = "|") {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${enc.encode(body).length}${S}`;
  let sum = 0;
  for (const b of enc.encode(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, sep);
}
const hb = (seq, sep) => fixmsg("FIX.4.4", [[35, "0"], [49, "CLI"], [56, "BRK"], [34, String(seq)], [52, `20261129-10:00:0${seq}`]], sep);
const FIX = [hb(1), hb(2), hb(4)].join("\n");

// A reader for lines of the form "ROW <id> <symbol> <qty>": every line is a new buy order.
const rowsReader = {
  id: "rows", name: "Rows export", noun: ["row", "rows"], empty: "No rows found in the pasted text.",
  detect: (text) => (text.startsWith("ROW ") ? 0.5 : 0),
  read(text, options = {}) {
    const decoded = text.split("\n").filter((line) => line.startsWith("ROW ")).map((line, i) => {
      const [, id, symbol, qty] = line.split(" ");
      return {
        number: i + 1, label: `Message ${i + 1}: Order`, head: { time: null, from: "DESK", to: null, seq: null },
        order: { kind: "new", report: false, client: "DESK", executor: null, clOrdId: id, origClOrdId: null, orderId: null, execId: null, execRefId: null,
          symbol, side: "buy", orderQty: qty, price: null, lastQty: null, lastPx: null, cumQty: null, leavesQty: null, avgPx: null, account: null,
          shown: { side: "Buy", type: null, status: null }, counts: true },
        filterValues: { symbol },
        fields: [{ name: "Id", value: id, enumName: null, known: true, link: true }, { name: "Symbol", value: symbol, enumName: null, known: true }],
      };
    });
    return { ok: true, limit: { ok: true }, reader: { id: this.id, name: this.name, noun: this.noun, empty: this.empty }, options,
      has: { sequence: false, sessions: false, findings: false, groups: false }, filters: [{ key: "symbol", label: "Symbol" }],
      messages: [], errors: [], decoded, timeline: [], pairs: [], sessions: [] };
  },
};
const ROWS = "ROW K1 VOD.L 100\nROW K2 BP.L 5\nROW K3 VOD.L 20";
async function withRows(list, run) {
  list.push(rowsReader);
  try { return await run(); } finally { list.splice(list.indexOf(rowsReader), 1); }
}

test("the list of readers holds the FIX reader, with the keys of a reader", () => {
  const fix = READERS.find((r) => r.id === "fix");
  expect(fix).toBeDefined();
  expect(fix).toMatchObject({ id: "fix", name: "FIX log", noun: ["message", "messages"] });
  expect([typeof fix.detect, typeof fix.read]).toEqual(["function", "function"]);
});

test("the FIX reader recognises FIX with each delimiter and nothing else", () => {
  const fix = READERS.find((r) => r.id === "fix");
  expect(fix.detect(hb(1))).toBe(1);
  expect(fix.detect(hb(1, S))).toBe(1);
  expect(fix.detect(hb(1, "^A"))).toBe(1);
  expect(fix.detect(hb(1, "<SOH>"))).toBe(1);
  expect(fix.detect(`2026-11-29 10:00:00 INFO out: ${hb(1)}`)).toBe(1);
  expect(fix.detect("")).toBe(0);
  expect(fix.detect("time,symbol,side,clordid\n10:00,VOD.L,buy,C1")).toBe(0);
  expect(fix.detect("8=FIX is how a message starts")).toBe(0);
});

test("the FIX reader looks at the first 4,096 characters only", () => {
  const fix = READERS.find((r) => r.id === "fix");
  expect(fix.detect("x".repeat(4000) + "\n" + hb(1))).toBe(1);
  expect(fix.detect("x".repeat(4096) + "\n" + hb(1))).toBe(0);
});

test("the FIX reader's read gives what analyse gives for a FIX log", () => {
  const fix = READERS.find((r) => r.id === "fix");
  // FXL-57: analyse adds the orders to what the reader gives.
  const { orders, ...reading } = analyse(FIX);
  expect(fix.read(FIX, {})).toEqual(reading);
  expect(orders).toEqual([]);
  expect(analyse(FIX, {}, "fix")).toEqual(analyse(FIX));
  expect(analyse(FIX).reader).toMatchObject({ id: "fix", name: "FIX log" });
  expect(analyse(FIX).timeline.map((e) => e.name)).toContain("SequenceGap");
});

test("text that no reader recognises is read as FIX, with the result of today", () => {
  expect(readerFor("nothing here").id).toBe("fix");
  const r = analyse("nothing here");
  expect(r).toMatchObject({ ok: true, messages: [], errors: [], decoded: [], timeline: [], pairs: [], sessions: [] });
  expect(r.reader.id).toBe("fix");
  // FIX that starts after the first 4,096 characters is not recognised, and is still read as FIX.
  const late = analyse("x".repeat(5000) + "\n" + FIX);
  expect(late.reader.id).toBe("fix");
  expect(late.decoded.length).toBe(3);
});

test("a second reader is chosen when it is the surest, and FIX when FIX is", async () => {
  await withRows(READERS, () => {
    expect(readerFor(ROWS).id).toBe("rows");
    expect(readerFor(FIX).id).toBe("fix");
    expect(readerFor("ROW K1 X 1\n" + FIX).id).toBe("fix");
    const r = analyse(ROWS);
    expect(r.reader.id).toBe("rows");
    expect(r.decoded.map((d) => d.order.clOrdId)).toEqual(["K1", "K2", "K3"]);
  });
  expect(readerFor(ROWS).id).toBe("fix");
});

test("a reader that is named is used, whatever the text looks like, and gets the options", async () => {
  await withRows(READERS, () => {
    expect(readerFor(FIX, "rows").id).toBe("rows");
    expect(analyse(FIX, {}, "rows").decoded).toEqual([]);
    expect(analyse(ROWS, { a: 1 }, "rows").options).toEqual({ a: 1 });
    expect(analyse(ROWS, {}, "fix").reader.id).toBe("fix");
    expect(readerFor(ROWS, "no-such-reader").id).toBe("rows");
  });
});

test("reanalyse asks the reading's own reader; one that cannot read again gives the reading back", async () => {
  await withRows(READERS, () => {
    const r = analyse(ROWS);
    expect(reanalyse(r, { anything: 1 })).toBe(r);
  });
  const two = [
    fixmsg("FIX.4.4", [[35, "A"], [49, "CLI"], [56, "BRK"], [50, "D1"], [34, "1"], [52, "20261129-10:00:01"], [98, "0"], [108, "30"]]),
    fixmsg("FIX.4.4", [[35, "A"], [49, "CLI"], [56, "BRK"], [50, "D2"], [34, "1"], [52, "20261129-10:00:02"], [98, "0"], [108, "30"]]),
  ].join("\n");
  const r = analyse(two);
  expect(r.sessions.length).toBe(2);
  const one = reanalyse(r, { [r.pairs[0].key]: "comp" });
  expect(one.sessions.length).toBe(1);
  expect(one.reader.id).toBe("fix");
  expect(one).toEqual(analyse(two, { [r.pairs[0].key]: "comp" }));
});

const HTML = readFileSync("index.html", "utf8");
const page = () => { document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, ""); };
const q = (sel) => document.querySelector(sel);
const texts = (sel) => [...document.querySelectorAll(sel)].map((n) => n.textContent.trim());

test("the page draws the second reader's reading: its name, its rows, its orders, its filter and the summary", async () => {
  await withRows(READERS, () => {
    page();
    render(analyse(ROWS), { orderId: null, orderMessage: null, filters: {}, page: 1 }, {});
    expect(q("#summary .stats span.reader").textContent).toBe("Rows export");
    expect(texts("#summary .stats .stat")).toEqual(["3 rows", "3 valid", "0 malformed", "3 orders"]);
    // Per symbol: buy orders, bought, average, sell orders, sold, average, net. No row is a fill.
    expect(texts("#summary table.trade-table tbody td")).toEqual(["BP.L", "1", "0", "–", "0", "0", "–", "0", "VOD.L", "2", "0", "–", "0", "0", "–", "0"]);
    expect(texts("#summary .filters label.filter > span")).toEqual(["Symbol"]);
    expect(texts("#decode > article.card button.order-link")).toEqual(["K1", "K2", "K3"]);
    expect(q("#summary div.sessions")).toBeNull();
  });
});

test("the page, from paste to cards: the reader is chosen from the text and named on the strip", async () => {
  page();
  window.matchMedia = () => ({ matches: false, media: "", onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } });
  vi.resetModules();
  const fresh = await import("../src/readers/index.js");
  await withRows(fresh.READERS, async () => {
    await import("../src/main.js");
    q("#paste").value = ROWS;
    q("#decode-button").click();
    expect(q("#summary .stats span.reader").textContent).toBe("Rows export");
    expect(texts("#decode > article.card .card-head .num")).toEqual(["#1", "#2", "#3"]);
    q("#decode > article.card button.order-link").click();
    expect(texts("#decode > article.card .card-head .num")).toEqual(["#1"]);
    expect(q("#summary .order-story strong").textContent).toBe("K1");
    q("#paste").value = FIX;
    q("#decode-button").click();
    expect(q("#summary .stats span.reader").textContent).toBe("FIX log");
    expect(texts("#summary .stats .stat")).toEqual(["3 messages", "3 valid", "0 malformed", "1 sequence gap", "0 orders"]);
    expect(q("#summary div.sessions")).not.toBeNull();
  });
});

const source = (name) => readFileSync(`src/${name}.js`, "utf8");
const imports = (text) => [...text.matchAll(/(?:from|import)\s*["']([^"']+)["']/g)].map((m) => m[1]);

test("the layers: analyse reaches the readers through readers/index, which imports the two readers", () => {
  expect(imports(source("interpret")).sort()).toEqual(["./orderbook.js", "./orders.js", "./readers/index.js"]);
  expect(imports(source("readers/index")).sort()).toEqual(["./delimited.js", "./fix.js"]);
});

test("the layers: the FIX reader imports the FIX modules and the limits, and nothing of the core or the page", () => {
  const banned = ["../orders.js", "../summary.js", "../filters.js", "../paging.js", "../render.js", "../main.js", "../interpret.js", "./index.js"];
  const found = imports(source("readers/fix"));
  expect(found.filter((path) => banned.includes(path))).toEqual([]);
  expect(found).toEqual(expect.arrayContaining(["../framing.js", "../facts.js"]));
  for (const name of ["facts", "framing", "decode", "validate", "groups", "execution", "sessions", "timeline", "dictionary"]) {
    expect([name, imports(source(name)).filter((path) => /orders|summary|filters|paging|render|main|interpret|readers/.test(path))]).toEqual([name, []]);
  }
});
