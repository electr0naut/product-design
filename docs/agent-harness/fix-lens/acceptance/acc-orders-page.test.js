// @vitest-environment jsdom
// FXL-60: orders on the page (PRD v2.0 AC-089 to AC-092, AC-094, AC-096; design v2.0 section 49). The words
// of a state and of a reject reason are taken from the order book, which has tests of its own; what is
// tested here is where the page puts them. Every number is the position of a message written here.
// Runs from the repo root.
import { test, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { analyse } from "../src/interpret.js";
import { render } from "../src/render.js";

const S = "\x01";
const enc = new TextEncoder();
function fixmsg(fields, begin = "FIX.4.4") {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${enc.encode(body).length}${S}`;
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
const q = (sel) => document.querySelector(sel);
const all = (sel) => [...document.querySelectorAll(sel)];
const texts = (sel) => all(sel).map((n) => n.textContent.trim());
const kids = (node) => [...node.children].map((c) => c.tagName.toLowerCase() + (c.className ? "." + c.className.trim().split(/\s+/).join(".") : ""));
const draw = (result, view = {}, handlers) => { page(); render(result, { orderId: null, filters: {}, page: 1, ...view }, handlers); };
const rowsOf = () => all("#summary .order-list table.order-table tbody tr").map((tr) => [...tr.children].map((td) => td.textContent));
const card = (n) => all("#decode > article.card").find((c) => c.querySelector(".card-head .num").textContent === `#${n}`);
const event = (n) => all("#timeline li.event").find((li) => li.querySelector(".num").textContent === `#${n}`);

// Each message gets a text of its own, so that no two are the same message and none is read as a repeat.
let nth = 0;
const own = () => [58, `t${(nth += 1)}`];
const m = (type, from, to, ...extra) => [[35, type], [49, from], [56, to], ...extra];
const order = (id, from = "CLI", ...extra) => m("D", from, "BRK", [11, id], [55, "AAA"], [54, "1"], [38, "100"], [40, "2"], [44, "10"], ...extra);
const rep = (id, to, execId, execType, ...extra) => m("8", "BRK", to, [11, id], [37, `O-${id}`], ...(execId ? [[17, execId]] : []), [150, execType], ...extra);
const fill = (id, to, execId, qty, px, ...extra) => rep(id, to, execId, "F", [32, qty], [31, px], ...extra);
const read = (...rows) => {
  const r = analyse(rows.map((row) => fixmsg(row)).join("\n"));
  expect(r.errors).toEqual([]);
  return r;
};
const banner = (r, id) => { draw(r, { orderId: id }); return [q("#summary .order-story span.order-state")?.textContent ?? null, q("#summary .order-story span.order-base")?.textContent ?? null]; };

test("the banner of a rejected order: the state, the reason, the text in quotes and the message it is read from", () => {
  const r = read(order("C1"), rep("C1", "CLI", "E1", "8", [39, "8"], [103, "1"], [58, "No such symbol"]));
  const { state } = r.orders[0];
  expect([state.word, state.text, state.asOf]).toEqual(["rejected", "No such symbol", 2]);
  expect(typeof state.shown === "string" && typeof state.rejReason === "string").toBe(true);
  expect(banner(r, "C1")).toEqual([`${state.shown} · reason: ${state.rejReason} · "No such symbol" · as of message 2`, null]);
  // Without a reason and a text, neither part is drawn.
  const bare = read(order("C1"), rep("C1", "CLI", "E1", "8", [39, "8"]));
  expect(banner(bare, "C1")).toEqual([`${bare.orders[0].state.shown} · as of message 2`, null]);
});

test("the banner counts the fills itself: the quantity, the average to 8 decimals, and how an IOC order ended", () => {
  const r = read(order("C1", "CLI", [59, "3"]), fill("C1", "CLI", "E1", "1", "1", [39, "1"]), fill("C1", "CLI", "E2", "2", "2", [39, "1"]),
    rep("C1", "CLI", "E3", "4", [39, "4"]));
  const o = r.orders[0];
  expect([o.filled, o.avgPx, o.ended, o.base]).toEqual(["3", { text: "1.66666667", rounded: true }, "filled in part, the rest cancelled", null]);
  expect(banner(r, "C1")).toEqual([`${o.state.shown} · 3 filled @ ≈1.66666667 · filled in part, the rest cancelled · as of message 4`, null]);
  // An order with a state and no fill has no fill part; the state is that of the last report that is not a status report.
  const open = read(order("C1"), rep("C1", "CLI", "E1", "0", [39, "0"]), rep("C1", "CLI", null, "I", [39, "0"], own()));
  expect(banner(open, "C1")).toEqual([`${open.orders[0].state.shown} · as of message 2`, null]);
});

test("an order whose fills start before the log says from which message they are counted; one without a report has no state", () => {
  const r = read(fill("C1", "CLI", "E7", "10", "5", [39, "1"], [14, "60"], [6, "5"]), fill("C1", "CLI", "E8", "10", "5", [39, "1"], [14, "70"], [6, "5"]), order("C2"));
  const [first, second] = r.orders;
  expect(first.base).toBe(1);
  const [state, base] = banner(r, "C1");
  expect(base).toBe("fills counted from message 1");
  expect(state.endsWith(" · as of message 2")).toBe(true);
  expect(kids(q("#summary .order-story")).slice(-3)).toEqual(["span.order-state", "span.order-base", "button.show-all"]);
  expect(second.state).toBeNull();
  expect(banner(r, "C2")).toEqual([null, null]);
});

const BOOK = () => read(
  /* 1 */ order("C1"),
  /* 2 */ fill("C1", "CLI", "E1", "40", "10", [39, "1"]),
  /* 3 */ order("C2", "CL2", [59, "4"]),
  /* 4 */ rep("C2", "CL2", "E2", "4", [39, "4"]),
  /* 5 */ m("0", "CLI", "BRK"),
  /* 6 */ order("C3"),
  /* 7 */ fill("C3", "CLI", "E3", "100", "10", [39, "2"], [14, "90"]),
);

test("the order list stands between the trades and the filters and has one row per order", () => {
  // These short messages have field findings of their own, so the first order's count is set to 0 by hand:
  // the page shows the count the order book gives.
  const read7 = BOOK();
  const r = { ...read7, orders: read7.orders.map((o, i) => (i === 0 ? { ...o, findings: 0 } : o)) };
  draw(r);
  expect(kids(q("#summary")).slice(0, 4)).toEqual(["div.stats", "div.trades", "div.order-list", "div.filters"]);
  expect(kids(q("#summary .order-list"))).toEqual(["table.order-table"]);
  expect(texts("#summary .order-table thead th")).toEqual(["Order", "Session", "Terms", "State", "Filled", "Avg px", "Findings"]);
  const [a, b, c] = r.orders;
  expect(r.orders.length).toBe(3);
  expect([b.ended, b.findings > 0, c.findings > b.findings]).toEqual(["cancelled without a fill", true, true]);
  const sessions = (o) => o.sessions.join(", ");
  expect(sessions(a)).not.toBe("");
  expect(rowsOf()).toEqual([
    ["C1 · O-C1", sessions(a), "Buy 100 AAA @ 10 Limit", a.state.shown, "40", "10", "0"],
    ["C2 · O-C2", sessions(b), "Buy 100 AAA @ 10 Limit", `${b.state.shown} · cancelled without a fill`, "0", "–", String(b.findings)],
    ["C3 · O-C3", sessions(c), "Buy 100 AAA @ 10 Limit", c.state.shown, "100", "10", String(c.findings)],
  ]);
  expect(all("#summary .order-table tbody td.flagged").map((td) => td.parentElement.firstElementChild.textContent)).toEqual(["C2 · O-C2", "C3 · O-C3"]);
  expect(all("#summary .order-table tbody td.flagged").every((td) => td === td.parentElement.lastElementChild)).toBe(true);
  // The terms are the banner's.
  draw(r, { orderId: "C2" });
  expect(q("#summary .order-story .order-terms").textContent).toBe(rowsOf()[1][2]);
});

test("an order without a report shows dashes for nothing counted, and a log without orders has no list", () => {
  const r = read(order("C9"));
  draw(r);
  expect(rowsOf().map((row) => row.slice(3))).toEqual([["", r.orders[0].filled ?? "–", "–", String(r.orders[0].findings)]]);
  const none = read(m("0", "CLI", "BRK"), m("0", "BRK", "CLI"));
  expect(none.orders).toEqual([]);
  draw(none);
  expect(q("#summary .order-list")).toBeNull();
  expect(kids(q("#summary")).slice(0, 3)).toEqual(["div.stats", "div.trades", "div.filters"]);
});

test("the name of an order is a button that picks it by its first id and first message; the picked row is marked", () => {
  const r = BOOK();
  const picks = [];
  draw(r, {}, { pick: (...a) => picks.push(a) });
  const buttons = all("#summary .order-table tbody td:first-child button.order-pick");
  expect(buttons.map((b) => [b.textContent, b.type])).toEqual([["C1 · O-C1", "button"], ["C2 · O-C2", "button"], ["C3 · O-C3", "button"]]);
  expect(all("#summary .order-table tr.selected").length).toBe(0);
  buttons[1].click();
  buttons[2].click();
  expect(picks).toEqual([["C2", 3], ["C3", 6]]);
  // Picking an order narrows the messages, not the list.
  draw(r, { orderId: "C2", orderMessage: 3 });
  expect(rowsOf().map((row) => row[0])).toEqual(["C1 · O-C1", "C2 · O-C2", "C3 · O-C3"]);
  expect(all("#summary .order-table tbody tr").map((tr) => tr.classList.contains("selected"))).toEqual([false, true, false]);
});

test("the filters narrow the list to the orders that have a message passing them", () => {
  const r = BOOK();
  draw(r, { filters: { senderCompId: "CL2" } });
  expect(rowsOf().map((row) => row[0])).toEqual(["C2 · O-C2"]);
  draw(r, { filters: { senderCompId: "BRK" } });
  expect(rowsOf().map((row) => row[0])).toEqual(["C1 · O-C1", "C2 · O-C2", "C3 · O-C3"]);
  // The log has orders, so the list stays when no order passes.
  draw(r, { filters: { senderCompId: "CLI", findings: true } });
  expect(q("#summary .order-list table.order-table")).not.toBeNull();
  expect(rowsOf().every((row) => row[0] !== "C2 · O-C2")).toBe(true);
});

const MANY = (n) => Array.from({ length: n }, (_, i) => fixmsg(order(`K${i + 1}`, i % 2 ? "CL2" : "CLI"))).join("\n");

test("the list is paged on its own: 200 orders a page, a pager after the table, and setOrderPage", () => {
  const r = analyse(MANY(401));
  expect(r.orders.length).toBe(401);
  const calls = [];
  draw(r, {}, { setOrderPage: (p) => calls.push(["order", p]), setPage: (p) => calls.push(["page", p]) });
  expect(kids(q("#summary .order-list"))).toEqual(["table.order-table", "nav.pager.order-pager"]);
  expect(rowsOf().length).toBe(200);
  expect(q("#summary .order-pager .page-info").textContent).toBe("Orders 1 to 200 of 401");
  const buttons = all("#summary .order-pager button");
  expect(buttons.map((b) => [b.className, b.textContent, b.disabled])).toEqual([["page-first", "First", true], ["page-prev", "Previous", true], ["page-next", "Next", false], ["page-last", "Last", false]]);
  buttons[2].click();
  buttons[3].click();
  expect(calls).toEqual([["order", 2], ["order", 3]]);
  draw(r, { orderPage: 3 });
  expect(rowsOf().map((row) => row[0])).toEqual(["K401"]);
  expect(q("#summary .order-pager .page-info").textContent).toBe("Orders 401 to 401 of 401");
  // The page of the messages is another matter.
  draw(r, { orderPage: 2, page: 1 });
  expect(rowsOf()[0][0]).toBe("K201");
  expect(q("#decode > article.card .card-head .num").textContent).toBe("#1");
  // With a filter the line says so; 200 orders or fewer have no pager.
  draw(r, { filters: { senderCompId: "CLI" } });
  expect(q("#summary .order-pager .page-info").textContent).toBe("Orders 1 to 200 of 201 shown");
  draw(r, { filters: { senderCompId: "CL2" } });
  expect(rowsOf().length).toBe(200);
  expect(q("#summary .order-pager")).toBeNull();
}, 60000); // 401 orders drawn several times: more than five seconds on a busy machine

test("on the last page of the list First and Previous work and Next and Last do not", () => {
  const r = analyse(MANY(401));
  const calls = [];
  draw(r, { orderPage: 3 }, { setOrderPage: (p) => calls.push(p) });
  const buttons = all("#summary .order-pager button");
  expect(buttons.map((b) => [b.className, b.disabled])).toEqual([["page-first", false], ["page-prev", false], ["page-next", true], ["page-last", true]]);
  buttons[0].click();
  buttons[1].click();
  expect(calls).toEqual([1, 2]);
}, 60000); // 401 orders drawn: more than five seconds on a busy machine

test("on the page: the order pager moves the list only; a filter and Decode go back to its first page, a pick does not", async () => {
  await boot();
  const press = (node) => node.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  const first = () => rowsOf()[0][0];
  q("#paste").value = MANY(401);
  press(q("#decode-button"));
  expect([first(), q("#summary .order-pager .page-info").textContent]).toEqual(["K1", "Orders 1 to 200 of 401"]);
  press(q("#summary .order-pager .page-next"));
  expect([first(), q("#summary .order-pager .page-info").textContent]).toEqual(["K201", "Orders 201 to 400 of 401"]);
  expect(q("#decode > article.card .card-head .num").textContent).toBe("#1");
  // A pick keeps the page of the list, and so does Show all messages.
  press(all("#summary .order-table button.order-pick")[1]);
  expect(q("#summary .order-story strong").textContent).toBe("K202");
  expect([first(), all("#summary .order-table tr.selected td:first-child").map((td) => td.textContent)]).toEqual(["K201", ["K202"]]);
  press(q("#summary .order-story button.show-all"));
  expect(first()).toBe("K201");
  // A filter goes back to the first page of the list.
  const select = all("#summary .filters select").find((s) => [...s.options].some((o) => o.textContent === "CLI"));
  select.selectedIndex = [...select.options].findIndex((o) => o.textContent === "CLI");
  select.dispatchEvent(new window.Event("change", { bubbles: true }));
  expect([first(), q("#summary .order-pager .page-info").textContent]).toEqual(["K1", "Orders 1 to 200 of 201 shown"]);
  press(q("#summary .order-pager .page-next"));
  expect(first()).toBe("K401");
  press(q("#decode-button"));
  expect([first(), q("#summary .order-pager .page-info").textContent]).toEqual(["K1", "Orders 1 to 200 of 401"]);
}, 60000); // 401 orders drawn six times: more than five seconds on a busy machine

test("a card shows the notes of its message after its findings, and where else the same execution is", () => {
  const r = read(
    /* 1 */ order("C1"),
    /* 2 */ fill("C1", "CLI", "E1", "40", "10"),
    /* 3 */ fill("C1", "DROP", "E1", "40", "10"),
    /* 4 */ fill("C1", "AUDIT", "E1", "40", "10"),
    /* 5 */ fill("C1", "CLI", "E2", "x", "10", [14, "100"]),
  );
  expect(r.decoded.map((d) => d.also ?? null)).toEqual([null, [3, 4], [2, 4], [2, 3], null]);
  const notes = r.decoded[4].notes;
  expect(notes.length).toBeGreaterThan(0);
  draw(r);
  expect(texts("#decode p.also")).toEqual([
    "The same execution is in messages #3 (to DROP) and #4 (to AUDIT).",
    "The same execution is in messages #2 (to CLI) and #4 (to AUDIT).",
    "The same execution is in messages #2 (to CLI) and #3 (to DROP).",
  ]);
  expect(kids(card(2)).filter((k) => k !== "ul.findings")).toEqual(["header.card-head", "p.also", "table.fields"]);
  expect(texts("#decode p.check-note")).toEqual(notes);
  const five = kids(card(5));
  expect(five.slice(five.indexOf("ul.findings"))).toEqual(["ul.findings", ...notes.map(() => "p.check-note"), "table.fields"]);
  expect(kids(card(1)).filter((k) => k !== "ul.findings")).toEqual(["header.card-head", "table.fields"]);
  // One other message: the singular.
  const two = read(order("C1"), fill("C1", "CLI", "E1", "40", "10"), fill("C1", "DROP", "E1", "40", "10"));
  draw(two);
  expect(texts("#decode p.also")).toEqual(["The same execution is in message #3 (to DROP).", "The same execution is in message #2 (to CLI)."]);
});

test("the timeline says which report answers a status request, and marks a request without an answer", () => {
  const request = (id) => m("H", "CLI", "BRK", [11, "C1"], [55, "AAA"], [54, "1"], [790, id], own());
  const r = read(
    /* 1 */ order("C1"),
    /* 2 */ request("R1"),
    /* 3 */ rep("C1", "CLI", null, "I", [39, "0"], [790, "R1"], own()),
    /* 4 */ request("R2"),
  );
  expect(r.decoded.map((d) => ["answer" in d ? d.answer : "-", d.answers ?? "-"])).toEqual([["-", "-"], [3, "-"], ["-", 2], [null, "-"]]);
  draw(r);
  const answer = (n) => [...event(n).querySelectorAll("span.answer")].map((s) => s.textContent);
  expect([answer(1), answer(2), answer(3), answer(4)]).toEqual([[], ["answered by #3"], ["answers #2"], ["not answered"]]);
  expect([1, 2, 3, 4].map((n) => event(n).classList.contains("warn"))).toEqual([false, false, false, true]);
  expect(event(4).classList.contains("event")).toBe(true);
});

test("a message with a second timeline row says only on its own row whether it was answered", () => {
  const request = (id, seq) => m("H", "CLI", "BRK", [34, seq], [11, "C1"], [55, "AAA"], [54, "1"], [790, id], own());
  const r = read(
    /* 1 */ order("C1", "CLI", [34, "1"]),
    /* 2 */ request("R1", "2"),
    /* 3 */ request("R2", "5"),
  );
  draw(r);
  const rows = all("#timeline li.event").filter((li) => li.querySelector(".num").textContent === "#3");
  expect(rows.length).toBe(2);
  expect(rows.map((li) => [...li.querySelectorAll("span.answer")].map((s) => s.textContent))).toEqual([[], ["not answered"]]);
  expect(rows.map((li) => li.classList.contains("warn"))).toEqual([false, true]);
});

test("picking an order narrows the timeline to its messages, and cards never stand beside the empty line", () => {
  const r = read(
    /* 1 */ order("C1"),
    /* 2 */ order("C2"),
    /* 3 */ fill("C1", "CLI", "E1", "40", "10"),
  );
  const nums = () => texts("#timeline li.event .num");
  draw(r);
  expect(nums()).toEqual(["#1", "#2", "#3"]);
  expect(all("#decode p.empty").length).toBe(0);
  draw(r, { orderId: "C1" });
  expect(nums()).toEqual(["#1", "#3"]);
  expect(all("#decode > article.card").length).toBe(2);
  expect(all("#decode p.empty").length).toBe(0);
});

test("three other copies of an execution are named with commas and one and; an order in two sessions names both", () => {
  const r = read(
    /* 1 */ order("C1"),
    /* 2 */ fill("C1", "CLI", "E1", "40", "10"),
    /* 3 */ fill("C1", "DROP", "E1", "40", "10"),
    /* 4 */ fill("C1", "AUDIT", "E1", "40", "10"),
    /* 5 */ fill("C1", "RISK", "E1", "40", "10"),
  );
  draw(r);
  expect(texts("#decode p.also")[0]).toBe("The same execution is in messages #3 (to DROP), #4 (to AUDIT) and #5 (to RISK).");
  const sessions = r.orders[0].sessions;
  expect(sessions.length).toBeGreaterThan(1);
  expect(rowsOf()[0][1]).toBe(sessions.join(", "));
});

test("the strip counts the messages with order findings, and the list counts them per order", () => {
  const r = read(order("C1"), fill("C1", "CLI", "E1", "100", "10", [39, "2"], [14, "90"]), order("C2"));
  const flagged = r.decoded.filter((d) => d.findings.length > 0).length;
  expect(r.decoded[1].findings.some((f) => f.rule === "cum_qty")).toBe(true);
  draw(r);
  expect(q("#summary .stats .findings-stat").textContent).toBe(`${flagged} with findings`);
  expect(rowsOf().map((row) => row[6])).toEqual([String(r.orders[0].findings), String(r.orders[1].findings)]);
  expect(r.orders[0].findings).toBeGreaterThan(r.orders[1].findings);
});

test("nothing from the log becomes a class, and what it says is drawn as text", () => {
  const evil = '"><img src=x onerror=1> flagged selected';
  const r = read(order(evil), rep(evil, "CLI", "E1", "8", [39, "8"], [58, evil]));
  draw(r, { orderId: evil });
  expect(document.querySelector("#summary img, #decode img, #timeline img")).toBeNull();
  expect(q("#summary .order-table button.order-pick").textContent.startsWith(evil)).toBe(true);
  expect(q("#summary .order-story span.order-state").textContent).toContain(`"${evil}"`);
  const allowed = /^(order-list|order-table|order-pick|selected|flagged|)$/;
  for (const node of [q("#summary .order-list"), ...q("#summary .order-list").querySelectorAll("*")]) {
    for (const name of node.classList) expect(name).toMatch(allowed);
  }
});
