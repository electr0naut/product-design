// @vitest-environment jsdom
// FXL-37: repeating groups on the message card (PRD v2.0 AC-070; design v2.0 section 19, "On the card").
// The place of each field follows from section 19 and the pinned dictionary; positions are counted in the
// message as built here (8 is field 0, 9 is field 1, the body starts at field 7). Runs from the repo root.
import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { analyse } from "../src/interpret.js";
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
const HTML = readFileSync("index.html", "utf8");
const CSS = readFileSync("styles.css", "utf8");
const page = () => { document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, ""); };
const draw = (result) => { page(); render(result, { orderId: null, filters: {}, page: 1 }, undefined); };
const all = (sel) => [...document.querySelectorAll(sel)];
const card = (n) => all("#decode > article.card").find((c) => c.querySelector(".card-head .num").textContent === `#${n}`);
const rows = (n) => [...card(n).querySelectorAll("table.fields tbody tr")];
const classes = (tr) => [...tr.classList].sort().join(" ");

const T = "20261129-10:00:00";
const TAIL = `55=ACME 54=1 60=${T} 38=100 40=1`;
const text = (type, body, begin = "FIX.4.4") =>
  fixmsg(begin, [[35, type], [49, "A"], [56, "B"], [34, "1"], [52, T], ...body.trim().split(/\s+/).filter(Boolean).map((p) => p.split("="))]);
const RESULT = analyse([
  /* 1 */ text("D", `11=C1 453=2 448=P1 447=D 452=1 802=2 523=S1 803=1 523=S2 448=P2 447=D ${TAIL}`),
  /* 2 */ text("0", ""),
  /* 3 */ text("D", `11=C1 453=2 447=? 448=P1 ${TAIL}`),
  /* 4 */ text("0", "453=1 448=P1"),
  /* 5 */ text("D", "453=1 448=P1", "FIX.4.1"),
].join("\n"));
// Card 1, body rows from field 7: 11, 453, then the two party entries with a nested group in the first.
const CARD1 = ["", "", "depth-1 entry-start", "depth-1", "depth-1", "depth-1", "depth-2 entry-start", "depth-2", "depth-2 entry-start",
  "depth-1 entry-start", "depth-1", "", "", "", "", "", ""];

test("the log used here: five messages, findings on the third and fourth only", () => {
  expect(RESULT.errors).toEqual([]);
  expect(RESULT.decoded.map((m) => m.findings.map((f) => `${f.rule} ${f.index}`))).toEqual([
    [], [], ["group_first 9", "not_in_code_set 9"], ["not_in_message 7", "not_in_message 8"], [],
  ]);
});

test("each row inside a group has the class of its depth, and the first row of each entry is marked", () => {
  draw(RESULT);
  const r = rows(1);
  expect(r.length).toBe(24);
  expect(r.slice(0, 7).map(classes)).toEqual(Array(7).fill(""));
  expect(r.slice(7).map(classes)).toEqual(CARD1);
});

test("the first row of an entry shows the entry's number before the tag number, in a span of its own", () => {
  draw(RESULT);
  const r = rows(1);
  const first = (i) => r[i].cells[0];
  for (const [i, n, tag] of [[9, "1", "448"], [13, "1", "523"], [15, "2", "523"], [16, "2", "448"]]) {
    expect(first(i).children.length, `row ${i}`).toBe(1);
    expect(first(i).firstChild, `row ${i}`).toBe(first(i).firstElementChild);
    expect(first(i).firstElementChild.matches("span.entry-num"), `row ${i}`).toBe(true);
    expect(first(i).firstElementChild.textContent, `row ${i}`).toBe(n);
    expect(first(i).textContent.slice(n.length).trim(), `row ${i}`).toBe(tag);
  }
  expect(card(1).querySelectorAll(".entry-num").length).toBe(4);
  expect(card(1).querySelectorAll("tr.entry-start").length).toBe(4);
  expect(card(1).querySelectorAll("tr:not(.entry-start) .entry-num").length).toBe(0);
});

test("rows keep the order of the message and their four cells", () => {
  draw(RESULT);
  const r = rows(1);
  expect(r.map((tr) => tr.cells.length)).toEqual(Array(24).fill(4));
  expect(r.map((tr) => tr.cells[0].lastChild.textContent.trim()).join(" "))
    .toBe("8 9 35 49 56 34 52 11 453 448 447 452 802 523 803 523 448 447 55 54 60 38 40 10");
  expect(r[10].cells[0].textContent).toBe("447");
  expect(r[10].cells[0].children.length).toBe(0);
  expect([...r[9].cells].slice(1).map((c) => c.textContent)).toEqual(["PartyID", "P1", ""]);
});

test("a row can be flagged and in a group at once", () => {
  draw(RESULT);
  const r = rows(3);
  expect(r.slice(7, 11).map(classes)).toEqual(["", "", "depth-1 entry-start flagged", "depth-1 entry-start"]);
  expect([...card(3).querySelectorAll("li.finding")].map((li) => li.textContent))
    .toEqual(["A NoPartyIDs entry must start with PartyID (448)", "PartyIDSource (447) has a value that is not in its code set"]);
});

test("a message without groups, a group the message does not have, and an unsupported version have no group marks", () => {
  draw(RESULT);
  for (const n of [2, 4, 5]) {
    expect(card(n).querySelectorAll("[class*=depth-], .entry-start, .entry-num").length, `card ${n}`).toBe(0);
  }
  expect(rows(4).map(classes).slice(7)).toEqual(["flagged", "flagged", ""]);
});

test("depths above 4 use depth-4, and the classes come from a fixed list", () => {
  const m = RESULT.decoded[1];
  const places = [0, 1, 2, 3, 4, 5, 6, 40].map((depth, i) => ({ depth, entry: depth === 0 ? null : i, starts: depth > 0 }));
  expect(m.fields.length).toBe(places.length);
  draw({ ...RESULT, orders: [], decoded: [RESULT.decoded[0], { ...m, groups: places }] });
  expect(rows(2).map(classes)).toEqual(["", ...["depth-1", "depth-2", "depth-3", "depth-4", "depth-4", "depth-4", "depth-4"].map((c) => `${c} entry-start`)]);
  expect(rows(2).slice(1).map((tr) => tr.cells[0].firstElementChild.textContent)).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
  expect(all("[class*=depth-5], [class*=depth-6], [class*=depth-40]").length).toBe(0);
});

test("a message decoded without groups (no groups key) draws flat", () => {
  draw({ ...RESULT, decoded: RESULT.decoded.map(({ groups, ...rest }) => rest) });
  expect(all("#decode > article.card").length).toBe(5);
  expect(all("[class*=depth-], .entry-start, .entry-num").length).toBe(0);
  expect(rows(3).map(classes).slice(7, 11)).toEqual(["", "", "flagged", ""]);
});

test("values from the log never reach a class or markup in a group row", () => {
  const bad = analyse(text("D", `11=C1 453=1 448=<b>x</b> 447=depth-4 ${TAIL}`));
  draw(bad);
  // 447=depth-4 is not in the code set of PartyIDSource, so that row is flagged too.
  expect(rows(1).slice(9, 11).map(classes)).toEqual(["depth-1 entry-start", "depth-1 flagged"]);
  expect(rows(1)[9].cells[2].textContent).toBe("<b>x</b>");
  expect(card(1).querySelectorAll("b").length).toBe(0);
});

test("styles.css indents the four depths and styles the entry number", () => {
  for (const d of [1, 2, 3, 4]) expect(CSS, `depth-${d}`).toMatch(new RegExp(`\\.depth-${d}\\b[^{]*\\{[^}]*padding-left`));
  expect(CSS).toMatch(/\.entry-num\b[^{]*\{[^}]+\}/);
  expect(CSS).not.toMatch(/\.depth-5\b/);
});
