// @vitest-environment jsdom
// FXL-79: the page in two languages. `index.html` names the text of every element by its key in the
// catalogue, has the two links of `nav#language` and the three lines of `footer#about`. `src/main.js` takes
// the language from the hash (`#lang=en`, `#lang=es`) or else from the browser, writes the texts of the page
// in it, and at a change of the hash shows the same log again in the other language. A file is opened with
// the language in the `open` message, unless it is English. Nothing is stored. The page runs here on
// `index.html` with a stand-in for `Worker`, as in the other page tests. Runs from the repo root.
import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createFileWork } from "../src/filework.js";
import { auditSource, auditPage } from "../tools/audit-source.mjs";

vi.setConfig({ testTimeout: 120_000 });

const catalogues = async () => ({ en: (await import("../src/i18n/en.js")).default, es: (await import("../src/i18n/es.js")).default });
// the language of the module graph the page runs in (the one of the last boot)
const english = async () => { try { (await import("../src/i18n/index.js")).setLanguage("en"); } catch { /* before FXL-76 there is no catalogue */ } };

const S = "\x01";
const utf8 = (text) => new TextEncoder().encode(text);
function fixmsg(fields, begin = "FIX.4.4") {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${utf8(body).length}${S}`;
  let sum = 0;
  for (const b of utf8(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
function fileOf(text, name = "session.log", size) {
  const bytes = utf8(text);
  return { name, size: size ?? bytes.length, slice: (start = 0, end = bytes.length) => ({ arrayBuffer: async () => bytes.slice(start, end).buffer }) };
}

// ---- the stand-in for Worker ----
let workers = [];
let auto = false;
class FakeWorker {
  constructor(url, options) {
    this.url = String(url);
    this.options = options;
    this.posted = [];
    this.terminated = false;
    this.onmessage = null;
    this.onerror = null;
    this.listeners = [];
    this.done = Promise.resolve();
    this.work = auto ? createFileWork((message) => this.answer(structuredClone(message))) : null;
    workers.push(this);
  }
  addEventListener(type, listener) { this.listeners.push([type, listener]); }
  postMessage(message) {
    if (this.terminated) throw new Error("postMessage on a worker that was ended");
    this.posted.push(message);
    if (this.work) this.done = this.work.handle(message);
  }
  terminate() { this.terminated = true; }
  answer(data) {
    if (this.terminated) return;
    this.onmessage?.({ data });
    for (const [type, listener] of this.listeners) if (type === "message") listener({ data });
  }
}
const live = () => workers.filter((w) => !w.terminated);
const last = () => workers.at(-1);
const settle = async () => { for (let i = 0; i < 3; i++) { await last()?.done; await new Promise((r) => setTimeout(r, 0)); } };

const HTML = readFileSync("index.html", "utf8");
const page = () => { document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, ""); };
const q = (sel) => document.querySelector(sel);
const all = (sel) => [...document.querySelectorAll(sel)];
const texts = (sel) => all(sel).map((n) => n.textContent.trim());
const shownEl = (sel) => { const e = q(sel); return Boolean(e) && !e.hidden && !e.closest("[hidden]"); };
// What a page hangs on the document, its root or the window outlives the page of one test; it is taken
// off before the next page starts.
let hung = [];
for (const target of [document, document.documentElement, window]) {
  const add = target.addEventListener.bind(target);
  target.addEventListener = (type, listener, options) => {
    hung.push(() => target.removeEventListener(type, listener, options));
    add(type, listener, options);
  };
}
// the hash is set without an event of its own; the browser's languages are what the test says
const setHash = (hash) => history.replaceState(null, "", `${location.pathname}${location.search}${hash}`);
const setBrowser = (languages) => Object.defineProperty(window.navigator, "languages", { value: languages, configurable: true });
async function boot({ hash = "", languages = ["en-US", "en"], real = false } = {}) {
  for (const off of hung) off();
  hung = [];
  document.body?.classList.remove("dragging");
  document.documentElement.lang = "en";
  page();
  workers = [];
  auto = real;
  globalThis.Worker = FakeWorker;
  window.Worker = FakeWorker;
  window.matchMedia = () => ({ matches: false, media: "", onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } });
  setHash(hash);
  setBrowser(languages);
  vi.resetModules();
  await import("../src/main.js");
}
// the reader follows a link of nav#language, or edits the address: the hash changes and the page is told
function goTo(hash) {
  setHash(hash);
  window.dispatchEvent(new Event("hashchange"));
}
function choose(...files) {
  const input = q("#file-input");
  Object.defineProperty(input, "files", { value: files, configurable: true });
  input.dispatchEvent(new Event("change", { bubbles: true }));
}
function paste(text) {
  q("#paste").value = text;
  q("#decode-button").click();
}

beforeEach(async () => { await english(); setHash(""); });
afterEach(async () => {
  for (const off of hung) off();
  hung = [];
  setHash("");
  setBrowser(["en-US", "en"]);
  document.documentElement.lang = "en";
  await english();
});

const AT = "20240102-10:00:00";
let seqs = {};
const head = (type, from, to) => [[35, type], [49, from], [56, to], [34, (seqs[from + to] = (seqs[from + to] ?? 0) + 1)], [52, AT]];
const broken = (line) => line.replace(/10=\d{3}\|$/, "10=999|");
// two orders of two accounts, one filled in part and cancelled, a gap and a malformed message
function smallLog() {
  seqs = {};
  return [
    fixmsg([...head("D", "CLI", "BRK"), [11, "C1"], [1, "ACC1"], [55, "AAA"], [54, "1"], [60, AT], [38, "100"], [40, "2"], [44, "10"], [59, "3"]]),
    fixmsg([...head("8", "BRK", "CLI"), [37, "O1"], [11, "C1"], [17, "E1"], [150, "F"], [39, "1"], [1, "ACC1"], [55, "AAA"], [54, "1"], [32, "40"], [31, "10"], [151, "60"], [14, "40"], [6, "10"]]),
    fixmsg([...head("8", "BRK", "CLI"), [37, "O1"], [11, "C1"], [17, "E2"], [150, "4"], [39, "4"], [1, "ACC1"], [55, "AAA"], [54, "1"], [151, "0"], [14, "40"], [6, "10"]]),
    fixmsg([...head("D", "CLI", "BRK"), [11, "C2"], [1, "ACC2"], [55, "BBB"], [54, "2"], [60, AT], [38, "5"], [40, "1"]]),
    fixmsg([[35, "0"], [49, "CLI"], [56, "BRK"], [34, 9], [52, AT]]),
    broken(fixmsg([[35, "0"], [49, "CLI"], [56, "BRK"], [34, 10], [52, AT]])),
  ].join("\n");
}
const stats = () => texts("#summary .stats .stat");
const reader = () => texts("#summary .stats .reader");
const pickFilter = (index, optionIndex) => {
  const select = all("#summary label.filter select")[index];
  select.selectedIndex = optionIndex;
  select.dispatchEvent(new Event("change", { bubbles: true }));
};

describe("index.html", () => {
  const doc = () => new DOMParser().parseFromString(HTML, "text/html");
  const ownText = (element) => [...element.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();

  test("nav#language is in the masthead and has the two links, English first", () => {
    const d = doc();
    const nav = d.querySelector("nav#language");
    expect(nav).not.toBeNull();
    expect(nav.closest("header.masthead")).not.toBeNull();
    expect(nav.getAttribute("aria-label")).toBe("Language");
    expect([...nav.querySelectorAll("a")].map((a) => [a.getAttribute("href"), a.getAttribute("lang"), a.getAttribute("hreflang"), a.textContent])).toEqual([
      ["#lang=en", "en", "en", "English"],
      ["#lang=es", "es", "es", "Español"],
    ]);
    // the names of the languages are no texts of the catalogue: each is written in its own language
    expect(nav.querySelectorAll("a[data-i18n]").length).toBe(0);
  });

  test("footer#about comes after main and has three paragraphs", async () => {
    const { en } = await catalogues();
    const d = doc();
    const footer = d.querySelector("footer#about");
    expect(footer).not.toBeNull();
    expect(footer.parentElement).toBe(d.body);
    expect(d.querySelector("main").compareDocumentPosition(footer) & 4).toBe(4);
    expect(footer.closest("main")).toBeNull();
    expect([...footer.children].map((p) => [p.localName, p.getAttribute("data-i18n"), p.textContent])).toEqual([
      ["p", "page.aboutPrivacy", en["page.aboutPrivacy"]],
      ["p", "page.aboutDictionary", en["page.aboutDictionary"]],
      ["p", "page.aboutAffiliation", en["page.aboutAffiliation"]],
    ]);
    expect(en["page.aboutPrivacy"]).toBe("Nothing leaves your browser: the page makes no request with your data and stores nothing.");
  });

  test("every element with a text names its key, and the English of the catalogue is the text of the page", async () => {
    const { en } = await catalogues();
    const d = doc();
    // the title, the name of the product, the names of the languages, and the two headings that the script writes
    const exempt = (e) => e.localName === "h1" || e.closest("nav#language") !== null && e.localName === "a" || e.matches("#timeline > h2, #decode > h2");
    const withText = [...d.body.querySelectorAll("*")].filter((e) => !["script", "style"].includes(e.localName) && ownText(e) !== "");
    expect(withText.length).toBeGreaterThan(15);
    const missing = withText.filter((e) => !exempt(e) && !e.hasAttribute("data-i18n")).map((e) => e.outerHTML.slice(0, 80));
    expect(missing).toEqual([]);
    const keyed = [...d.querySelectorAll("[data-i18n]")];
    expect(keyed.length).toBeGreaterThan(15);
    for (const e of keyed) {
      const key = e.getAttribute("data-i18n");
      expect(Object.hasOwn(en, key), key).toBe(true);
      expect(e.textContent, key).toBe(en[key]);
      expect(e.children.length, key).toBe(0);
    }
    expect([d.querySelector("#timeline > h2").textContent, d.querySelector("#decode > h2").textContent]).toEqual([en["page.timelineHeading"], en["page.decodeHeading"]]);
    expect([en["page.timelineHeading"], en["page.decodeHeading"]]).toEqual(["Timeline", "Decode"]);
  });

  test("every placeholder and every aria-label names its key, with the English of the catalogue in the page", async () => {
    const { en } = await catalogues();
    const d = doc();
    const placeholders = [...d.querySelectorAll("[placeholder]")];
    const labelled = [...d.querySelectorAll("[aria-label]")];
    expect(placeholders.map((e) => e.id)).toEqual(["search", "order-find"]);
    expect(labelled.length).toBeGreaterThanOrEqual(3);
    for (const e of placeholders) {
      const key = e.getAttribute("data-i18n-placeholder");
      expect(key, e.id).not.toBeNull();
      expect(e.getAttribute("placeholder"), key).toBe(en[key]);
    }
    for (const e of labelled) {
      const key = e.getAttribute("data-i18n-aria-label");
      expect(key, e.outerHTML.slice(0, 60)).not.toBeNull();
      expect(e.getAttribute("aria-label"), key).toBe(en[key]);
    }
    // an attribute key is on an element that has the attribute
    expect(d.querySelectorAll("[data-i18n-placeholder]:not([placeholder]), [data-i18n-aria-label]:not([aria-label])").length).toBe(0);
  });

  test("the page is still the page the audit accepts, written in English", () => {
    expect(auditPage(HTML)).toBe(true);
    expect(doc().documentElement.getAttribute("lang")).toBe("en");
    expect(doc().querySelector("title").textContent).toBe("FIX Lens");
    expect(doc().querySelector("h1").textContent).toBe("FIX Lens");
  });
});

describe("the language of the page", () => {
  const current = () => all("#language a").map((a) => a.getAttribute("aria-current"));
  // every static text of the page against a catalogue
  function staticTexts(catalogue) {
    for (const e of all("[data-i18n]")) {
      // the theme button names the theme it changes to, so its text is its own
      if (e.id !== "theme-button") expect(e.textContent, e.dataset.i18n).toBe(catalogue[e.dataset.i18n]);
    }
    for (const e of all("[data-i18n-placeholder]")) expect(e.getAttribute("placeholder"), e.id).toBe(catalogue[e.dataset.i18nPlaceholder]);
    for (const e of all("[data-i18n-aria-label]")) expect(e.getAttribute("aria-label"), e.id).toBe(catalogue[e.dataset.i18nAriaLabel]);
  }
  const spanishPage = async () => {
    const { es } = await catalogues();
    expect(document.documentElement.lang).toBe("es");
    expect(all("[data-i18n]").length).toBeGreaterThan(15);
    staticTexts(es);
    expect(q(".masthead p").textContent).toBe("Funciona por completo en esta página. Nada de lo que pegue se envía, se guarda ni se registra.");
    expect(q("#open-button").textContent).toBe("Abrir un archivo de log");
    expect(q(".drop-hint").textContent).toBe("o suelte un archivo en cualquier parte de esta página");
    expect(q("label[for=paste]").textContent).toBe("Pegar log FIX");
    expect(q("#decode-button").textContent).toBe("Decodificar");
    expect([q("label[for=search]").textContent, q("#find").textContent]).toEqual(["Buscar", "Buscar"]);
    expect(q("#search").getAttribute("placeholder")).toBe("texto, tag=valor o #número");
    expect(q("label[for=order-sort]").textContent).toBe("Ordenar las órdenes por");
    expect(texts("#order-sort option")).toEqual(["Primer mensaje", "Último mensaje", "Estado"]);
    expect(all("#order-sort option").map((o) => o.value)).toEqual(["first", "last", "state"]);
    expect([q("#order-find").getAttribute("placeholder"), q("#order-find").getAttribute("aria-label")]).toEqual(["ClOrdID, OrderID o ExecID", "Buscar órdenes por ID"]);
    expect(q("#summary").getAttribute("aria-label")).toBe("Resumen de la decodificación");
    expect(q("nav#language").getAttribute("aria-label")).toBe("Idioma");
    expect([q("#close-button").textContent, q("#cancel-button").textContent, q("#read-others").textContent]).toEqual(["Cerrar archivo", "Cancelar", "Leer los demás archivos"]);
    expect([q("#timeline > h2").textContent, q("#decode > h2").textContent]).toEqual(["Cronología", "Decodificación"]);
    expect(texts("footer#about p")).toEqual([
      "Nada sale de su navegador: la página no hace ninguna petición con sus datos y no guarda nada.",
      "Diccionario FIX: FIX Trading Community Orchestra, Apache License 2.0.",
      "FIX Lens no está afiliado a la FIX Trading Community.",
    ]);
    expect(q("#theme-button").textContent).toBe("Tema oscuro");
    expect(current()).toEqual([null, "true"]);
    // what is no text of the catalogue stays
    expect([q("h1").textContent, texts("#language a")]).toEqual(["FIX Lens", ["English", "Español"]]);
    expect([q("#timeline").children.length, q("#decode").children.length, q("#summary").children.length]).toEqual([1, 1, 0]);
  };
  const englishPage = async () => {
    const { en } = await catalogues();
    expect(document.documentElement.lang).toBe("en");
    staticTexts(en);
    expect(q("#decode-button").textContent).toBe("Decode");
    expect([q("#timeline > h2").textContent, q("#decode > h2").textContent]).toEqual(["Timeline", "Decode"]);
    expect(q("#theme-button").textContent).toBe("Dark theme");
    expect(q("nav#language").getAttribute("aria-label")).toBe("Language");
    expect(current()).toEqual(["true", null]);
  };

  test("with #lang=es the page is in Spanish: texts, placeholders, labels, headings, the theme button and the link of the language", async () => {
    await boot({ hash: "#lang=es" });
    expect(shownEl("main")).toBe(true);
    await spanishPage();
  });

  test("without a hash a Spanish browser gives the Spanish page", async () => {
    await boot({ languages: ["es-ES", "es", "en"] });
    await spanishPage();
    await boot({ languages: ["ES-ar"] });
    await spanishPage();
  });

  test("#lang=en gives the English page in a Spanish browser", async () => {
    await boot({ hash: "#lang=en", languages: ["es-ES", "es"] });
    await englishPage();
  });

  test("without a hash an English browser gives the English page, as do a browser of another language and a hash that is not exact", async () => {
    await boot();
    await englishPage();
    await boot({ languages: ["pt-BR", "es"] });
    await englishPage();
    await boot({ hash: "#lang=ES" });
    await englishPage();
    await boot({ hash: "#lang=es&x=1" });
    await englishPage();
    // and a hash that is not exact leaves it to the browser
    await boot({ hash: "#lang=ES", languages: ["es"] });
    await spanishPage();
  });

  test("the theme button names the other theme in the language of the page, and keeps it at a change of language", async () => {
    await boot({ hash: "#lang=es" });
    expect(q("#theme-button").textContent).toBe("Tema oscuro");
    q("#theme-button").click();
    expect(q("#theme-button").textContent).toBe("Tema claro");
    goTo("#lang=en");
    expect(q("#theme-button").textContent).toBe("Light theme");
    q("#theme-button").click();
    expect(q("#theme-button").textContent).toBe("Dark theme");
    goTo("#lang=es");
    expect(q("#theme-button").textContent).toBe("Tema oscuro");
  });

  test("a change of the hash changes the page: there and back, and to the browser's language when the hash goes", async () => {
    await boot({ languages: ["es"] });
    await spanishPage();
    goTo("#lang=en");
    await englishPage();
    goTo("#lang=es");
    await spanishPage();
    goTo("#lang=en");
    await englishPage();
    goTo("");
    await spanishPage();
  });
});

describe("a pasted log", () => {
  const SPANISH_STATS = ["6 mensajes", "5 válidos", "1 mal formado", "1 salto de secuencia", "2 órdenes"];
  const ENGLISH_STATS = ["6 messages", "5 valid", "1 malformed", "1 sequence gap", "2 orders"];
  const heads = (sel) => texts(`${sel} thead th`);

  function spanishResults() {
    expect(reader()).toEqual(["Log FIX"]);
    expect(stats()).toEqual(SPANISH_STATS);
    expect(texts("#summary .stats .findings-stat")).toEqual(["0 con incidencias"]);
    expect(heads("#summary table.trade-table")).toEqual(["Símbolo", "Órdenes de compra", "Comprado", "Precio medio de compra", "Órdenes de venta", "Vendido", "Precio medio de venta", "Neto"]);
    expect(heads("#summary table.order-table")).toEqual(["Orden", "Sesión", "Condiciones", "Estado", "Ejecutado", "Precio medio", "Incidencias"]);
    expect(heads("#summary table.session-table")).toEqual(["Sesión", "Mensajes", "Primero", "Último", "Saltos", "Demasiado bajos", "Reenvíos", "Rechazos", "Reinicios", "Tardíos"]);
    expect([...new Set(texts("#decode article.card thead th"))]).toEqual(["Tag", "Campo", "Valor", "Significado"]);
    expect([...new Set(all("#summary label.filter select").map((s) => s.options[0].textContent))]).toEqual(["Todos"]);
    expect(q("#summary").textContent).toContain("Solo mensajes con incidencias");
    expect(q("#summary").textContent).toContain("Canceled · ejecutada en parte, el resto cancelado");
    expect(q("#summary").textContent).toContain("Comprado y vendido son las cantidades ejecutadas según los ExecutionReport de este log");
    expect(q("#summary").textContent).toContain("No hay Logon en el log, así que no se comprueba si hay retrasos en los Heartbeat.");
    expect(q("#timeline").textContent).toContain("se esperaba 3, se recibió 9");
    expect(q("#timeline").textContent).toContain("sec. 9");
    expect(q("#decode").textContent).toContain("Mensaje mal formado");
    expect(q("#decode").textContent).toMatch(/Mensaje 6: CheckSum no coincide en la posición \d+/);
    expect([q("#timeline > h2").textContent, q("#decode > h2").textContent]).toEqual(["Cronología", "Decodificación"]);
  }
  function englishResults() {
    expect(reader()).toEqual(["FIX log"]);
    expect(stats()).toEqual(ENGLISH_STATS);
    expect(texts("#summary .stats .findings-stat")).toEqual(["0 with findings"]);
    expect(heads("#summary table.trade-table")).toEqual(["Symbol", "Buy orders", "Bought", "Avg buy", "Sell orders", "Sold", "Avg sell", "Net"]);
    expect(heads("#summary table.order-table")).toEqual(["Order", "Session", "Terms", "State", "Filled", "Avg px", "Findings"]);
    expect([...new Set(all("#summary label.filter select").map((s) => s.options[0].textContent))]).toEqual(["All"]);
    expect(q("#summary").textContent).toContain("Canceled · filled in part, the rest cancelled");
    expect(q("#timeline").textContent).toContain("expected 3, received 9");
    expect(q("#decode").textContent).toContain("Malformed message");
    expect(q("#decode").textContent).toMatch(/Message 6: CheckSum mismatch at position \d+/);
    expect([q("#timeline > h2").textContent, q("#decode > h2").textContent]).toEqual(["Timeline", "Decode"]);
    for (const spanish of ["Mensaje", "mensajes", "Orden", "Símbolo", "ejecutad", "sec. ", "Todos"]) expect(q("main").textContent).not.toContain(spanish);
  }

  test("decoded on the Spanish page, the results are in Spanish", async () => {
    await boot({ hash: "#lang=es" });
    paste(smallLog());
    spanishResults();
    expect(workers.map((w) => w.posted)).toEqual([[]]);
  });

  test("an empty paste and a text that is too large say so in Spanish", async () => {
    await boot({ hash: "#lang=es" });
    paste("hello");
    expect(q("#decode").textContent).toContain("No se han encontrado mensajes FIX en el texto pegado.");
    expect(q("#timeline").textContent).toContain("No se han encontrado eventos en la cronología.");
    paste("x".repeat(10_485_761));
    expect(q("main").textContent).toContain("El texto pegado tiene 10485761 bytes; el límite es de 10485760 bytes. Divídalo en partes más pequeñas.");
  });

  test("a change to English shows the same log in English, with the view as new and the textarea as it was", async () => {
    const text = smallLog();
    await boot({ hash: "#lang=es" });
    paste(text);
    // a filter, a search, another order of the list and an order picked: the view is no longer the first one
    pickFilter(0, 1);
    expect(stats()[0]).toBe("3 de 6 mensajes");
    expect(texts("#summary button.clear-filters")).toEqual(["Quitar filtros"]);
    q("#search").value = "AAA";
    q("#search-form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    q("#order-sort").selectedIndex = 2;
    q("#order-sort").dispatchEvent(new Event("change", { bubbles: true }));
    q("#order-find").value = "C1";
    q("#order-find").dispatchEvent(new Event("input", { bubbles: true }));
    q("#summary button.order-pick").click();
    expect(texts("#summary button.show-all")).toEqual(["Mostrar todos los mensajes"]);
    expect(q("#summary").textContent).toContain("Canceled · 40 ejecutado @ 10 · ejecutada en parte, el resto cancelado · hasta el mensaje 3");

    goTo("#lang=en");
    expect(document.documentElement.lang).toBe("en");
    englishResults();
    // the view is the first one: no order picked, no filter, no search, the orders as they come
    expect(all("#summary button.show-all").length).toBe(0);
    expect(all("#summary button.clear-filters").length).toBe(0);
    expect(all("#summary label.filter select").map((s) => s.selectedIndex).every((i) => i === 0)).toBe(true);
    expect(q("#search").value).toBe("");
    expect(q("#order-find").value).toBe("");
    expect(q("#order-sort").selectedIndex).toBe(0);
    expect(texts("#summary button.order-pick")).toEqual(["C1 · O1", "C2"]);
    expect(texts("#decode > article.card .card-head .num")).toEqual(["#1", "#2", "#3", "#4", "#5", "#6"]);
    expect(q("#paste").value).toBe(text);
    expect(q("#search").disabled).toBe(false);
    expect(q("#search").getAttribute("placeholder")).toBe("text, tag=value or #number");

    // and back again
    goTo("#lang=es");
    spanishResults();
    expect(q("#paste").value).toBe(text);
  });

  test("a change to the language the page already has does nothing: the view and what is drawn stay", async () => {
    const text = smallLog();
    await boot({ hash: "#lang=es" });
    paste(text);
    pickFilter(0, 1);
    q("#summary button.order-pick").click();
    const before = { summary: q("#summary").innerHTML, decode: q("#decode").innerHTML, timeline: q("#timeline").innerHTML, firstCard: q("#decode article.card") };
    expect(texts("#summary button.show-all")).toEqual(["Mostrar todos los mensajes"]);
    goTo("#lang=es");
    goTo("#lang=es");
    // "#lang=ES" is no language of its own; with a Spanish browser it is Spanish too
    setBrowser(["es-ES"]);
    goTo("#lang=ES");
    goTo("");
    expect({ summary: q("#summary").innerHTML, decode: q("#decode").innerHTML, timeline: q("#timeline").innerHTML }).toEqual({ summary: before.summary, decode: before.decode, timeline: before.timeline });
    expect(q("#decode article.card")).toBe(before.firstCard);
    expect(document.documentElement.lang).toBe("es");
    expect(workers.map((w) => w.posted)).toEqual([[]]);
  });

  test("a change of language before anything is decoded draws nothing", async () => {
    await boot();
    q("#paste").value = "not decoded yet";
    goTo("#lang=es");
    expect(document.documentElement.lang).toBe("es");
    expect(q("#decode-button").textContent).toBe("Decodificar");
    expect([q("#summary").children.length, q("#timeline").children.length, q("#decode").children.length]).toEqual([0, 1, 1]);
    expect(q("#paste").value).toBe("not decoded yet");
    expect(workers.map((w) => w.posted)).toEqual([[]]);
  });
});

describe("a file", () => {
  const MB = 1_048_576;
  const beat = (seq) => fixmsg([[35, "0"], [49, "A"], [56, "B"], [34, seq], [52, AT]]);
  const LOG = [beat(1), beat(2), broken(beat(3)), beat(5)].join("\n");

  test("on the English page the open message has the files and nothing else", async () => {
    await boot();
    const file = fileOf(LOG);
    choose(file);
    expect(workers.length).toBe(1);
    expect(last().posted).toEqual([{ type: "open", files: [file] }]);
    expect("language" in last().posted[0]).toBe(false);
    expect(last().posted[0].files[0]).toBe(file);
  });

  test("on the Spanish page the open message names Spanish", async () => {
    await boot({ hash: "#lang=es" });
    const file = fileOf(LOG);
    choose(file);
    expect(workers.length).toBe(1);
    expect(last().posted).toEqual([{ type: "open", files: [file], language: "es" }]);
    expect(last().posted[0].files[0]).toBe(file);
    await boot({ languages: ["es-MX"] });
    const two = [fileOf(LOG, "a.log"), fileOf(LOG, "b.log")];
    choose(...two);
    expect(last().posted).toEqual([{ type: "open", files: two, language: "es" }]);
  });

  test("the progress line is in Spanish, whatever step the worker names in its own words", async () => {
    await boot({ hash: "#lang=es" });
    choose(fileOf(LOG, "big.log", 100_558_438));
    const w = last();
    const line = (step, bytesRead, messages, bytesTotal = 100_558_438) => {
      w.answer({ type: "progress", step, bytesRead, bytesTotal, messages });
      return q("#progress-text").textContent;
    };
    expect(shownEl("#progress")).toBe(true);
    expect(line("Reading", 0, 0)).toBe("Leyendo: 0 bytes de 95.9 MB, 0 mensajes");
    expect(line("Reading", 1, 1)).toBe("Leyendo: 1 byte de 95.9 MB, 1 mensaje");
    expect(line("Reading", 43_201_331, 224_000)).toBe("Leyendo: 41.2 MB de 95.9 MB, 224,000 mensajes");
    expect(line("Reading", 2_560, 2)).toBe("Leyendo: 2.5 KB de 95.9 MB, 2 mensajes");
    expect(line("Reading big.log", 1_023, 2)).toBe("Leyendo big.log: 1023 bytes de 95.9 MB, 2 mensajes");
    expect(line("Reading Sessions", 1_023, 2)).toBe("Leyendo Sessions: 1023 bytes de 95.9 MB, 2 mensajes");
    expect(line("Sessions", 100_558_438, 500_000)).toBe("Sesiones: 95.9 MB de 95.9 MB, 500,000 mensajes");
    expect(line("Orders", 100_558_438, 500_000)).toBe("Órdenes: 95.9 MB de 95.9 MB, 500,000 mensajes");
    expect(line("Preparing the page", 100_558_438, 500_000)).toBe("Preparando la página: 95.9 MB de 95.9 MB, 500,000 mensajes");
    expect(q("#cancel-button").textContent).toBe("Cancelar");
  });

  test("the step of a search in a file is in Spanish too", async () => {
    await boot({ hash: "#lang=es" });
    choose(fileOf(LOG));
    const w = last();
    w.answer({ type: "ready", file: "session.log", bytes: 4 * MB, messages: 4, files: [{ name: "session.log", bytes: 4 * MB, messages: 4, first: null, last: null }], duplicates: [] });
    const firstView = w.posted.at(-1);
    expect(firstView.type).toBe("view");
    // what the worker would present: the same log, presented in the page's module graph and so in its language
    const { analyse } = await import("../src/interpret.js");
    const { present } = await import("../src/present.js");
    w.answer({ type: "presented", id: firstView.id, presented: present(analyse(LOG), undefined, LOG) });
    expect(shownEl("#progress")).toBe(false);
    expect(stats()[0]).toBe("4 mensajes");
    q("#search").value = "needle";
    q("#search-form button#find").click();
    expect(w.posted.at(-1).view.search).toBe("needle");
    w.answer({ type: "progress", step: "Searching", bytesRead: MB, bytesTotal: 4 * MB, messages: 150 });
    expect(shownEl("#progress")).toBe(true);
    expect(q("#progress-text").textContent).toBe("Buscando: 1.0 MB de 4.0 MB, 150 mensajes");
  });

  test("the progress line of the English page is as before", async () => {
    await boot();
    choose(fileOf(LOG, "big.log", 100_558_438));
    const w = last();
    w.answer({ type: "progress", step: "Reading big.log", bytesRead: 1, bytesTotal: 100_558_438, messages: 1 });
    expect(q("#progress-text").textContent).toBe("Reading big.log: 1 byte of 95.9 MB, 1 message");
    w.answer({ type: "progress", step: "Preparing the page", bytesRead: 1_023, bytesTotal: 1_048_576, messages: 2 });
    expect(q("#progress-text").textContent).toBe("Preparing the page: 1023 bytes of 1.0 MB, 2 messages");
  });

  test("the label of the file, of a set of files and of what was read, and the list of the files, in Spanish", async () => {
    await boot({ hash: "#lang=es" });
    choose(fileOf(LOG, "one.log", 95.9 * MB));
    expect(q("#file-label").textContent).toBe("one.log, 95.9 MB");
    await boot({ hash: "#lang=es" });
    choose(fileOf(LOG, "b.log", 2 * MB), fileOf(LOG, "a.log", MB), fileOf(LOG, "c.log", MB / 2));
    expect(q("#file-label").textContent).toBe("3 archivos, 3.5 MB");
    // the worker names the set in the language it was opened in
    last().answer({ type: "ready", file: "3 archivos", bytes: 3684, messages: 7, duplicates: [], files: [
      { name: "z.log", bytes: 2048, messages: 6, first: "20261202-09:00:01", last: "20261202-09:00:04.250" },
      { name: "a.log", bytes: 1536, messages: 1, first: "20261202-09:00:05", last: "20261202-09:00:05" },
      { name: "m.log", bytes: 100, messages: 0, first: null, last: null },
    ] });
    expect(q("#file-label").textContent).toBe("3 archivos, 3.6 KB, 7 mensajes");
    expect(all("#files li").map((row) => row.querySelector("span").textContent)).toEqual([
      "z.log, 2.0 KB, 6 mensajes, 20261202-09:00:01 a 20261202-09:00:04.250",
      "a.log, 1.5 KB, 1 mensaje, 20261202-09:00:05 a 20261202-09:00:05",
      "m.log, 100 bytes, 0 mensajes, - a -",
    ]);
    expect(all("#files li").map((row) => [...row.querySelectorAll("button")].map((b) => b.textContent))).toEqual([["Después"], ["Antes", "Después"], ["Antes"]]);
    expect(q("#close-button").textContent).toBe("Cerrar archivo");
  });

  test("a file read by the real file work on the Spanish page is shown in Spanish, and a file it refuses is refused in Spanish", async () => {
    await boot({ hash: "#lang=es", real: true });
    choose(fileOf(LOG));
    await settle();
    expect(q("#file-label").textContent).toBe(`session.log, ${utf8(LOG).length} bytes, 4 mensajes`);
    expect(reader()).toEqual(["Log FIX"]);
    expect(stats()).toEqual(["4 mensajes", "3 válidos", "1 mal formado", "1 salto de secuencia", "0 órdenes"]);
    expect(q("#decode").textContent).toContain("Mensaje mal formado");
    expect(q("#decode").textContent).toContain("Mensaje 3: CheckSum no coincide en la línea 3, columna 57");
    expect(q("#timeline").textContent).toContain("se esperaba 3, se recibió 5");
    await boot({ hash: "#lang=es", real: true });
    const capture = { name: "cap.pcap", size: 12, slice: () => ({ arrayBuffer: async () => Uint8Array.from([0xd4, 0xc3, 0xb2, 0xa1, 2, 0, 4, 0, 0, 0, 0, 0]).buffer }) };
    choose(capture);
    await settle();
    expect(shownEl("#file-note")).toBe(true);
    expect(q("#file-note").textContent).toBe("cap.pcap es una captura de red. FIX Lens aún no puede leerla.");
  });

  test("a change of language ends the worker and opens the same files again in the new language", async () => {
    await boot();
    const files = [fileOf(LOG, "a.log"), fileOf(LOG, "b.log")];
    choose(...files);
    const first = last();
    expect(first.posted).toEqual([{ type: "open", files }]);
    goTo("#lang=es");
    expect(first.terminated).toBe(true);
    expect(workers.length).toBe(2);
    expect(live()).toEqual([last()]);
    expect(last().posted).toEqual([{ type: "open", files, language: "es" }]);
    files.forEach((file, i) => expect(last().posted[0].files[i]).toBe(file));
    expect(document.documentElement.lang).toBe("es");
    expect(q("#file-label").textContent).toBe(`2 archivos, ${utf8(LOG).length * 2} bytes`);
    expect(shownEl("#progress")).toBe(true);
    // what the old worker still says is not heard
    first.answer({ type: "progress", step: "Reading", bytesRead: 5, bytesTotal: 10, messages: 1 });
    expect(q("#progress-text").textContent).not.toContain("5 bytes");
    // and back: English is not named
    const second = last();
    goTo("#lang=en");
    expect(second.terminated).toBe(true);
    expect(workers.length).toBe(3);
    expect(last().posted).toEqual([{ type: "open", files }]);
    expect("language" in last().posted[0]).toBe(false);
    expect(q("#file-label").textContent).toBe(`2 files, ${utf8(LOG).length * 2} bytes`);
  });

  test("a file that is shown is read again at a change of language and shown in the new one", async () => {
    await boot({ real: true });
    const file = fileOf(LOG);
    choose(file);
    await settle();
    expect(stats()).toEqual(["4 messages", "3 valid", "1 malformed", "1 sequence gap", "0 orders"]);
    expect(q("#decode").textContent).toContain("Message 3: CheckSum mismatch at line 3, column 57");
    const first = last();
    goTo("#lang=es");
    await settle();
    expect(first.terminated).toBe(false);
    expect(last()).toBe(first);
    expect(first.posted.filter((m) => m.type === "open").at(-1)).toEqual({ type: "open", files: [file], language: "es" });
    expect(q("#file-label").textContent).toBe(`session.log, ${utf8(LOG).length} bytes, 4 mensajes`);
    expect(stats()).toEqual(["4 mensajes", "3 válidos", "1 mal formado", "1 salto de secuencia", "0 órdenes"]);
    expect(q("#decode").textContent).toContain("Mensaje 3: CheckSum no coincide en la línea 3, columna 57");
    expect(q("#decode").textContent).not.toContain("Malformed message");
    expect(q("#paste").disabled).toBe(true);
    goTo("#lang=en");
    await settle();
    expect(first.posted.filter((m) => m.type === "open")).toEqual([{ type: "open", files: [file] }, { type: "open", files: [file], language: "es" }, { type: "open", files: [file] }]);
    expect(stats()).toEqual(["4 messages", "3 valid", "1 malformed", "1 sequence gap", "0 orders"]);
    expect(q("#decode").textContent).toContain("Message 3: CheckSum mismatch at line 3, column 57");
  });

  test("a change to the language the page already has leaves the worker and the file alone", async () => {
    await boot({ hash: "#lang=es" });
    const file = fileOf(LOG);
    choose(file);
    const w = last();
    w.answer({ type: "progress", step: "Reading", bytesRead: 5, bytesTotal: 10, messages: 1 });
    const line = q("#progress-text").textContent;
    expect(line).toBe("Leyendo: 5 bytes de 10 bytes, 1 mensaje");
    goTo("#lang=es");
    setBrowser(["es"]);
    goTo("");
    expect(workers.length).toBe(1);
    expect(w.terminated).toBe(false);
    expect(w.posted).toEqual([{ type: "open", files: [file], language: "es" }]);
    expect(q("#progress-text").textContent).toBe(line);
  });

  test("after a file is closed, a change of language opens nothing", async () => {
    await boot({ real: true });
    choose(fileOf(LOG));
    await settle();
    q("#close-button").click();
    const count = workers.length;
    const posted = workers.map((w) => w.posted.length);
    goTo("#lang=es");
    await settle();
    expect(workers.length).toBe(count);
    expect(workers.map((w) => w.posted.length)).toEqual(posted);
    expect(document.documentElement.lang).toBe("es");
    expect([q("#summary").children.length, q("#timeline").children.length, q("#decode").children.length]).toEqual([0, 1, 1]);
  });
});

describe("nothing is stored, and the sources pass the audit", () => {
  function sources(dir = "src") {
    return readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? sources(path) : path.endsWith(".js") ? [path] : [];
    });
  }

  test("the language is kept nowhere: no storage, no cookie, and the address is only read", async () => {
    const writes = [];
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation((...args) => { writes.push(args); });
    const cookie = vi.spyOn(Document.prototype, "cookie", "set").mockImplementation((value) => { writes.push(["cookie", value]); });
    try {
      await boot({ hash: "#lang=es" });
      paste(smallLog());
      goTo("#lang=en");
      goTo("#lang=es");
      choose(fileOf(smallLog()));
      goTo("#lang=en");
      expect(writes).toEqual([]);
      expect([localStorage.length, sessionStorage.length, document.cookie]).toEqual([0, 0, ""]);
      // the page does not write the hash either: it is what the test last set
      expect(location.hash).toBe("#lang=en");
      await boot({ languages: ["es"] });
      expect(location.hash).toBe("");
      expect(document.documentElement.lang).toBe("es");
    } finally {
      setItem.mockRestore();
      cookie.mockRestore();
    }
  });

  test("the page of FXL-79 has the language links and every source passes the audit, the catalogue too", () => {
    expect(new DOMParser().parseFromString(HTML, "text/html").querySelector("nav#language a[href='#lang=es']")).not.toBeNull();
    const files = sources();
    expect(files).toEqual(expect.arrayContaining([join("src", "main.js"), join("src", "i18n", "index.js"), join("src", "i18n", "en.js"), join("src", "i18n", "es.js")]));
    for (const path of files) {
      const source = readFileSync(path, "utf8");
      expect(auditSource(source, path.split("\\").join("/")), path).toEqual([]);
      expect(source, path).not.toMatch(/\b(?:setAttribute|innerHTML|outerHTML|insertAdjacentHTML|localStorage|sessionStorage|indexedDB|cookie)\b/);
    }
  });

  test("main.js takes the language through the runtime of the catalogue", () => {
    const main = readFileSync("src/main.js", "utf8");
    expect(main).toMatch(/from\s+['"]\.\/i18n\/index\.js['"]/);
    expect(main).not.toMatch(/i18n\/e[ns]\.js/);
  });
});
