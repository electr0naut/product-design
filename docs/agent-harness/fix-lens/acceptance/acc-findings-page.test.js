// @vitest-environment jsdom
// FXL-32: findings on the page, the findings filter and the left-out note (PRD v2.0 AC-065, AC-068; design
// v2.0 sections 21 and 22). The findings of each message below follow from design section 18; the positions
// are counted in the message as built here (8 is field 0, 9 is field 1). Runs from the repo root.
import { test, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { analyse } from "../src/analyse.js";
import { render } from "../src/render.js";
import { applyFilters } from "../src/filters.js";

const S = "\x01";
const enc = new TextEncoder();
function fixmsg(begin, fields) {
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
const draw = (result, filters = {}, handlers, orderId = null) => { page(); render(result, { orderId, filters, page: 1 }, handlers); };
const cardNums = () => texts("#decode > article.card .card-head .num");
const card = (n) => all("#decode > article.card").find((c) => c.querySelector(".card-head .num").textContent === `#${n}`);
const shape = (node) => [...node.children].map((c) => c.tagName.toLowerCase() + (c.className ? "." + c.className.trim().split(/\s+/).join(".") : ""));
const flaggedRows = (n) => [...card(n).querySelectorAll("table.fields tbody tr")].map((tr, i) => (tr.classList.contains("flagged") ? i : null)).filter((i) => i !== null);

const T = "20261128-10:00:00";
const FILL_HEAD = [[37, "O1"], [11, "C1"], [150, "F"], [39, "1"], [55, "ACME"], [54, "1"]];
const TEXT = [
  /* 1 */ fixmsg("FIX.4.4", [[35, "0"], [49, "A"], [56, "B"], [34, 1], [52, T]]),
  /* 2 */ fixmsg("FIX.4.4", [[35, "0"], [49, "A"], [56, "B"], [34, 2]]),
  /* 3 */ fixmsg("FIX.4.4", [[35, "0"], [49, "B"], [56, "A"], [34, 1], [52, T], [112, ""]]),
  /* 4 */ fixmsg("FIX.4.4", [[35, "D"], [49, "A"], [56, "B"], [34, 3], [52, T], [11, "C1"], [1, "ACC"], [55, "ACME"], [54, "1"], [60, T], [38, "1e3"], [40, "Z"], [40, "2"]]),
  /* 5 */ "8=FIX.4.4|9=5|35=0|10=000|",
  /* 6 */ fixmsg("FIX.4.1", [[35, "0"], [49, "A"], [56, "B"], [34, 4]]),
  /* 7 */ fixmsg("FIX.4.4", [[35, "8"], [49, "B"], [56, "A"], [34, 2], [52, T], [17, "E1"], ...FILL_HEAD, [32, "1e3"], [31, "10"], [151, "0"], [14, "100"], [6, "10"]]),
  /* 8 */ fixmsg("FIX.4.4", [[35, "8"], [49, "B"], [56, "A"], [34, 3], [52, T], [17, "E2"], ...FILL_HEAD, [32, "40"], [31, "10"], [151, "60"], [14, "140"], [6, "10"]]),
].join("\n");
const RESULT = analyse(TEXT);
const FINDINGS = {
  2: ["SendingTime (52) is required in Heartbeat and is missing"],
  3: ["TestReqID (112) has no value"],
  4: ["OrderQty (38) does not have the form of Qty", "OrdType (40) has a value that is not in its code set", "OrdType (40) appears more than once"],
  7: ["LastQty (32) does not have the form of Qty"],
};
const FLAGGED = { 2: [], 3: [7], 4: [12, 13, 14], 7: [14] };

test("the log used here: seven messages, one malformed, four with the findings listed above", () => {
  expect(RESULT.ok).toBe(true);
  expect(RESULT.errors.map((e) => e.number)).toEqual([5]);
  expect(RESULT.decoded.map((m) => m.number)).toEqual([1, 2, 3, 4, 6, 7, 8]);
  for (const m of RESULT.decoded) expect(m.findings.map((f) => f.text), `message ${m.number}`).toEqual(FINDINGS[m.number] ?? []);
});

test("a card with findings lists them between its head and its field table, one item each, in order", () => {
  draw(RESULT);
  for (const n of [2, 3, 4, 7]) {
    // #7 has a LastQty that is no number, so its order check leaves a note (FXL-58), drawn after the list (FXL-60).
    expect(shape(card(n)), `card ${n}`).toEqual(["header.card-head", "ul.findings", ...(n === 7 ? ["p.check-note"] : []), "table.fields"]);
    const list = card(n).querySelector("ul.findings");
    expect(shape(list)).toEqual(FINDINGS[n].map(() => "li.finding"));
    expect([...list.children].map((li) => li.textContent)).toEqual(FINDINGS[n]);
    expect(list.querySelectorAll("li *").length).toBe(0);
  }
});

test("the row of each field that a finding points to is marked, and no other", () => {
  draw(RESULT);
  for (const n of [2, 3, 4, 7]) expect(flaggedRows(n), `card ${n}`).toEqual(FLAGGED[n]);
  expect(card(3).querySelectorAll("tbody tr")[7].cells[0].textContent).toBe("112");
  expect(card(4).querySelectorAll("tbody tr")[12].cells[0].textContent).toBe("38");
  expect(all("tr.flagged").length).toBe(5);
  expect(all("thead tr.flagged").length).toBe(0);
});

test("a card without findings is as before: no list and no marked row", () => {
  draw(RESULT);
  for (const n of [1, 6, 8]) {
    expect(shape(card(n)), `card ${n}`).toEqual(["header.card-head", "table.fields"]);
    expect(card(n).querySelectorAll(".findings, .finding, .flagged").length).toBe(0);
  }
  expect(shape(card(5))).toEqual(["header.card-head", "p.error-text"]);
  expect(all("ul.findings").length).toBe(4);
});

test("a message decoded without findings (no findings key) draws as one with none", () => {
  const bare = { ...RESULT, orders: [], decoded: RESULT.decoded.map(({ findings, ...rest }) => rest) };
  draw(bare);
  expect(all(".findings, .finding, .flagged").length).toBe(0);
  expect(q("#summary .stats").lastElementChild.textContent).toBe("0 with findings");
  expect(applyFilters(bare.decoded, { findings: true })).toEqual([]);
});

test("the summary strip ends with the number of messages with findings, and it is not a .stat", () => {
  draw(RESULT);
  const strip = q("#summary .stats");
  expect(strip.lastElementChild.matches("span.findings-stat")).toBe(true);
  expect(strip.lastElementChild.classList.contains("stat")).toBe(false);
  expect(texts("#summary .stats .findings-stat")).toEqual(["4 with findings"]);
  expect(texts("#summary .stats .stat")).toEqual(["8 messages", "7 valid", "1 malformed", "0 sequence gaps", "1 order"]);
});

test("the number is written the same for none, one and many", () => {
  const clean = fixmsg("FIX.4.4", [[35, "0"], [49, "A"], [56, "B"], [34, 1], [52, T]]);
  const bad = fixmsg("FIX.4.4", [[35, "0"], [49, "A"], [56, "B"], [34, 2]]);
  draw(analyse(clean));
  expect(texts(".findings-stat")).toEqual(["0 with findings"]);
  draw(analyse(`${clean}\n${bad}`));
  expect(texts(".findings-stat")).toEqual(["1 with findings"]);
  draw(analyse(""));
  expect(texts(".findings-stat")).toEqual(["0 with findings"]);
});

test("when the log is narrowed the number counts the messages shown", () => {
  draw(RESULT, { senderCompId: "A" });
  expect(cardNums()).toEqual(["#1", "#2", "#4", "#6"]);
  expect(texts(".findings-stat")).toEqual(["2 with findings"]);
  expect(q("#summary .stats").lastElementChild.matches("span.findings-stat")).toBe(true);
  draw(RESULT, { senderCompId: "B" });
  expect(texts(".findings-stat")).toEqual(["2 with findings"]);
  draw(RESULT, {}, undefined, "C1");
  expect(cardNums()).toEqual(["#4", "#7", "#8"]);
  expect(texts(".findings-stat")).toEqual(["2 with findings"]);
});

test("applyFilters: findings true keeps only the messages with a finding", () => {
  const d = RESULT.decoded;
  const nums = (chosen) => applyFilters(d, chosen).map((m) => m.number);
  expect(nums({ findings: true })).toEqual([2, 3, 4, 7]);
  expect(nums({ findings: true, senderCompId: "A" })).toEqual([2, 4]);
  expect(nums({ findings: true, senderCompId: "B", targetCompId: "A" })).toEqual([3, 7]);
  expect(nums({ findings: true, senderCompId: "NOBODY" })).toEqual([]);
  expect(nums({ findings: null })).toEqual([1, 2, 3, 4, 6, 7, 8]);
  expect(nums({})).toEqual([1, 2, 3, 4, 6, 7, 8]);
  expect(nums({ findings: null, senderCompId: "B" })).toEqual([3, 7, 8]);
});

test("applyFilters: the account filter brings the whole order, the findings filter then keeps only its messages with a finding", () => {
  const d = RESULT.decoded;
  expect(applyFilters(d, { account: "ACC" }).map((m) => m.number)).toEqual([4, 7, 8]);
  expect(applyFilters(d, { account: "ACC", findings: true }).map((m) => m.number)).toEqual([4, 7]);
});

test("the filter panel: the five filters, then the findings checkbox with its text", () => {
  draw(RESULT);
  expect(shape(q("#summary .filters")).filter((s) => s !== "div.search")).toEqual(["label.filter", "label.filter", "label.filter", "label.filter", "label.filter", "label.findings-filter"]);
  const label = q("#summary .filters label.findings-filter");
  expect(shape(label)).toEqual(["input", "span"]);
  expect(label.querySelector("input").type).toBe("checkbox");
  expect(label.querySelector("input").checked).toBe(false);
  expect(label.querySelector("span").textContent).toBe("Only messages with findings");
  expect(all("#summary .filters select").length).toBe(5);
});

test("with the findings filter set: the box is ticked, the log is narrowed and Clear filters is offered", () => {
  draw(RESULT, { findings: true });
  expect(q("label.findings-filter input").checked).toBe(true);
  expect(shape(q("#summary .filters")).filter((s) => s !== "div.search").slice(5)).toEqual(["label.findings-filter", "button.clear-filters"]);
  expect(cardNums()).toEqual(["#2", "#3", "#4", "#7"]);
  expect(all("article.card.malformed").length).toBe(0);
  expect(texts("#summary .stats .stat")[0]).toBe("4 of 8 messages");
  expect(texts(".findings-stat")).toEqual(["4 with findings"]);
  expect(all("#timeline li.event").length).toBe(4);
  draw(RESULT, { findings: true, senderCompId: "A" });
  expect(cardNums()).toEqual(["#2", "#4"]);
  expect(texts("#summary .stats .stat")[0]).toBe("2 of 8 messages");
  draw(RESULT, { findings: null });
  expect(q("label.findings-filter input").checked).toBe(false);
  expect(all("button.clear-filters").length).toBe(0);
  expect(cardNums().length).toBe(8);
});

test("the findings filter and a picked order narrow together", () => {
  draw(RESULT, { findings: true }, undefined, "C1");
  expect(cardNums()).toEqual(["#4", "#7"]);
  expect(texts(".findings-stat")).toEqual(["2 with findings"]);
});

test("changing the box calls setFilter with findings and true, or null", () => {
  const calls = [];
  const handlers = { setFilter: (key, value) => calls.push([key, value]) };
  draw(RESULT, {}, handlers);
  let box = q("label.findings-filter input");
  box.checked = true;
  box.dispatchEvent(new window.Event("change", { bubbles: true }));
  expect(calls).toEqual([["findings", true]]);
  draw(RESULT, { findings: true }, handlers);
  box = q("label.findings-filter input");
  box.checked = false;
  box.dispatchEvent(new window.Event("change", { bubbles: true }));
  expect(calls).toEqual([["findings", true], ["findings", null]]);
  draw(RESULT, {});
  box = q("label.findings-filter input");
  box.checked = true;
  expect(() => box.dispatchEvent(new window.Event("change", { bubbles: true }))).not.toThrow();
});

test("a log with no message that has a finding: the filter gives the no-match text, not an error", () => {
  const clean = analyse(fixmsg("FIX.4.4", [[35, "0"], [49, "A"], [56, "B"], [34, 1], [52, T]]));
  draw(clean, { findings: true });
  expect(cardNums()).toEqual([]);
  expect(all("#decode p.empty").length).toBe(1);
  expect(texts("#summary .stats .stat")[0]).toBe("0 of 1 messages");
});

// ---- the left-out note ----
const LEFT = "fills were left out because their quantity or price is not a number.";

test("the left-out note stands after the other notes of the trading summary", () => {
  draw(RESULT);
  expect(shape(q("#summary .trades"))).toEqual(["table.trade-table", "p.note", "p.note.left-out"]);
  expect(texts("#summary .trades p.left-out")).toEqual(["1 fill was left out because its quantity or price is not a number."]);
  // the fill that is left out is not in the figures: one order, 40 filled at 10
  expect([...q("#summary .trade-table tbody tr").cells].map((c) => c.textContent).slice(0, 4)).toEqual(["ACME", "1", "40", "10"]);
});

test("the note with several left out, with an unmatched note, and with no row at all", () => {
  const head = [[49, "B"], [56, "A"], [52, T]];
  const fill = (seq, id, qty, px) => fixmsg("FIX.4.4", [[35, "8"], ...head, [34, seq], [17, id], ...FILL_HEAD, [32, qty], [31, px], [151, "0"], [14, "0"], [6, "0"]]);
  const cancel = fixmsg("FIX.4.4", [[35, "8"], ...head, [34, 9], [17, "X1"], [19, "NONE"], [37, "O1"], [11, "C1"], [150, "H"], [39, "1"], [55, "ACME"], [54, "1"], [151, "0"], [14, "0"], [6, "0"]]);
  draw(analyse([fill(1, "E1", "0x10", "10"), fill(2, "E2", "10", "ten"), fill(3, "E3", "+5", "1")].join("\n")));
  expect(shape(q("#summary .trades"))).toEqual(["p.empty", "p.note.left-out"]);
  expect(texts("p.left-out")).toEqual([`3 ${LEFT}`]);
  draw(analyse([fill(1, "E1", "0x10", "10"), fill(2, "E2", "10", "2"), fill(3, "E3", "+5", "1"), cancel].join("\n")));
  expect(shape(q("#summary .trades"))).toEqual(["table.trade-table", "p.note", "p.note.unmatched", "p.note.left-out"]);
  expect(texts("p.left-out")).toEqual([`2 ${LEFT}`]);
});

test("no note when nothing is left out, and the note follows the messages shown", () => {
  draw(analyse(TEXT.split("\n").filter((_, i) => i !== 6).join("\n")));
  expect(all("p.left-out").length).toBe(0);
  draw(RESULT, { senderCompId: "A" });
  expect(all("p.left-out").length).toBe(0);
  draw(RESULT, { senderCompId: "B" });
  expect(texts("p.left-out")).toEqual(["1 fill was left out because its quantity or price is not a number."]);
  draw(RESULT, { findings: true });
  expect(texts("p.left-out")).toEqual(["1 fill was left out because its quantity or price is not a number."]);
});

// ---- src/main.js, through the page ----
async function decoded(text) {
  await boot();
  q("#paste").value = text;
  q("#decode-button").click();
}
const tick = (on) => {
  const box = q("label.findings-filter input");
  box.checked = on;
  box.dispatchEvent(new window.Event("change", { bubbles: true }));
};

test("main.js: ticking the box narrows the log, the box stays ticked, unticking brings every message back", async () => {
  await decoded(TEXT);
  expect(cardNums().length).toBe(8);
  tick(true);
  expect(cardNums()).toEqual(["#2", "#3", "#4", "#7"]);
  expect(q("label.findings-filter input").checked).toBe(true);
  expect(all("button.clear-filters").length).toBe(1);
  tick(false);
  expect(cardNums().length).toBe(8);
  expect(q("label.findings-filter input").checked).toBe(false);
  expect(all("button.clear-filters").length).toBe(0);
});

test("main.js: Clear filters and Decode both clear the findings filter", async () => {
  await decoded(TEXT);
  tick(true);
  const select = all("#summary .filters label.filter select")[1];
  select.selectedIndex = [...select.options].findIndex((o) => o.textContent === "A");
  select.dispatchEvent(new window.Event("change", { bubbles: true }));
  expect(cardNums()).toEqual(["#2", "#4"]);
  expect(q("label.findings-filter input").checked).toBe(true);
  q("button.clear-filters").click();
  expect(cardNums().length).toBe(8);
  expect(q("label.findings-filter input").checked).toBe(false);
  tick(true);
  expect(cardNums().length).toBe(4);
  q("#decode-button").click();
  expect(cardNums().length).toBe(8);
  expect(q("label.findings-filter input").checked).toBe(false);
});

test("main.js: ticking the box goes back to page 1", async () => {
  const lines = [];
  for (let i = 1; i <= 450; i++) lines.push(fixmsg("FIX.4.4", i % 2 ? [[35, "0"], [49, "A"], [56, "B"], [34, i], [52, T]] : [[35, "0"], [49, "A"], [56, "B"], [34, i]]));
  await decoded(lines.join("\n"));
  q("#summary nav.pager button.page-next").click();
  expect(texts("nav.pager span.page-info")[0]).toBe("Messages 201 to 400 of 450");
  tick(true);
  expect(texts("nav.pager span.page-info")[0]).toBe("Messages 1 to 200 of 225 shown");
  expect(cardNums()[0]).toBe("#2");
  expect(texts(".findings-stat")).toEqual(["225 with findings"]);
});
