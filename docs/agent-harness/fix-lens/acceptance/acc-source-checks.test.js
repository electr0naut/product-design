// FXL-75: the text checks of src/worker.js, src/filework.js, src/pieces.js and src/core.js move out of the
// runtime test in test/filework.test.js into test/static-checks.test.js, which the mutation gate leaves out.
// The checks themselves are repeated here so that a move that weakens them fails. Runs from the repo root.
import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { auditSource } from "../tools/audit-source.mjs";

const strip = text => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");
const FILEWORK = strip(readFileSync("test/filework.test.js", "utf8"));
const STATIC = readFileSync("test/static-checks.test.js", "utf8");

function testBody(source, name) {
  const start = source.indexOf(`test('${name}'`) >= 0 ? source.indexOf(`test('${name}'`) : source.indexOf(`test("${name}"`);
  if (start < 0) return null;
  const next = source.slice(start + 1).search(/\ntest\(/);
  return next < 0 ? source.slice(start) : source.slice(start, start + 1 + next);
}

test("filework tests read no file under src and do not import auditSource", () => {
  expect(FILEWORK).not.toMatch(/readFileSync\(\s*[`'"]\.?\/?src\//);
  expect(FILEWORK).not.toMatch(/readFileSync\(\s*`src\/\$\{/);
  expect(FILEWORK).not.toMatch(/\bauditSource\b/);
});

test("the wrapper test still drives open and view and checks both answers", () => {
  const body = testBody(FILEWORK, "test_worker_offline_wrapper_forwards_and_posts");
  expect(body).not.toBeNull();
  expect(body).toMatch(/type:\s*'open'/);
  expect(body).toMatch(/type:\s*'view'/);
  expect(body).toMatch(/answers\.at\(-2\)/);
  expect(body).toMatch(/answers\.at\(-1\)/);
  expect(body).not.toMatch(/src\/\$\{|readFileSync/);
});

test("static checks name the contained-modules test with the four modules and four checks", () => {
  const body = testBody(STATIC, "test_static_checks_worker_modules_stay_contained");
  expect(body).not.toBeNull();
  for (const module of ["worker", "filework", "pieces", "core"]) expect(body).toContain(`'${module}'`);
  expect(body).toMatch(/auditSource/);
  for (const word of ["importScripts", "localStorage", "sessionStorage", "indexedDB", "cookieStore", "caches", "openDatabase"])
    expect(body).toContain(word);
  expect(body).toMatch(/12/);
  for (const word of ["self", "document", "window", "postMessage", "onmessage"]) expect(body).toContain(word);
});

test("the four modules pass the same checks", () => {
  for (const module of ["worker", "filework", "pieces", "core"]) {
    const source = readFileSync(`src/${module}.js`, "utf8");
    expect(auditSource(source), module).toEqual([]);
    expect(source).not.toMatch(/\b(?:importScripts|localStorage|sessionStorage|indexedDB|cookieStore|caches|openDatabase)\b/);
    if (module === "worker") expect(source.trimEnd().split("\n").length).toBeLessThanOrEqual(12);
    if (module === "filework") expect(source).not.toMatch(/\b(?:self|document|window|postMessage|onmessage)\b/);
  }
});
