// @vitest-environment jsdom
// FXL-74: sort the orders and find one by its ids (design section 71; PRD AC-122). The page runs `src/main.js`
// on `index.html`, which holds the order tools (not drawn by `render`); the order list is read from its table. Every message number is the place of a line
// written here. Runs from the repo root.
import { test, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { analyse } from "../src/interpret.js";

// hundreds of orders drawn several times: a busy machine must not fail them on time alone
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
const rows = () => all("#summary .order-table tbody tr");
const captions = () => rows().map((tr) => tr.querySelector("td").textContent.trim());
const firstIds = () => captions().map((c) => c.split(" · ")[0]);
const stateColumn = () => rows().map((tr) => tr.children[3].textContent);
const orderInfo = () => q("#summary nav.order-pager span.page-info")?.textContent ?? null;
const messagePagers = () => all("nav.pager").filter((n) => n.classList.length === 1);
const messageLabel = () => messagePagers()[0]?.querySelector("span.page-info").textContent ?? null;
const follows = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

function sortBy(text) {
  const sel = q("#order-sort");
  sel.selectedIndex = [...sel.options].findIndex((o) => o.textContent.trim() === text);
  expect(sel.selectedIndex).toBeGreaterThanOrEqual(0);
  sel.dispatchEvent(new Event("input", { bubbles: true }));
  sel.dispatchEvent(new Event("change", { bubbles: true }));
}
// typing in the find box and pressing Enter in it
function findOrders(text) {
  const box = q("#order-find");
  box.value = text;
  box.dispatchEvent(new Event("input", { bubbles: true }));
  box.dispatchEvent(new Event("change", { bubbles: true }));
  for (const type of ["keydown", "keyup"]) {
    box.dispatchEvent(new KeyboardEvent(type, { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
  }
}

// Eight orders. Their first messages come in the order K01, K02, K03, K04, K05, K06, K07, ABC1; their last
// messages are 15, 3, 6, 14, 8, 10, 16 and 13. Their states: Canceled, New, Filled, New, Rejected, Filled,
// New, PartiallyFilled (as the order book words them, read from the list below).
const seq = { CLI: 0, BRK: 0 };
const at = "20261205-10:00:00";
const D = (id) => fixmsg([[35, "D"], [49, "CLI"], [56, "BRK"], [34, String((seq.CLI += 1))], [52, at], [11, id], [55, "AAA"], [54, "1"], [38, "100"], [40, "2"], [44, "10"]]);
const R = (id, execType, status, extra) => fixmsg([[35, "8"], [49, "BRK"], [56, "CLI"], [34, String((seq.BRK += 1))], [52, at], [11, id], [37, `O${id}`],
  [17, `E${seq.BRK}`], [150, execType], [39, status], [55, "AAA"], [54, "1"], ...extra]);
const ack = (id) => R(id, "0", "0", [[14, "0"], [151, "100"], [6, "0"]]);
const filled = (id) => R(id, "F", "2", [[32, "100"], [31, "10"], [14, "100"], [151, "0"], [6, "10"]]);
const partial = (id) => R(id, "F", "1", [[32, "40"], [31, "10"], [14, "40"], [151, "60"], [6, "10"]]);
const rejected = (id) => R(id, "8", "8", [[14, "0"], [151, "0"], [6, "0"]]);
const canceled = (id) => R(id, "4", "4", [[14, "0"], [151, "0"], [6, "0"]]);
const SMALL = [
  /* 1 */ D("K01"), /* 2 */ D("K02"), /* 3 */ ack("K02"), /* 4 */ D("K03"), /* 5 */ D("K04"), /* 6 */ filled("K03"),
  /* 7 */ D("K05"), /* 8 */ rejected("K05"), /* 9 */ D("K06"), /* 10 */ filled("K06"), /* 11 */ D("K07"), /* 12 */ D("ABC1"),
  /* 13 */ partial("ABC1"), /* 14 */ ack("K04"), /* 15 */ canceled("K01"), /* 16 */ ack("K07"),
].join("\n");
const FIRST = ["K01", "K02", "K03", "K04", "K05", "K06", "K07", "ABC1"];
const LAST = { K01: 15, K02: 3, K03: 6, K04: 14, K05: 8, K06: 10, K07: 16, ABC1: 13 };

// 450 orders, one NewOrderSingle each, with ClOrdIDs AX001, BX002, AX003, ...: 225 begin with AX
const MANY = Array.from({ length: 450 }, (_, k) => {
  const id = `${k % 2 ? "BX" : "AX"}${String(k + 1).padStart(3, "0")}`;
  return fixmsg([[35, "D"], [49, "CLI"], [56, "BRK"], [34, String(k + 1)], [52, at], [11, id], [55, "AAA"], [54, "1"], [38, "100"], [40, "2"], [44, "10"]]);
}).join("\n");

test("FXL-74 div#order-tools is part of the page, after the search form and before #summary; disabled with no log, hidden with no orders", async () => {
  await boot();
  const tools = q("#order-tools");
  expect(tools).not.toBeNull();
  expect(tools.localName).toBe("div");
  expect(tools.contains(q("#order-sort"))).toBe(true);
  expect(tools.contains(q("#order-find"))).toBe(true);
  expect(tools.closest("#summary")).toBeNull();
  expect(follows(tools, q("#summary"))).toBe(true);
  const form = q("#search-form");
  if (form) {
    expect(follows(form, tools)).toBe(true);
    expect(tools.nextElementSibling?.id).toBe("summary");
  }
  expect(q("#order-sort").disabled).toBe(true);
  expect(q("#order-find").disabled).toBe(true);
  q("#paste").value = SMALL;
  q("#decode-button").click();
  expect(tools.hidden || Boolean(tools.closest("[hidden]"))).toBe(false);
  expect(q("#order-sort").disabled).toBe(false);
  expect(q("#order-find").disabled).toBe(false);
  // render draws none of it
  expect(all("#order-sort").length).toBe(1);
  expect(all("#order-find").length).toBe(1);
  expect(q("#summary #order-tools, #summary #order-sort, #summary #order-find")).toBeNull();
  // a log with no orders: the tools are hidden
  q("#paste").value = fixmsg([[35, "0"], [49, "CLI"], [56, "BRK"], [34, "1"], [52, at]]);
  q("#decode-button").click();
  expect(rows().length).toBe(0);
  expect(all("#decode > article.card").length).toBe(1);
  expect(tools.hidden || Boolean(tools.closest("[hidden]"))).toBe(true);
});

test("FXL-74 AC1 the select Sort orders by, with First message the default, and the list in today's order", async () => {
  // the logs of this file read as written
  const small = analyse(SMALL);
  expect(small.errors).toEqual([]);
  expect(small.orders.map((o) => o.ids[0])).toEqual(FIRST);
  expect(small.orders.map((o) => Math.max(...o.numbers))).toEqual(FIRST.map((id) => LAST[id]));
  expect(analyse(MANY).orders.length).toBe(450);
  await decoded(SMALL);
  const sel = q("#order-sort");
  expect(sel).not.toBeNull();
  expect(sel.localName).toBe("select");
  expect([...sel.options].map((o) => o.textContent.trim())).toEqual(["First message", "Last message", "State"]);
  expect(sel.selectedIndex).toBe(0);
  const label = all("label").find((l) => l.htmlFor === "order-sort" || l.contains(sel));
  expect(label).toBeTruthy();
  expect(label.textContent).toContain("Sort orders by");
  // above the order list
  expect(follows(sel, rows()[0])).toBe(true);
  expect(firstIds()).toEqual(FIRST);
  sortBy("Last message");
  sortBy("First message");
  expect(firstIds()).toEqual(FIRST);
  expect(q("#order-sort").selectedIndex).toBe(0);
});

test("FXL-74 AC2 Last message puts the most recent last message first; State groups by state text A to Z, each by first message", async () => {
  await decoded(SMALL);
  const cells = () => rows().map((tr) => [...tr.children].map((td) => td.textContent));
  const base = cells();
  const stateOf = Object.fromEntries(firstIds().map((id, i) => [id, stateColumn()[i]]));
  expect(Object.values(stateOf).every((s) => /^[A-Z][A-Za-z ·]*$/.test(s))).toBe(true);
  expect(new Set(Object.values(stateOf)).size).toBe(5);
  sortBy("Last message");
  expect(q("#order-sort").selectedIndex).toBe(1);
  expect(firstIds()).toEqual(["K07", "K01", "K04", "ABC1", "K06", "K05", "K03", "K02"]);
  expect(firstIds()).toEqual([...FIRST].sort((a, b) => LAST[b] - LAST[a]));
  sortBy("State");
  expect(q("#order-sort").selectedIndex).toBe(2);
  const byState = [...FIRST].sort((a, b) => (stateOf[a] < stateOf[b] ? -1 : stateOf[a] > stateOf[b] ? 1 : FIRST.indexOf(a) - FIRST.indexOf(b)));
  expect(firstIds()).toEqual(byState);
  const shown = stateColumn();
  expect(shown).toEqual([...shown].sort());
  // two orders of one state keep the order of their first messages
  expect(byState.filter((id) => stateOf[id] === stateOf.K02)).toEqual(["K02", "K04", "K07"]);
  // the rows are the same rows, only in another order
  expect(cells().map(String).sort()).toEqual(base.map(String).sort());
  sortBy("First message");
  expect(cells()).toEqual(base);
});

test("FXL-74 AC3 #order-find keeps the orders with an id containing its text, case included", async () => {
  await decoded(SMALL);
  const box = q("#order-find");
  expect(box).not.toBeNull();
  expect(box.localName).toBe("input");
  expect(box.maxLength).toBe(100);
  expect(box.getAttribute("placeholder")).toBe("ClOrdID, OrderID or ExecID");
  expect(follows(box, rows()[0])).toBe(true);
  findOrders("ABC");
  expect(firstIds()).toEqual(["ABC1"]);
  expect(q("#order-find").value).toBe("ABC");
  findOrders("abc");
  expect(rows().length).toBe(0);
  // by its OrderID
  findOrders("OABC");
  expect(firstIds()).toEqual(["ABC1"]);
  findOrders("K0");
  expect(firstIds()).toEqual(["K01", "K02", "K03", "K04", "K05", "K06", "K07"]);
  findOrders("K05");
  expect(captions()).toEqual(["K05 · OK05"]);
  // an id, not the caption: no id holds text that runs over two of them
  findOrders("1 · OK");
  expect(rows().length).toBe(0);
  // finding and sorting together
  findOrders("K0");
  sortBy("Last message");
  expect(firstIds()).toEqual(["K07", "K01", "K04", "K06", "K05", "K03", "K02"]);
});

test("FXL-74 AC3 the page line counts the orders listed and says shown when the find narrows them", async () => {
  await decoded(MANY);
  expect(orderInfo()).toBe("Orders 1 to 200 of 450");
  findOrders("AX");
  expect(orderInfo()).toBe("Orders 1 to 200 of 225 shown");
  expect(firstIds().every((id) => id.startsWith("AX"))).toBe(true);
  expect(firstIds()[0]).toBe("AX001");
  press(q("#summary nav.order-pager button.page-next"));
  expect(orderInfo()).toBe("Orders 201 to 225 of 225 shown");
  expect(firstIds().at(-1)).toBe("AX449");
  findOrders("ax");
  expect(rows().length).toBe(0);
  findOrders("X44");
  expect(firstIds()).toEqual(Array.from({ length: 10 }, (_, k) => `${k % 2 ? "AX" : "BX"}${440 + k}`));
  expect(orderInfo()).toBeNull();
});

test("FXL-74 AC4 sorting and finding do not change the cards, the timeline, the page of messages or the selected order's story", async () => {
  await decoded(MANY);
  press(messagePagers()[0].querySelector("button.page-next"));
  expect(messageLabel()).toBe("Messages 201 to 400 of 450");
  const before = { cards: q("#decode").innerHTML, timeline: q("#timeline").innerHTML, label: messageLabel() };
  sortBy("Last message");
  expect(firstIds()[0]).toBe("BX450");
  expect({ cards: q("#decode").innerHTML, timeline: q("#timeline").innerHTML, label: messageLabel() }).toEqual(before);
  findOrders("BX");
  expect(firstIds()[0]).toBe("BX450");
  expect({ cards: q("#decode").innerHTML, timeline: q("#timeline").innerHTML, label: messageLabel() }).toEqual(before);
  // with an order picked
  findOrders("");
  sortBy("First message");
  press(rows()[2].querySelector("button.order-pick"));
  const story = q("#summary .order-story").textContent;
  expect(story).toContain("AX003");
  const picked = { story, cards: q("#decode").innerHTML, timeline: q("#timeline").innerHTML };
  sortBy("Last message");
  expect({ story: q("#summary .order-story").textContent, cards: q("#decode").innerHTML, timeline: q("#timeline").innerHTML }).toEqual(picked);
  findOrders("AX00");
  expect({ story: q("#summary .order-story").textContent, cards: q("#decode").innerHTML, timeline: q("#timeline").innerHTML }).toEqual(picked);
  expect(all("#summary .order-table tr.selected").map((tr) => tr.querySelector("td").textContent)).toEqual(["AX003"]);
  sortBy("State");
  expect(q("#summary .order-story").textContent).toBe(story);
});

test("FXL-74 AC5 sorting and finding go back to page 1 of the order list; an empty #order-find lists every order again", async () => {
  await decoded(MANY);
  press(q("#summary nav.order-pager button.page-next"));
  expect(orderInfo()).toBe("Orders 201 to 400 of 450");
  sortBy("Last message");
  expect(orderInfo()).toBe("Orders 1 to 200 of 450");
  expect(firstIds()[0]).toBe("BX450");
  press(q("#summary nav.order-pager button.page-last"));
  expect(orderInfo()).toBe("Orders 401 to 450 of 450");
  findOrders("AX");
  expect(orderInfo()).toBe("Orders 1 to 200 of 225 shown");
  expect(firstIds()[0]).toBe("AX449");
  press(q("#summary nav.order-pager button.page-next"));
  expect(orderInfo()).toBe("Orders 201 to 225 of 225 shown");
  findOrders("");
  expect(orderInfo()).toBe("Orders 1 to 200 of 450");
  expect(q("#order-find").value).toBe("");
  sortBy("First message");
  expect(firstIds()[0]).toBe("AX001");
  expect(rows().length).toBe(200);
});
