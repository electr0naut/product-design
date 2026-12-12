// FXL-92: a gzip file may have 10,000 members. A member is counted when the reader starts a
// decompressor for it: the first one, and each one accepted where the stream before it ended.
import { afterEach, expect, test, vi } from 'vitest';
import { gzipSync } from 'node:zlib';
import { createFileWork } from '../src/filework.js';
import { FILE_COUNT_LIMITS, FILE_LIMITS } from '../src/pieces.js';
import { crc32, createInflateRaw } from 'node:zlib';

const combine = (...parts) => Buffer.concat(parts);

/** Replace the global for the running test; undo with vi.unstubAllGlobals(). Returns the streams made. */
function strictGzip() {
  const made = { streams: 0 };
  vi.stubGlobal('DecompressionStream', class extends TransformStream {
    constructor(format) {
      expect(format).toBe('gzip');
      made.streams++;
      const inflate = createInflateRaw();
      let header = Buffer.alloc(0);
      let trailer = Buffer.alloc(0);
      let checksum = 0;
      let size = 0;
      let consumed = 0;
      let controller;
      let failure;
      inflate.on('error', error => { failure?.(error); });
      inflate.on('data', chunk => {
        checksum = crc32(chunk, checksum);
        size += chunk.length;
        controller.enqueue(chunk);
      });
      super({
        async transform(bytes, output) {
          controller = output;
          let data = Buffer.from(bytes);
          if (header !== null) {
            header = combine(header, data);
            if (header.length < 10) return;
            if (header[0] !== 31 || header[1] !== 139 || header[2] !== 8 || (header[3] & ~8)) throw new TypeError('header');
            const end = header[3] & 8 ? header.indexOf(0, 10) + 1 : 10;
            if (!end) return;
            data = header.subarray(end);
            header = null;
          }
          if (!data.length) return;
          if (!trailer.length) {
            await new Promise((resolve, reject) => {
              failure = reject;
              inflate.write(data, resolve);
            });
            const used = inflate.bytesWritten - consumed;
            consumed += used;
            data = data.subarray(used);
          }
          trailer = combine(trailer, data);
          if (trailer.length > 8 || (trailer.length === 8 &&
              (trailer.readUInt32LE() !== checksum || trailer.readUInt32LE(4) !== size))) {
            inflate.destroy();
            throw new TypeError('bad trailer or trailing bytes');
          }
        },
        flush() {
          inflate.destroy();
          if (trailer.length !== 8) throw new TypeError('truncated member');
        },
      });
    }
  });
  return made;
}

// The message builder, written into the file so that it leans on no helper of the repository.
function buildMessage(fields, opts = {}) {
  const delim = opts.delim ?? "|";

  // Separate the BeginString (tag 8) from the rest.
  let beginString = null;
  const bodyFields = [];
  for (const [tag, value] of fields) {
    const t = Number(tag);
    if (t === 8) {
      beginString = String(value);
    } else if (t === 9 || t === 10) {
      // Caller should not supply these; we compute them.
      continue;
    } else {
      bodyFields.push(`${t}=${value}`);
    }
  }
  if (beginString === null) {
    throw new Error("buildMessage: fields must include tag 8 (BeginString)");
  }

  const soh = "\x01";
  const encoder = new TextEncoder();
  const serialize = (parts, sep) => parts.map(part => part + sep).join("");
  const bodyLength = encoder.encode(serialize(bodyFields, soh)).length;
  const beforeChecksum = [`8=${beginString}`, `9=${bodyLength}`, ...bodyFields];
  let sum = 0;
  for (const byte of encoder.encode(serialize(beforeChecksum, soh))) sum += byte;
  const checksum = (sum % 256).toString().padStart(3, "0");
  return serialize([...beforeChecksum, `10=${checksum}`], delim);
}

afterEach(() => vi.unstubAllGlobals());

const row = n => buildMessage([[8, 'FIX.4.4'], [35, '0'], [34, n], [58, `MARK-${n}`]]) + '\n';
const empty = gzipSync('');
const fileOf = (parts, name = 'x.log.gz') => new File(parts, name);
const limits = members => ({ limits: { ...FILE_LIMITS, members } });

async function open(files, options, language = 'en') {
  const answers = [];
  const work = createFileWork(answer => { if (answer.type !== 'progress') answers.push(answer); }, options);
  await work.handle({ type: 'open', files, language });
  return answers;
}

test('test_default_member_limit_is_ten_thousand', () => {
  expect(FILE_COUNT_LIMITS.members).toBe(10_000);
});

test('test_gzip_file_of_exactly_the_member_limit_is_read', async () => {
  const made = strictGzip();
  const file = fileOf([gzipSync(row(1)), empty, gzipSync(row(2))]);
  expect(await open([file], limits(3))).toMatchObject([{ type: 'ready', messages: 2, bytes: file.size }]);
  expect(made.streams).toBe(3);
});

test('test_gzip_file_one_member_over_the_limit_is_refused_when_that_member_starts', async () => {
  const made = strictGzip();
  // The fourth member is refused before a decompressor is made for it and the fifth is never looked at.
  const file = fileOf([gzipSync(row(1)), empty, gzipSync(row(2)), gzipSync(row(3)), gzipSync(row(4))]);
  expect(await open([file], limits(3))).toEqual([{ type: 'refused', file: 'x.log.gz', bytes: file.size, messages: 0,
    reason: 'x.log.gz has more than 3 gzip members; FIX Lens does not read gzip files with that many.' }]);
  expect(made.streams).toBe(3);
});

test('test_member_refusal_is_in_the_open_language_and_shows_the_name_safely', async () => {
  strictGzip();
  const file = fileOf([empty, empty, empty], 'a‮b.gz');
  const [answer] = await open([file], limits(2), 'es');
  expect(answer.reason).toBe('aU+202Eb.gz tiene más de 2 miembros gzip; FIX Lens no lee archivos gzip con tantos miembros.');
  expect(answer.damaged).toBeUndefined();
});

test('test_default_limit_reads_10000_members_and_refuses_10001', async () => {
  strictGzip();
  const members = count => fileOf([gzipSync(row(1)), ...Array.from({ length: count - 1 }, () => empty)]);
  expect(await open([members(10_000)])).toMatchObject([{ type: 'ready', messages: 1 }]);
  const [answer] = await open([members(10_001)]);
  expect(answer).toMatchObject({ type: 'refused', messages: 0,
    reason: 'x.log.gz has more than 10,000 gzip members; FIX Lens does not read gzip files with that many.' });
}, 120_000);

test('test_member_limit_is_counted_for_each_file_and_the_set_is_refused_for_the_one_over', async () => {
  strictGzip();
  const good = fileOf([gzipSync(row(1)), gzipSync(row(2))], 'a.log.gz');
  const bad = fileOf([gzipSync(row(3)), empty, empty], 'b.log.gz');
  expect(await open([good, fileOf([gzipSync(row(3)), empty], 'c.log.gz')], limits(2))).toMatchObject([{ type: 'ready', messages: 3 }]);
  expect(await open([good, bad], limits(2))).toEqual([{ type: 'refused', file: 'b.log.gz', bytes: bad.size, messages: 0,
    reason: 'b.log.gz has more than 2 gzip members; FIX Lens does not read gzip files with that many.' }]);
});

test('test_after_a_member_refusal_another_file_can_be_opened', async () => {
  strictGzip();
  const answers = [];
  const work = createFileWork(answer => { if (answer.type !== 'progress') answers.push(answer); }, limits(2));
  await work.handle({ type: 'open', files: [fileOf([empty, empty, gzipSync(row(1))])] });
  await work.handle({ type: 'view', id: 1, view: {} });
  await work.handle({ type: 'open', files: [fileOf([gzipSync(row(1))])] });
  expect(answers.map(answer => answer.type)).toEqual(['refused', 'failed', 'ready']);
  expect(answers[1].text).toBe('No file is ready.');
});

test('test_damage_is_still_damage_under_the_member_limit', async () => {
  strictGzip();
  const file = fileOf([gzipSync(row(1)), Buffer.from('trailing text')]);
  expect(await open([file], limits(2))).toMatchObject([{ type: 'refused', damaged: true,
    reason: 'x.log.gz is damaged and cannot be read' }]);
});
