// FXL-64: `src/worker.js` is the module worker of the page. It does one thing: it hands the page's messages
// to the file work and posts the answers back. Here it is loaded with a stand-in for the worker's `self`.
import { test, expect } from "vitest";
import { readFileSync } from "node:fs";

const SMALL = "8=FIX.4.4|9=5|35=0|10=163|\nnoise\n";

test("worker.js: a message of the page goes to the file work, and its answers are posted", async () => {
  const posts = [];
  globalThis.self = { postMessage: (message) => posts.push(message) };
  await import("../src/worker.js");
  expect(typeof self.onmessage).toBe("function");
  const bytes = new TextEncoder().encode(SMALL);
  const file = { name: "w.log", size: bytes.length, slice: (a, b) => ({ arrayBuffer: async () => bytes.slice(a, b).buffer }) };
  self.onmessage({ data: { type: "open", files: [file] } });
  self.onmessage({ data: { type: "view", view: undefined, id: 3 } });
  for (let i = 0; i < 400 && !posts.some((p) => p.type === "presented" || p.type === "failed"); i++) {
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  expect(posts.filter((p) => p.type === "ready")).toMatchObject([{ type: "ready", file: "w.log", bytes: bytes.length, messages: 1 }]);
  expect(posts.at(-1).type).toBe("presented");
  expect(posts.at(-1).id).toBe(3);
});

test("worker.js holds no logic of its own and loads nothing from elsewhere", () => {
  const source = readFileSync("src/worker.js", "utf8");
  const imports = [...source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
  expect(imports).toEqual(["./filework.js"]);
  expect(source).not.toMatch(/importScripts|\bfetch\b|XMLHttpRequest|WebSocket|EventSource|sendBeacon|indexedDB|localStorage|caches\b/);
  expect(source.split("\n").filter((line) => line.trim() !== "").length).toBeLessThanOrEqual(12);
});

test("the file work and what it loads make no request and keep nothing in storage", () => {
  for (const name of ["filework.js", "pieces.js", "core.js"]) {
    const source = readFileSync(`src/${name}`, "utf8");
    expect(source, name).not.toMatch(/importScripts|\bfetch\b|XMLHttpRequest|WebSocket|EventSource|sendBeacon|indexedDB|localStorage|sessionStorage|caches\b/);
    expect(source, name).not.toMatch(/\bdocument\s*\.|querySelector/);
  }
});
