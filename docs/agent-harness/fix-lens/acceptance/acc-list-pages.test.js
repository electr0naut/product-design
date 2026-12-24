// @vitest-environment jsdom
// FXL-73: the sessions table and the trading summary a page at a time (design section 70; PRD AC-121, AC-058,
// AC-061). The logs are built here: one heartbeat per session for the sessions, one order and its fill per
// symbol for the trading summary. The page runs `src/main.js` on `index.html`; a few views are drawn with
// `render`. Runs from the repo root.
import { test, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { analyse } from "../src/interpret.js";
import { render } from "../src/render.js";

// hundreds of rows drawn several times: a busy machine must not fail them on time alone
vi.setConfig({ testTimeout: 120_000 });

const S = "\x01";
const enc = new TextEncoder();
function fixmsg(fields) {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=FIX.4.4${S}9=${enc.encode(body).length}${S}`;
  let sum = 0;
  for (const b of enc.encode(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
const HTML = readFileSync("index.html", "utf8");
const page = () => { document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, ""); };
async function boot() {
  page();
  window.matchMedia = () => ({ matches: false, media: "", onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } });
  vi.resetModules();
  await import("../src/main.js");
}
async function decoded(text) {
  await boot();
  q("#paste").value = text;
  q("#decode-button").click();
}
const q = (sel) => document.querySelector(sel);
const all = (sel) => [...document.querySelectorAll(sel)];
const texts = (sel) => all(sel).map((n) => n.textContent.trim());
const press = (node) => node.click();
const two = (n) => String(n).padStart(2, "0");
const timeOf = (i) => `20261205-${two(9 + Math.floor(i / 3600))}:${two(Math.floor(i / 60) % 60)}:${two(i % 60)}`;
const pad = (n, w) => String(n).padStart(w, "0");

const sessionPager = () => q("#summary nav.pager.session-pager");
const tradePager = () => q("#summary nav.pager.trade-pager");
const info = (pager) => pager?.querySelector("span.page-info")?.textContent ?? null;
const disabled = (pager) => [...pager.querySelectorAll("button")].map((b) => b.disabled);
const button = (pager, cls) => pager.querySelector(`button.${cls}`);
// the pagers of the messages: the element of AC-058 with no other class than `pager`
const messagePagers = () => all("nav.pager").filter((n) => n.classList.length === 1);
const messageLabel = () => messagePagers()[0]?.querySelector("span.page-info").textContent ?? null;
const cardNums = () => texts("#decode > article.card .card-head .num");
const sessionRows = () => all("#summary .session-table tbody tr");
const sessionTokens = () => sessionRows().map((tr) => tr.querySelector("td").textContent.match(/S\d{4}/)?.[0] ?? null);
const tradeSymbols = () => texts("#summary .trade-table tbody tr td:first-child");
const follows = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

// n sessions, S0001 to BRK and so on, one heartbeat each; then the extra lines given
function sessionsLog(n, extra = []) {
  const lines = [];
  for (let i = 1; i <= n; i++) lines.push(fixmsg([[35, "0"], [49, `S${pad(i, 4)}`], [56, "BRK"], [34, "1"], [52, timeOf(i)]]));
  return [...lines, ...extra].join("\n");
}
// n symbols SYM001 and on, each with one order and its fill; the orders at the places in `x` have Account
// ACC-X, the others ACC-Y
function symbolsLog(n, x = [5, 120, 230]) {
  const lines = [];
  let c = 0;
  let b = 0;
  for (let i = 1; i <= n; i++) {
    const symbol = `SYM${pad(i, 3)}`;
    const at = timeOf(i);
    lines.push(
      fixmsg([[35, "D"], [49, "CLI"], [56, "BRK"], [34, String((c += 1))], [52, at], [11, `K${pad(i, 3)}`], [1, x.includes(i) ? "ACC-X" : "ACC-Y"],
        [55, symbol], [54, "1"], [38, "100"], [40, "2"], [44, "10"]]),
      fixmsg([[35, "8"], [49, "BRK"], [56, "CLI"], [34, String((b += 1))], [52, at], [11, `K${pad(i, 3)}`], [37, `O${pad(i, 3)}`], [17, `E${pad(i, 3)}`],
        [150, "F"], [39, "2"], [55, symbol], [54, "1"], [32, "100"], [31, "10"], [14, "100"], [151, "0"], [6, "10"]]),
    );
  }
  return lines.join("\n");
}
const symbols = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => `SYM${pad(a + k, 3)}`);
const filter = (labelText, optionText) => {
  const sel = all("#summary div.filters label.filter").find((l) => l.querySelector("span").textContent === labelText).querySelector("select");
  sel.selectedIndex = [...sel.options].findIndex((o) => o.textContent === optionText);
  sel.dispatchEvent(new Event("change", { bubbles: true }));
};

const S450 = sessionsLog(450);
const S450_ORDER = (() => {
  const r = analyse(S450);
  if (r.errors.length) throw new Error("the sessions log must be valid");
  return r.sessions.map((s) => [s.a.compId, s.b.compId].find((c) => c !== "BRK"));
})();

test("FXL-73 AC1 450 sessions: 200 at a time with the page line, First and Previous disabled on the first page", async () => {
  expect(S450_ORDER.length).toBe(450);
  await decoded(S450);
  const pager = sessionPager();
  expect(pager).not.toBeNull();
  expect(info(pager)).toBe("Sessions 1 to 200 of 450");
  expect(disabled(pager)).toEqual([true, true, false, false]);
  expect(sessionRows().length).toBe(200);
  expect(sessionTokens()).toEqual(S450_ORDER.slice(0, 200));
  press(button(sessionPager(), "page-next"));
  expect(info(sessionPager())).toBe("Sessions 201 to 400 of 450");
  expect(disabled(sessionPager())).toEqual([false, false, false, false]);
  expect(sessionTokens()).toEqual(S450_ORDER.slice(200, 400));
  press(button(sessionPager(), "page-last"));
  expect(info(sessionPager())).toBe("Sessions 401 to 450 of 450");
  expect(disabled(sessionPager())).toEqual([false, false, true, true]);
  expect(sessionTokens()).toEqual(S450_ORDER.slice(400));
  press(button(sessionPager(), "page-prev"));
  expect(info(sessionPager())).toBe("Sessions 201 to 400 of 450");
  press(button(sessionPager(), "page-first"));
  expect(info(sessionPager())).toBe("Sessions 1 to 200 of 450");
  expect(sessionTokens()).toEqual(S450_ORDER.slice(0, 200));
});

test("FXL-73 each list pager is one nav.pager with the page line and the four buttons, above its table", () => {
  page();
  render(analyse(S450), { orderId: null, filters: {}, page: 1 }, {});
  expect(all("#summary nav.session-pager").length).toBe(1);
  expect(all("nav.trade-pager").length).toBe(0);
  page();
  render(analyse(symbolsLog(250)), { orderId: null, filters: {}, page: 1 }, {});
  expect(all("#summary nav.trade-pager").length).toBe(1);
  expect(all("nav.session-pager").length).toBe(0);
  for (const [log, sel, table] of [[S450, "nav.pager.session-pager", "table.session-table"], [symbolsLog(250), "nav.pager.trade-pager", "table.trade-table"]]) {
    page();
    render(analyse(log), { orderId: null, filters: {}, page: 1 }, {});
    const pager = q(`#summary ${sel}`);
    expect([...pager.children].map((n) => `${n.localName}.${n.className}`)).toEqual([
      "span.page-info", "button.page-first", "button.page-prev", "button.page-next", "button.page-last",
    ]);
    expect([...pager.querySelectorAll("button")].map((b) => [b.textContent, b.type])).toEqual([
      ["First", "button"], ["Previous", "button"], ["Next", "button"], ["Last", "button"],
    ]);
    expect(follows(pager, q(`#summary ${table}`))).toBe(true);
    // the buttons do nothing without handlers
    for (const b of pager.querySelectorAll("button")) b.click();
  }
});

test("FXL-73 AC2 250 symbols: the summary 200 rows at a time; a filter that leaves 3 symbols shows no page line", async () => {
  await decoded(symbolsLog(250));
  expect(info(tradePager())).toBe("Symbols 1 to 200 of 250");
  expect(disabled(tradePager())).toEqual([true, true, false, false]);
  expect(tradeSymbols()).toEqual(symbols(1, 200));
  press(button(tradePager(), "page-next"));
  expect(info(tradePager())).toBe("Symbols 201 to 250 of 250");
  expect(disabled(tradePager())).toEqual([false, false, true, true]);
  expect(tradeSymbols()).toEqual(symbols(201, 250));
  filter("Account", "ACC-X");
  expect(tradePager()).toBeNull();
  expect(all("#summary .trade-pager").length).toBe(0);
  expect(tradeSymbols()).toEqual(["SYM005", "SYM120", "SYM230"]);
  filter("Account", "ACC-Y");
  expect(info(tradePager())).toBe("Symbols 1 to 200 of 247 shown");
  press(button(tradePager(), "page-last"));
  expect(info(tradePager())).toBe("Symbols 201 to 247 of 247 shown");
  expect(tradeSymbols().length).toBe(47);
  expect(tradeSymbols().at(-1)).toBe("SYM250");
});

test("FXL-73 AC3 on page 2 of the summary, a filter, a search and the selected order each go back to its page 1", async () => {
  await decoded(symbolsLog(250));
  press(button(tradePager(), "page-next"));
  expect(info(tradePager())).toBe("Symbols 201 to 250 of 250");
  filter("Account", "ACC-Y");
  expect(info(tradePager())).toBe("Symbols 1 to 200 of 247 shown");
  expect(tradeSymbols()[0]).toBe("SYM001");
  press(button(tradePager(), "page-next"));
  expect(info(tradePager())).toBe("Symbols 201 to 247 of 247 shown");
  press(q("#summary .filters button.clear-filters"));
  expect(info(tradePager())).toBe("Symbols 1 to 200 of 250");
  // the search (FXL-71)
  press(button(tradePager(), "page-next"));
  const box = q("#search");
  box.value = "SYM";
  box.dispatchEvent(new Event("input", { bubbles: true }));
  box.dispatchEvent(new Event("change", { bubbles: true }));
  press(q("#search-form button#find"));
  expect(info(tradePager())).toBe("Symbols 1 to 200 of 250 shown");
  press(q("#summary .filters button.clear-filters"));
  // picking an order and returning to all messages
  press(button(tradePager(), "page-next"));
  expect(info(tradePager())).toBe("Symbols 201 to 250 of 250");
  press(all("#summary .order-table button.order-pick")[3]);
  expect(tradeSymbols()).toEqual(["SYM004"]);
  press(q("#summary .order-story button.show-all"));
  expect(info(tradePager())).toBe("Symbols 1 to 200 of 250");
  expect(tradeSymbols()[0]).toBe("SYM001");
});

test("FXL-73 AC4 the page of sessions or symbols and the page of messages do not move each other", async () => {
  await decoded(S450);
  press(button(messagePagers()[0], "page-next"));
  expect(messageLabel()).toBe("Messages 201 to 400 of 450");
  press(button(sessionPager(), "page-last"));
  expect(info(sessionPager())).toBe("Sessions 401 to 450 of 450");
  expect(messageLabel()).toBe("Messages 201 to 400 of 450");
  expect(cardNums()[0]).toBe("#201");
  press(button(messagePagers()[1], "page-last"));
  expect(messageLabel()).toBe("Messages 401 to 450 of 450");
  expect(info(sessionPager())).toBe("Sessions 401 to 450 of 450");
  press(button(sessionPager(), "page-first"));
  expect(messageLabel()).toBe("Messages 401 to 450 of 450");

  await decoded(symbolsLog(250));
  press(button(messagePagers()[0], "page-next"));
  expect(messageLabel()).toBe("Messages 201 to 400 of 500");
  press(button(tradePager(), "page-next"));
  expect(info(tradePager())).toBe("Symbols 201 to 250 of 250");
  expect(messageLabel()).toBe("Messages 201 to 400 of 500");
  expect(cardNums()[0]).toBe("#201");
  press(button(messagePagers()[0], "page-last"));
  expect(messageLabel()).toBe("Messages 401 to 500 of 500");
  expect(info(tradePager())).toBe("Symbols 201 to 250 of 250");
  expect(tradeSymbols()).toEqual(symbols(201, 250));
});

test("FXL-73 AC5 200 rows or fewer: no session or trade pager; one row more: a pager", () => {
  const draw = (text) => { page(); render(analyse(text), { orderId: null, filters: {}, page: 1 }, {}); };
  draw(sessionsLog(200));
  expect(sessionRows().length).toBe(200);
  expect(all(".session-pager, .trade-pager").length).toBe(0);
  expect([...q("#summary div.sessions").children].some((n) => n.localName === "nav")).toBe(false);
  draw(symbolsLog(200));
  expect(tradeSymbols().length).toBe(200);
  expect(all(".session-pager, .trade-pager").length).toBe(0);
  expect([...q("#summary div.trades").children].some((n) => n.localName === "nav")).toBe(false);
  draw(sessionsLog(201));
  expect(sessionRows().length).toBe(200);
  expect(info(sessionPager())).toBe("Sessions 1 to 200 of 201");
  draw(symbolsLog(201));
  expect(tradeSymbols().length).toBe(200);
  expect(info(tradePager())).toBe("Symbols 1 to 200 of 201");
});

test("FXL-73 the session notes and rules under the table are those of the shown page of sessions", async () => {
  // two sessions that share CompIDs and differ by SubID: the analysis offers a rule for the pair
  const sub = (subId, n, i) => fixmsg([[35, "0"], [49, "CLI"], [50, subId], [56, "DESK"], [34, String(n)], [52, timeOf(i)]]);
  const text = sessionsLog(449, [sub("D1", 1, 500), sub("D2", 1, 501), sub("D1", 2, 502), sub("D2", 2, 503)]);
  const result = analyse(text);
  const total = result.sessions.length;
  expect(total).toBeGreaterThan(400);
  await decoded(text);
  const rules = texts("#summary .pair-rule");
  const notes = texts("#summary .session-note");
  expect(rules).toEqual([]);
  expect(info(sessionPager())).toBe(`Sessions 1 to 200 of ${total}`);
  press(button(sessionPager(), "page-last"));
  expect(info(sessionPager())).toBe(`Sessions 401 to ${total} of ${total}`);
  expect(texts("#summary .pair-rule").length).toBeGreaterThan(0);
  expect(notes).toHaveLength(200);
  expect(texts("#summary .session-note")).toHaveLength(total - 400);
  // they stay under the table
  const table = q("#summary table.session-table");
  for (const node of all("#summary .pair-rule, #summary .session-note")) expect(follows(table, node)).toBe(true);
});
