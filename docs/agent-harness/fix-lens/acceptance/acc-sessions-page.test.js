// @vitest-environment jsdom
// FXL-42: sessions on the page (PRD v2.0 AC-075, AC-076, AC-082; design v2.0 section 30; step 3 part).
// Every figure was worked by hand from sections 25 to 28 for the logs written here. Runs from the repo root.
import { test, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { analyse } from "../src/interpret.js";
import { applyFilters } from "../src/filters.js";
import { render } from "../src/render.js";

const S = "\x01";
const enc = new TextEncoder();
function fixmsg(begin, fields) {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${enc.encode(body).length}${S}`;
  let sum = 0;
  for (const b of enc.encode(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
const party = (text) => {
  const [rest, loc = ""] = text.split("@");
  const [comp, sub = ""] = rest.split("/");
  return { comp, sub, loc };
};
let clock = 0;
// m(type, from, to, seq, extra, begin): SendingTime moves one second per message, so no two are identical.
function m(type, from, to, seq, extra = [], begin = "FIX.4.4") {
  const f = party(from);
  const t = party(to);
  clock += 1;
  const time = `20261129-10:${String(Math.floor(clock / 60) % 60).padStart(2, "0")}:${String(clock % 60).padStart(2, "0")}`;
  const fields = [[35, type]];
  if (f.comp !== "-") fields.push([49, f.comp]);
  if (t.comp !== "-") fields.push([56, t.comp]);
  if (f.sub) fields.push([50, f.sub]);
  if (f.loc) fields.push([142, f.loc]);
  if (t.sub) fields.push([57, t.sub]);
  if (t.loc) fields.push([143, t.loc]);
  fields.push([34, String(seq)], [52, time], ...extra);
  return fixmsg(begin, fields);
}
const HTML = readFileSync("index.html", "utf8");
const CSS = readFileSync("styles.css", "utf8");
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
const draw = (result, filters = {}, handlers, orderId = null, pageNumber = 1) => { page(); render(result, { orderId, filters, page: pageNumber }, handlers); };
const cardNums = () => texts("#decode > article.card .card-head .num");
const card = (n) => all("#decode > article.card").find((c) => c.querySelector(".card-head .num").textContent === `#${n}`);
const events = (n) => all("#timeline li.event").filter((li) => li.querySelector(".num").textContent === `#${n}`);
const kids = (node) => [...node.children].map((c) => c.tagName.toLowerCase() + (c.className ? "." + c.className.trim().split(/\s+/).join(".") : ""));
const sessionRows = () => all("#summary div.sessions table.session-table tbody tr");
const cells = (tr) => [...tr.cells].slice(1).map((c) => c.textContent);
const recorder = () => { const log = []; return { log, pick() {}, clear() {}, setPage() {}, setFilter: (...a) => log.push(["setFilter", ...a]), setSessionRule: (...a) => log.push(["setSessionRule", ...a]) }; };

const LOGON = [[98, "0"], [108, "30"]];
const DUP = [[43, "Y"], [122, "20261129-09:00:00"]];
const hb = (seq, from, to, extra = []) => m("0", from, to, seq, extra);
// Message k of LINES was built by the k-th call of m(), so its SendingTime is 10:00:0k.
const LINES = [
  /* 1 */ m("A", "CLI/D1", "BRK", 1, LOGON),
  /* 2 */ m("A", "BRK", "CLI/D1", 1, LOGON),
  /* 3 */ m("A", "CLI/D2@LON", "BRK", 1, LOGON),
  /* 4 */ hb(2, "CLI/D1", "BRK"),
  /* 5 */ hb(4, "CLI/D1", "BRK"),
  /* 6 */ hb(3, "CLI/D1", "BRK"),
  /* 7 */ hb(4, "CLI/D1", "BRK", DUP),
  /* 8 */ m("2", "BRK", "CLI/D1", 2, [[7, "3"], [16, "3"]]),
  /* 9 */ m("3", "BRK", "CLI/D1", 3, [[45, "2"]]),
  /* 10 */ hb(2, "CLI/D2@LON", "BRK"),
  /* 11 */ fixmsg("FIX.4.4", [[35, "0"], [49, "OTH"], [56, "BRK"], [34, "1"]]),
];
LINES.push(/* 12, an identical copy of 4 */ LINES[3]);
const P = analyse(LINES.join("\n"));
const KEY = JSON.stringify(["FIX.4.4", "BRK", "CLI"]);

test("the log used here: three sessions, one pair with a rule to show", () => {
  expect(P.errors).toEqual([]);
  expect(P.decoded.map((d) => d.session).join("")).toBe("112111111231");
  expect(P.decoded.map((d) => d.repeats)).toEqual([null, null, null, null, null, null, 5, null, null, null, null, 4]);
  expect(P.pairs.map((p) => [p.key, p.rule, p.basis])).toEqual([[KEY, "sub", "logons"], [JSON.stringify(["FIX.4.4", "BRK", "OTH"]), "comp", "single"]]);
  expect(P.timeline.filter((e) => ["SequenceGap", "SequenceTooLow", "Resent"].includes(e.name)).map((e) => `${e.number}:${e.name}`)).toEqual(["5:SequenceGap", "6:SequenceTooLow", "7:Resent"]);
});

test("the sessions panel is the last element of #summary: a table with one row per session", () => {
  draw(P);
  expect(kids(q("#summary"))).toEqual(["div.stats", "div.trades", "div.filters", "div.sessions"]);
  // the note came with FXL-51 (section 30): session 3, OTH and BRK, has no Logon
  expect(kids(q("div.sessions"))).toEqual(["table.session-table", "p.note.session-note", "p.pair-rule"]);
  expect(texts("table.session-table thead th")).toEqual(["Session", "Messages", "First", "Last", "Gaps", "Too low", "Resends", "Rejects", "Restarts", "Late"]);
  expect(sessionRows().length).toBe(3);
  expect(sessionRows().map((tr) => tr.cells.length)).toEqual([10, 10, 10]);
  expect(sessionRows().map(cells)).toEqual([
    ["6 → · 3 ←", "10:00:01", "10:00:04", "1", "1", "1", "1", "0", "0"],
    ["2 → · 0 ←", "10:00:03", "10:00:10", "0", "0", "0", "0", "0", "0"],
    ["1 → · 0 ←", "–", "–", "0", "0", "0", "0", "0", "0"],
  ]);
});

test("the first cell: a button with the two ends, then the version", () => {
  draw(P);
  const first = sessionRows().map((tr) => tr.cells[0]);
  expect(first.map((td) => kids(td).slice(0, 2))).toEqual(Array(3).fill(["button.session-pick", "span.session-version"]));
  expect(first.map((td) => td.querySelector("button.session-pick").textContent)).toEqual(["CLI/D1 ↔ BRK", "CLI/D2@LON ↔ BRK", "OTH ↔ BRK"]);
  expect(first.map((td) => td.querySelector("button.session-pick").type)).toEqual(["button", "button", "button"]);
  expect(first.map((td) => td.querySelector("span.session-version").textContent)).toEqual(["FIX.4.4", "FIX.4.4", "FIX.4.4"]);
  expect(all("tr.selected").length).toBe(0);
});

test("pressing a session asks for the session filter; pressing the chosen one clears it", () => {
  const h = recorder();
  draw(P, {}, h);
  all("button.session-pick")[1].click();
  expect(h.log).toEqual([["setFilter", "session", 2]]);
  const chosen = recorder();
  draw(P, { session: 2 }, chosen);
  expect(sessionRows().map((tr) => tr.className)).toEqual(["", "selected", ""]);
  all("button.session-pick")[1].click();
  all("button.session-pick")[0].click();
  expect(chosen.log).toEqual([["setFilter", "session", null], ["setFilter", "session", 1]]);
});

test("with a session chosen the log is narrowed to it, and the panel still shows the whole log", () => {
  draw(P, { session: 2 });
  expect(cardNums()).toEqual(["#3", "#10"]);
  expect(texts("#summary .stat")[0]).toBe("2 of 12 messages");
  expect(all("#timeline li.event").map((li) => li.querySelector(".num").textContent)).toEqual(["#3", "#10"]);
  expect(all("button.clear-filters").length).toBe(1);
  expect(sessionRows().map(cells)[0]).toEqual(["6 → · 3 ←", "10:00:01", "10:00:04", "1", "1", "1", "1", "0", "0"]);
  expect(sessionRows().length).toBe(3);
  draw(P, { session: 1, senderCompId: "BRK" });
  expect(cardNums()).toEqual(["#2", "#8", "#9"]);
  draw(P);
  expect(all("button.clear-filters").length).toBe(0);
  expect(cardNums().length).toBe(12);
});

test("applyFilters keeps the messages of the chosen session, together with the other filters", () => {
  const numbers = (chosen) => applyFilters(P.decoded, chosen).map((d) => d.number);
  expect(numbers({ session: 1 })).toEqual([1, 2, 4, 5, 6, 7, 8, 9, 12]);
  expect(numbers({ session: 3 })).toEqual([11]);
  expect(numbers({ session: 1, senderSubId: "D1" })).toEqual([1, 4, 5, 6, 7, 12]);
  expect(numbers({ session: 2, senderCompId: "OTH" })).toEqual([]);
  expect(numbers({ session: 9 })).toEqual([]);
  expect(applyFilters(P.decoded, { session: null })).toBe(P.decoded);
});

test("the rule of a pair: its text and a button for the other rule; none for a pair with one shape", () => {
  const h = recorder();
  draw(P, {}, h);
  expect(all("p.pair-rule").length).toBe(1);
  expect(kids(q("p.pair-rule"))).toEqual(["span.pair-text", "button.pair-switch"]);
  expect(q("p.pair-rule span.pair-text").textContent).toBe("CLI ↔ BRK: Logons of this pair carry different SubIDs or LocationIDs, so each is its own session.");
  expect(q("button.pair-switch").textContent).toBe("Read as one session");
  expect(q("button.pair-switch").type).toBe("button");
  q("button.pair-switch").click();
  expect(h.log).toEqual([["setSessionRule", KEY, "comp"]]);
  const one = analyse(LINES.join("\n"), { [KEY]: "comp" });
  const h2 = recorder();
  draw(one, {}, h2);
  expect(sessionRows().length).toBe(2);
  expect(all("button.session-pick").map((b) => b.textContent)).toEqual(["CLI ↔ BRK", "OTH ↔ BRK"]);
  expect(q("p.pair-rule span.pair-text").textContent).toBe("CLI ↔ BRK: You chose to read this pair as one session.");
  expect(q("button.pair-switch").textContent).toBe("Separate by SubID and LocationID");
  q("button.pair-switch").click();
  expect(h2.log).toEqual([["setSessionRule", KEY, "sub"]]);
});

test("timeline: SequenceTooLow is drawn like a gap, Resent like a session event, and a repeat says what it repeats", () => {
  draw(P);
  expect(events(5).map((li) => li.className)).toEqual(["event gap", "event session"]);
  expect(events(6).map((li) => [li.className, li.querySelector(".badge").textContent, li.querySelector(".detail").textContent]))
    .toEqual([["event gap", "SequenceTooLow", "expected 5, received 3"], ["event session", "Heartbeat", ""]]);
  expect(events(7).map((li) => [li.className, li.querySelector(".badge").textContent, li.querySelector(".detail").textContent]))
    .toEqual([["event session", "Resent", "repeats #5"], ["event session", "Heartbeat", ""]]);
  const [resent, own] = events(7);
  expect(resent.querySelectorAll("span.repeat").length).toBe(0);
  expect(own.querySelector("span.repeat").textContent).toBe("repeats #5");
  expect(own.querySelector("span.repeat").nextElementSibling.matches("span.detail")).toBe(true);
  expect(events(12).map((li) => li.querySelector("span.repeat")?.textContent)).toEqual(["repeats #4"]);
  expect(all("#timeline span.repeat").length).toBe(2);
  expect(events(8)[0].querySelector(".detail").textContent).toBe("asked 3 to 3; not answered 3");
  // the strip still counts gaps only
  expect(texts("#summary .stat")).toEqual(["12 messages", "12 valid", "0 malformed", "1 sequence gap", "0 orders"]);
});

test("the card of a repeat says which message it repeats, right under its head", () => {
  draw(P);
  expect(all("#decode p.repeats").length).toBe(2);
  expect(card(7).querySelector("p.repeats").textContent).toBe("Repeats message #5.");
  expect(card(12).querySelector("p.repeats").textContent).toBe("Repeats message #4.");
  expect(kids(card(7)).slice(0, 2)).toEqual(["header.card-head", "p.repeats"]);
  expect(kids(card(4))).toEqual(["header.card-head", "table.fields"]);
  // with findings, the list of findings comes after it
  const noTime = fixmsg("FIX.4.4", [[35, "0"], [49, "A"], [56, "B"], [34, "1"]]);
  draw(analyse(`${noTime}\n${noTime}`));
  expect(kids(card(2))).toEqual(["header.card-head", "p.repeats", "ul.findings", "table.fields"]);
  expect(kids(card(1))).toEqual(["header.card-head", "ul.findings", "table.fields"]);
});

const order = (seq, id) => m("D", "CLI", "BRK", seq, [[11, id], [55, "ACME"], [54, "1"], [38, "100"], [40, "2"], [44, "10"], [60, "20261129-10:00:00"]]);
const fill = (seq, id, exec, qty, cum, status) => m("8", "BRK", "CLI", seq, [[37, `O-${id}`], [11, id], [17, exec], [150, "F"], [39, status],
  [55, "ACME"], [54, "1"], [32, String(qty)], [31, "10"], [151, String(100 - cum)], [14, String(cum)], [6, "10"]]);

test("the order banner reads its state from the messages that are not repeats (FL-11)", () => {
  const partial = fill(1, "C1", "E1", 60, 60, "1");
  const r = analyse([order(1, "C1"), partial, fill(2, "C1", "E2", 40, 100, "2"), partial].join("\n"));
  expect(r.errors).toEqual([]);
  expect(r.decoded.map((d) => d.repeats)).toEqual([null, null, null, 2]);
  draw(r, {}, undefined, "C1");
  expect(cardNums()).toEqual(["#1", "#2", "#3", "#4"]);
  const state = q("#summary .order-story span.order-state").textContent;
  expect(state).toContain("100 filled @ 10");
  expect(state).not.toContain("60 filled");
  expect(texts("#summary .trades table.trade-table tbody td").slice(0, 3)).toEqual(["ACME", "1", "100"]);
  expect(kids(q("#summary"))).toEqual(["div.order-story", "div.stats", "div.trades", "div.order-list", "div.filters", "div.sessions"]);
});

test("with more than one page the pager stands between the filters and the sessions panel", () => {
  const lines = Array.from({ length: 450 }, (_, i) => fixmsg("FIX.4.4", [[35, "0"], [49, "A"], [56, "B"], [34, String(i + 1)], [52, "20261129-10:00:00"]]));
  const big = analyse(lines.join("\n"));
  draw(big, {}, undefined, null, 2);
  expect(kids(q("#summary"))).toEqual(["div.stats", "div.trades", "div.filters", "nav.pager", "div.sessions"]);
  expect(q("#decode").lastElementChild.matches("nav.pager")).toBe(true);
  expect(all("nav.pager").length).toBe(2);
  expect(sessionRows().map(cells)).toEqual([["450 → · 0 ←", "10:00:00", "10:00:00", "0", "0", "0", "0", "0", "0"]]);
});

test("no sessions, no panel: an empty log, a log over the limit, and a result without sessions", () => {
  draw(analyse("nothing here"));
  expect(kids(q("#summary"))).toEqual(["div.stats", "div.trades", "div.filters"]);
  draw(analyse(Array.from({ length: 10001 }, (_, i) => fixmsg("FIX.4.4", [[35, "0"], [49, "A"], [56, "B"], [34, String(i + 1)]])).join("\n")));
  expect(all("div.sessions").length).toBe(0);
  const { sessions: _s, pairs: _p, ...bare } = P;
  draw(bare);
  expect(all("div.sessions").length).toBe(0);
  expect(cardNums().length).toBe(12);
});

test("values from the log never reach a class or markup in the panel", () => {
  const r = analyse([m("A", "<b>x/selected", "BRK", 1, LOGON), m("A", "<b>x/<i>y@<u>z", "BRK", 1, LOGON)].join("\n"));
  expect(r.errors).toEqual([]);
  draw(r, { session: 2 });
  expect(all("button.session-pick").map((b) => b.textContent)).toEqual(["<b>x/selected ↔ BRK", "<b>x/<i>y@<u>z ↔ BRK"]);
  expect(q("span.pair-text").textContent.startsWith("<b>x ↔ BRK: ")).toBe(true);
  expect(all("div.sessions b, div.sessions i, div.sessions u").length).toBe(0);
  expect(sessionRows().map((tr) => tr.className)).toEqual(["", "selected"]);
});

test("styles.css styles the panel and the chosen row", () => {
  expect(CSS).toMatch(/\.session-table\b[^{]*\{[^}]+\}/);
  expect(CSS).toMatch(/\.selected\b[^{]*\{[^}]+\}/);
});

// ---- src/main.js, through the page ----
async function decoded(text) {
  await boot();
  q("#paste").value = text;
  q("#decode-button").click();
}
// No Logon: by CompID the numbers 1 1 2 2 break twice, by SubID never, so the pair separates.
const FLAT = [hb(1, "CLI/D1", "BRK"), hb(1, "CLI/D2", "BRK"), hb(2, "CLI/D1", "BRK"), hb(2, "CLI/D2", "BRK")].join("\n");
const SEQUENCE_TEXT = "CLI ↔ BRK: No Logon for this pair. Read as one session its sequence numbers break 2 times; read by SubID and LocationID, 0 times. So each is its own session.";

test("main.js: the switch reads the pair the other way and back, and Decode forgets the choice", async () => {
  await decoded(FLAT);
  expect(all("button.session-pick").map((b) => b.textContent)).toEqual(["CLI/D1 ↔ BRK", "CLI/D2 ↔ BRK"]);
  expect(q("span.pair-text").textContent).toBe(SEQUENCE_TEXT);
  expect(all("#timeline li.gap").length).toBe(0);
  q("button.pair-switch").click();
  expect(all("button.session-pick").map((b) => b.textContent)).toEqual(["CLI ↔ BRK"]);
  expect(q("span.pair-text").textContent).toBe("CLI ↔ BRK: You chose to read this pair as one session.");
  expect(all("#timeline li.gap .badge").map((n) => n.textContent)).toEqual(["SequenceTooLow", "SequenceTooLow"]);
  expect(sessionRows().map(cells)[0].slice(3)).toEqual(["0", "2", "0", "0", "0", "0"]);
  q("button.pair-switch").click();
  expect(all("button.session-pick").length).toBe(2);
  expect(q("span.pair-text").textContent).toBe("CLI ↔ BRK: You chose to separate this pair by SubID and LocationID.");
  expect(all("#timeline li.gap").length).toBe(0);
  q("button.pair-switch").click();
  expect(all("button.session-pick").length).toBe(1);
  q("#decode-button").click();
  expect(all("button.session-pick").length).toBe(2);
  expect(q("span.pair-text").textContent).toBe(SEQUENCE_TEXT);
});

test("main.js: choosing a session narrows the log; Clear filters, the switch and Decode each bring it back", async () => {
  await decoded(FLAT);
  all("button.session-pick")[1].click();
  expect(cardNums()).toEqual(["#2", "#4"]);
  expect(sessionRows().map((tr) => tr.className)).toEqual(["", "selected"]);
  all("button.session-pick")[1].click();
  expect(cardNums().length).toBe(4);
  expect(all("tr.selected").length).toBe(0);
  all("button.session-pick")[0].click();
  expect(cardNums()).toEqual(["#1", "#3"]);
  q("button.clear-filters").click();
  expect(cardNums().length).toBe(4);
  all("button.session-pick")[1].click();
  q("button.pair-switch").click();
  expect(cardNums().length).toBe(4);
  expect(all("tr.selected").length).toBe(0);
  expect(all("button.clear-filters").length).toBe(0);
  all("button.session-pick")[0].click();
  expect(cardNums().length).toBe(4);
  expect(sessionRows().map((tr) => tr.className)).toEqual(["selected"]);
  q("#decode-button").click();
  expect(all("tr.selected").length).toBe(0);
});
