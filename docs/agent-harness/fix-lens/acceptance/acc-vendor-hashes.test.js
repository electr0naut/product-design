// FXL-91 (Q4): the dictionary build refuses a vendor file that is not the one recorded.
// The tool finds vendor/ next to its own folder, so each test runs a copy of it in a small tree.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';

const commit = '0123456789abcdef0123456789abcdef01234567';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const orchestra = version => `<?xml version='1.0' encoding='UTF-8' ?>
<fixr:repository xmlns:fixr="http://fixprotocol.io/2020/orchestra/repository" name="${version}">
  <fixr:codeSets><fixr:codeSet name="MsgTypeCodeSet" id="35" type="String"><fixr:code name="Heartbeat" id="35001" value="0"/></fixr:codeSet></fixr:codeSets>
  <fixr:fields>
    <fixr:field id="8" name="BeginString" type="String"/><fixr:field id="10" name="CheckSum" type="String"/>
    <fixr:field id="35" name="MsgType" type="MsgTypeCodeSet"/><fixr:field id="112" name="TestReqID" type="String"/>
  </fixr:fields>
  <fixr:components>
    <fixr:component name="StandardHeader" id="1024"><fixr:fieldRef id="8" presence="required"/><fixr:fieldRef id="35" presence="required"/></fixr:component>
    <fixr:component name="StandardTrailer" id="1025"><fixr:fieldRef id="10" presence="required"/></fixr:component>
  </fixr:components>
  <fixr:groups/>
  <fixr:messages>
    <fixr:message name="Heartbeat" id="1" msgType="0"><fixr:structure>
      <fixr:componentRef id="1024" presence="required"/><fixr:fieldRef id="112"/><fixr:componentRef id="1025" presence="required"/>
    </fixr:structure></fixr:message>
  </fixr:messages>
</fixr:repository>
`;
const files = { 'OrchestraFIX42.xml': orchestra('FIX.4.2'), 'OrchestraFIX44.xml': orchestra('FIX.4.4'), LICENSE: 'A licence text.\n' };
const names = Object.keys(files);
const record = (name, text = files[name]) => `SHA-256 ${name}: ${sha(text)}`;
const source = (lines = names.map(name => record(name))) => `# Orchestra\n\nCommit: ${commit}\n${lines.join('\n')}\n`;

const trees = [];
afterEach(() => { for (const tree of trees.splice(0)) rmSync(tree, { recursive: true, force: true }); });

/** A tree with the tool and the given vendor files; returns how the build of it ended. */
function build({ sourceMd = source(), changed = {} } = {}) {
  const tree = mkdtempSync(join(tmpdir(), 'fxl91-vendor-'));
  trees.push(tree);
  mkdirSync(join(tree, 'tools'));
  mkdirSync(join(tree, 'vendor/orchestra'), { recursive: true });
  cpSync('tools/build-dictionary.mjs', join(tree, 'tools/build-dictionary.mjs'));
  writeFileSync(join(tree, 'vendor/orchestra/SOURCE.md'), sourceMd);
  for (const name of names) writeFileSync(join(tree, 'vendor/orchestra', name), changed[name] ?? files[name]);
  const out = join(tree, 'out');
  const run = spawnSync(process.execPath, [join(tree, 'tools/build-dictionary.mjs'), out], { encoding: 'utf8' });
  return { status: run.status, stderr: run.stderr, out, written: existsSync(out) ? readdirSync(out).sort() : [] };
}

test('test_build_with_the_recorded_vendor_files_writes_the_dictionary', () => {
  const { status, stderr, out, written } = build();
  expect(status, stderr).toBe(0);
  expect(written).toEqual(['LICENSE', 'SOURCE.md', 'fix42.js', 'fix44.js']);
  expect(readFileSync(join(out, 'LICENSE'), 'utf8')).toBe(files.LICENSE);
  expect(readFileSync(join(out, 'fix44.js'), 'utf8')).toContain('"35":{"name":"MsgType"');
});

test('test_built_source_md_carries_the_commit_and_the_three_hashes', () => {
  const { out } = build();
  expect(readFileSync(join(out, 'SOURCE.md'), 'utf8')).toBe(`# Dictionary Source

Generated from FIX Orchestra files.

- Commit: ${commit}
- Source: vendor/orchestra/SOURCE.md
- ${record('OrchestraFIX42.xml')}
- ${record('OrchestraFIX44.xml')}
- ${record('LICENSE')}
`);
});

test.each(names)('test_build_refuses_when_%s_differs_from_its_record', name => {
  const changed = files[name].replace(/\n$/, ' \n');
  const { status, stderr, written } = build({ changed: { [name]: changed } });
  expect(status).not.toBe(0);
  expect(stderr).toContain(`vendor/orchestra/${name} is not the file recorded in vendor/orchestra/SOURCE.md: ` +
    `its SHA-256 is ${sha(changed)}, recorded is ${sha(files[name])}`);
  expect(written).toEqual([]);
});

test.each(names)('test_build_refuses_when_no_hash_is_recorded_for_%s', name => {
  const { status, stderr, written } = build({ sourceMd: source(names.filter(other => other !== name).map(other => record(other))) });
  expect(status).not.toBe(0);
  expect(stderr).toContain(`vendor/orchestra/SOURCE.md records no SHA-256 for ${name}`);
  expect(written).toEqual([]);
});

test('test_hashes_are_checked_before_anything_is_parsed', () => {
  // The changed file is not even XML that the tool can read: the refusal is about the hash, not about the XML.
  const { status, stderr, written } = build({ changed: { 'OrchestraFIX44.xml': '<fixr:repository><fixr:fields>' } });
  expect(status).not.toBe(0);
  expect(stderr).toContain('vendor/orchestra/OrchestraFIX44.xml is not the file recorded');
  expect(stderr).not.toContain('Unclosed Orchestra XML element');
  expect(written).toEqual([]);
});

test('test_a_record_must_be_the_whole_line_with_64_lowercase_hexadecimal_digits', () => {
  const good = names.map(name => record(name));
  for (const bad of [
    good[0].toUpperCase().replace('SHA-256 ORCHESTRAFIX42.XML', 'SHA-256 OrchestraFIX42.xml'),
    good[0].slice(0, -1),
    `${good[0]}0`,
    `was ${good[0]}`,
    good[0].replace('OrchestraFIX42.xml', 'OrchestraFIX42xxml'),
  ]) {
    const { status, stderr } = build({ sourceMd: source([bad, good[1], good[2]]) });
    expect(status, bad).not.toBe(0);
    expect(stderr, bad).toContain('vendor/orchestra/SOURCE.md records no SHA-256 for OrchestraFIX42.xml');
  }
});

test('test_records_may_be_list_items_and_end_with_a_carriage_return', () => {
  const { status, stderr } = build({ sourceMd: source(names.map(name => `- ${record(name)}`)).replaceAll('\n', '\r\n') });
  expect(status, stderr).toBe(0);
});

test('test_a_changed_file_builds_only_once_its_new_hash_is_recorded', () => {
  const changed = { 'OrchestraFIX42.xml': files['OrchestraFIX42.xml'].replace('TestReqID', 'TestRequestID') };
  expect(build({ changed }).status).not.toBe(0);
  const recorded = build({ changed, sourceMd: source(names.map(name => record(name, changed[name] ?? files[name]))) });
  expect(recorded.status, recorded.stderr).toBe(0);
  expect(readFileSync(join(recorded.out, 'fix42.js'), 'utf8')).toContain('TestRequestID');
  expect(readFileSync(join(recorded.out, 'SOURCE.md'), 'utf8')).toContain(`- SHA-256 OrchestraFIX42.xml: ${sha(changed['OrchestraFIX42.xml'])}\n`);
});

test('test_committed_dictionary_source_carries_the_hashes_recorded_for_the_vendor_files', () => {
  // Needs vendor/orchestra of the repository itself, as the tests of test/dictionary.test.js do.
  const vendor = readFileSync('vendor/orchestra/SOURCE.md', 'utf8');
  const committed = readFileSync('src/dictionary/SOURCE.md', 'utf8');
  for (const name of names) {
    const line = new RegExp(`^(?:[-*] )?(SHA-256 ${name.replace('.', '\\.')}: [0-9a-f]{64})[ \\t]*\\r?$`, 'm').exec(vendor);
    expect(line, name).not.toBeNull();
    expect(committed).toContain(`- ${line[1]}\n`);
    expect(line[1]).toBe(`SHA-256 ${name}: ${sha(readFileSync(join('vendor/orchestra', name)))}`);
  }
});
