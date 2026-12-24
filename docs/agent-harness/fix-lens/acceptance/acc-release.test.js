// @vitest-environment node
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';

const run = folder => execFileSync(process.execPath, ['tools/build-release.mjs', folder], { encoding: 'utf8' });

function listed(folder, prefix = '') {
  const found = [];
  for (const entry of readdirSync(join(folder, prefix), { withFileTypes: true })) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) found.push(...listed(folder, path));
    else found.push(path);
  }
  return found.sort();
}

const hash = (algorithm, bytes, encoding) => createHash(algorithm).update(bytes).digest(encoding);

let base;
let out;
let files;
beforeAll(() => {
  base = mkdtempSync(join(tmpdir(), 'fxl-release-'));
  out = join(base, 'site');
  run(out);
  files = listed(out);
});
afterAll(() => rmSync(base, { recursive: true, force: true }));

function headers() {
  const lines = readFileSync(join(out, '_headers'), 'utf8').split('\n');
  expect(lines[0]).toBe('/*');
  expect(lines.at(-1)).toBe('');
  const found = new Map();
  for (const line of lines.slice(1, -1)) {
    const match = /^ {2}([A-Za-z-]+): (.+)$/.exec(line);
    expect(match, line).not.toBeNull();
    expect(found.has(match[1].toLowerCase()), line).toBe(false);
    found.set(match[1].toLowerCase(), match[2]);
  }
  return found;
}

describe('the release folder (AC-164)', () => {
  test('holds the page, its modules, the headers and the list of hashes, and nothing else', () => {
    const source = ["styles.css", ...[
      "src/interpret.js",
      "src/core.js",
      "src/decimal.js",
      "src/decode.js",
      "src/dictionary.js",
      "src/dictionary/LICENSE",
      "src/dictionary/SOURCE.md",
      "src/dictionary/fix42.js",
      "src/dictionary/fix44.js",
      "src/execution.js",
      "src/facts.js",
      "src/filework.js",
      "src/filters.js",
      "src/framing.js",
      "src/groups.js",
      "src/i18n/en.js",
      "src/i18n/es.js",
      "src/i18n/index.js",
      "src/limits.js",
      "src/main.js",
      "src/orderbook.js",
      "src/orders.js",
      "src/paging.js",
      "src/pieces.js",
      "src/present.js",
      "src/readers/delimited.js",
      "src/readers/fix.js",
      "src/readers/index.js",
      "src/render.js",
      "src/sessions.js",
      "src/summary.js",
      "src/timeline.js",
      "src/validate.js",
      "src/worker.js",
    ]];
    expect(files).toEqual([...source, '404.html', 'SHA256SUMS', '_headers', 'index.html'].sort());
    expect(files).toContain('src/dictionary/LICENSE');
    expect(files).toContain('src/dictionary/SOURCE.md');
    expect(files).toContain('src/worker.js');
    expect(files.some(path => /^(test|tools|node_modules)\/|package/.test(path))).toBe(false);
  });

  test('copies the stylesheet and every file under src byte for byte', () => {
    for (const path of files.filter(name => name === 'styles.css' || name.startsWith('src/'))) {
      expect(readFileSync(join(out, path)).equals(readFileSync(path)), path).toBe(true);
    }
  });

  test('SHA256SUMS names every other file once, sorted, with its hash', () => {
    const text = readFileSync(join(out, 'SHA256SUMS'), 'utf8');
    expect(text.endsWith('\n')).toBe(true);
    const lines = text.slice(0, -1).split('\n');
    const names = lines.map(line => {
      const match = /^([0-9a-f]{64}) {2}(.+)$/.exec(line);
      expect(match, line).not.toBeNull();
      expect(match[1], match[2]).toBe(hash('sha256', readFileSync(join(out, match[2])), 'hex'));
      return match[2];
    });
    expect(names).toEqual(files.filter(name => name !== 'SHA256SUMS'));
  });

  test('index.html differs from the page only by the two integrity values, and they are right', () => {
    const page = readFileSync(join(out, 'index.html'), 'utf8');
    const found = [...page.matchAll(/ integrity="sha384-([A-Za-z0-9+/=]+)"/g)];
    expect(found).toHaveLength(2);
    expect(page.replace(/ integrity="sha384-[A-Za-z0-9+/=]+"/g, '')).toBe(readFileSync('index.html', 'utf8'));
    const sheet = /<link rel="stylesheet" href="styles\.css" integrity="sha384-([^"]+)">/.exec(page);
    const script = /<script type="module" src="src\/main\.js" integrity="sha384-([^"]+)">/.exec(page);
    expect(sheet?.[1]).toBe(hash('sha384', readFileSync('styles.css'), 'base64'));
    expect(script?.[1]).toBe(hash('sha384', readFileSync('src/main.js'), 'base64'));
  });

  test('404.html is a page of its own with no script, style or link', () => {
    const page = readFileSync(join(out, '404.html'), 'utf8');
    expect(page).toContain('Not found.');
    expect(/<script|<link|<style|<img|<a |style=|on\w+=/i.test(page)).toBe(false);
  });

  test('a second run from the same files gives the same bytes', () => {
    const again = join(base, 'again');
    run(again);
    expect(listed(again)).toEqual(files);
    for (const path of files) expect(readFileSync(join(again, path)).equals(readFileSync(join(out, path))), path).toBe(true);
  });

  test('refuses a folder that exists and leaves it as it was', () => {
    const before = readFileSync(join(out, 'SHA256SUMS'), 'utf8');
    const result = spawnSync(process.execPath, ['tools/build-release.mjs', out], { encoding: 'utf8' });
    expect(result.status).not.toBe(0);
    expect(listed(out)).toEqual(files);
    expect(readFileSync(join(out, 'SHA256SUMS'), 'utf8')).toBe(before);
  });

  test('refuses to run without a folder', () => {
    expect(spawnSync(process.execPath, ['tools/build-release.mjs'], { encoding: 'utf8' }).status).not.toBe(0);
  });
});

describe('the response headers (AC-165)', () => {
  test('the policy allows only the page\'s own files and no connection', () => {
    const policy = new Map(headers().get('content-security-policy').split(';').map(part => {
      const [name, ...values] = part.trim().split(/\s+/);
      return [name, values.join(' ')];
    }));
    expect(Object.fromEntries(policy)).toEqual({
      'default-src': "'none'", 'script-src': "'self'", 'style-src': "'self'", 'img-src': "'self'",
      'worker-src': "'self'", 'connect-src': "'none'", 'object-src': "'none'", 'base-uri': "'none'",
      'form-action': "'none'", 'frame-ancestors': "'none'", 'upgrade-insecure-requests': '',
    });
  });

  test('the other headers are set once each', () => {
    const found = headers();
    expect(found.get('strict-transport-security')).toBe('max-age=31536000; includeSubDomains');
    expect(found.get('x-content-type-options')).toBe('nosniff');
    expect(found.get('x-frame-options')).toBe('DENY');
    expect(found.get('referrer-policy')).toBe('no-referrer');
    expect(found.get('cross-origin-opener-policy')).toBe('same-origin');
    expect(found.get('cross-origin-embedder-policy')).toBe('require-corp');
    expect(found.get('cross-origin-resource-policy')).toBe('same-origin');
    expect([...found.keys()].sort()).toEqual(['content-security-policy', 'cross-origin-embedder-policy',
      'cross-origin-opener-policy', 'cross-origin-resource-policy', 'permissions-policy', 'referrer-policy',
      'strict-transport-security', 'x-content-type-options', 'x-frame-options']);
  });

  test('the permissions policy denies every feature it names, the sensitive ones among them', () => {
    const parts = headers().get('permissions-policy').split(', ');
    for (const part of parts) expect(part).toMatch(/^[a-z-]+=\(\)$/);
    const names = parts.map(part => part.split('=')[0]);
    expect(new Set(names).size).toBe(names.length);
    for (const name of ['camera', 'microphone', 'geolocation', 'payment', 'usb', 'serial', 'hid',
      'clipboard-read', 'display-capture']) expect(names).toContain(name);
  });

  test('no header line is longer than Cloudflare Pages reads', () => {
    for (const line of readFileSync(join(out, '_headers'), 'utf8').split('\n')) expect(line.length).toBeLessThan(2000);
  });
});
