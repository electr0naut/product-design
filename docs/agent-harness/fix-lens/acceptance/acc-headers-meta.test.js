// @vitest-environment node
// FXL-85: the policy the page carries itself (design section 84; AC-187). `index.html`,
// `tools/audit-source.mjs` and `tools/build-release.mjs`; and, as a guard, that the repository's own test of
// the response headers still catches a changed value. No mutation tool is run. Runs from the repo root.
import { test, expect, vi, beforeAll, afterAll } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { auditPage } from "../tools/audit-source.mjs";

vi.setConfig({ testTimeout: 900_000, hookTimeout: 120_000 });

const META = "default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
const HEADERS = [
  ["Content-Security-Policy", "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests"],
  ["Strict-Transport-Security", "max-age=31536000; includeSubDomains"],
  ["X-Content-Type-Options", "nosniff"],
  ["X-Frame-Options", "DENY"],
  ["Referrer-Policy", "no-referrer"],
  ["Permissions-Policy", "accelerometer=(), autoplay=(), camera=(), clipboard-read=(), clipboard-write=(), display-capture=(), encrypted-media=(), fullscreen=(), geolocation=(), gyroscope=(), hid=(), idle-detection=(), interest-cohort=(), magnetometer=(), microphone=(), midi=(), payment=(), picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), serial=(), usb=(), xr-spatial-tracking=()"],
  ["Cross-Origin-Opener-Policy", "same-origin"],
  ["Cross-Origin-Embedder-Policy", "require-corp"],
  ["Cross-Origin-Resource-Policy", "same-origin"],
];

let base;
beforeAll(() => { base = mkdtempSync(join(tmpdir(), "fxl-headers-")); });
afterAll(() => rmSync(base, { recursive: true, force: true }));

// ---------- the policy in the page ----------

function metaOf(html) {
  const metas = [...html.matchAll(/<meta[^>]+http-equiv=["']Content-Security-Policy["'][^>]*>/gi)];
  expect(metas).toHaveLength(1);
  return /content="([^"]*)"/.exec(metas[0][0])[1];
}

test("the policy of index.html names object-src and base-uri, and is still the first thing in the head", () => {
  const html = readFileSync("index.html", "utf8");
  expect(metaOf(html)).toBe(META);
  const firstTag = /<head[^>]*>\s*(<[^>]+>)/i.exec(html)[1];
  expect(firstTag).toMatch(/http-equiv=["']Content-Security-Policy["']/i);
  expect(auditPage(html)).toBe(true);
});

test("the audit accepts that policy only", () => {
  const html = readFileSync("index.html", "utf8");
  const old = "default-src 'self'; connect-src 'none'; form-action 'none'";
  expect(auditPage(html.replace(META, old))).toBe(false);
  expect(auditPage(html.replace(META, META.replace("; object-src 'none'", "")))).toBe(false);
  expect(auditPage(html.replace(META, META.replace("; base-uri 'none'", "")))).toBe(false);
  expect(spawnSync(process.execPath, ["tools/audit-source.mjs"], { encoding: "utf8" }).status).toBe(0);
});

test("the built release carries the same policy in its page, and the headers are as they were", () => {
  const out = join(base, "site");
  execFileSync(process.execPath, ["tools/build-release.mjs", out], { encoding: "utf8" });
  expect(metaOf(readFileSync(join(out, "index.html"), "utf8"))).toBe(META);
  expect(readFileSync(join(out, "_headers"), "utf8")).toBe(`/*\n${HEADERS.map(([name, value]) => `  ${name}: ${value}\n`).join("")}`);
});

// ---------- the repository's tests of the headers ----------

// a copy of what the builder and its test need, with the tools of the repository
function copyOf(name) {
  const dir = join(base, name);
  mkdirSync(join(dir, "test"), { recursive: true });
  for (const path of ["index.html", "styles.css", "src", "tools", "test/build-release.test.js"]) cpSync(path, join(dir, path), { recursive: true });
  if (existsSync("test/helpers")) cpSync("test/helpers", join(dir, "test/helpers"), { recursive: true });
  symlinkSync(realpathSync("node_modules"), join(dir, "node_modules"), "dir");
  writeFileSync(join(dir, "vitest.config.js"), "export default { test: { include: ['test/build-release.test.js'] } };\n");
  return dir;
}
const runTests = (dir) => spawnSync(join(dir, "node_modules/.bin/vitest"), ["run", "--maxWorkers=2"], { cwd: dir, encoding: "utf8" });

// regression guard: passes before FXL-85 too
test("the repository's test of the builder passes as it is, and fails when any one header value is changed", () => {
  const clean = copyOf("clean");
  expect(runTests(clean).status).toBe(0);
  const source = readFileSync("tools/build-release.mjs", "utf8");
  for (const [name, value] of HEADERS) {
    const line = `['${name}', ${value.includes("'") ? JSON.stringify(value) : `'${value}'`}]`;
    expect(source, name).toContain(line);
    const changed = value.endsWith(")") ? value.slice(0, -2) : `${value.slice(0, -1)}`;
    const dir = copyOf(`changed-${name}`);
    writeFileSync(join(dir, "tools/build-release.mjs"), source.replace(line, line.replace(value, changed)));
    expect(runTests(dir).status, `${name}: ${changed}`).not.toBe(0);
  }
});
