// FXL-91 (Q6): the page's own policy names the same sources as the policy of the release headers,
// and the two cannot drift apart: the builder holds one constant and makes the page's from it.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { afterEach, expect, test } from 'vitest';
import { auditPage, cspValue } from '../tools/audit-source.mjs';
import { HEADERS, META_POLICY } from '../tools/build-release.mjs';

const html = readFileSync('index.html', 'utf8');
const headerPolicy = HEADERS.find(([name]) => name === 'Content-Security-Policy')[1];
const directives = policy => policy.split(';').map(directive => directive.trim().split(/\s+/)).map(([name, ...values]) => [name, values.join(' ')]);
const metaOf = page => new JSDOM(page).window.document.querySelector('meta[http-equiv="Content-Security-Policy" i]').getAttribute('content');
const written = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; " +
  "object-src 'none'; base-uri 'none'; form-action 'none'";

const trees = [];
afterEach(() => { for (const tree of trees.splice(0)) rmSync(tree, { recursive: true, force: true }); });

function buildWith(page) {
  const tree = mkdtempSync(join(tmpdir(), 'fxl91-policy-'));
  trees.push(tree);
  for (const path of ['tools/build-release.mjs', 'styles.css', 'src']) cpSync(path, join(tree, path), { recursive: true });
  writeFileSync(join(tree, 'index.html'), page);
  const out = join(tree, 'release');
  const run = spawnSync(process.execPath, [join(tree, 'tools/build-release.mjs'), out], { encoding: 'utf8' });
  return { status: run.status, stderr: run.stderr, out };
}

test('test_page_policy_is_the_written_policy', () => {
  expect(metaOf(html)).toBe(written);
  expect(html.split('\n')[3]).toBe(`  <meta http-equiv="Content-Security-Policy" content="${written}">`);
});

test('test_page_policy_has_every_directive_of_the_header_policy_except_frame_ancestors', () => {
  const header = directives(headerPolicy);
  expect(header.map(([name]) => name)).toContain('frame-ancestors');
  expect(directives(metaOf(html))).toEqual(header.filter(([name]) => name !== 'frame-ancestors' && name !== 'upgrade-insecure-requests'));
});

test('test_page_policy_carries_no_directive_a_meta_element_cannot_carry', () => {
  const names = directives(metaOf(html)).map(([name]) => name);
  for (const left of ['frame-ancestors', 'report-uri', 'sandbox', 'upgrade-insecure-requests']) expect(names).not.toContain(left);
});

test('test_builder_makes_the_page_policy_from_its_header_policy', () => {
  expect(META_POLICY).toBe(written);
  // Made, not written a second time: the builder's source holds the policy once, in the header table.
  expect(readFileSync('tools/build-release.mjs', 'utf8').split("default-src 'none'")).toHaveLength(2);
});

test('test_audit_pins_the_policy_the_builder_makes', () => {
  expect(cspValue).toBe(META_POLICY);
});

test('test_audit_refuses_the_earlier_weaker_page_policy', () => {
  const earlier = "default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
  expect(auditPage(html)).toBe(true);
  expect(auditPage(html.replace(written, earlier))).toBe(false);
  expect(auditPage(html.replace(written, headerPolicy))).toBe(false);
  expect(auditPage(html.replace("img-src 'self'; ", ''))).toBe(false);
});

test('test_release_page_carries_the_policy_and_the_headers_file_the_header_policy', () => {
  const { status, stderr, out } = buildWith(html);
  expect(status, stderr).toBe(0);
  expect(metaOf(readFileSync(join(out, 'index.html'), 'utf8'))).toBe(written);
  expect(readFileSync(join(out, '_headers'), 'utf8')).toContain(`  Content-Security-Policy: ${written}; frame-ancestors 'none'; upgrade-insecure-requests\n`);
});

test.each([
  ['the earlier policy', page => page.replace(written, "default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'")],
  ['one source more', page => page.replace("img-src 'self'", "img-src 'self' data:")],
  ['a directive less', page => page.replace(" worker-src 'self';", '')],
  ['no policy', page => page.replace(/ {2}<meta http-equiv="Content-Security-Policy"[^\n]*\n/, '')],
  ['the policy twice', page => page.replace(/( {2}<meta http-equiv="Content-Security-Policy"[^\n]*\n)/, '$1$1')],
])('test_builder_refuses_a_page_with_%s', (_name, change) => {
  const page = change(html);
  expect(page).not.toBe(html);
  const { status, stderr, out } = buildWith(page);
  expect(status).toBe(1);
  expect(stderr).toBe(`Expected exactly one <meta http-equiv="Content-Security-Policy" content="${written}"> in index.html\n`);
  expect(existsSync(out)).toBe(false);
});
