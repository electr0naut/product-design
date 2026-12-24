// @vitest-environment jsdom
// FXL-51: step 4 on the page: session notes, the clean end, and the warn class (PRD v2.0 AC-083 to AC-086;
// design v2.0 section 30). The logs were worked by hand from section 29. Runs from the repo root.
import { test, expect, vi } from "vitest";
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
const party = (text) => {
  const [rest, loc = ""] = text.split("@");
  const [comp, sub = ""] = rest.split("/");
  return { comp, sub, loc };
};
// at(time, type, from, to, seq, extra): time is "HH:MM:SS" on 2026-11-30, or null for a message without 52.
function at(time, type, from, to, seq, extra = []) {
  const f = party(from);
  const t = party(to);
  const fields = [[35, type], [49, f.comp], [56, t.comp]];
  if (f.sub) fields.push([50, f.sub]);
  if (f.loc) fields.push([142, f.loc]);
  if (t.sub) fields.push([57, t.sub]);
  if (t.loc) fields.push([143, t.loc]);
  fields.push([34, String(seq)]);
  if (time !== null) fields.push([52, `20261130-${time}`]);
  return fixmsg("FIX.4.4", [...fields, ...extra]);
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
const draw = (result, filters = {}, pageNumber = 1) => { page(); render(result, { orderId: null, filters, page: pageNumber }, {}); };
const kids = (node) => [...node.children].map((c) => c.tagName.toLowerCase() + (c.className ? "." + c.className.trim().split(/\s+/).join(".") : ""));
const sessionRows = () => all("#summary div.sessions table.session-table tbody tr");
const notes = () => all("#summary div.sessions p.session-note").map((p) => p.textContent);
const rows = () => all("#timeline li.event").map((li) => [li.querySelector(".num").textContent, li.querySelector(".badge").textContent, li.className.trim().split(/\s+/).sort().join(" ")]);
const read = (...lines) => { const r = analyse(lines.join("\n")); expect(r.errors).toEqual([]); return r; };
const LOGON = [[98, "0"], [108, "30"]];
const N1 = "No Logon in the log, so late heartbeats are not checked.";
const N3 = "1 message has no readable SendingTime (52) and is not checked for late heartbeats.";

// Session 1, CLI and BRK: a Logon each, a Logout each. Session 2, CL2 and BRK: two heartbeats, no Logon.
const TWO = [
  at("10:00:00", "A", "CLI", "BRK", 1, LOGON), at("10:00:01", "A", "BRK", "CLI", 1, LOGON),
  at("10:00:02", "0", "CL2", "BRK", 1), at("10:00:03", "0", "BRK", "CL2", 1),
  at("10:00:04", "5", "CLI", "BRK", 2), at("10:00:05", "5", "BRK", "CLI", 2),
];

test("the log used here: one clean session without a note, one with a note and no clean end", () => {
  const r = read(...TWO);
  expect(r.sessions.map((s) => [s.cleanEnd, s.heartbeat])).toEqual([[true, { interval: 30, note: null }], [false, { interval: null, note: N1 }]]);
});

test("a clean end is the word clean, after the button and the version; no clean end, no word", () => {
  draw(read(...TWO));
  const firstCells = sessionRows().map((tr) => tr.cells[0]);
  expect(firstCells.map(kids)).toEqual([["button.session-pick", "span.session-version", "span.session-end"], ["button.session-pick", "span.session-version"]]);
  expect(all("span.session-end").map((n) => n.textContent)).toEqual(["clean"]);
});

test("a session with a note has it after the table: the button's text, a colon and the note", () => {
  draw(read(...TWO));
  expect(kids(q("#summary div.sessions"))).toEqual(["table.session-table", "p.note.session-note"]);
  expect(notes()).toEqual([`CL2 ↔ BRK: ${N1}`]);
});

test("notes stand in session order, before the rule of the pair", () => {
  const r = read(
    at("10:00:00", "A", "CLI/D1", "BRK", 1, LOGON), at("10:00:01", "A", "BRK", "CLI/D1", 1, LOGON),
    at("10:00:02", "A", "CLI/D2@LON", "BRK", 1, LOGON), at(null, "0", "CLI/D2@LON", "BRK", 2), at(null, "0", "CLI/D1", "BRK", 2),
  );
  draw(r);
  expect(kids(q("#summary div.sessions"))).toEqual(["table.session-table", "p.note.session-note", "p.note.session-note", "p.pair-rule"]);
  expect(notes()).toEqual([`CLI/D1 ↔ BRK: ${N3}`, `CLI/D2@LON ↔ BRK: ${N3}`]);
});

test("no note for a session whose heartbeat is null or has no note", () => {
  const r = read(...TWO);
  r.sessions[1].heartbeat = null;
  draw(r);
  expect(notes()).toEqual([]);
  expect(kids(q("#summary div.sessions"))).toEqual(["table.session-table"]);
});

test("the notes and the clean end are those of the whole log, whatever is filtered or chosen", () => {
  const r = read(...TWO);
  for (const filters of [{ session: 1 }, { session: 2 }, { senderCompId: "CLI" }]) {
    draw(r, filters);
    expect(notes()).toEqual([`CL2 ↔ BRK: ${N1}`]);
    expect(all("span.session-end").map((n) => n.textContent)).toEqual(["clean"]);
  }
});

// 1-2 Logons; 3 late (40 s); 4 a TestRequest answered by 5; 6 one never answered; 7 one without TestReqID;
// 8 a gap; 9 a reject; 10 a restart with no Logout before it.
const WARN = [
  /* 1 */ at("10:00:00", "A", "CLI", "BRK", 1, LOGON), /* 2 */ at("10:00:00", "A", "BRK", "CLI", 1, LOGON),
  /* 3 */ at("10:00:40", "0", "BRK", "CLI", 2),
  /* 4 */ at("10:00:30", "1", "CLI", "BRK", 2, [[112, "T1"]]), /* 5 */ at("10:00:42", "0", "BRK", "CLI", 3, [[112, "T1"]]),
  /* 6 */ at("10:00:43", "1", "CLI", "BRK", 3, [[112, "T2"]]), /* 7 */ at("10:00:44", "1", "CLI", "BRK", 4),
  /* 8 */ at("10:00:45", "0", "CLI", "BRK", 7), /* 9 */ at("10:00:46", "3", "BRK", "CLI", 4, [[45, "7"], [58, "no"]]),
  /* 10 */ at("10:00:47", "A", "CLI", "BRK", 8, LOGON),
];

test("warn: a late heartbeat, a restart without a Logout and a TestRequest nobody answered", () => {
  const r = read(...WARN);
  draw(r);
  expect(rows()).toEqual([
    ["#1", "Logon", "event session"], ["#2", "Logon", "event session"],
    ["#3", "HeartbeatLate", "event warn"], ["#3", "Heartbeat", "event session"],
    ["#4", "TestRequest", "event session"], ["#5", "Heartbeat", "event session"],
    ["#6", "TestRequest", "event warn"], ["#7", "TestRequest", "event session"],
    ["#8", "SequenceGap", "event gap"], ["#8", "Heartbeat", "event session"],
    ["#9", "SessionReject", "event reject"],
    ["#10", "RestartWithoutLogout", "event warn"], ["#10", "Logon", "event session"],
  ]);
  expect(all("#timeline li.event .detail").map((n) => n.textContent).filter((t) => t.includes("answer") || t.includes("TestReqID"))).toEqual(["answered by #5", "answers #4", "not answered in this log", "no TestReqID (112)"]);
  expect(sessionRows().map((tr) => [...tr.cells].slice(-2).map((c) => c.textContent))).toEqual([["1", "1"]]);
});

test("warn follows the event, not its text: a TestRequest is warned only by the exact detail", () => {
  const r = read(...WARN);
  const requests = r.timeline.filter((e) => e.name === "TestRequest");
  requests[0].detail = "not answered in this log at all";
  requests[1].detail = null;
  r.timeline.find((e) => e.name === "Heartbeat").detail = "not answered in this log";
  draw(r);
  expect(rows().filter(([, , cls]) => cls === "event warn").map(([n, name]) => `${n} ${name}`)).toEqual(["#3 HeartbeatLate", "#10 RestartWithoutLogout"]);
});

test("values from the log never reach markup or a class", () => {
  const evil = "<img src=x onerror=alert(1)>";
  const r = read(at("10:00:00", "0", `${evil}/warn`, "BRK", 1), at("10:00:01", "1", "BRK", `${evil}/warn`, 1, [[112, evil]]));
  r.sessions[0].heartbeat = { interval: null, note: evil };
  r.sessions[0].cleanEnd = true;
  draw(r);
  expect(notes()).toEqual([`${evil} ↔ BRK: ${evil}`]);
  expect(all("img").length).toBe(0);
  expect(all("#timeline li.event").map((li) => li.className.trim().split(/\s+/).sort().join(" "))).toEqual(["event session", "event warn"]);
  expect(all("span.session-end").map((n) => n.textContent)).toEqual(["clean"]);
});

const KNOWN = "#111a26 #122c43 #154d78 #16263c #164f78 #176247 #1a2636 #203f5c #27374a #314154 #422f15 #4a2330 #4c5d70 #53657b #704600 #862537 #92e2bc #a4d5ff #aab8c6 #aebdd0 #b0d9ff #dfedfa #e4eaf1 #e8eef5 #eff5fc #f3f6f8 #fbe8eb #ffbdcb #ffdb87 #fff0ca #ffffff".split(" ");

test("styles.css: the warn badge uses the warning colours it already has, and no new colour comes in", () => {
  const rule = CSS.match(/(?:^|[},])\s*[^{}]*\.warn\s+\.badge[^{]*\{([^}]+)\}/);
  expect(rule).not.toBe(null);
  expect(rule[1]).toMatch(/background(?:-color)?\s*:\s*var\(--warn-bg\)/);
  expect(rule[1]).toMatch(/(?:^|[;\s])color\s*:\s*var\(--warn\)/);
  expect(CSS).toMatch(/\.session-end\b[^{]*\{[^}]+\}/);
  expect(CSS).toMatch(/\.session-note\b[^{]*\{[^}]+\}/);
  const used = (CSS.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g) ?? []).map((c) => c.toLowerCase());
  expect(used.filter((c) => !KNOWN.includes(c))).toEqual([]);
});

test("main.js: pasting a log with a silence and no Logouts shows the warning, the count and no clean end", async () => {
  await boot();
  q("#paste").value = [at("10:00:00", "A", "CLI", "BRK", 1, LOGON), at("10:00:00", "A", "BRK", "CLI", 1, LOGON), at("10:00:40", "0", "BRK", "CLI", 2)].join("\n");
  q("#decode-button").click();
  expect(rows().filter(([, name]) => name === "HeartbeatLate")).toEqual([["#3", "HeartbeatLate", "event warn"]]);
  expect(q("#timeline li.warn .detail").textContent).toBe("nothing from BRK between 10:00:00 and 10:00:40; the interval is 30 s");
  expect(sessionRows().map((tr) => tr.cells[tr.cells.length - 1].textContent)).toEqual(["1"]);
  expect(all("span.session-end").length).toBe(0);
  expect(notes()).toEqual([]);
});
