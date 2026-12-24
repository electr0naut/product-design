// @vitest-environment jsdom
// FXL-81: text of the log made fit to show (design section 80; AC-171 to AC-175). `shownText` of
// `src/i18n/index.js`, the page of `index.html` run by `src/main.js` with a stand-in for `Worker` that runs
// the real file work, and the catalogue. Runs from the repo root.
import { test, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { createFileWork } from "../src/filework.js";
import { setLanguage, shownText, t, tn } from "../src/i18n/index.js";

vi.setConfig({ testTimeout: 120_000 });

const ch = (code) => String.fromCharCode(code);
const RLO = ch(0x202e);
// every character the page never shows raw, as code units
const HIDDEN = [
  ...Array.from({ length: 0x20 }, (_, i) => i).filter((c) => c !== 9 && c !== 10 && c !== 13),
  ...Array.from({ length: 0xa0 - 0x7f }, (_, i) => 0x7f + i),
  0x061c, 0x200e, 0x200f, 0x2028, 0x2029, 0x202a, 0x202b, 0x202c, 0x202d, 0x202e,
  0x2066, 0x2067, 0x2068, 0x2069, 0xfeff,
];
const code = (c) => `U+${c.toString(16).toUpperCase().padStart(4, "0")}`;
// true when the text holds a character of the list, or half of a pair on its own
function hasHidden(text) {
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (HIDDEN.includes(c)) return true;
    if (c >= 0xd800 && c <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      i++;
    } else if (c >= 0xdc00 && c <= 0xdfff) return true;
  }
  return false;
}

const S = "\x01";
const utf8 = (text) => new TextEncoder().encode(text);
function fixmsg(fields) {
  const body = fields.map(([tag, v]) => `${tag}=${v}${S}`).join("");
  const head = `8=FIX.4.4${S}9=${utf8(body).length}${S}`;
  let sum = 0;
  for (const b of utf8(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
const order = (seq, sender, extra = []) => fixmsg([[35, "D"], [49, sender], [56, "VENUE"], [34, seq], [52, "20261207-10:00:00"],
  [11, `ID${seq}`], [55, "ABC"], [54, 1], [38, 10], [40, 2], [44, 5], ...extra]);
function fileOf(text, name = "session.log") {
  const bytes = typeof text === "string" ? utf8(text) : text;
  return { name, size: bytes.length, slice: (start = 0, end = bytes.length) => ({ arrayBuffer: async () => bytes.slice(start, end).buffer }) };
}

// ---- the page, with a stand-in for Worker that runs the real file work ----
let workers = [];
class FakeWorker {
  constructor() {
    this.terminated = false;
    this.onmessage = null;
    this.onerror = null;
    this.listeners = [];
    this.done = Promise.resolve();
    this.work = createFileWork((message) => this.answer(structuredClone(message)));
    workers.push(this);
  }
  addEventListener(type, listener) { this.listeners.push([type, listener]); }
  postMessage(message) { if (!this.terminated) this.done = this.work.handle(message); }
  terminate() { this.terminated = true; }
  answer(data) {
    if (this.terminated) return;
    this.onmessage?.({ data });
    for (const [type, listener] of this.listeners) if (type === "message") listener({ data });
  }
}
const settle = async () => { for (let i = 0; i < 3; i++) { await workers.at(-1)?.done; await new Promise((r) => setTimeout(r, 0)); } };
const HTML = readFileSync("index.html", "utf8");
const q = (sel) => document.querySelector(sel);
const all = (sel) => [...document.querySelectorAll(sel)];
let hung = [];
for (const target of [document, document.documentElement, window]) {
  const add = target.addEventListener.bind(target);
  target.addEventListener = (type, listener, options) => {
    hung.push(() => target.removeEventListener(type, listener, options));
    add(type, listener, options);
  };
}
async function boot(hash = "") {
  for (const off of hung) off();
  hung = [];
  document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, "");
  workers = [];
  globalThis.Worker = FakeWorker;
  window.Worker = FakeWorker;
  window.matchMedia = () => ({ matches: false, media: "", onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } });
  location.hash = hash;
  vi.resetModules();
  await import("../src/main.js");
}
function paste(log) {
  q("#paste").value = log;
  q("#decode-button").click();
}
async function choose(...files) {
  const input = q("#file-input");
  Object.defineProperty(input, "files", { value: files, configurable: true });
  input.dispatchEvent(new Event("change", { bubbles: true }));
  await settle();
}
// every text the page holds outside the box the visitor types in: text nodes, and what attributes say
function pageTexts() {
  const texts = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) texts.push(node.data);
  for (const el of all("body *")) for (const name of el.getAttributeNames()) texts.push(el.getAttribute(name));
  return texts;
}
const resultTexts = () => all("#summary, #timeline, #decode").flatMap((root) => {
  const texts = [];
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) texts.push(node.data);
  return texts;
});

afterEach(() => { setLanguage("en"); location.hash = ""; });

// ---------- shownText ----------

test("shownText gives the code of each character that is never shown raw", () => {
  for (const c of HIDDEN) expect(shownText(`a${ch(c)}b`), code(c)).toBe(`a${code(c)}b`);
  expect(shownText(`ok${RLO}gnp.log`)).toBe("okU+202Egnp.log");
  expect(shownText(ch(0) + ch(0x1b) + ch(0x7f) + ch(0x85) + ch(0x9f))).toBe("U+0000U+001BU+007FU+0085U+009F");
  expect(shownText(ch(0x2066) + ch(0x2069) + ch(0x200e) + ch(0x200f) + ch(0x061c) + ch(0xfeff) + ch(0x2028) + ch(0x2029)))
    .toBe("U+2066U+2069U+200EU+200FU+061CU+FEFFU+2028U+2029");
});

test("shownText gives the code of half a pair on its own and keeps whole pairs", () => {
  expect(shownText(`a${ch(0xd83d)}b`)).toBe("aU+D83Db");
  expect(shownText(`a${ch(0xde00)}b`)).toBe("aU+DE00b");
  expect(shownText(ch(0xdfff) + ch(0xd800))).toBe("U+DFFFU+D800");
  const face = ch(0xd83d) + ch(0xde00);
  expect(shownText(`a${face}b`)).toBe(`a${face}b`);
});

test("shownText keeps every other text as it is", () => {
  const plain = ["", "CLIENT", "a b", "tab\there", "line\nfeed", "cr\rhere", "8=FIX.4.4|9=5|", "Señal é ü", "東京",
    "שלום", "مرحبا", "\u00A0", "~", " ", "→", "…", "–", "<b>&amp;</b>"];
  for (const text of plain) expect(shownText(text)).toBe(text);
  expect(shownText(12)).toBe("12");
});

test("shownText shows the first 1,000 characters of a longer text and says how long it is", () => {
  expect(shownText("x".repeat(1000))).toBe("x".repeat(1000));
  expect(shownText("x".repeat(1001))).toBe(`${"x".repeat(1000)}… (1,001 characters in all)`);
  expect(shownText("ab".repeat(15_000))).toBe(`${"ab".repeat(500)}… (30,000 characters in all)`);
  expect(shownText("y".repeat(1_234_567))).toBe(`${"y".repeat(1000)}… (1,234,567 characters in all)`);
  setLanguage("es");
  expect(shownText("x".repeat(1001))).toBe(`${"x".repeat(1000)}… (1,001 caracteres en total)`);
  expect(shownText("x".repeat(1000))).toBe("x".repeat(1000));
});

test("shownText cuts first and gives codes after: the length is that of the text as given", () => {
  expect(shownText(RLO.repeat(1000))).toBe("U+202E".repeat(1000));
  expect(shownText(`${"x".repeat(1000)}${RLO}`)).toBe(`${"x".repeat(1000)}… (1,001 characters in all)`);
  expect(shownText(`${RLO}${"x".repeat(1000)}`)).toBe(`U+202E${"x".repeat(999)}… (1,001 characters in all)`);
});

// ---------- the catalogue ----------

test("the catalogue has the new texts in both languages", () => {
  const texts = (language) => {
    setLanguage(language);
    return [
      t("main.unexpected"), t("filework.unexpected"), t("pieces.lineTooLong", { limit: "268,435,456" }),
      t("present.alsoMany", { count: "2,999", shown: 20, list: "#2 and #3" }),
      tn("present.moreFields", 1, { count: "1" }), tn("present.moreFields", 500, { count: "500" }),
      tn("present.moreFindings", 1, { count: "1" }), tn("present.moreFindings", 3, { count: "3" }),
      t("present.filterMore", { shown: "500", count: "700" }), t("shown.cut", { start: "abc", count: "1,001" }),
    ];
  };
  expect(texts("en")).toEqual([
    "FIX Lens could not read the log because of an unexpected error.",
    "FIX Lens could not read the log because of an unexpected error.",
    "A line of the log is longer than 268,435,456 bytes; FIX Lens does not read lines that long.",
    "The same execution is in 2,999 other messages. The first 20 are #2 and #3.",
    "1 more field is not shown.", "500 more fields are not shown.",
    "1 more finding is not shown.", "3 more findings are not shown.",
    "The first 500 of 700 values are listed.", "abc… (1,001 characters in all)",
  ]);
  expect(texts("es")).toEqual([
    "FIX Lens no ha podido leer el log por un error inesperado.",
    "FIX Lens no ha podido leer el log por un error inesperado.",
    "Una línea del log tiene más de 268,435,456 bytes; FIX Lens no lee líneas tan largas.",
    "La misma ejecución está en otros 2,999 mensajes. Los primeros 20 son #2 and #3.",
    "No se muestra 1 campo más.", "No se muestran 500 campos más.",
    "No se muestra 1 incidencia más.", "No se muestran 3 incidencias más.",
    "Se listan los primeros 500 de 700 valores.", "abc… (1,001 caracteres en total)",
  ]);
});

// ---------- the page: a pasted log ----------

// a log whose values carry the characters in every slot the page draws from a message
function hostileLog() {
  const bad = `x${RLO}y${ch(0x2066)}${ch(0x1b)}${ch(0x85)}${ch(0x200f)}${ch(0xfeff)}z`;
  return [
    fixmsg([[35, "A"], [49, `CLI${RLO}`], [56, `VEN${ch(0x202d)}`], [34, 1], [52, "20261207-10:00:00"], [98, 0], [108, 30]]),
    order(2, `CLI${RLO}`, [[58, bad], [1, bad]]),
    fixmsg([[35, "8"], [49, `VEN${ch(0x202d)}`], [56, `CLI${RLO}`], [34, 2], [52, "20261207-10:00:01"], [11, "ID2"], [37, `O${bad}`], [17, `E${bad}`],
      [150, "0"], [39, "0"], [55, "ABC"], [54, 1], [38, 10], [14, 0], [151, 10], [6, 0], [58, bad]]),
    fixmsg([[35, bad], [49, "CLI"], [56, "VEN"], [34, 3], [52, `2026${RLO}`], [58, bad]]),
    order(4, "CLI", [[11, `ID${bad}`], [bad, "1"]]),
    `8=FIX.4.4|9=5|35=0|${bad}`,
  ].join("\n");
}

test("a pasted log with direction and control characters: none of them is on the page raw", async () => {
  await boot();
  paste(hostileLog());
  expect(all("#decode .card").length).toBeGreaterThan(3);
  const texts = pageTexts();
  expect(texts.filter(hasHidden)).toEqual([]);
  const joined = texts.join("\n");
  for (const shown of ["CLIU+202E", "VENU+202D", "xU+202EyU+2066U+001BU+0085U+200FU+FEFFz"]) expect(joined).toContain(shown);
  // the timeline and the cards both name the sender with its code
  expect(q("#timeline").textContent).toContain("CLIU+202E");
  expect(q("#decode").textContent).toContain("xU+202EyU+2066U+001BU+0085U+200FU+FEFFz");
  // and the lists of the filters
  expect(all("#summary select option").map((o) => o.textContent).filter((text) => text.includes("U+202E")).length).toBeGreaterThan(0);
});

test("the story of each order and each session of such a log show codes too", async () => {
  await boot();
  paste(hostileLog());
  const orders = all("#summary button.order-pick").length;
  expect(orders).toBeGreaterThan(0);
  for (let i = 0; i < orders; i++) {
    paste(hostileLog());
    all("#summary button.order-pick")[i].click();
    expect(q("#summary .order-story")).not.toBeNull();
    expect(pageTexts().filter(hasHidden)).toEqual([]);
  }
  paste(hostileLog());
  const sessions = all("#summary button.session-pick").length;
  expect(sessions).toBeGreaterThan(0);
  for (let i = 0; i < sessions; i++) {
    paste(hostileLog());
    all("#summary button.session-pick")[i].click();
    expect(pageTexts().filter(hasHidden)).toEqual([]);
  }
});

test("a filter whose value has such a character is listed with the code and still filters by the value", async () => {
  await boot();
  paste([order(1, `CLI${RLO}A`), order(2, "OTHER"), order(3, `CLI${RLO}A`)].join("\n"));
  expect(all("#decode .card")).toHaveLength(3);
  const select = all("#summary select").find((s) => [...s.options].some((o) => o.textContent === "CLIU+202EA"));
  expect(select).toBeTruthy();
  select.selectedIndex = [...select.options].findIndex((o) => o.textContent === "CLIU+202EA");
  select.dispatchEvent(new Event("change", { bubbles: true }));
  expect(all("#decode .card")).toHaveLength(2);
  expect(q("#decode").textContent).not.toContain("OTHER");
  expect(pageTexts().filter(hasHidden)).toEqual([]);
});

test("a long value is drawn as its first 1,000 characters and its length, in every slot", async () => {
  await boot();
  const long = "A".repeat(30_000);
  paste([order(1, long, [[58, "b".repeat(5000)]]), order(2, long), fixmsg([[35, "8"], [49, "VENUE"], [56, long], [34, 1], [52, "20261207-10:00:01"],
    [11, "ID1"], [37, "c".repeat(2500)], [17, "d".repeat(1001)], [150, "0"], [39, "0"], [55, "ABC"], [54, 1], [38, 10], [14, 0], [151, 10], [6, 0]])].join("\n"));
  expect(all("#decode .card")).toHaveLength(3);
  const texts = resultTexts();
  // no text of one place is longer than 1,000 characters and the note of the cut
  expect(Math.max(...texts.map((text) => text.length))).toBeLessThanOrEqual(1100);
  const cells = all("#decode .card td").map((td) => td.textContent);
  expect(cells).toContain(`${"A".repeat(1000)}… (30,000 characters in all)`);
  expect(cells).toContain(`${"b".repeat(1000)}… (5,000 characters in all)`);
  expect(cells).toContain(`${"c".repeat(1000)}… (2,500 characters in all)`);
  expect(cells).toContain(`${"d".repeat(1000)}… (1,001 characters in all)`);
  expect(texts.some((text) => text.startsWith("A".repeat(1000)) && text.includes("characters in all"))).toBe(true);
});

test("the Spanish page says the length in Spanish", async () => {
  await boot("#lang=es");
  paste(order(1, "CLI", [[58, "b".repeat(5000)]]));
  expect(all("#decode .card td").map((td) => td.textContent)).toContain(`${"b".repeat(1000)}… (5,000 caracteres en total)`);
});

// ---------- the page: files ----------

test("a file name with a direction character is named with its code wherever the page names it", async () => {
  await boot();
  const name = `ok${RLO}gnp.log`;
  await choose(fileOf(`${order(1, "CLI")}\n${order(2, `CLI${RLO}`)}\n`, name));
  expect(all("#decode .card")).toHaveLength(2);
  expect(q("#file-label").textContent).toContain("okU+202Egnp.log");
  expect(pageTexts().filter(hasHidden)).toEqual([]);
  // two files: the list of files names both
  await choose(fileOf(`${order(1, "CLI")}\n`, name), fileOf(`${order(2, "CLI")}\n`, `b${ch(0x2067)}.log`));
  expect(q("#files").textContent).toContain("okU+202Egnp.log");
  expect(q("#files").textContent).toContain("bU+2067.log");
  expect(pageTexts().filter(hasHidden)).toEqual([]);
});

test("a file that is refused is named with its code in the note", async () => {
  await boot();
  await choose(fileOf(Uint8Array.of(0x38, 0x3d, 0, 0, 0, 1, 2, 3), `bin${RLO}gnp.log`));
  expect(q("#file-note").hidden).toBe(false);
  expect(q("#file-note").textContent).toContain("binU+202Egnp.log");
  expect(pageTexts().filter(hasHidden)).toEqual([]);
});

test("the file work names a refused file with its code in the reason and keeps the name itself as given", async () => {
  const name = `bin${RLO}gnp.log`;
  const answers = [];
  const work = createFileWork((answer) => answers.push(answer));
  await work.handle({ type: "open", files: [fileOf(Uint8Array.of(0x38, 0x3d, 0, 0, 0, 1, 2, 3), name)] });
  const refused = answers.at(-1);
  expect(refused.type).toBe("refused");
  expect(refused.reason).toContain("binU+202Egnp.log");
  expect(hasHidden(refused.reason)).toBe(false);
  expect(refused.file).toBe(name);
});

test("a very long file name is cut where the page names the file", async () => {
  await boot();
  const name = `${"n".repeat(5000)}.log`;
  await choose(fileOf(`${order(1, "CLI")}\n`, name));
  expect(q("#file-label").textContent).toContain(`${"n".repeat(1000)}… (5,004 characters in all)`);
  expect(q("#file-label").textContent.length).toBeLessThanOrEqual(1200);
});

// ---------- the second layer ----------

test("the style sheet isolates the direction of the places that hold text of the log", () => {
  const css = readFileSync("styles.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const isolated = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, , body]) => /unicode-bidi\s*:\s*isolate\s*(;|$)/.test(body))
    .flatMap(([, selectors]) => selectors.split(",").map((s) => s.trim().replace(/\s+/g, " ")));
  for (const selector of ["#file-label", "#files span", "#progress-text", ".event span", ".card-head span", ".order-story strong",
    ".order-story span", ".session-version", ".pair-text"]) expect(isolated, selector).toContain(selector);
});
