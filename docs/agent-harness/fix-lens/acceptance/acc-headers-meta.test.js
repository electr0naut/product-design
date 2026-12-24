// @vitest-environment node
// FXL-85: the policy and the referrer rule the page carries itself, and the written list of files the builder
// publishes (design section 84; AC-187, AC-199, AC-200). `index.html`, `tools/audit-source.mjs` and
// `tools/build-release.mjs`; and, as a guard, that the repository's own test of the response headers still
// catches a changed value. No mutation tool is run. Runs from the repo root.
import { test, expect, vi, beforeAll, afterAll } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { auditPage } from "../tools/audit-source.mjs";

vi.setConfig({ testTimeout: 900_000, hookTimeout: 120_000 });

const META = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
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

// ---------- the referrer rule in the page (AC-199) ----------

test("index.html says no-referrer itself, once, after the policy", () => {
  const html = readFileSync("index.html", "utf8");
  const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map(([tag]) => tag);
  const referrer = metas.filter((tag) => /name=["']referrer["']/i.test(tag));
  expect(referrer).toEqual(['<meta name="referrer" content="no-referrer">']);
  expect(metas.indexOf(referrer[0])).toBeGreaterThan(0);
  expect(metas[0]).toMatch(/http-equiv=["']Content-Security-Policy["']/i);
  expect(html.indexOf(referrer[0])).toBeLessThan(html.indexOf("</head>"));
  expect(html.indexOf(referrer[0])).toBeLessThan(html.indexOf("<link"));
  expect(auditPage(html)).toBe(true);
  // the release carries it too
  const out = join(base, "site-referrer");
  execFileSync(process.execPath, ["tools/build-release.mjs", out], { encoding: "utf8" });
  expect(readFileSync(join(out, "index.html"), "utf8")).toContain('<meta name="referrer" content="no-referrer">');
});

// ---------- the builder publishes a written list of files (AC-200) ----------

const SOURCE = ["interpret.js", "core.js", "decimal.js", "decode.js", "dictionary.js", "dictionary/LICENSE", "dictionary/SOURCE.md",
  "dictionary/fix42.js", "dictionary/fix44.js", "execution.js", "facts.js", "filework.js", "filters.js", "framing.js", "groups.js",
  "i18n/en.js", "i18n/es.js", "i18n/index.js", "limits.js", "main.js", "orderbook.js", "orders.js", "paging.js", "pieces.js",
  "present.js", "readers/delimited.js", "readers/fix.js", "readers/index.js", "render.js", "sessions.js", "summary.js", "timeline.js",
  "validate.js", "worker.js"].map((path) => `src/${path}`);
function listed(folder, prefix = "") {
  const found = [];
  for (const entry of readdirSync(join(folder, prefix), { withFileTypes: true })) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) found.push(...listed(folder, path));
    else found.push(path);
  }
  return found.sort();
}
// a copy of what the builder reads
function treeOf(name) {
  const dir = join(base, name);
  mkdirSync(dir, { recursive: true });
  for (const path of ["index.html", "styles.css", "src", "tools"]) cpSync(path, join(dir, path), { recursive: true });
  return dir;
}
const build = (dir, out) => spawnSync(process.execPath, [join(dir, "tools/build-release.mjs"), out], { cwd: dir, encoding: "utf8" });

test("the release holds exactly the written files of src", () => {
  expect(listed(".", "src")).toEqual([...SOURCE].sort());
  const dir = treeOf("list-clean");
  const out = join(base, "list-clean-out");
  const result = build(dir, out);
  expect(result.status).toBe(0);
  expect(listed(out)).toEqual([...SOURCE, "styles.css", "404.html", "SHA256SUMS", "_headers", "index.html"].sort());
});

test("a file under src that is not on the list stops the build, and the build names it", () => {
  for (const stray of ["src/stray.js", "src/i18n/notes.txt", "src/extra/deep/more.js", "src/.hidden"]) {
    const dir = treeOf(`stray-${stray.replace(/\W/g, "_")}`);
    mkdirSync(join(dir, stray, ".."), { recursive: true });
    writeFileSync(join(dir, stray), "export const stray = 1;\n");
    const out = join(base, `out-${stray.replace(/\W/g, "_")}`);
    const result = build(dir, out);
    expect(result.status, stray).not.toBe(0);
    expect(result.stderr, stray).toContain(stray);
    expect(existsSync(out), stray).toBe(false);
  }
});

test("a file of the list that is missing stops the build, and the build names it", () => {
  for (const missing of ["src/worker.js", "src/dictionary/LICENSE", "src/readers/delimited.js"]) {
    const dir = treeOf(`missing-${missing.replace(/\W/g, "_")}`);
    rmSync(join(dir, missing));
    const out = join(base, `out-missing-${missing.replace(/\W/g, "_")}`);
    const result = build(dir, out);
    expect(result.status, missing).not.toBe(0);
    expect(result.stderr, missing).toContain(missing);
    expect(existsSync(out), missing).toBe(false);
  }
});
