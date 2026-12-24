// @vitest-environment jsdom
// FXL-71: search a pasted log by text, tag=value or message number (design sections 68 and 69, the paste path;
// PRD AC-120, AC-053, AC-054, AC-060, AC-061). `parseQuery` and `matches` are tested as the design names them;
// they live in `src/filters.js` (no `src/search.js`). The search as a filter is tested through
// `render(result, view, handlers, pasteText)` with `view.search` and the pasted text (design section 68), and the box, which `index.html` holds just before `#summary`,
// through `src/main.js`. Every expected number is the place of a message written here.
// Runs from the repo root.
import { test, expect, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { analyse } from "../src/interpret.js";
import { render } from "../src/render.js";
import { parseQuery, matches } from "../src/filters.js";

// 450 messages are drawn several times in some tests: a busy machine must not fail them on time alone
vi.setConfig({ testTimeout: 120_000 });

const S = "\x01";
const enc = new TextEncoder();
// a message with BodyLength and CheckSum over SOH, written with SOH (raw) or with `|`
function fixraw(fields) {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=FIX.4.4${S}9=${enc.encode(body).length}${S}`;
  let sum = 0;
  for (const b of enc.encode(head + body)) sum += b;
  return head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`;
}
const fixmsg = (fields) => fixraw(fields).replaceAll(S, "|");
const broken = (line) => line.replace(/10=\d{3}\|$/, "10=999|");

const HTML = readFileSync("index.html", "utf8");
const page = () => { document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, ""); };
async function boot() {
  page();
  window.matchMedia = () => ({ matches: false, media: "", onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } });
  vi.resetModules();
  await import("../src/main.js");
}
const q = (sel) => document.querySelector(sel);
const all = (sel) => [...document.querySelectorAll(sel)];
const texts = (sel) => all(sel).map((n) => n.textContent.trim());
const draw = (result, view, text, handlers = {}) => { page(); render(result, view, handlers, text); };
const cardNums = () => texts("#decode > article.card .card-head .num");
const rowNums = () => texts("#timeline li.event .num");
const malformedCards = () => all("#decode > article.card.malformed").length;
const stat = () => texts("#summary .stats .stat")[0];
const orderCaptions = () => texts("#summary .order-table tbody tr td:first-child");
const tradeSymbols = () => texts("#summary .trade-table tbody tr td:first-child");
// the pagers of the messages: the element of AC-058 with no other class than `pager`
const messagePagers = () => all("nav.pager").filter((n) => n.classList.length === 1);
const messageLabels = () => messagePagers().map((n) => n.querySelector("span.page-info").textContent);
const nums = (...list) => list.map((n) => `#${n}`);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

const AT = "20261205-10:00:00";
let seqs = {};
const head = (type, from, to) => [[35, type], [49, from], [56, to], [34, String((seqs[from] = (seqs[from] ?? 0) + 1))], [52, AT]];
const order = (id, symbol) => [...head("D", "CLI", "BRK"), [11, id], [55, symbol], [54, "1"], [38, "100"], [40, "2"], [44, "10"]];
const fill = (id, symbol) => [...head("8", "BRK", "CLI"), [11, id], [37, `O${id}`], [17, `E${id}`], [150, "F"], [39, "2"], [55, symbol],
  [54, "1"], [32, "100"], [31, "10"], [14, "100"], [151, "0"], [6, "10"]];
const beat = (...extra) => [...head("0", "CLI", "BRK"), ...extra];

// LOG: eleven messages, one of them malformed.
//  1 order C1 VOD.L          2 its fill (BRK to CLI), VOD.L
//  3 order C2 BP.L           4 its fill, BP.L
//  5 heartbeat with 55=vod   6 heartbeat with 155=VOD   7 heartbeat with 55=VOD
//  8 a market data request whose group holds 55=BP.L, then 55=VOD.L
//  9 malformed (wrong CheckSum), holding 55=VOD.L and Needle
// 10 heartbeat with 58=Needle in the hay
// 11 order C3 whose 35=D and 55=VOD.L are adjacent
seqs = {};
const LINES = [
  fixmsg(order("C1", "VOD.L")),
  fixmsg(fill("C1", "VOD.L")),
  fixmsg(order("C2", "BP.L")),
  fixmsg(fill("C2", "BP.L")),
  fixmsg(beat([55, "vod"])),
  fixmsg(beat([155, "VOD"])),
  fixmsg(beat([55, "VOD"])),
  fixmsg([...head("V", "CLI", "BRK"), [262, "R1"], [263, "0"], [264, "0"], [267, "1"], [269, "0"], [146, "2"], [55, "BP.L"], [55, "VOD.L"]]),
  broken(fixmsg(beat([55, "VOD.L"], [58, "Needle"]))),
  fixmsg(beat([58, "Needle in the hay"])),
  fixmsg([[35, "D"], [55, "VOD.L"], [49, "CLI"], [56, "BRK"], [34, "90"], [52, AT], [11, "C3"], [54, "2"], [38, "5"], [40, "1"]]),
];
const LOG = LINES.join("\n");
const RESULT = analyse(LOG);
const searched = (search, extra = {}) => draw(RESULT, { orderId: null, orderMessage: null, filters: {}, page: 1, orderPage: 1, ...extra, search }, LOG);

test("FXL-71 the log of this file reads as written: ten valid messages and one malformed", () => {
  expect(RESULT.decoded.map((m) => m.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 10, 11]);
  expect(RESULT.errors.map((e) => e.number)).toEqual([9]);
  // and a search narrows it: without one every message is a card
  searched(undefined);
  expect(cardNums()).toEqual(nums(...range(1, 11)));
  searched("needle");
  expect(cardNums()).toEqual(nums(10));
});

test("FXL-71 AC1 parseQuery: null for empty or blank, number for #digits, field for digits=value, text otherwise, trimmed", () => {
  expect(parseQuery("")).toBeNull();
  expect(parseQuery("   ")).toBeNull();
  expect(parseQuery(" \t ")).toBeNull();
  expect(parseQuery("#12")).toEqual({ kind: "number", number: 12 });
  expect(parseQuery("  #12  ")).toEqual({ kind: "number", number: 12 });
  expect(parseQuery("55=VOD.L")).toEqual({ kind: "field", tag: 55, value: "VOD.L" });
  expect(parseQuery(" 55=VOD.L ")).toEqual({ kind: "field", tag: 55, value: "VOD.L" });
  expect(parseQuery("58=a=b")).toEqual({ kind: "field", tag: 58, value: "a=b" });
  for (const text of ["#12a", "=5", "55=", "12", "#", "# 12", "vod.l", "|55=VOD.L|"]) {
    expect(parseQuery(text), text).toEqual({ kind: "text", text });
  }
  expect(parseQuery("  needle  ")).toEqual({ kind: "text", text: "needle" });
});

test("FXL-71 AC2 AC3 AC4 matches: text without ASCII case, field exact with its value, number by the message", () => {
  const text = "8=FIX.4.4|9=30|35=D|55=VOD.L|155=VOD|58=Needle|10=000|";
  expect(matches(parseQuery("vod.l"), text, 1)).toBe(true);
  expect(matches(parseQuery("NEEDLE"), text, 1)).toBe(true);
  expect(matches(parseQuery("35=D|55=VOD.L"), text, 1)).toBe(true);
  expect(matches(parseQuery("haystack"), text, 1)).toBe(false);
  expect(matches(parseQuery("55=VOD.L"), text, 1)).toBe(true);
  expect(matches(parseQuery("155=VOD"), text, 1)).toBe(true);
  expect(matches(parseQuery("55=VOD"), text, 1)).toBe(false);
  expect(matches(parseQuery("55=vod.l"), text, 1)).toBe(false);
  expect(matches(parseQuery("58=Need"), text, 1)).toBe(false);
  // the first and the last field are fields too
  expect(matches(parseQuery("8=FIX.4.4"), text, 1)).toBe(true);
  expect(matches(parseQuery("10=000"), text, 1)).toBe(true);
  expect(matches(parseQuery("#7"), text, 7)).toBe(true);
  expect(matches(parseQuery("#7"), text, 8)).toBe(false);
  expect(matches(parseQuery("#7"), "8=FIX.4.4|58=#7|10=000|", 70)).toBe(false);
});

test("FXL-71 AC2 a text search finds a message whose text holds it, without ASCII case", () => {
  searched("vod.l");
  expect(cardNums()).toEqual(nums(1, 2, 8, 11));
  searched("VOD.L");
  expect(cardNums()).toEqual(nums(1, 2, 8, 11));
  searched("needle IN THE");
  expect(cardNums()).toEqual(nums(10));
  // a plain number is text: 155 is written in message 6 only
  searched("155");
  expect(cardNums()).toEqual(nums(6));
  searched("no such text anywhere");
  expect(cardNums()).toEqual([]);
});

test("FXL-71 AC2 `|` stands for the delimiter: adjacent fields are found in SOH, |, ^A and <SOH> logs", () => {
  const adjacent = [[35, "D"], [55, "VOD.L"], [49, "CLI"], [56, "BRK"], [34, "1"], [52, AT], [11, "A1"], [54, "1"], [38, "5"], [40, "1"]];
  const apart = [[35, "D"], [49, "CLI"], [56, "BRK"], [34, "2"], [52, AT], [55, "VOD.L"], [11, "A2"], [54, "1"], [38, "5"], [40, "1"]];
  for (const delimiter of [S, "|", "^A", "<SOH>"]) {
    const text = [fixraw(adjacent), fixraw(apart)].map((m) => m.replaceAll(S, delimiter)).join("\n");
    const result = analyse(text);
    expect(result.errors, JSON.stringify(delimiter)).toEqual([]);
    expect(result.decoded.length).toBe(2);
    for (const search of ["35=D|55=VOD.L", "|35=d|55=vod.l|", "|55=VOD.L|49=CLI|"]) {
      draw(result, { orderId: null, filters: {}, page: 1, search }, text);
      expect(cardNums(), `${JSON.stringify(delimiter)} ${search}`).toEqual(nums(1));
    }
    draw(result, { orderId: null, filters: {}, page: 1, search: "|55=VOD.L|11=A2|" }, text);
    expect(cardNums()).toEqual(nums(2));
    draw(result, { orderId: null, filters: {}, page: 1, search: "55=VOD.L" }, text);
    expect(cardNums()).toEqual(nums(1, 2));
  }
});

test("FXL-71 AC3 tag=value: the exact value, case included, wherever the field is in the message", () => {
  searched("55=VOD");
  expect(cardNums()).toEqual(nums(7));
  searched("55=vod");
  expect(cardNums()).toEqual(nums(5));
  searched("155=VOD");
  expect(cardNums()).toEqual(nums(6));
  // message 8 holds 55=VOD.L as the second 55 of its group
  searched("55=VOD.L");
  expect(cardNums()).toEqual(nums(1, 2, 8, 11));
  searched("55=BP.L");
  expect(cardNums()).toEqual(nums(3, 4, 8));
  searched("58=Needle");
  expect(cardNums()).toEqual([]);
  searched("58=Needle in the hay");
  expect(cardNums()).toEqual(nums(10));
});

test("FXL-71 AC4 #N finds message N and nothing else; past the end nothing, with the words of the filters", () => {
  searched("#7");
  expect(cardNums()).toEqual(nums(7));
  expect(rowNums()).toEqual(nums(7));
  searched("#11");
  expect(cardNums()).toEqual(nums(11));
  searched("#99");
  expect(cardNums()).toEqual([]);
  expect(all("#decode > article.card").length).toBe(0);
  expect(q("#decode p.empty").textContent).toBe("No messages match the current filters.");
  expect(stat()).toBe("0 of 11 messages");
  // the malformed message 9 is never found, not even by its number
  searched("#9");
  expect(all("#decode > article.card").length).toBe(0);
  expect(q("#decode p.empty").textContent).toBe("No messages match the current filters.");
});

test("FXL-71 AC5 a search narrows the strip, timeline, cards, order list and trading summary, and hides malformed messages", () => {
  searched(undefined);
  expect(orderCaptions().length).toBe(3);
  expect(tradeSymbols()).toEqual(["BP.L", "VOD.L"]);
  expect(malformedCards()).toBe(1);
  searched("55=BP.L");
  expect(cardNums()).toEqual(nums(3, 4, 8));
  expect(rowNums().every((n) => ["#3", "#4", "#8"].includes(n))).toBe(true);
  expect(rowNums()).toContain("#3");
  expect(stat()).toBe("3 of 11 messages");
  expect(orderCaptions()).toEqual(["C2 · OC2"]);
  expect(tradeSymbols()).toEqual(["BP.L"]);
  expect(malformedCards()).toBe(0);
  // the malformed message 9 holds Needle: it is not shown
  searched("needle");
  expect(cardNums()).toEqual(nums(10));
  expect(malformedCards()).toBe(0);
  expect(stat()).toBe("1 of 11 messages");
  expect(orderCaptions()).toEqual([]);
  // with a search Clear filters is offered, as for any filter
  expect(all("#summary button.clear-filters").length).toBe(1);
});

test("FXL-71 AC5 a search combines with the other filters and with a picked order: both apply", () => {
  searched("55=BP.L", { filters: { senderCompId: "BRK" } });
  expect(cardNums()).toEqual(nums(4));
  expect(stat()).toBe("1 of 11 messages");
  expect(tradeSymbols()).toEqual(["BP.L"]);
  searched("vod.l", { filters: { senderCompId: "CLI" } });
  expect(cardNums()).toEqual(nums(1, 8, 11));
  searched("vod.l", { filters: { senderCompId: "NOBODY" } });
  expect(cardNums()).toEqual([]);
  searched("55=VOD.L", { orderId: "C1" });
  expect(cardNums()).toEqual(nums(1, 2));
  searched("#2", { orderId: "C1" });
  expect(cardNums()).toEqual(nums(2));
  searched("#3", { orderId: "C1" });
  expect(cardNums()).toEqual([]);
});

// ---- the box on the page, through src/main.js ----

// 450 heartbeats: those whose place is not a multiple of three say `needle <n>` (300 of them), the others
// say `hay <n>`. Three malformed messages with `needle` stand at places 5, 99 and 298. 453 in all.
function bigLog() {
  seqs = {};
  const lines = [];
  let n = 0;
  for (let i = 1; i <= 450; i++) {
    lines.push(fixmsg(beat([58, i % 3 ? `needle ${i}` : `hay ${i}`])));
    n += 1;
    if (n === 4 || n === 98 || n === 297) {
      lines.push(broken(fixmsg(beat([58, "needle broken"]))));
      n += 1;
    }
  }
  return lines.join("\n");
}
const BIG = bigLog();
const BIG_NEEDLES = (() => {
  const found = [];
  let n = 0;
  for (let i = 1; i <= 450; i++) {
    n += 1;
    if (i % 3) found.push(n);
    if (n === 4 || n === 98 || n === 297) n += 1;
  }
  return found;
})();

async function decoded(text) {
  await boot();
  q("#paste").value = text;
  q("#decode-button").click();
}
const box = () => q("#search");
const findButton = () => q("#search-form button#find");
function typeInto(input, text) {
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}
// typing in the box and pressing Find
function find(text) {
  typeInto(box(), text);
  findButton().click();
}
// typing in the box and pressing Enter in it
function enter(text) {
  const input = box();
  typeInto(input, text);
  for (const type of ["keydown", "keypress"]) {
    input.dispatchEvent(new KeyboardEvent(type, { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
  }
  input.dispatchEvent(new Event("search", { bubbles: true }));
  if (input.form) input.form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  input.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
}

test("FXL-71 the page holds form#search-form just before #summary: the label Search, the box #search and the button Find", async () => {
  await boot();
  const form = q("#search-form");
  expect(form).not.toBeNull();
  expect(form.localName).toBe("form");
  // part of the page, not of what render draws: before #summary, outside it, ahead of the order tools
  expect(form.closest("#summary")).toBeNull();
  expect(form.compareDocumentPosition(q("#summary")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  const tools = q("#order-tools");
  if (tools) expect(form.compareDocumentPosition(tools) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  let next = form.nextElementSibling;
  while (next && next.id === "order-tools") next = next.nextElementSibling;
  expect(next?.id).toBe("summary");
  const input = box();
  expect(input).not.toBeNull();
  expect(form.contains(input)).toBe(true);
  expect(input.localName).toBe("input");
  expect(input.type).toBe("search");
  expect(input.maxLength).toBe(200);
  expect(input.getAttribute("placeholder")).toBe("text, tag=value or #number");
  expect(input.value).toBe("");
  const label = [...form.querySelectorAll("label")].find((l) => l.htmlFor === "search" || l.contains(input));
  expect(label).toBeTruthy();
  expect(label.textContent.trim().startsWith("Search")).toBe(true);
  const button = findButton();
  expect(button).not.toBeNull();
  expect(button.localName).toBe("button");
  expect(button.textContent.trim()).toBe("Find");
  // the box is disabled while no log is shown
  expect(input.disabled).toBe(true);
  q("#paste").value = LOG;
  q("#decode-button").click();
  expect(input.disabled).toBe(false);
  expect(button.disabled).toBe(false);
  // render draws none of it: the summary holds no second box or button
  expect(all("#search").length).toBe(1);
  expect(all("#find").length).toBe(1);
  expect(q("#summary #search, #summary #find, #summary #search-form")).toBeNull();
  expect(all("#summary button").some((b) => b.textContent.trim() === "Find")).toBe(false);
});

test("FXL-71 Find and Enter set the search; the box keeps the search in effect; an empty box removes it", async () => {
  await decoded(LOG);
  find("vod.l");
  expect(cardNums()).toEqual(nums(1, 2, 8, 11));
  expect(box().value).toBe("vod.l");
  expect(stat()).toBe("4 of 11 messages");
  enter("55=VOD");
  expect(cardNums()).toEqual(nums(7));
  expect(box().value).toBe("55=VOD");
  enter("#3");
  expect(cardNums()).toEqual(nums(3));
  // an empty box: every message again, the malformed one at its place
  find("");
  expect(cardNums()).toEqual(nums(...range(1, 11)));
  expect(all("#decode > article.card")[8].classList.contains("malformed")).toBe(true);
  expect(box().value).toBe("");
  expect(all("#summary button.clear-filters").length).toBe(0);
  // blank is empty
  find("   ");
  expect(cardNums().length).toBe(11);
});

test("FXL-71 AC5 with the box: the pages count only the messages found, and malformed messages are not shown", async () => {
  await decoded(BIG);
  expect(messageLabels()[0]).toBe("Messages 1 to 200 of 453");
  find("needle");
  expect(messageLabels()).toEqual(["Messages 1 to 200 of 300 shown", "Messages 1 to 200 of 300 shown"]);
  expect(stat()).toBe("300 of 453 messages");
  expect(cardNums()).toEqual(nums(...BIG_NEEDLES.slice(0, 200)));
  expect(malformedCards()).toBe(0);
  messagePagers()[0].querySelector("button.page-next").click();
  expect(messageLabels()[0]).toBe("Messages 201 to 300 of 300 shown");
  expect(cardNums()).toEqual(nums(...BIG_NEEDLES.slice(200)));
  expect(rowNums()).toEqual(nums(...BIG_NEEDLES.slice(200)));
  expect(malformedCards()).toBe(0);
  // the box shows the search in effect after a page change
  expect(box().value).toBe("needle");
  // and combined with another filter
  const select = all("#summary div.filters label.filter").find((l) => l.querySelector("span")?.textContent === "SenderCompID").querySelector("select");
  select.selectedIndex = [...select.options].findIndex((o) => o.textContent === "CLI");
  select.dispatchEvent(new Event("change", { bubbles: true }));
  expect(messageLabels()[0]).toBe("Messages 1 to 200 of 300 shown");
  expect(box().value).toBe("needle");
});

test("FXL-71 setting, changing and clearing a search each go back to the first page", async () => {
  await decoded(BIG);
  messagePagers()[0].querySelector("button.page-next").click();
  expect(messageLabels()[0]).toBe("Messages 201 to 400 of 453");
  find("needle");
  expect(messageLabels()[0]).toBe("Messages 1 to 200 of 300 shown");
  messagePagers()[0].querySelector("button.page-last").click();
  expect(messageLabels()[0]).toBe("Messages 201 to 300 of 300 shown");
  find("NEEDLE 1");
  // needle 1, needle 10 to 19 but not 12 or 15 or 18, needle 100 to 199 not multiples of three, ...
  const expected = BIG_NEEDLES.filter((n) => {
    const i = n - (n > 4) - (n > 98) - (n > 297);
    return String(i).startsWith("1");
  });
  expect(expected.length).toBeGreaterThan(50);
  expect(expected.length).toBeLessThan(200);
  expect(cardNums()).toEqual(nums(...expected));
  expect(messagePagers().length).toBe(0);
  find("needle");
  messagePagers()[0].querySelector("button.page-next").click();
  expect(messageLabels()[0]).toBe("Messages 201 to 300 of 300 shown");
  find("");
  expect(messageLabels()[0]).toBe("Messages 1 to 200 of 453");
  expect(cardNums()).toEqual(nums(...range(1, 200)));
});

test("FXL-71 AC6 Clear filters removes the search and empties the box; every message is shown again at its place", async () => {
  await decoded(LOG);
  const select = all("#summary div.filters label.filter").find((l) => l.querySelector("span")?.textContent === "SenderCompID").querySelector("select");
  select.selectedIndex = [...select.options].findIndex((o) => o.textContent === "CLI");
  select.dispatchEvent(new Event("change", { bubbles: true }));
  find("vod.l");
  expect(cardNums()).toEqual(nums(1, 8, 11));
  q("#summary button.clear-filters").click();
  expect(box().value).toBe("");
  expect(cardNums()).toEqual(nums(...range(1, 11)));
  expect(all("#decode > article.card")[8].classList.contains("malformed")).toBe(true);
  expect(stat()).toBe("11 messages");
  expect(all("#summary button.clear-filters").length).toBe(0);
  // a search alone is cleared too
  find("#7");
  expect(cardNums()).toEqual(nums(7));
  q("#summary button.clear-filters").click();
  expect(box().value).toBe("");
  expect(cardNums().length).toBe(11);
  expect(malformedCards()).toBe(1);
  // a new log removes the search and empties the box
  find("needle");
  expect(cardNums()).toEqual(nums(10));
  q("#paste").value = LOG;
  q("#decode-button").click();
  expect(box().value).toBe("");
  expect(cardNums().length).toBe(11);
  expect(all("#summary button.clear-filters").length).toBe(0);
});

test("FXL-71 parseQuery and matches live in src/filters.js, with no DOM, no file access, no request and no storage; no src/search.js", () => {
  expect(existsSync("src/search.js")).toBe(false);
  const source = readFileSync("src/filters.js", "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "");
  expect(source).not.toMatch(/\bdocument\b|\bwindow\b|querySelector|\bfetch\b|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts/);
  expect(source).not.toMatch(/localStorage|sessionStorage|indexedDB|\bcaches\b|FileReader|arrayBuffer|\bBlob\b/);
  expect(source).toMatch(/export\s+(function\s+parseQuery|const\s+parseQuery|\{[^}]*parseQuery)/);
  expect(source).toMatch(/export\s+(function\s+matches|const\s+matches|\{[^}]*matches)/);
  // no other module of src defines them again
  for (const name of ["present.js", "filework.js", "main.js", "render.js"]) {
    const other = readFileSync(`src/${name}`, "utf8");
    expect(other, name).not.toMatch(/function\s+(parseQuery|matches)\b|(const|let)\s+(parseQuery|matches)\s*=/);
  }
});
