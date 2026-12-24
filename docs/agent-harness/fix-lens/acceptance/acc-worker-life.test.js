// @vitest-environment jsdom
// FXL-85: when the page starts its worker and when it ends it (design section 84; AC-197, AC-198). A worker is
// fetched by the browser when it is started, so a page that starts one when a file is opened, or when the
// language changes, makes requests then. The page of `index.html` run by `src/main.js`, with a stand-in for
// `Worker` that counts the workers started and is answered by hand. Runs from the repo root.
import { test, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { analyse } from "../src/interpret.js";
import { present } from "../src/present.js";
import { setLanguage } from "../src/i18n/index.js";

const S = "\x01";
const utf8 = (text) => new TextEncoder().encode(text);
function fixmsg(fields) {
  const body = fields.map(([tag, v]) => `${tag}=${v}${S}`).join("");
  const head = `8=FIX.4.4${S}9=${utf8(body).length}${S}`;
  let sum = 0;
  for (const b of utf8(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
const LOG = [1, 2, 3].map((seq) => fixmsg([[35, "0"], [49, "A"], [56, "B"], [34, seq], [52, "20261207-10:00:00"]])).join("\n");
const fileOf = (name = "session.log") => ({ name, size: 100, lastModified: 1, slice: () => ({ arrayBuffer: async () => new ArrayBuffer(0) }) });

let workers = [];
let failStart = false;
class FakeWorker {
  constructor(url, options) {
    if (failStart) throw new Error("the worker cannot be started");
    this.url = String(url);
    this.options = options;
    this.posted = [];
    this.terminated = false;
    this.listeners = [];
    this.onmessage = null;
    workers.push(this);
  }
  addEventListener(type, listener) { this.listeners.push([type, listener]); }
  postMessage(message) { if (!this.terminated) this.posted.push(message); }
  terminate() { this.terminated = true; }
  answer(data) {
    this.onmessage?.({ data });
    for (const [type, listener] of this.listeners) if (type === "message") listener({ data });
  }
}
const HTML = readFileSync("index.html", "utf8");
const q = (sel) => document.querySelector(sel);
let hung = [];
for (const target of [document, document.documentElement, window]) {
  const add = target.addEventListener.bind(target);
  target.addEventListener = (type, listener, options) => {
    hung.push(() => target.removeEventListener(type, listener, options));
    add(type, listener, options);
  };
}
async function boot(hash = "", startFails = false) {
  for (const off of hung) off();
  hung = [];
  document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, "");
  workers = [];
  failStart = startFails;
  globalThis.Worker = FakeWorker;
  window.Worker = FakeWorker;
  window.matchMedia = () => ({ matches: false, media: "", onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } });
  location.hash = hash;
  vi.resetModules();
  await import("../src/main.js");
}
function choose(...files) {
  const input = q("#file-input");
  Object.defineProperty(input, "files", { value: files, configurable: true });
  input.dispatchEvent(new Event("change", { bubbles: true }));
}
function goTo(hash) {
  location.hash = hash;
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}
// the worker says the file is read and gives the page that is asked for
function ready(worker, log = LOG) {
  worker.answer({ type: "ready", file: "session.log", bytes: 100, messages: 3 });
  const asked = worker.posted.at(-1);
  expect(asked.type).toBe("view");
  worker.answer({ type: "presented", id: asked.id, presented: present(analyse(log), asked.view) });
}
const live = () => workers.filter((w) => !w.terminated);
const opens = (worker) => worker.posted.filter((m) => m.type === "open");

afterEach(() => { setLanguage("en"); location.hash = ""; failStart = false; });

test("the worker is started with the page, and a file that is opened goes to it", async () => {
  await boot();
  expect(workers).toHaveLength(1);
  expect(workers[0].url).toMatch(/\/src\/worker\.js(\?|$)/);
  expect(workers[0].options).toEqual({ type: "module" });
  expect(workers[0].posted).toEqual([]);
  const file = fileOf();
  choose(file);
  expect(workers).toHaveLength(1);
  expect(workers[0].posted).toEqual([{ type: "open", files: [file] }]);
  ready(workers[0]);
  expect(q("#decode article.card")).not.toBeNull();
  expect(workers).toHaveLength(1);
});

test("a change of language with a file shown starts no worker: the same one is told the language", async () => {
  await boot();
  const file = fileOf();
  choose(file);
  const worker = workers[0];
  ready(worker);
  goTo("#lang=es");
  expect(workers).toHaveLength(1);
  expect(worker.terminated).toBe(false);
  expect(opens(worker)).toEqual([{ type: "open", files: [file] }, { type: "open", files: [file], language: "es" }]);
  // the page waits for the file to be read again
  expect(q("#decode article.card")).toBeNull();
  expect(q("#progress").hidden).toBe(false);
  ready(worker);
  expect(q("#decode article.card")).not.toBeNull();
  expect(document.documentElement.lang).toBe("es");
  goTo("#lang=en");
  expect(workers).toHaveLength(1);
  expect(opens(worker).at(-1)).toEqual({ type: "open", files: [file] });
  expect("language" in opens(worker).at(-1)).toBe(false);
  ready(worker);
  // a second file after that, and a paste, start none either
  choose(fileOf("second.log"));
  expect(workers).toHaveLength(1);
});

test("Close file ends the worker and a new one is started at once, so that the next file starts none", async () => {
  await boot();
  choose(fileOf());
  const first = workers[0];
  ready(first);
  q("#close-button").click();
  // since FXL-88 the worker is asked to close; one that answers is kept, and no worker is started
  expect(first.posted.at(-1)).toEqual({ type: "close" });
  expect(first.terminated).toBe(false);
  expect(workers).toHaveLength(1);
  first.answer({ type: "closed" });
  expect(live()).toEqual([first]);
  expect(q("#file-line").hidden).toBe(true);
  expect(q("#decode article.card")).toBeNull();
  const next = fileOf("next.log");
  choose(next);
  expect(workers).toHaveLength(1);
  expect(first.terminated).toBe(false);
  expect(first.posted.at(-1)).toEqual({ type: "open", files: [next] });
});

test("Cancel and a second file during a read end the worker as before, and start the next one at once", async () => {
  await boot();
  choose(fileOf());
  q("#cancel-button").click();
  // since FXL-88 Cancel asks the worker to close; a file opened before it answers ends it at once
  expect(workers[0].posted.at(-1)).toEqual({ type: "close" });
  expect(workers[0].terminated).toBe(false);
  expect(workers).toHaveLength(1);
  choose(fileOf("a.log"));
  expect(workers[0].terminated).toBe(true);
  expect(workers).toHaveLength(2);
  const other = fileOf("b.log");
  choose(other);
  expect(workers[1].terminated).toBe(true);
  expect(workers).toHaveLength(3);
  expect(live()).toEqual([workers[2]]);
  expect(workers[2].posted).toEqual([{ type: "open", files: [other] }]);
  // a change of language during a read does the same
  goTo("#lang=es");
  expect(workers[2].terminated).toBe(true);
  expect(workers).toHaveLength(4);
  expect(workers[3].posted).toEqual([{ type: "open", files: [other], language: "es" }]);
});

test("a page whose worker cannot be started with it still starts, and tries again when a file is opened", async () => {
  await boot("", true);
  expect(workers).toHaveLength(0);
  expect(q("main").hidden).toBe(false);
  expect(q("#file-note").hidden).toBe(true);
  q("#paste").value = LOG;
  q("#decode-button").click();
  expect(document.querySelectorAll("#decode article.card")).toHaveLength(3);
  failStart = false;
  const file = fileOf();
  choose(file);
  expect(workers).toHaveLength(1);
  expect(workers[0].posted).toEqual([{ type: "open", files: [file] }]);
});

test("a pasted log and a change of language without a file start no worker and send nothing", async () => {
  await boot();
  q("#paste").value = LOG;
  q("#decode-button").click();
  goTo("#lang=es");
  goTo("#lang=en");
  expect(workers).toHaveLength(1);
  expect(workers[0].posted).toEqual([]);
});
