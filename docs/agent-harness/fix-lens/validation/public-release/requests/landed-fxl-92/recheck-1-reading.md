You are one of several independent security reviewers of FIX Lens, from a different laboratory than the
others. You do not see their work. Review only; change nothing; run nothing. Everything you need is in this
message.

WHAT IT IS. A static web page that reads FIX protocol logs (pasted text, or files: plain, gzip, delimited
captures) entirely in the visitor's browser and shows sessions, orders, a timeline and findings, in English
or Spanish (`#lang=es` in the address). No server code, no third-party code at run time. `tools/build-release.mjs`
copies the files into a release folder, adds integrity values to index.html, and writes `_headers` (response
headers for Cloudflare Pages), `404.html` and `SHA256SUMS`. The folder is uploaded by hand to Cloudflare
Pages on a `*.pages.dev` address. The page is public: anyone can give a victim a hostile log or a hostile link.

YOUR TASK: RE-CHECK FIXES. Earlier reviews found the problems listed below. Each has since been fixed in the
code that follows (this is part 1 of 4: reading files and pasted text, framing, the readers and the limits). For EACH item, read the code and answer:
- Verdict: fixed, partly fixed, not fixed, or cannot tell from this code.
- Why: the file and lines that do it, and what bounds the work or blocks the attack now.
- If not fully fixed: the exact input or steps that still show the problem, and its harm.
Then list anything the fixes themselves broke or newly opened (a limit applied after the work instead of
before; a check that can be bypassed; a new loop or regular expression on the visitor's input without a
bound; text from the log reaching markup; a request, storage or leak). Do not review items not listed
unless you find something that lets an attacker run code, change what the visitor sees, or leak the log.

THE FIXES TO RE-CHECK.
- G7. A gzip expanding to one line of about 1 GiB failed after about 50 s with the engine's own error. Fix:
  a line longer than 268,435,456 bytes is refused, while reading, with a text of its own.
- G8. A gzip file of several members (`cat a.gz b.gz`) was refused as damaged. Fix: every member is read.
- G17. All candidates of a line were made before their number was checked (a 500 MiB line of smallest
  messages crashed the tab). Fix: messages are counted while framing and the reading stops at the limit.
- G20. With several gzip files, 4 MiB of each was kept before the scan (1,000 files: 4.4 GB). Fix: only a
  bounded prefix of each file is kept before the scan.
- G22 (reading). A quoted line end cut a delimited record; a second file of the same name, size and time
  was left out silently. Fix: the record continues past a quoted line end; the repeated file is named.
- D1. Delimited text limited bytes and rows but not cells (9,000 rows of 1,000 empty cells: 2 s, 652 MB on
  the page's own thread). Fix: at most 1,000,000 cells, counted before the records are built (FXL-92).
- D2. One message of millions of tiny fields (2,500,000 pasted: 9.4 s, 1.4 GB). Fix: above 100,000 fields
  a message is shown as malformed and the rest is read; at most 10,000,000 fields in a file and 500,000 in a
  pasted text, refused with the limit named (FXL-92).
- D3. A gzip file of many empty members built one decompressor for each (100,000 members: 14 s). Fix: at
  most 10,000 members (FXL-92).
- DQ2. A price with a fraction of millions of digits took seconds for every view. Fix: a value longer than
  64 characters is not read as a number (FXL-92).
- DQ4. Many files opened together: is each read once before the total is checked? Say what bounds it.
- G18, G23 (worker side). Close file and Cancel ask the worker to close and drop the file; the page ends it
  only if it does not answer within 1 second (FXL-88). Check that the worker drops everything it held.

ANSWER FORMAT. One numbered entry per fix above, in that order, with its ID. Then "New findings", each with
title, file and line, how to reproduce, harm, severity (critical, high, medium, low or note, with the reason)
and fix. Then "Questions" (doubts you could not turn into a reproduction). End with one line:
"Re-checked N fixes: F fixed, P partly, X not fixed, C cannot tell; M new findings."
Do not pad: one line for a fix that is sound. Do not report style.

THE FILES (each line carries its number).

===== src/worker.js =====
   1 import { createFileWork } from './filework.js';
   2 
   3 const work = createFileWork(message => self.postMessage(message));
   4 self.onmessage = event => work.handle(event.data);

===== src/filework.js =====
   1 import { createPieceReader, FILE_COUNT_LIMITS, FILE_LIMITS, PIECE_BYTES } from './pieces.js';
   2 import { coreRecord, valueOf } from './core.js';
   3 import { analyseRecords, readRecordCard, reanalyse } from './analyse.js';
   4 import { fileMatcher, fileSearch, prepareView } from './present.js';
   5 import { setLanguage, shownText, t, tn } from './i18n/index.js';
   6 
   7 const SNIFF_BYTES = 65_536;
   8 // Limit the amount a single transform write can inflate before backpressure applies.
   9 const GZIP_FEED_BYTES = 8192;
  10 const captureMagics = [0xa1b2c3d4, 0xd4c3b2a1, 0xa1b23c4d, 0x4d3cb2a1, 0x0a0d0d0a];
  11 const fileNames = new Intl.Collator('en', { numeric: true });
  12 
  13 async function readBytes(file, start, end) {
  14   return new Uint8Array(await file.slice(start, end).arrayBuffer());
  15 }
  16 
  17 function binaryReason(prefix, name) {
  18   if (prefix.length >= 4 && captureMagics.includes(new DataView(prefix.buffer, prefix.byteOffset, prefix.byteLength).getUint32(0))) {
  19     return t('filework.capture', { name: shownText(name) });
  20   }
  21   return prefix.includes(0) ? t('filework.notText', { name: shownText(name) }) : null;
  22 }
  23 
  24 class ProtocolError extends Error {}
  25 
  26 class DamagedGzip extends Error {
  27   constructor(file) {
  28     super(t('filework.damaged', { name: shownText(file.name) }));
  29     this.file = file;
  30   }
  31 }
  32 
  33 class TooManyGzipMembers extends Error {
  34   constructor(file, limit) {
  35     super(t('filework.tooManyMembers', { name: shownText(file.name), limit: limit.toLocaleString('en-US') }));
  36     this.file = file;
  37   }
  38 }
  39 
  40 function gzipInput(file, prefix, checkActive, maxMembers) {
  41   let storedRead = prefix.length;
  42   let carry;
  43   let finished = false;
  44 
  45   async function* storedPieces() {
  46     let input = prefix;
  47     for (;;) {
  48       // Hold a possible split magic byte until we can feed it with its lookahead.
  49       let limit = input.length;
  50       const hold = storedRead < file.size && input[limit - 1] === 0x1f;
  51       if (hold) limit--;
  52       for (let start = 0; start < limit;) {
  53         let end = Math.min(limit, start + GZIP_FEED_BYTES);
  54         const segment = input.subarray(start, end);
  55         for (let next = segment.indexOf(0x1f, 1); next >= 0; next = segment.indexOf(0x1f, next + 1)) {
  56           if (input[start + next + 1] === 0x8b) {
  57             end = start + next;
  58             break;
  59           }
  60         }
  61         yield input.subarray(start, end);
  62         start = end;
  63       }
  64       if (storedRead === file.size) return;
  65       const end = Math.min(file.size, (Math.floor(storedRead / PIECE_BYTES) + 1) * PIECE_BYTES);
  66       checkActive();
  67       input = await readBytes(file, storedRead, end);
  68       checkActive();
  69       storedRead = end;
  70       if (hold) {
  71         const joined = new Uint8Array(input.length + 1);
  72         joined[0] = 0x1f;
  73         joined.set(input, 1);
  74         input = joined;
  75       }
  76     }
  77   }
  78 
  79   async function* inflate() {
  80     let reader;
  81     let writer;
  82     let pending;
  83     let produced;
  84     let fed;
  85     let trailer;
  86     let members = 0;
  87     function startMember() {
  88       if (++members > maxMembers) throw new TooManyGzipMembers(file, maxMembers);
  89       const stream = new DecompressionStream('gzip');
  90       reader = stream.readable.getReader();
  91       writer = stream.writable.getWriter();
  92       pending = null;
  93       produced = fed = trailer = 0;
  94     }
  95     async function stopMember() {
  96       try { await reader.cancel(); }
  97       catch { /* An errored stream is already stopped. */ }
  98       finally {
  99         reader.releaseLock();
 100         writer.releaseLock();
 101         reader = null;
 102       }
 103     }
 104     // Read while a write is in flight, including when its output backpressures
 105     // the writer. Keep a single outstanding read when a write has no output.
 106     async function* drain(write, closing = false) {
 107       const written = write.then(() => null, error => ({ error }));
 108       for (;;) {
 109         pending ??= reader.read().then(result => ({ result }), error => ({ error }));
 110         const next = closing ? await pending : await Promise.race([pending, written]);
 111         checkActive();
 112         if (next === null) return;
 113         if ('error' in next) throw next.error;
 114         pending = null;
 115         if (next.result.done) break;
 116         produced = (produced + next.result.value.length) >>> 0;
 117         if (next.result.value.length) yield next.result.value;
 118       }
 119       const failure = await written;
 120       if (failure) throw failure.error;
 121     }
 122     function invalidGzip(error) {
 123       return error instanceof TypeError || error?.code === 'Z_DATA_ERROR' || error?.code === 'Z_BUF_ERROR';
 124     }
 125     function checkDamage(error) {
 126       if (!invalidGzip(error)) throw error;
 127       throw new DamagedGzip(file);
 128     }
 129     try {
 130       startMember();
 131       for await (const piece of storedPieces()) {
 132         checkActive();
 133         const before = produced;
 134         try {
 135           yield* drain(writer.write(piece));
 136         } catch (error) {
 137           // Single-member engines reject the first write of the next member.
 138           // Accept that boundary only with a complete preceding ISIZE and no
 139           // output from the rejected write. False magic within data just passes.
 140           if (!invalidGzip(error) || fed < 8 || piece[0] !== 0x1f || piece[1] !== 0x8b ||
 141               trailer !== produced || before !== produced) checkDamage(error);
 142           await stopMember();
 143           checkActive();
 144           startMember();
 145           try { yield* drain(writer.write(piece)); }
 146           catch (retryError) { checkDamage(retryError); }
 147         }
 148         fed += piece.length;
 149         for (const byte of piece.subarray(-4)) trailer = ((trailer >>> 8) | (byte << 24)) >>> 0;
 150       }
 151       checkActive();
 152       try { yield* drain(writer.close(), true); }
 153       catch (error) { checkDamage(error); }
 154     } finally {
 155       if (reader) await stopMember();
 156     }
 157   }
 158 
 159   const expanded = inflate();
 160   return {
 161     get storedRead() { return storedRead; },
 162     async take(max = PIECE_BYTES) {
 163       if (finished) return null;
 164       if (!carry?.length) {
 165         const { done, value } = await expanded.next();
 166         if (done) {
 167           finished = true;
 168           return null;
 169         }
 170         carry = value;
 171       }
 172       const piece = carry.subarray(0, max);
 173       carry = piece.length < carry.length ? carry.subarray(piece.length) : null;
 174       return piece;
 175     },
 176     async close() {
 177       carry = null;
 178       await expanded.return();
 179     },
 180   };
 181 }
 182 
 183 // Keep only the bounded logical prefix for sniffing/sorting. Replay its pieces into the shared reader.
 184 async function probeGzip(source, size, checkActive) {
 185   const { gzip, probe } = source;
 186   const prefix = new Uint8Array(size);
 187   let length = 0;
 188   for (const piece of probe) {
 189     prefix.set(piece, length);
 190     length += piece.length;
 191   }
 192   while (length < size) {
 193     const piece = await gzip.take(size - length);
 194     checkActive();
 195     if (!piece) break;
 196     probe.push(piece);
 197     prefix.set(piece, length);
 198     length += piece.length;
 199   }
 200   return prefix.subarray(0, length);
 201 }
 202 
 203 function uniqueFiles(input) {
 204   const seen = new Set();
 205   const files = [];
 206   const duplicates = new Set();
 207   for (const file of input) {
 208     const key = JSON.stringify([file.name, file.size, file.lastModified]);
 209     if (seen.has(key)) duplicates.add(file.name);
 210     else {
 211       seen.add(key);
 212       files.push(file);
 213     }
 214   }
 215   return { files, duplicates: [...duplicates] };
 216 }
 217 
 218 // Match the timeline's UTC round-trip check: Date.parse alone normalizes some invalid dates.
 219 function utcMilliseconds(value) {
 220   const match = /^(\d{4})(\d{2})(\d{2})-(\d{2}:\d{2}:\d{2})(\.\d{3})?(?![\s\S])/.exec(value);
 221   if (!match) return null;
 222   const [, year, month, day, clock, fraction = '.000'] = match;
 223   const iso = `${year}-${month}-${day}T${clock}${fraction}Z`;
 224   const ms = Date.parse(iso);
 225   return Number.isFinite(ms) && new Date(ms).toISOString() === iso ? ms : null;
 226 }
 227 
 228 function firstInstant(prefix) {
 229   const reader = createPieceReader();
 230   for (const batch of [() => reader.push(prefix), () => reader.end()]) {
 231     for (const candidate of batch().candidates) {
 232       if (candidate.error) continue;
 233       const ms = utcMilliseconds(valueOf(candidate, 52));
 234       if (ms !== null) return ms;
 235     }
 236   }
 237   return Infinity;
 238 }
 239 
 240 function compareSources(a, b) {
 241   const x = a.file;
 242   const y = b.file;
 243   // Resolve collator-equal names and identical names deterministically, too.
 244   return a.instant - b.instant || fileNames.compare(x.name, y.name) ||
 245     (x.name < y.name ? -1 : x.name > y.name ? 1 : 0) || x.size - y.size ||
 246     (x.lastModified ?? -Infinity) - (y.lastModified ?? -Infinity);
 247 }
 248 
 249 // The framing error only exposes the rendered sentence. Recover its problem
 250 // through the catalog framing template so it can be placed in this file's terms.
 251 function problemOf(error) {
 252   const mark = '\u0000';
 253   const frame = t('framing.error', { number: error.number, problem: mark, position: error.position });
 254   const [before, after] = frame.split(mark);
 255   if (!before || !after || !error.text.startsWith(before) || !error.text.endsWith(after)) return error.text;
 256   return error.text.slice(before.length, error.text.length - after.length);
 257 }
 258 
 259 function fileError({ error, offset, line, column }, source) {
 260   const localLine = source ? line - source.lineBase : line;
 261   const localColumn = source ? Math.min(column, offset - source.start + 1) : column;
 262   const errorColumn = localColumn + error.position - (offset + 1);
 263   const problem = problemOf(error);
 264   const text = source
 265     ? t('filework.errorAtFile', { number: error.number, problem, file: source.file.name,
 266       line: localLine, column: errorColumn })
 267     : t('filework.errorAt', { number: error.number, problem, line: localLine, column: errorColumn });
 268   return { ...error, text };
 269 }
 270 
 271 // Reserve literal names too, so no choice can select multiple source files.
 272 function displayNames(sources) {
 273   const reserved = new Set(sources.map(({ file }) => file.name));
 274   const counts = new Map();
 275   return sources.map(({ file: { name } }) => {
 276     let occurrence = (counts.get(name) ?? 0) + 1;
 277     let label = name;
 278     if (occurrence > 1) {
 279       label = `${name} (${occurrence})`;
 280       while (reserved.has(label)) label = `${name} (${++occurrence})`;
 281     }
 282     counts.set(name, occurrence);
 283     return label;
 284   });
 285 }
 286 
 287 function sourceIndex(sources, offset) {
 288   let low = 0;
 289   let high = sources.length;
 290   while (low < high) {
 291     const mid = Math.floor((low + high) / 2);
 292     if (sources[mid].end <= offset) low = mid + 1;
 293     else high = mid;
 294   }
 295   return low;
 296 }
 297 
 298 async function readRecord(sources, offset, length, read) {
 299   const index = sourceIndex(sources, offset);
 300   const first = sources[index];
 301   const end = offset + length;
 302   if (end <= first.end) return read(first.blob ?? first.file, offset - first.start, end - first.start);
 303 
 304   const bytes = new Uint8Array(length);
 305   for (let i = index; i < sources.length && sources[i].start < end; i++) {
 306     const source = sources[i];
 307     const from = Math.max(offset, source.start);
 308     const to = Math.min(end, source.end);
 309     if (from < to) {
 310       bytes.set(await read(source.blob ?? source.file, from - source.start, to - source.start), from - offset);
 311     }
 312   }
 313   return bytes;
 314 }
 315 
 316 function isPermutation(order, count) {
 317   if (!Array.isArray(order) || order.length !== count) return false;
 318   const seen = new Set();
 319   for (const index of order) {
 320     if (!Number.isInteger(index) || index < 0 || index >= count || seen.has(index)) return false;
 321     seen.add(index);
 322   }
 323   return true;
 324 }
 325 
 326 export function createFileWork(post, { now = () => performance.now(), limits = FILE_LIMITS, turn = 50 } = {}) {
 327   let scope = fileScope(post, Promise.resolve(), now, limits, turn);
 328   function handle(message) {
 329     if (message?.type !== 'close') return scope.handle(message);
 330     // Acknowledge now, but keep the next FIFO behind any read and its cleanup.
 331     const drain = scope.stop();
 332     scope = fileScope(post, drain, now, limits, turn);
 333     post({ type: 'closed' });
 334     return drain;
 335   }
 336   return { handle };
 337 }
 338 
 339 class ClosedWork extends Error {}
 340 
 341 function fileScope(emit, queue, now, limits, turn) {
 342   let current = null;
 343   let openLanguage;
 344   let viewBatch;
 345   let closed = false;
 346 
 347   function checkActive() {
 348     if (closed) throw new ClosedWork();
 349   }
 350   function post(answer) {
 351     checkActive();
 352     emit(answer);
 353     checkActive();
 354   }
 355   async function read(file, start, end) {
 356     checkActive();
 357     const bytes = await readBytes(file, start, end);
 358     checkActive();
 359     return bytes;
 360   }
 361 
 362   function progress(set, step, messages, bytesRead = set.bytes) {
 363     post({ type: 'progress', step, bytesRead, bytesTotal: set.bytes, messages });
 364   }
 365 
 366   function complete(set, result, messages) {
 367     progress(set, 'Preparing the page', messages);
 368     current = { set, result, messages };
 369     post({ type: 'ready', file: set.name, bytes: set.bytes, messages,
 370       files: set.sources.map(source => source.stats), duplicates: set.duplicates });
 371   }
 372 
 373   async function open(input, language) {
 374     // Every open, including a failing one, selects the language before any read.
 375     openLanguage = language;
 376     setLanguage(openLanguage);
 377     current = null;
 378     if (!Array.isArray(input) || !input.length) throw new ProtocolError(t('filework.openOne'));
 379     const { files, duplicates } = uniqueFiles(input);
 380     const inputs = [];
 381     let keptBytes = 0;
 382     const multi = files.length > 1;
 383     try {
 384       for (const file of files) {
 385         let prefix = await read(file, 0, Math.min(SNIFF_BYTES, file.size));
 386         checkActive();
 387         const source = { file };
 388         inputs.push(source);
 389         if (prefix[0] === 0x1f && prefix[1] === 0x8b) {
 390           source.probeStarted = now();
 391           source.gzip = gzipInput(file, prefix, checkActive, limits.members ?? FILE_COUNT_LIMITS.members);
 392           source.probe = [];
 393           prefix = await probeGzip(source, SNIFF_BYTES, checkActive);
 394           checkActive();
 395         }
 396         const reason = binaryReason(prefix, file.name);
 397         if (reason) {
 398           post({ type: 'refused', reason, file: file.name, bytes: file.size, messages: 0 });
 399           return;
 400         }
 401         if (multi) {
 402           if (source.gzip) {
 403             prefix = await probeGzip(source, PIECE_BYTES, checkActive);
 404             checkActive();
 405             keptBytes += prefix.length;
 406             if (keptBytes > limits.bytes) {
 407               const bytes = keptBytes;
 408               const messages = 0;
 409               post({ type: 'refused', reason: t('pieces.tooLarge', { bytes, messages }),
 410                 file: t('filework.files', { count: files.length }), bytes, messages });
 411               return;
 412             }
 413           } else prefix = await read(file, 0, Math.min(PIECE_BYTES, file.size));
 414           checkActive();
 415           source.instant = firstInstant(prefix);
 416         }
 417       }
 418       if (multi) inputs.sort(compareSources);
 419       await scan(inputs, duplicates);
 420     } catch (error) {
 421       const damaged = error instanceof DamagedGzip;
 422       if (!damaged && !(error instanceof TooManyGzipMembers)) throw error;
 423       const { file } = error;
 424       post({ type: 'refused', reason: error.message, file: file.name, bytes: file.size, messages: 0,
 425         ...(damaged ? { damaged: true, others: files.length - 1 } : {}) });
 426     } finally {
 427       await Promise.all(inputs.map(source => source.gzip?.close()));
 428     }
 429   }
 430 
 431   async function scan(inputs, duplicates) {
 432     current = null;
 433     const sources = inputs.map(({ file, blob }) => ({ file, blob, start: 0, end: 0, lineBase: 0,
 434       stats: { name: file.name, bytes: file.size, messages: 0, first: null, last: null } }));
 435     const bytes = sources.reduce((sum, { file }) => sum + file.size, 0);
 436     const multi = sources.length > 1;
 437     const set = { name: multi ? t('filework.files', { count: sources.length }) : sources[0].file.name,
 438       bytes, duplicates, sources };
 439     const reader = createPieceReader(limits);
 440     const records = [];
 441     const errors = [];
 442     const locations = multi ? new Map() : null;
 443     const count = () => records.length + errors.length;
 444     let owner = 0;
 445     let lastTurn = turn === Infinity ? 0 : now();
 446     async function collect({ candidates, refused }) {
 447       if (refused) {
 448         const { warning, bytes, messages } = refused;
 449         post({ type: 'refused', reason: warning, file: set.name, bytes, messages });
 450         return false;
 451       }
 452       for (const candidate of candidates) {
 453         while (candidate.offset >= sources[owner].end) owner++;
 454         const source = sources[owner];
 455         source.stats.messages++;
 456         locations?.set(candidate.number, { owner, line: candidate.line - source.lineBase });
 457         if (candidate.error) errors.push(fileError(candidate, multi ? source : null));
 458         else {
 459           const record = coreRecord(candidate);
 460           records.push(record);
 461           const time = valueOf(record, 52);
 462           if (time !== null) {
 463             source.stats.first ??= time;
 464             source.stats.last = time;
 465           }
 466         }
 467         if (turn !== Infinity && count() % 256 === 0 && now() - lastTurn >= turn) {
 468           await new Promise(resolve => setTimeout(resolve, 0));
 469           checkActive();
 470           lastTurn = now();
 471         }
 472       }
 473       return true;
 474     }
 475 
 476     const reading = file => multi ? `Reading ${file.name}` : 'Reading';
 477     let breaks = 0;
 478     let afterCR = false;
 479     let logicalEnd = 0;
 480     let storedBase = 0;
 481     for (let i = 0; i < sources.length; i++) {
 482       const source = sources[i];
 483       const { file, blob } = source;
 484       const { gzip, probe, probeStarted } = inputs[i];
 485       const parts = [];
 486       let last = probeStarted ?? now();
 487       let lastRead = 0;
 488       progress(set, reading(file), count(), storedBase);
 489       source.start = source.end = logicalEnd;
 490       source.lineBase = breaks;
 491       async function accept(piece) {
 492         checkActive();
 493         // A leading LF paired with the previous file's CR is still a local line break.
 494         if (source.end === source.start && afterCR && piece[0] === 10) source.lineBase--;
 495         source.end = logicalEnd += piece.length;
 496         if (!await collect(reader.push(piece))) return false;
 497         checkActive();
 498         // Save the global line origin for the next source.
 499         if (i < sources.length - 1) {
 500           for (let j = 0; j < piece.length; j++) {
 501             const byte = piece[j];
 502             if (byte === 13 || (byte === 10 && !afterCR)) breaks++;
 503             afterCR = byte === 13;
 504           }
 505         }
 506         return true;
 507       }
 508       function report(storedRead) {
 509         if (storedRead === lastRead || storedRead === file.size) return;
 510         const time = now();
 511         if (time - last >= 100) {
 512           progress(set, reading(file), count(), storedBase + storedRead);
 513           last = time;
 514           lastRead = storedRead;
 515         }
 516       }
 517       if (gzip) {
 518         // The probe may already have read several stored slices before sorting.
 519         for (const piece of probe) {
 520           if (!await accept(piece)) return;
 521           checkActive();
 522           parts.push(new Blob([piece]));
 523         }
 524         probe.length = 0;
 525         report(gzip.storedRead);
 526         for (let piece; (piece = await gzip.take());) {
 527           if (!await accept(piece)) return;
 528           checkActive();
 529           parts.push(new Blob([piece]));
 530           report(gzip.storedRead);
 531         }
 532         checkActive();
 533         source.blob = new Blob(parts);
 534       } else {
 535         const data = blob ?? file;
 536         for (let start = 0; start < data.size; start += PIECE_BYTES) {
 537           const end = Math.min(data.size, start + PIECE_BYTES);
 538           if (!await accept(await read(data, start, end))) return;
 539           checkActive();
 540           if (!blob) report(end);
 541         }
 542       }
 543       storedBase += file.size;
 544     }
 545     checkActive();
 546     if (!await collect(reader.end())) return;
 547     checkActive();
 548     const messages = count();
 549     progress(set, reading(sources.at(-1).file), messages);
 550     const result = analyseRecords(records, errors, {}, step => progress(set, step, messages));
 551     const metadata = { ...result.reader, empty: t('filework.empty') };
 552     if (locations) set.fileContext = { locations, names: displayNames(sources) };
 553     complete(set, { ...result, reader: metadata }, messages);
 554   }
 555 
 556   async function search(set, records, query, stopped) {
 557     if (query.kind === 'number') {
 558       return new Set(records.some(record => record.number === query.number) ? [query.number] : []);
 559     }
 560     const matcher = fileMatcher(query);
 561     const found = new Set();
 562     const bytesTotal = set.sources.at(-1).end;
 563     let index = 0;
 564     let last = now();
 565     const report = bytesRead => post({ type: 'progress', step: 'Searching', bytesRead, bytesTotal, messages: index });
 566     matcher.start();
 567     report(0);
 568     for (const { file, blob, start, end } of set.sources) {
 569       for (let offset = start; offset < end; offset += PIECE_BYTES) {
 570         if (stopped()) return;
 571         const next = Math.min(end, offset + PIECE_BYTES);
 572         const bytes = await read(blob ?? file, offset - start, next - start);
 573         if (stopped()) return;
 574         while (index < records.length && records[index].offset < next) {
 575           const { number, offset: from, length } = records[index];
 576           const to = from + length;
 577           matcher.push(bytes, Math.max(0, from - offset), Math.min(to, next) - offset);
 578           if (to > next) break;
 579           if (matcher.end()) found.add(number);
 580           matcher.start();
 581           index++;
 582         }
 583         const time = now();
 584         if (time - last >= 100) {
 585           report(next);
 586           last = time;
 587         }
 588       }
 589     }
 590     return found;
 591   }
 592 
 593   function sameQuery(a, b) {
 594     return a === b || (a != null && b != null && a.kind === b.kind &&
 595       (a.kind === 'number' ? a.number === b.number : a.key === b.key));
 596   }
 597 
 598   async function presentFile(request) {
 599     const { message, batch, query } = request;
 600     const { result, set } = current;
 601     const superseded = () => closed || (batch.coalescing && batch.latest !== request);
 602     if (superseded()) return;
 603     if (query) batch.coalescing = true;
 604     if (!query) delete set.search;
 605     else if (!sameQuery(query, set.search?.query)) {
 606       delete set.search;
 607       const stopped = () => closed || (superseded() && !sameQuery(query, batch.latest.query));
 608       if (stopped()) return;
 609       const numbers = await search(set, result.messages, query, stopped);
 610       if (numbers === undefined || stopped()) return;
 611       set.search = { query, numbers };
 612     }
 613     if (superseded()) return;
 614     const page = prepareView(result, message.view, message.includeFileContext ? set.fileContext : undefined,
 615       undefined, set.search?.numbers);
 616     const details = new Map();
 617     for (const { number, offset, length } of page.records) {
 618       const bytes = await readRecord(set.sources, offset, length, read);
 619       if (superseded()) return;
 620       details.set(number, readRecordCard(bytes));
 621     }
 622     post({ type: 'presented', id: message.id, presented: page.present(details) });
 623   }
 624 
 625   async function work(message, request) {
 626     const type = message?.type;
 627     if (type === 'open') return open(message.files, message.language);
 628     if (type !== 'view' && type !== 'rules' && type !== 'order') {
 629       throw new ProtocolError(t('filework.unknownType', { type: String(type) }));
 630     }
 631     if (!current) throw new ProtocolError(t('filework.notReady'));
 632 
 633     const { set, result, messages } = current;
 634     if (type === 'order') {
 635       if (!isPermutation(message.order, set.sources.length)) throw new ProtocolError(t('filework.badOrder'));
 636       return scan(message.order.map(index => set.sources[index]), set.duplicates);
 637     }
 638     if (type === 'rules') {
 639       const updated = reanalyse(result, message.sessionRules, step => progress(set, step, messages));
 640       complete(set, updated, messages);
 641     } else {
 642       await presentFile(request);
 643     }
 644   }
 645 
 646   function handle(message) {
 647     // Update the newest view outside the FIFO so a read can see it when it
 648     // yields. Lifecycle work starts a fresh batch and stays in post order.
 649     let request;
 650     if (message?.type === 'view') {
 651       viewBatch ??= { coalescing: false };
 652       request = { message, query: fileSearch(message.view?.search), batch: viewBatch };
 653       viewBatch.latest = request;
 654     } else viewBatch = undefined;
 655     queue = queue.then(async () => {
 656       if (closed) return;
 657       try {
 658         setLanguage(openLanguage);
 659         await work(message, request);
 660       } catch (error) {
 661         if (closed) return;
 662         if (request?.batch.coalescing && request.batch.latest !== request) return;
 663         const tagged = request?.query || request?.batch.coalescing;
 664         setLanguage(openLanguage);
 665         const text = error instanceof ProtocolError ? error.message : t('filework.unexpected');
 666         post({ type: 'failed', text, ...(tagged ? { id: message.id } : {}) });
 667       } finally {
 668         if (request && request.batch.latest === request) {
 669           request.batch.latest = undefined;
 670           request.batch.coalescing = false;
 671         }
 672       }
 673     });
 674     return queue;
 675   }
 676 
 677   function stop() {
 678     closed = true;
 679     current = null;
 680     viewBatch = undefined;
 681     return queue;
 682   }
 683   return { handle, stop };
 684 }

===== src/pieces.js =====
   1 import { t } from './i18n/index.js';
   2 import { checkMessage, frameLog, MESSAGE_FIELDS } from './framing.js';
   3 
   4 export const PIECE_BYTES = 4_194_304;
   5 export const FILE_LIMITS = { bytes: 1_073_741_824, messages: 500_000 };
   6 export const FILE_COUNT_LIMITS = Object.freeze({ fields: 10_000_000, messageFields: MESSAGE_FIELDS, members: 10_000 });
   7 
   8 const LINE_LIMIT = 268_435_456;
   9 const LF = 0x0a;
  10 const CR = 0x0d;
  11 const CONVERSION_BYTES = 8192;
  12 
  13 // A push can be larger than PIECE_BYTES. Frame complete lines in separate
  14 // strings rather than joining the entire push (or splitting a CR LF).
  15 function* framingTexts(parts) {
  16   let chunks = [];
  17   let length = 0;
  18   for (const part of parts) {
  19     for (let i = 0; i < part.length; i += CONVERSION_BYTES) {
  20       let text = String.fromCharCode(...part.subarray(i, i + CONVERSION_BYTES));
  21       if (length >= PIECE_BYTES) {
  22         if (chunks.at(-1).endsWith('\r') && !text.startsWith('\n')) {
  23           yield chunks.join('');
  24           chunks = [];
  25           length = 0;
  26         } else {
  27           const lf = text.lastIndexOf('\n');
  28           const cr = text.length > 1 ? text.lastIndexOf('\r', text.length - 2) : -1;
  29           const cut = (lf >= 0 ? lf : cr) + 1;
  30           if (cut) {
  31             chunks.push(text.slice(0, cut));
  32             yield chunks.join('');
  33             chunks = [];
  34             length = 0;
  35             text = text.slice(cut);
  36           }
  37         }
  38       }
  39       if (text.length) {
  40         chunks.push(text);
  41         length += text.length;
  42       }
  43     }
  44   }
  45   if (length) yield chunks.join('');
  46 }
  47 
  48 /** Read line-aligned FIX candidates from consecutive pieces of a byte log. */
  49 export function createPieceReader(limits = FILE_LIMITS) {
  50   const { bytes: maxBytes, messages: maxMessages,
  51     fields: maxFields = FILE_COUNT_LIMITS.fields, messageFields = FILE_COUNT_LIMITS.messageFields } = limits;
  52   let pending = new Uint8Array(0);
  53   let pendingLength = 0;
  54   // The pending window has no LF, but LF precedence can leave a lone CR in it.
  55   let pendingCR = -1;
  56   let offset = 0;
  57   let line = 1;
  58   let bytes = 0;
  59   let messages = 0;
  60   let fieldsRead = 0;
  61   let lineBytes = 0;
  62   let refusal = null;
  63 
  64   function refuse(warning = t('pieces.tooLarge', { bytes, messages })) {
  65     pending = new Uint8Array(0);
  66     pendingLength = 0;
  67     pendingCR = -1;
  68     refusal = { candidates: [], refused: { bytes, messages, warning } };
  69     return refusal;
  70   }
  71 
  72   function retain(suffix) {
  73     const size = pendingLength + suffix.length;
  74     if (size > pending.length) {
  75       const grown = new Uint8Array(Math.max(size, Math.min(maxBytes, Math.max(LINE_LIMIT + 1, pending.length), pending.length * 2)));
  76       grown.set(pending.subarray(0, pendingLength));
  77       pending = grown;
  78     }
  79     pending.set(suffix, pendingLength);
  80     pendingLength = size;
  81   }
  82 
  83   function frame(parts) {
  84     const candidates = [];
  85     for (const text of framingTexts(parts)) {
  86       // Finish counting fields in this push even after the message budget runs
  87       // out. Keep only the candidates needed for the usual message count.
  88       const framed = frameLog(text, { messages: maxMessages - messages + 1,
  89         fields: maxFields - fieldsRead, messageFields, countPastMessages: true });
  90       const firstNumber = messages + 1;
  91       messages += framed.candidates.length;
  92       fieldsRead += framed.fields;
  93       if (framed.over || messages > maxMessages) {
  94         candidates.length = 0;
  95         if (framed.over) break;
  96         continue;
  97       }
  98 
  99       let cursor = 0;
 100       let lineStart = 0;
 101       function advanceLine(to) {
 102         while (cursor < to) {
 103           const code = text.charCodeAt(cursor++);
 104           if (code === CR) {
 105             if (text.charCodeAt(cursor) === LF) cursor++;
 106             line++;
 107             lineStart = cursor;
 108           } else if (code === LF) {
 109             line++;
 110             lineStart = cursor;
 111           }
 112         }
 113       }
 114 
 115       for (const candidate of framed.candidates) {
 116         const { start, end, fields } = candidate;
 117         advanceLine(start);
 118         const number = firstNumber + candidate.number - 1;
 119         const error = checkMessage({ ...candidate, number }, text, { bytes: true, offset });
 120         for (const field of fields) field.position += offset;
 121         const framedCandidate = { number, offset: offset + start, length: end - start, line, fields, error };
 122         // Make the new coordinate readable without changing the existing enumerable shape.
 123         Object.defineProperty(framedCandidate, 'column', { value: start - lineStart + 1 });
 124         candidates.push(framedCandidate);
 125       }
 126       advanceLine(text.length);
 127       offset += text.length;
 128     }
 129     return candidates;
 130   }
 131 
 132   function countRefusal() {
 133     if (fieldsRead > maxFields) {
 134       return refuse(t('pieces.tooManyFields', { limit: maxFields.toLocaleString('en-US') }));
 135     }
 136     return messages > maxMessages ? refuse() : null;
 137   }
 138 
 139   function push(piece) {
 140     if (refusal) return refusal;
 141     bytes += piece.length;
 142     if (bytes > maxBytes) return refuse();
 143 
 144     if (lineBytes + piece.length > LINE_LIMIT) {
 145       // Only a potentially overflowing piece needs a forward scan. A break
 146       // exactly at the limit is allowed, even across piece boundaries.
 147       let run = lineBytes;
 148       for (const byte of piece) {
 149         if (byte === LF || byte === CR) run = 0;
 150         else if (++run > LINE_LIMIT) return refuse(t('pieces.lineTooLong', { limit: '268,435,456' }));
 151       }
 152     }
 153     const lf = piece.lastIndexOf(LF);
 154     const lastBreakCR = piece.lastIndexOf(CR);
 155     const lastBreak = Math.max(lf, lastBreakCR);
 156     lineBytes = lastBreak < 0 ? lineBytes + piece.length : piece.length - lastBreak - 1;
 157     const cr = lastBreakCR < piece.length - 1 ? lastBreakCR
 158       : piece.length > 1 ? piece.lastIndexOf(CR, piece.length - 2) : -1;
 159     let lastCR = pendingCR;
 160     if (cr >= 0) lastCR = pendingLength + cr;
 161     else if (piece.length && pending[pendingLength - 1] === CR) lastCR = pendingLength - 1;
 162     const cut = (lf >= 0 ? pendingLength + lf : lastCR) + 1;
 163     pendingCR = lastCR >= cut ? lastCR - cut : -1;
 164 
 165     let candidates = [];
 166     if (cut) {
 167       const used = Math.min(cut, pendingLength);
 168       const fromPiece = cut - used;
 169       candidates = frame([pending.subarray(0, used), piece.subarray(0, fromPiece)]);
 170       const exceeded = countRefusal();
 171       if (exceeded) return exceeded;
 172       pending = pending.slice(used, pendingLength);
 173       pendingLength -= used;
 174       piece = piece.subarray(fromPiece);
 175     }
 176     retain(piece);
 177     return { candidates, refused: null };
 178   }
 179 
 180   function end() {
 181     if (refusal) return refusal;
 182     const part = pending.subarray(0, pendingLength);
 183     pending = new Uint8Array(0);
 184     pendingLength = 0;
 185     pendingCR = -1;
 186     const candidates = frame([part]);
 187     return countRefusal() ?? { candidates, refused: null };
 188   }
 189 
 190   return { push, end };
 191 }

===== src/framing.js =====
   1 import { NUMBER_CHARS } from './decimal.js';
   2 import { t } from './i18n/index.js';
   3 export const MESSAGE_FIELDS = 100_000;
   4 
   5 // Scan the pasted string without rewriting it: offsets are UTF-16 code units.
   6 const SOH = "\x01";
   7 const encoder = new TextEncoder();
   8 const isLineEnd = ch => ch === "\n" || ch === "\r";
   9 const isDigitAt = (text, i) => {
  10   const code = text.charCodeAt(i);
  11   return code >= 48 && code <= 57;
  12 };
  13 const isTag = tag => /^[1-9][0-9]{0,8}$/.test(tag);
  14 const isChecksum = field => /^10=[0-9]{3}$/.test(field);
  15 
  16 function detectDelimiter(text, start, limit) {
  17   for (let i = start; i < limit && !isLineEnd(text[i]); i++) {
  18     if (text[i] === SOH || text[i] === "|") return text[i];
  19     if (text[i] === "^" && i + 2 <= limit && text.startsWith("^A", i)) return "^A";
  20     if (text[i] === "<" && i + 5 <= limit && text.startsWith("<SOH>", i)) return "<SOH>";
  21   }
  22   return "";
  23 }
  24 
  25 function startsTag(text, start, limit) {
  26   let i = start;
  27   while (i < limit && isDigitAt(text, i)) i++;
  28   return i > start && i < limit && text[i] === "=";
  29 }
  30 
  31 function checksumAt(text, start, end) {
  32   return end - start === 6 && text.startsWith("10=", start) &&
  33     isDigitAt(text, start + 3) && isDigitAt(text, start + 4) && isDigitAt(text, start + 5);
  34 }
  35 
  36 function findFieldBoundary(text, position, delim, limit) {
  37   let end = position;
  38   for (; end < limit && !isLineEnd(text[end]); end++) {
  39     if (!delim || text[end] !== delim[0] || !text.startsWith(delim, end)) continue;
  40     const next = end + delim.length;
  41     if (next > limit) continue;
  42     if (delim === SOH || next === limit || isLineEnd(text[next]) ||
  43         checksumAt(text, position, end) ||
  44         startsTag(text, next, limit)) {
  45       return end;
  46     }
  47     // A literal spelling cannot overlap another occurrence of itself.
  48     end = next - 1;
  49   }
  50   // No separator: keep the final piece, but do not consume the line break.
  51   return end;
  52 }
  53 
  54 // The same scan supplies both public field offsets and validation's wire spans.
  55 function scanCandidate(text, start, limit, fieldBudget = Infinity, messageFields = Infinity) {
  56   const delim = detectDelimiter(text, start, limit);
  57   const pieces = [];
  58   let count = 0;
  59   let position = start;
  60   while (position < limit && !isLineEnd(text[position])) {
  61     // Once inside a candidate, only a real separator can introduce a new one.
  62     if (position !== start && text.startsWith("8=FIX", position)) break;
  63     if (++count > fieldBudget) break;
  64     const end = findFieldBoundary(text, position, delim, limit);
  65     const separated = end < limit && !isLineEnd(text[end]);
  66     const next = separated ? end + delim.length : end;
  67     if (count <= messageFields) {
  68       const field = text.slice(position, end);
  69       pieces.push({ field, equals: field.indexOf("="), position, separated });
  70     } else if (count === messageFields + 1) {
  71       pieces.length = 0;
  72     }
  73     const checksum = checksumAt(text, position, end);
  74     position = next;
  75     if (checksum) {
  76       // Keep the prior end convention for a checksum with no explicit delimiter.
  77       if (next === end && position < limit && isLineEnd(text[position])) {
  78         position += text[position] === "\r" && text[position + 1] === "\n" && position + 1 < limit ? 2 : 1;
  79       }
  80       break;
  81     }
  82   }
  83   return { delim, pieces, count, end: position };
  84 }
  85 
  86 // Return the length of a delimiter ending at offset, without crossing the line start.
  87 function delimiterLengthBefore(text, start, offset) {
  88   if (offset <= start) return 0;
  89   switch (text[offset - 1]) {
  90     case SOH:
  91     case "|": return 1;
  92     case "A": return offset - 2 >= start && text.startsWith("^A", offset - 2) ? 2 : 0;
  93     case ">": return offset - 5 >= start && text.startsWith("<SOH>", offset - 5) ? 5 : 0;
  94     default: return 0;
  95   }
  96 }
  97 
  98 function isHeadlessLine(text, start, end) {
  99   let trimmedEnd = end;
 100   while (trimmedEnd > start && (text[trimmedEnd - 1] === " " || text[trimmedEnd - 1] === "\t")) trimmedEnd--;
 101   trimmedEnd -= delimiterLengthBefore(text, start, trimmedEnd);
 102   const checksumStart = trimmedEnd - 6;
 103   if (!delimiterLengthBefore(text, start, checksumStart) ||
 104       !isChecksum(text.slice(checksumStart, trimmedEnd))) return false;
 105 
 106   for (let i = start; i + 3 <= checksumStart; i++) {
 107     if (text.startsWith("35=", i) && (i === start || delimiterLengthBefore(text, start, i))) return true;
 108   }
 109   return false;
 110 }
 111 
 112 /** Return candidates in discovery order, with exclusive ends and original offsets. */
 113 export function splitMessages(text, most = Infinity) {
 114   return frameLog(text, { messages: most }).candidates;
 115 }
 116 
 117 export function frameLog(text, {
 118   messages = Infinity, fields = Infinity, messageFields = MESSAGE_FIELDS, countPastMessages = false,
 119 } = {}) {
 120   const candidates = [];
 121   const result = { candidates, fields: 0, over: false };
 122   if (typeof text !== "string" || text.length === 0 || (messages <= 0 && !countPastMessages)) return result;
 123   // For large stretches of ordinary log text neither kind of candidate is
 124   // possible without one of these markers. Native searches skip those runs.
 125   if (text.length > 65_536 && !text.includes("8=FIX") && !text.includes("10=")) return result;
 126   const addCandidate = (start, end, fields, count = 0) => {
 127     if (candidates.length >= messages) return;
 128     const candidate = { number: candidates.length + 1, start, end, fields };
 129     if (count > messageFields) candidate.tooManyFields = messageFields;
 130     candidates.push(candidate);
 131   };
 132 
 133   // Scan starts and line ends together so reaching the cap does not require
 134   // first finding the end of a long line or the start of another message.
 135   const markers = /8=FIX|\r\n?|\n/g;
 136   let lineStart = 0;
 137   let framedLine = false;
 138   for (let match; (match = markers.exec(text));) {
 139     const start = match.index;
 140     if (match[0] === "8=FIX") {
 141       if (isDigitAt(text, start - 1)) continue;
 142       const collect = candidates.length < messages;
 143       const { pieces, count, end } = scanCandidate(text, start, text.length, fields - result.fields,
 144         collect ? messageFields : 0);
 145       result.fields += count;
 146       if (result.fields > fields) {
 147         result.over = true;
 148         return result;
 149       }
 150       if (collect) {
 151         const decoded = [];
 152         for (const { field, equals, position } of pieces) {
 153           const tag = field.slice(0, equals);
 154           if (equals !== -1 && isTag(tag)) {
 155             decoded.push({ tag: Number(tag), value: field.slice(equals + 1), position });
 156           }
 157         }
 158         addCandidate(start, end, decoded, count);
 159         if (candidates.length >= messages && !countPastMessages) return result;
 160       }
 161       markers.lastIndex = end;
 162       // A bare checksum can consume the line break itself.
 163       framedLine = !isLineEnd(text[end - 1]);
 164       if (!framedLine) lineStart = end;
 165     } else {
 166       if (!framedLine && isHeadlessLine(text, lineStart, start)) {
 167         addCandidate(lineStart, start, []);
 168         if (candidates.length >= messages && !countPastMessages) return result;
 169       }
 170       lineStart = markers.lastIndex;
 171       framedLine = false;
 172     }
 173   }
 174   if (!framedLine && lineStart < text.length && isHeadlessLine(text, lineStart, text.length)) {
 175     addCandidate(lineStart, text.length, []);
 176   }
 177   return result;
 178 }
 179 
 180 // Retry with ISO-8859-1 only if the candidate is representable and non-ASCII.
 181 function matchesSingleByteCounts(pieces, expectedLength, expectedChecksum) {
 182   let hasNonAscii = false;
 183   let length = 0;
 184   let sum = 0;
 185   // The final piece is the already-validated ASCII checksum field.
 186   for (let i = 0; i < pieces.length - 1; i++) {
 187     const { field, separated } = pieces[i];
 188     if (i >= 2) length += field.length + Number(separated);
 189     if (separated) sum++;
 190     for (let j = 0; j < field.length; j++) {
 191       const code = field.charCodeAt(j);
 192       if (code > 0xff) return false;
 193       if (code >= 0x80) hasNonAscii = true;
 194       sum += code;
 195     }
 196   }
 197   return hasNonAscii && length === expectedLength && sum % 256 === expectedChecksum;
 198 }
 199 
 200 /** Return the first validation error (one-based position), or null. */
 201 export function checkMessage(candidate, text, { bytes = false, offset = 0 } = {}) {
 202   const { number, start, end } = candidate;
 203   function error(rule, localOffset, problem) {
 204     const position = offset + localOffset + 1;
 205     return { number, position, rule, text: t('framing.error', { number, problem, position }) };
 206   }
 207 
 208   if (candidate.tooManyFields !== undefined) {
 209     const limit = candidate.tooManyFields.toLocaleString('en-US');
 210     return error("too_many_fields", start, t('framing.tooManyFields', { limit }));
 211   }
 212   if (candidate.fields.length === 0) return error("no_begin_string", start, t('framing.noBeginString'));
 213   const { delim, pieces } = scanCandidate(text, start, end);
 214 
 215   // The ordering is deliberate: a later missing '=' wins over an earlier bad tag.
 216   for (const { equals, position } of pieces) {
 217     if (equals === -1) return error("field_without_equals", position, t('framing.fieldWithoutEquals'));
 218   }
 219   for (const { field, equals, position } of pieces) {
 220     const tag = field.slice(0, equals);
 221     if (!isTag(tag)) return error("bad_tag", position, t('framing.badTag', { tag }));
 222   }
 223 
 224   const headerError = offset => error("header_order", offset, t('framing.headerOrder'));
 225   if (!delim || pieces.length < 3) return headerError(start);
 226   for (const [i, tag] of ["8=", "9=", "35="].entries()) {
 227     if (!pieces[i].field.startsWith(tag)) return headerError(pieces[i].position);
 228   }
 229 
 230   const checksum = pieces.at(-1);
 231   if (!checksum.field.startsWith("10=")) return error("missing_checksum", end, t('framing.missingChecksum'));
 232   if (!isChecksum(checksum.field)) return error("checksum_format", checksum.position, t('framing.checksumFormat'));
 233 
 234   const bodyLength = pieces[1];
 235   const lengthValue = bodyLength.field.slice(2);
 236   if (lengthValue.length > NUMBER_CHARS || !/^[0-9]+$/.test(lengthValue)) return error("body_length", bodyLength.position, t('framing.bodyLengthNotNumber'));
 237 
 238   // Only actual separators contribute a wire SOH. Literal spellings stay in
 239   // the field text. In byte mode each code unit is already a wire byte.
 240   let actualLength = 0;
 241   let sum = 0;
 242   for (let i = 0; i < pieces.length - 1; i++) {
 243     const { field, separated } = pieces[i];
 244     if (bytes) {
 245       if (i >= 2) actualLength += field.length;
 246       for (let j = 0; j < field.length; j++) sum += field.charCodeAt(j);
 247     } else {
 248       const encoded = encoder.encode(field);
 249       if (i >= 2) actualLength += encoded.length;
 250       for (const byte of encoded) sum += byte;
 251     }
 252     if (separated) {
 253       if (i >= 2) actualLength++;
 254       sum++;
 255     }
 256   }
 257   const expectedLength = Number(lengthValue);
 258   const expectedChecksum = Number(checksum.field.slice(3));
 259   if (actualLength === expectedLength && sum % 256 === expectedChecksum) return null;
 260   if (!bytes && matchesSingleByteCounts(pieces, expectedLength, expectedChecksum)) return null;
 261 
 262   // In paste mode, report the original UTF-8 error if the retry failed.
 263   if (actualLength !== expectedLength) {
 264     return error("body_length", bodyLength.position, t('framing.bodyLengthMismatch', { expected: expectedLength, actual: actualLength }));
 265   }
 266   return error("checksum", checksum.position, t('framing.checksumMismatch'));
 267 }

===== src/limits.js =====
   1 import { t } from './i18n/index.js';
   2 import { frameLog } from "./framing.js";
   3 
   4 const BYTE_LIMIT = 10_485_760;
   5 
   6 function utf8Length(text) {
   7   // Like TextEncoder, use three bytes for an unpaired surrogate (U+FFFD).
   8   let bytes = text.length;
   9   for (let i = 0; i < text.length; i++) {
  10     const code = text.charCodeAt(i);
  11     if (code < 0x80) continue;
  12     if (code < 0x800) bytes++;
  13     else {
  14       bytes += 2;
  15       if (code >= 0xd800 && code <= 0xdbff) {
  16         const next = text.charCodeAt(i + 1);
  17         if (next >= 0xdc00 && next <= 0xdfff) i++;
  18       }
  19     }
  20   }
  21   return bytes;
  22 }
  23 
  24 /** Frame a pasted log once for both the limit and the reader. */
  25 export function framePaste(text) {
  26   const bytes = utf8Length(text === undefined ? '' : String(text));
  27   if (bytes > BYTE_LIMIT) {
  28     const warning = t('limits.tooManyBytes', { bytes, limit: BYTE_LIMIT });
  29     return { limit: { ok: false, bytes, messages: null, warning }, candidates: [] };
  30   }
  31   const { candidates, over } = frameLog(text, { messages: 10_001, fields: 500_000 });
  32   if (over) {
  33     const warning = t('limits.tooManyFields', { limit: '500,000' });
  34     return { limit: { ok: false, bytes, messages: null, warning }, candidates: [] };
  35   }
  36   const messages = candidates.length;
  37   const ok = messages <= 10_000;
  38   const warning = ok
  39     ? null
  40     : t('limits.tooLarge', { bytes, messages });
  41   return { limit: { ok, bytes, messages, warning }, candidates: ok ? candidates : [] };
  42 }
  43 
  44 export function checkLimits(text) {
  45   return framePaste(text).limit;
  46 }

===== src/readers/index.js =====
   1 import { fixReader } from './fix.js';
   2 import { delimitedReader } from './delimited.js';
   3 
   4 const PASTE_BYTE_LIMIT = 10_485_760;
   5 
   6 export const READERS = [fixReader, delimitedReader];
   7 
   8 export function readerFor(text, id) {
   9   if (id !== undefined) {
  10     const named = READERS.find(reader => reader.id === id);
  11     if (named) return named;
  12   }
  13   // Every UTF-16 code unit accounts for at least one UTF-8 byte.
  14   if (text.length > PASTE_BYTE_LIMIT) return fixReader;
  15   let best = fixReader;
  16   let highest = 0;
  17   for (const reader of READERS) {
  18     const score = reader.detect(text);
  19     if (score > highest) {
  20       highest = score;
  21       best = reader;
  22     }
  23   }
  24   return best;
  25 }

===== src/readers/fix.js =====
   1 import { t, tn } from '../i18n/index.js';
   2 import { framePaste } from '../limits.js';
   3 import { splitMessages, checkMessage } from '../framing.js';
   4 import { decode } from '../decode.js';
   5 import { readGroups } from '../groups.js';
   6 import { validate } from '../validate.js';
   7 import { buildTimeline } from '../timeline.js';
   8 import { applySessionSummaries, composeSessions } from '../sessions.js';
   9 import { facts } from '../facts.js';
  10 import { linkedFields, textOf } from '../core.js';
  11 
  12 function readerMetadata() {
  13   return {
  14     reader: { id: fixReader.id, name: fixReader.name, noun: fixReader.noun, empty: fixReader.empty },
  15     has: { sequence: true, sessions: true, findings: true, groups: true },
  16     filters: [
  17       { key: 'account', label: t('fix.account') },
  18       { key: 'senderCompId', label: 'SenderCompID' },
  19       { key: 'senderSubId', label: 'SenderSubID' },
  20       { key: 'targetCompId', label: 'TargetCompID' },
  21       { key: 'targetSubId', label: 'TargetSubID' },
  22     ],
  23   };
  24 }
  25 
  26 function read(text, chosen) {
  27   const { limit, candidates } = framePaste(text);
  28   const metadata = readerMetadata();
  29   if (!limit.ok) {
  30     return { ok: false, limit, messages: [], errors: [], decoded: [], timeline: [], pairs: [], sessions: [], ...metadata };
  31   }
  32   const messages = [];
  33   const errors = [];
  34   for (const candidate of candidates) {
  35     const error = checkMessage(candidate, text);
  36     if (error) errors.push(error);
  37     else messages.push(candidate);
  38   }
  39   const decoded = messages.map(message => ({
  40     ...decode(message, text), findings: validate(message), groups: readGroups(message).rows,
  41   }));
  42   return reread({ ok: true, limit, messages, errors, decoded, ...metadata }, chosen);
  43 }
  44 
  45 function readRecords(records, errors, chosen, onPhase) {
  46   return reread({ ok: true, messages: records, errors, decoded: records, ...readerMetadata() }, chosen, onPhase);
  47 }
  48 
  49 function readCard(bytes) {
  50   const chunks = [];
  51   for (let i = 0; i < bytes.length; i += 8192) chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
  52   const text = chunks.join('');
  53   const candidates = splitMessages(text);
  54   const candidate = candidates[0];
  55   if (candidates.length !== 1 || candidate.start !== 0 || candidate.end !== text.length) {
  56     throw new Error(t('fix.reread'));
  57   }
  58   const error = checkMessage(candidate, text, { bytes: true });
  59   if (error) throw new Error(error.text);
  60   const message = { ...candidate, fields: candidate.fields.map(field => ({ ...field, value: textOf(field.value) })) };
  61   const decoded = decode(message);
  62   return { ...linkedFields(decoded), groups: readGroups(message).rows };
  63 }
  64 
  65 const sessionCounts = {
  66   SequenceGap: 'gaps', SequenceTooLow: 'tooLow', ResendRequest: 'resends',
  67   SessionReject: 'rejects', BusinessReject: 'rejects',
  68 };
  69 
  70 function reread(result, chosen, onPhase) {
  71   if (!result.ok) return result;
  72   onPhase?.('Sessions');
  73   const composition = composeSessions(result.messages, chosen);
  74   const timeline = buildTimeline(result.messages, composition);
  75   const { events, repeatsByNumber } = timeline;
  76   applySessionSummaries(composition.sessions, timeline);
  77   const decoded = result.decoded.map(message => {
  78     const record = {
  79       ...message, ...composition.of.get(message.number), repeats: repeatsByNumber.get(message.number) ?? null,
  80     };
  81     return { ...record, ...facts(record) };
  82   });
  83   const byId = new Map(composition.sessions.map(session => [session.id, session]));
  84   for (const event of events) {
  85     if (event.repeats === null && Object.hasOwn(sessionCounts, event.name)) {
  86       byId.get(event.session)[sessionCounts[event.name]] += 1;
  87     }
  88   }
  89   return { ...result, decoded, timeline: events, pairs: composition.pairs, sessions: composition.sessions };
  90 }
  91 
  92 function detect(text) {
  93   const marker = '8=FIX';
  94   const startLimit = 4096;
  95   // Include enough lookahead to recognise a marker starting at the last eligible offset.
  96   const prefix = text.slice(0, startLimit + marker.length - 1);
  97   const headerEnd = /(?:\x01|\||\^A|<SOH>)9=|[\r\n]/g;
  98   let from = 0;
  99   while (from < startLimit) {
 100     const start = prefix.indexOf(marker, from);
 101     if (start === -1) return 0;
 102     headerEnd.lastIndex = start + marker.length;
 103     const match = headerEnd.exec(text);
 104     if (!match) return 0;
 105     if (match[0] !== '\r' && match[0] !== '\n') return 1;
 106     // No matching delimiter on this line; resume the search on the next one.
 107     from = headerEnd.lastIndex;
 108   }
 109   return 0;
 110 }
 111 
 112 export const fixReader = {
 113   id: 'fix',
 114   get name() { return t('fix.name'); },
 115   get noun() { return [tn('fix.noun', 1), tn('fix.noun', 2)]; },
 116   get empty() { return t('fix.empty'); },
 117   detect, read, readRecords, reread, readCard,
 118 };

===== src/readers/delimited.js =====
   1 import { t, tn } from '../i18n/index.js';
   2 export const MAX_CELLS = 1_000_000;
   3 
   4 const aliases = {
   5   time: ['time', 'timestamp', 'datetime', 'transacttime'],
   6   kind: ['event', 'type', 'exectype', 'status'],
   7   clOrdId: ['clordid', 'clientorderid'],
   8   origClOrdId: ['origclordid', 'originalclientorderid'],
   9   orderId: ['orderid'],
  10   execId: ['execid', 'executionid'],
  11   execRefId: ['execrefid'],
  12   symbol: ['symbol', 'instrument'],
  13   side: ['side'],
  14   orderQty: ['orderqty', 'quantity', 'qty'],
  15   price: ['price', 'limitprice'],
  16   lastQty: ['lastqty', 'fillqty', 'filledqty'],
  17   lastPx: ['lastpx', 'fillprice'],
  18   cumQty: ['cumqty'],
  19   leavesQty: ['leavesqty'],
  20   avgPx: ['avgpx', 'averageprice'],
  21   account: ['account'],
  22   client: ['client', 'sender'],
  23   executor: ['broker', 'venue', 'executor', 'target'],
  24 };
  25 const factByName = new Map(Object.entries(aliases).flatMap(([fact, names]) => names.map(name => [name, fact])));
  26 const factOf = name => factByName.get(name.toLowerCase().replace(/[ _-]/g, ''));
  27 const orderIds = ['clOrdId', 'origClOrdId', 'orderId'];
  28 const rawOrderFacts = Object.keys(aliases).filter(key => !['time', 'kind', 'side'].includes(key));
  29 const filterKeys = ['account', 'client', 'executor'];
  30 const kinds = new Map([
  31   ['new', ['new', false]], ['cancel request', ['cancelRequest', false]], ['replace request', ['replaceRequest', false]],
  32   ['fill', ['fill', true]], ['trade', ['fill', true]], ['partial fill', ['fill', true]],
  33   ['cancelled', ['cancelled', true]], ['canceled', ['cancelled', true]], ['replaced', ['replaced', true]],
  34   ['acknowledged', ['acknowledgement', true]], ['ack', ['acknowledgement', true]],
  35   ['trade cancel', ['tradeCancel', true]], ['bust', ['tradeCancel', true]], ['trade correct', ['tradeCorrect', true]],
  36   ['rejected', ['other', true]],
  37 ]);
  38 const sides = new Map([['buy', 'buy'], ['b', 'buy'], ['1', 'buy'], ['sell', 'sell'], ['s', 'sell'], ['2', 'sell']]);
  39 const word = value => value?.trim().toLowerCase();
  40 
  41 function* lines(text, from = text[0] === '\uFEFF' ? 1 : 0) {
  42   // Do not trim line contents: spaces in cells and tab separators are significant.
  43   const linePattern = /[^\r\n]+/g;
  44   linePattern.lastIndex = from;
  45   for (const match of text.matchAll(linePattern)) {
  46     if (/[^ ]/.test(match[0])) yield match;
  47   }
  48 }
  49 
  50 function closingQuote(line, from) {
  51   let quote = line.indexOf('"', from);
  52   while (quote !== -1 && line[quote + 1] === '"') quote = line.indexOf('"', quote + 2);
  53   return quote;
  54 }
  55 
  56 // Only a quote at the start of a cell opens it. After its closing quote,
  57 // any suffix is literal until the next delimiter, just as in split().
  58 function continuesRow(line, delimiter, quoted) {
  59   let start = 0;
  60   let suffix = 0;
  61   if (quoted) {
  62     const quote = closingQuote(line, 0);
  63     if (quote === -1) return true;
  64     suffix = quote + 1;
  65   }
  66   while (true) {
  67     if (suffix === start && line[start] === '"') {
  68       const quote = closingQuote(line, start + 1);
  69       if (quote === -1) return true;
  70       suffix = quote + 1;
  71     }
  72     const end = line.indexOf(delimiter, suffix);
  73     if (end === -1) return false;
  74     start = suffix = end + 1;
  75   }
  76 }
  77 
  78 function* logicalRows(text, source, delimiter) {
  79   let pending = null;
  80   for (const match of source) {
  81     const [line] = match;
  82     if (continuesRow(line, delimiter, pending !== null)) {
  83       pending ??= match.index;
  84     } else {
  85       yield [pending ?? match.index, match.index + line.length];
  86       pending = null;
  87     }
  88   }
  89   // No join is committed for an unfinished row. Scan only its physical suffix
  90   // again rather than buffering lines while searching for the closing quote.
  91   if (pending !== null) {
  92     for (const match of lines(text, pending)) yield [match.index, match.index + match[0].length];
  93   }
  94 }
  95 
  96 // Share quote and separator handling between counting, detection and splitting.
  97 // A count-only scan never makes a value, even for an unterminated quoted cell.
  98 function scanCells(line, delimiter, max, visit) {
  99   let count = 0;
 100   let start = 0;
 101   do {
 102     if (++count > max) break;
 103     let suffix = start;
 104     let quote = -1;
 105     if (line[start] === '"') {
 106       const close = closingQuote(line, start + 1);
 107       quote = close === -1 ? line.length : close;
 108       suffix = Math.min(quote + 1, line.length);
 109     }
 110     const end = line.indexOf(delimiter, suffix);
 111     if (visit?.(start, quote, suffix, end === -1 ? line.length : end) === false || end === -1) break;
 112     start = end + 1;
 113   } while (start <= line.length);
 114   return count;
 115 }
 116 
 117 function cellValue(line, start, quote, suffix, end) {
 118   const prefix = quote === -1 ? '' : line.slice(start + 1, quote).replaceAll('""', '"');
 119   return prefix + line.slice(suffix, end);
 120 }
 121 
 122 function split(line, delimiter) {
 123   if (!line.includes('"')) return line.split(delimiter);
 124   const cells = [];
 125   scanCells(line, delimiter, Infinity, (start, quote, suffix, end) => {
 126     cells.push(cellValue(line, start, quote, suffix, end));
 127   });
 128   return cells;
 129 }
 130 
 131 function delimiterFor(line) {
 132   const counts = { ',': 0, ';': 0, '\t': 0 };
 133   let cellStart = true;
 134   for (let index = 0; index < line.length; index++) {
 135     const char = line[index];
 136     if (char === '"' && cellStart) {
 137       // The separator is not known yet. Ignore all candidates inside quoted cells.
 138       const quote = closingQuote(line, index + 1);
 139       index = quote === -1 ? line.length : quote;
 140       cellStart = false;
 141     } else {
 142       cellStart = Object.hasOwn(counts, char);
 143       if (cellStart) counts[char]++;
 144     }
 145   }
 146   let best = ',';
 147   for (const candidate of [';', '\t']) {
 148     if (counts[candidate] > counts[best]) best = candidate;
 149   }
 150   return best;
 151 }
 152 
 153 function header(line, delimiter = delimiterFor(line ?? '')) {
 154   const names = line === undefined ? [] : split(line, delimiter);
 155   const keys = names.map(factOf);
 156   const columns = new Map();
 157   keys.forEach((key, index) => {
 158     if (key !== undefined && !columns.has(key)) columns.set(key, index);
 159   });
 160   return { delimiter, names, keys, columns };
 161 }
 162 
 163 function detect(text) {
 164   // Bound where the header can start, not where it must end.
 165   const lineEnd = /[\r\n]/g;
 166   lineEnd.lastIndex = 4096 - 1;
 167   const end = lineEnd.exec(text)?.index ?? text.length;
 168   const line = lines(text.slice(0, end)).next().value?.[0];
 169   if (line === undefined) return 0;
 170   const columns = new Set();
 171   let detected = false;
 172   scanCells(line, delimiterFor(line), MAX_CELLS, (start, quote, suffix, end) => {
 173     if (start === end) return;
 174     const key = factOf(cellValue(line, start, quote, suffix, end));
 175     if (key === undefined) return;
 176     columns.add(key);
 177     detected = columns.has('symbol') && columns.has('side') && orderIds.some(id => columns.has(id));
 178     if (detected) return false;
 179   });
 180   return detected ? 0.9 : 0;
 181 }
 182 
 183 function record(number, values, { names, keys, columns }, filters) {
 184   const fact = key => values[columns.get(key)] || null;
 185   const label = fact('kind');
 186   const event = kinds.get(word(label));
 187   const [kind, report] = event ?? ['other', false];
 188   const client = fact('client');
 189   const executor = fact('executor');
 190   const rawSide = fact('side');
 191   const order = event || orderIds.some(key => fact(key) !== null) ? {
 192     ...Object.fromEntries(rawOrderFacts.map(key => [key, fact(key)])),
 193     kind, report, counts: true, side: sides.get(word(rawSide)) ?? null,
 194     state: null, tif: null, statusReqId: null, text: null,
 195     shown: { side: rawSide, type: null, status: report ? label : null, rejReason: null },
 196   } : null;
 197   return {
 198     number, label: label ?? t('delimited.label'),
 199     head: { time: fact('time'), from: report ? executor : client, to: report ? client : executor, seq: null },
 200     order,
 201     filterValues: Object.fromEntries(filters.map(({ key }) => [key, fact(key)])),
 202     fields: names.map((name, index) => {
 203       const value = values[index];
 204       const field = { name, value, enumName: null, known: true };
 205       if (value !== '' && orderIds.includes(keys[index])) field.link = true;
 206       return field;
 207     }),
 208   };
 209 }
 210 
 211 // Normalize line ends and skip empty or space-only continuation lines, as lines() does.
 212 const rowText = (text, start, end) => text.slice(start, end).replace(/[\r\n]+(?: +[\r\n]+)*/g, '\n');
 213 
 214 function read(text) {
 215   const bytes = new TextEncoder().encode(text).length;
 216   const maxRows = 10_000;
 217   const fitsBytes = bytes <= 10_485_760;
 218   const source = lines(text);
 219   const headerLine = source.next().value?.[0];
 220   const delimiter = delimiterFor(headerLine ?? '');
 221   const rows = [];
 222   let messages = 0;
 223   for (const range of logicalRows(text, source, delimiter)) {
 224     messages++;
 225     if (fitsBytes && messages <= maxRows) rows.push(range);
 226   }
 227   const ok = fitsBytes && messages <= maxRows;
 228   const warning = ok ? null : t('delimited.tooLarge', { bytes, messages });
 229   const reading = {
 230     ok, limit: { ok, bytes, messages, warning },
 231     reader: {
 232       id: delimitedReader.id, name: delimitedReader.name, noun: delimitedReader.noun, empty: delimitedReader.empty,
 233     },
 234     has: { sequence: false, sessions: false, findings: true, groups: false },
 235     filters: [], messages: [], errors: [], decoded: [], timeline: [], pairs: [], sessions: [],
 236   };
 237   if (!ok) return reading;
 238 
 239   let cells = headerLine === undefined ? 0 : scanCells(headerLine, delimiter, MAX_CELLS);
 240   for (const [start, end] of rows) {
 241     if (cells > MAX_CELLS) break;
 242     cells += scanCells(rowText(text, start, end), delimiter, MAX_CELLS - cells);
 243   }
 244   if (cells > MAX_CELLS) {
 245     reading.ok = false;
 246     reading.limit = { ok: false, bytes, messages: null,
 247       warning: t('delimited.tooManyCells', { limit: '1,000,000' }) };
 248     return reading;
 249   }
 250   const layout = header(headerLine, delimiter);
 251   const expected = layout.names.length;
 252   reading.filters = filterKeys.filter(key => layout.columns.has(key)).map(key => ({ key, label: t(`delimited.${key}`) }));
 253   rows.forEach(([start, end], index) => {
 254     const number = index + 1;
 255     const line = rowText(text, start, end);
 256     const values = split(line, layout.delimiter);
 257     if (values.length === expected) {
 258       reading.decoded.push(record(number, values, layout, reading.filters));
 259     } else {
 260       reading.errors.push({
 261         number, position: null, rule: 'columns', text: t('delimited.rowError', { number, count: values.length, expected }),
 262       });
 263     }
 264   });
 265   return reading;
 266 }
 267 
 268 export const delimitedReader = {
 269   id: 'delimited',
 270   get name() { return t('delimited.name'); },
 271   get noun() { return [tn('delimited.noun', 1), tn('delimited.noun', 2)]; },
 272   get empty() { return t('delimited.empty'); },
 273   detect, read,
 274 };

===== src/core.js =====
   1 import { baseType, enumName as dictionaryMeaning } from './dictionary.js';
   2 import { decode } from './decode.js';
   3 import { validate } from './validate.js';
   4 
   5 export const KEPT_TAGS = Object.freeze([
   6   1, 6, 7, 8, 11, 14, 16, 17, 19, 20, 31, 32, 34, 35, 36, 37, 38, 39, 40, 41, 43, 44, 45, 49, 50, 52, 54,
   7   55, 56, 57, 58, 59, 60, 103, 108, 112, 122, 123, 141, 142, 143, 150, 151, 371, 372, 373, 380, 790,
   8 ]);
   9 
  10 const slots = new Map(KEPT_TAGS.map((tag, index) => [tag, index]));
  11 const emptyFindings = Object.freeze([]);
  12 const nonAscii = /[^\x00-\x7f]/;
  13 const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  14 const encoder = new TextEncoder();
  15 const orderIdTags = new Set([11, 37, 41]);
  16 
  17 /** Interpret the piece reader's one-character-per-byte values, without lossy decoding. */
  18 export function textOf(value) {
  19   if (!nonAscii.test(value)) return value;
  20   const bytes = new Uint8Array(value.length);
  21   for (let i = 0; i < value.length; i++) bytes[i] = value.charCodeAt(i);
  22   try {
  23     return utf8.decode(bytes);
  24   } catch {
  25     return value;
  26   }
  27 }
  28 
  29 const fieldOf = (message, tag) => message.fields.find(field => field.tag === tag);
  30 // Match codes, not translated placeholders. Multiple codes retain their joined display.
  31 function shownMeaning(beginString, field) {
  32   if (!field?.enumName) return null;
  33   const { tag, value } = field;
  34   if (value.includes(' ') && baseType(beginString, tag) === 'MultipleValueString') return field.enumName;
  35   return dictionaryMeaning(beginString, tag, value);
  36 }
  37 
  38 const fieldText = fields => JSON.stringify(fields.map(({ tag, value }) => [tag, value]));
  39 const hex = word => (word >>> 0).toString(16).padStart(8, '0');
  40 
  41 // Two 64-bit FNV-1a passes, in opposite byte orders with distinct starting states.
  42 // Split each state into 32-bit words. The prime is 2^40 + 435; low * 435 fits
  43 // exactly in a JS number, so its upper bits give the carry into the high word.
  44 function digest(text) {
  45   const bytes = nonAscii.test(text) ? encoder.encode(text) : null;
  46   const length = bytes?.length ?? text.length;
  47   let hi = 0xcbf29ce4, lo = 0x84222325;
  48   let reverseHi = 0x6c62272e, reverseLo = 0x07bb0142;
  49   for (let i = 0; i < length; i++) {
  50     const j = length - 1 - i;
  51     lo = (lo ^ (bytes ? bytes[i] : text.charCodeAt(i))) >>> 0;
  52     reverseLo = (reverseLo ^ (bytes ? bytes[j] : text.charCodeAt(j))) >>> 0;
  53     const forwardProduct = lo * 435;
  54     const reverseProduct = reverseLo * 435;
  55     hi = (Math.imul(hi, 435) + (lo << 8) + Math.floor(forwardProduct / 0x100000000)) | 0;
  56     reverseHi = (Math.imul(reverseHi, 435) + (reverseLo << 8) + Math.floor(reverseProduct / 0x100000000)) | 0;
  57     lo = forwardProduct | 0;
  58     reverseLo = reverseProduct | 0;
  59   }
  60   return hex(hi) + hex(lo) + hex(reverseHi) + hex(reverseLo);
  61 }
  62 
  63 /** Keep only the data that later FIX analysis needs. */
  64 export function coreRecord({ number, offset, length, line, fields }) {
  65   const candidate = { number, fields: fields.map(({ tag, value }) => {
  66     const text = textOf(value);
  67     // Kept substrings must not pin the piece reader's entire backing string.
  68     return { tag, value: text === value && text.length > 12 && slots.has(tag) ? text.split('').join('') : text };
  69   }) };
  70   const decoded = decode(candidate);
  71   const findings = validate(candidate);
  72   const values = [];
  73   let meanings;
  74   for (const field of decoded.fields) {
  75     const { tag, value } = field;
  76     const slot = slots.get(tag);
  77     if (slot === undefined || values[slot] !== undefined) continue;
  78     values[slot] = value;
  79     const meaning = shownMeaning(decoded.beginString, field);
  80     if (meaning !== null) (meanings ??= [])[slot] = meaning;
  81   }
  82   const { label, beginString, supported } = decoded;
  83   return {
  84     number, offset, length, line, label, beginString, supported, values, meanings,
  85     findings: findings.length ? findings : emptyFindings,
  86     identity: digest(fieldText(candidate.fields)),
  87   };
  88 }
  89 
  90 export function valueOf(message, tag) {
  91   if (!Object.hasOwn(message, 'identity')) return fieldOf(message, tag)?.value ?? null;
  92   const slot = slots.get(tag);
  93   if (slot === undefined) throw new Error(`Tag ${tag} is not kept in FIX core records`);
  94   return message.values[slot] ?? null;
  95 }
  96 
  97 export function identityOf(message) {
  98   return message.identity ?? fieldText(message.fields);
  99 }
 100 
 101 export function shownValueOf(message, tag) {
 102   if (Object.hasOwn(message, 'identity')) return message.meanings?.[slots.get(tag)] ?? valueOf(message, tag);
 103   const field = fieldOf(message, tag);
 104   return shownMeaning(message.beginString, field) ?? field?.value ?? null;
 105 }
 106 
 107 /** Details for paste display only, not retained in core records. */
 108 export function linkedFields(message) {
 109   if (Object.hasOwn(message, 'identity')) return {};
 110   return { fields: message.fields.map(field => {
 111     const { tag, value } = field;
 112     const identifier = orderIdTags.has(tag) && value !== '' && !(tag === 37 && value === 'NONE');
 113     return identifier && field.link !== true ? { ...field, link: true } : field;
 114   }) };
 115 }

===== src/decode.js =====
   1 import { baseType, lookup, enumName } from './dictionary.js';
   2 import { t } from './i18n/index.js';
   3 
   4 function decodeMeaning(beginString, tag, value) {
   5   const meaning = part => enumName(beginString, tag, part) ?? t('decode.unknownValue');
   6   return baseType(beginString, tag) === 'MultipleValueString'
   7     ? value.split(' ').map(meaning).join(', ')
   8     : meaning(value);
   9 }
  10 
  11 /** Enrich a splitMessages candidate without changing its field order or raw values. */
  12 export function decode(message, text) {
  13   const beginString = message.fields.find(field => field.tag === 8)?.value;
  14   const supported = beginString === 'FIX.4.2' || beginString === 'FIX.4.4';
  15   const fields = message.fields.map(({ tag, value }) => {
  16     const definition = supported ? lookup(beginString, tag) : null;
  17     return {
  18       tag,
  19       name: definition?.name ?? t('decode.unknownTag', { tag }),
  20       value,
  21       enumName: definition?.enumValues ? decodeMeaning(beginString, tag, value) : null,
  22       known: definition !== null,
  23     };
  24   });
  25   const msgType = fields.find(field => field.tag === 35);
  26   const label = supported
  27     ? t('decode.label', {
  28       number: message.number,
  29       title: msgType?.enumName ?? msgType?.value ?? t('decode.unknownValue'),
  30     })
  31     : t('decode.label', {
  32       number: message.number,
  33       title: t('decode.unsupported', { version: beginString }),
  34     });
  35   return { number: message.number, label, beginString, supported, fields };
  36 }

===== src/groups.js =====
   1 import { NUMBER_CHARS } from './decimal.js';
   2 import { groupDef, lookup, messageDef } from './dictionary.js';
   3 import { t, tn } from './i18n/index.js';
   4 
   5 const definitions = new Map();
   6 const ruleOrder = {
   7   not_in_message: 0,
   8   group_outside: 1,
   9   group_first: 2,
  10   group_count: 3,
  11   required_missing: 4,
  12 };
  13 
  14 function definitionFor(beginString, msgType) {
  15   let byType = definitions.get(beginString);
  16   const cached = byType?.get(msgType);
  17   if (cached) return cached;
  18   const def = messageDef(beginString, msgType);
  19   if (!def) return null;
  20 
  21   const owners = new Map();
  22   const compiled = new Map();
  23   function compileChildren(groups) {
  24     const children = new Map();
  25     // Visit in count-tag order, registering each group before its children.
  26     for (const key of Object.keys(groups).sort((a, b) => a - b)) {
  27       const tag = Number(key);
  28       const id = groups[key];
  29       let group = compiled.get(id);
  30       if (!group) {
  31         const shape = groupDef(beginString, id);
  32         const name = lookup(beginString, tag).name;
  33         group = { name, fields: new Set(shape.fields), first: shape.first, required: shape.required };
  34         compiled.set(id, group);
  35         for (const member of shape.fields) {
  36           if (!owners.has(member)) owners.set(member, name);
  37         }
  38         group.children = compileChildren(shape.groups);
  39       }
  40       children.set(tag, group);
  41     }
  42     return children;
  43   }
  44 
  45   const definition = {
  46     name: def.name, fields: new Set(def.fields), children: compileChildren(def.groups), owners,
  47   };
  48   // Do not cache arbitrary versions or message types found in input.
  49   if (!byType) definitions.set(beginString, byType = new Map());
  50   byType.set(msgType, definition);
  51   return definition;
  52 }
  53 
  54 function fieldLabel(beginString, tag) {
  55   const field = lookup(beginString, tag);
  56   return field ? `${field.name} (${tag})` : t('groups.unknownTag', { tag });
  57 }
  58 
  59 function isUserDefined(tag) {
  60   return (tag >= 5000 && tag <= 9999) || tag > 20000;
  61 }
  62 
  63 function groupRow(stack, depth, starts = false) {
  64   return { depth, entry: depth === 0 ? null : stack[depth].entry, starts };
  65 }
  66 
  67 /** Read repeating groups without changing the message or validating its values. */
  68 export function readGroups({ fields }) {
  69   const beginString = fields.find(field => field.tag === 8)?.value;
  70   const msgType = fields.find(field => field.tag === 35)?.value;
  71   const def = definitionFor(beginString, msgType);
  72   const findings = [];
  73   if (!def) return { rows: fields.map(() => groupRow([], 0)), findings };
  74 
  75   const rows = [];
  76   const stack = [{ def }];
  77   const label = tag => fieldLabel(beginString, tag);
  78 
  79   function finishEntry(frame) {
  80     if (!frame.entry) return;
  81     for (const tag of frame.def.required) {
  82       if (!frame.seen.has(tag)) {
  83         findings.push({ rule: 'required_missing', tag, index: frame.start,
  84           text: t('groups.requiredInEntry', {
  85             label: label(tag), group: frame.def.name, entry: frame.entry,
  86           }) });
  87       }
  88     }
  89   }
  90 
  91   function closeGroup() {
  92     const frame = stack.pop();
  93     finishEntry(frame);
  94     const { tag, value } = fields[frame.countIndex];
  95     if (value !== '' && value.length <= NUMBER_CHARS && !/[^0-9]/.test(value) && Number(value) !== frame.entry) {
  96       findings.push({ rule: 'group_count', tag, index: frame.countIndex,
  97         text: tn('groups.count', frame.entry, {
  98           label: label(tag), value,
  99         }) });
 100     }
 101   }
 102 
 103   for (const [index, { tag }] of fields.entries()) {
 104     let depth = stack.length - 1;
 105     while (depth >= 0 && !stack[depth].def.fields.has(tag)) depth--;
 106     if (depth < 0) {
 107       // An unmatched tag neither closes a group nor starts an entry.
 108       depth = stack.length - 1;
 109       while (depth > 0 && !stack[depth].entry) depth--;
 110       rows.push(groupRow(stack, depth));
 111       const owner = def.owners.get(tag);
 112       if (owner !== undefined) {
 113         findings.push({ rule: 'group_outside', tag, index,
 114           text: t('groups.outside', { label: label(tag), group: owner }) });
 115       } else if (!isUserDefined(tag)) {
 116         findings.push({ rule: 'not_in_message', tag, index,
 117           text: t('groups.notInMessage', {
 118             label: label(tag), name: def.name, version: beginString,
 119           }) });
 120       }
 121       continue;
 122     }
 123 
 124     while (stack.length - 1 > depth) closeGroup();
 125     const frame = stack[depth];
 126     let starts = false;
 127     if (depth > 0) {
 128       const { first, name } = frame.def;
 129       starts = tag === first || !frame.entry || frame.seen.has(tag);
 130       if (starts) {
 131         finishEntry(frame);
 132         frame.entry++;
 133         frame.start = index;
 134         frame.seen.clear();
 135         if (tag !== first) {
 136           findings.push({ rule: 'group_first', tag, index,
 137             text: t('groups.first', { group: name, label: label(first) }) });
 138         }
 139       }
 140       frame.seen.add(tag);
 141     }
 142     rows.push(groupRow(stack, depth, starts));
 143     const child = frame.def.children.get(tag);
 144     if (child) stack.push({ def: child, countIndex: index, entry: 0, start: null, seen: new Set() });
 145   }
 146 
 147   while (stack.length > 1) closeGroup();
 148   findings.sort((a, b) => a.index - b.index || ruleOrder[a.rule] - ruleOrder[b.rule]);
 149   return { rows, findings };
 150 }

===== src/decimal.js =====
   1 // A decimal is a signed integer times 10 to the power of minus its scale.
   2 const decimalPattern = /^-?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/;
   3 
   4 export const NUMBER_CHARS = 64;
   5 const decimalForm = value => typeof value === 'string' && decimalPattern.test(value);
   6 
   7 export function isDecimal(value) {
   8   return typeof value === 'string' && value.length <= NUMBER_CHARS && decimalForm(value);
   9 }
  10 
  11 const DISPLAY_SCALE = 8;
  12 const powerOfTen = scale => 10n ** BigInt(scale);
  13 const abs = units => units < 0n ? -units : units;
  14 const unitsAtScale = (decimal, scale) => decimal.units * powerOfTen(scale - decimal.scale);
  15 
  16 export const ZERO = Object.freeze({ units: 0n, scale: 0 });
  17 
  18 export function parse(value) {
  19   return isDecimal(value) ? fromDecimalForm(value) : null;
  20 }
  21 
  22 // Computed totals can be wider than any single input.
  23 export function exact(value) {
  24   return decimalForm(value) ? fromDecimalForm(value) : null;
  25 }
  26 
  27 function fromDecimalForm(value) {
  28   const [whole, fraction = ''] = value.split('.');
  29   return { units: BigInt(whole + fraction), scale: fraction.length };
  30 }
  31 
  32 export function add(a, b) {
  33   const scale = Math.max(a.scale, b.scale);
  34   return { units: unitsAtScale(a, scale) + unitsAtScale(b, scale), scale };
  35 }
  36 
  37 export function subtract(a, b) {
  38   const scale = Math.max(a.scale, b.scale);
  39   return { units: unitsAtScale(a, scale) - unitsAtScale(b, scale), scale };
  40 }
  41 
  42 export function multiply(a, b) {
  43   return { units: a.units * b.units, scale: a.scale + b.scale };
  44 }
  45 
  46 export function compare(a, b) {
  47   const { units } = subtract(a, b);
  48   return units < 0n ? -1 : units > 0n ? 1 : 0;
  49 }
  50 
  51 export function text({ units, scale }) {
  52   if (units === 0n) return '0';
  53   if (scale === 0) return units.toString();
  54   const digits = abs(units).toString().padStart(scale + 1, '0');
  55   const point = digits.length - scale;
  56   let end = digits.length;
  57   while (end > point && digits[end - 1] === '0') end -= 1;
  58   const whole = digits.slice(0, point);
  59   const fraction = digits.slice(point, end);
  60   return (units < 0n ? '-' : '') + whole + (fraction ? `.${fraction}` : '');
  61 }
  62 
  63 // The ratio passed here is already expressed in units of the last display place.
  64 function roundedDisplay(numerator, denominator) {
  65   const magnitude = abs(numerator);
  66   const divisor = abs(denominator);
  67   const remainder = magnitude % divisor;
  68   let units = magnitude / divisor;
  69   if (remainder * 2n >= divisor) units += 1n;
  70   if ((numerator < 0n) !== (denominator < 0n)) units = -units;
  71   return { text: text({ units, scale: DISPLAY_SCALE }), rounded: remainder !== 0n };
  72 }
  73 
  74 export function shown(d) {
  75   if (d.scale <= DISPLAY_SCALE) return { text: text(d), rounded: false };
  76   return roundedDisplay(d.units, powerOfTen(d.scale - DISPLAY_SCALE));
  77 }
  78 
  79 export function quotient(a, b) {
  80   if (b.units === 0n) return null;
  81   const shift = DISPLAY_SCALE + b.scale - a.scale;
  82   return shift >= 0
  83     ? roundedDisplay(a.units * powerOfTen(shift), b.units)
  84     : roundedDisplay(a.units, b.units * powerOfTen(-shift));
  85 }
  86 
  87 export function agrees(reported, numerator, denominator) {
  88   if (denominator.units === 0n) return false;
  89   const product = multiply(reported, denominator);
  90   const difference = subtract(product, numerator);
  91   // Cross multiplication scales the tolerance by |denominator| too.
  92   const tolerance = { units: abs(denominator.units), scale: product.scale };
  93   return abs(difference.units) < unitsAtScale(tolerance, difference.scale);
  94 }

===== src/analyse.js =====
   1 import { READERS, readerFor } from './readers/index.js';
   2 import { orderGroups } from './orders.js';
   3 import { orderBook } from './orderbook.js';
   4 
   5 const ORDER_RULES = new Set(['cum_qty', 'avg_px', 'cum_down', 'leaves_qty', 'status_qty', 'fok_partial']);
   6 
   7 const isOrderFinding = finding => ORDER_RULES.has(finding.rule) && finding.tag === null
   8   && finding.index === null && Array.isArray(finding.from);
   9 
  10 // A reread carries the decoded records forward, so last time's order annotations come off first.
  11 function stripOrderAnnotations(reading) {
  12   const { decoded } = reading;
  13   if (!decoded?.length) return reading;
  14   let changed = false;
  15   const cleaned = decoded.map(record => {
  16     const findings = record.findings ?? [];
  17     const links = ['also', 'answer', 'answers'].some(key => Object.hasOwn(record, key));
  18     if (!Object.hasOwn(record, 'notes') && !links && !findings.some(isOrderFinding)) return record;
  19     changed = true;
  20     const rest = { ...record };
  21     delete rest.notes;
  22     if (links) {
  23       delete rest.also;
  24       delete rest.answer;
  25       delete rest.answers;
  26     }
  27     const kept = findings.filter(finding => !isOrderFinding(finding));
  28     return Object.hasOwn(record, 'findings') ? { ...rest, findings: kept } : rest;
  29   });
  30   return changed ? { ...reading, decoded: cleaned } : reading;
  31 }
  32 
  33 function withOrders(reading) {
  34   const { decoded } = reading;
  35   if (reading.ok === false || !decoded?.length) return { ...reading, orders: [] };
  36   const book = orderBook(decoded, orderGroups(decoded));
  37   const answered = new Map();
  38   for (const [request, answer] of book.answers) if (answer !== null) answered.set(answer, request);
  39   const annotated = decoded.map(record => {
  40     const findings = book.findings.get(record.number);
  41     const notes = book.notes.get(record.number);
  42     const also = book.also.get(record.number);
  43     const answer = book.answers.get(record.number);
  44     const answers = answered.get(record.number);
  45     if (!findings && !notes && !also && answer === undefined && answers === undefined) return record;
  46     return {
  47       ...record,
  48       ...(findings ? { findings: [...(record.findings ?? []), ...findings] } : {}),
  49       ...(notes ? { notes } : {}),
  50       ...(also ? { also } : {}),
  51       ...(answer !== undefined ? { answer } : {}),
  52       ...(answers !== undefined ? { answers } : {}),
  53     };
  54   });
  55   return { ...reading, decoded: annotated, orders: book.orders };
  56 }
  57 
  58 export function analyse(text, options = {}, readerId) {
  59   return withOrders(readerFor(text, readerId).read(text, options));
  60 }
  61 
  62 const fixReader = READERS.find(reader => reader.id === 'fix');
  63 
  64 export function analyseRecords(records, errors, options = {}, onPhase) {
  65   const reading = fixReader.readRecords(records, errors, options, onPhase);
  66   onPhase?.('Orders');
  67   return withOrders(reading);
  68 }
  69 
  70 export function readRecordCard(bytes) {
  71   return fixReader.readCard(bytes);
  72 }
  73 
  74 export function reanalyse(result, options = {}, onPhase) {
  75   const reader = READERS.find(reader => reader.id === result.reader.id);
  76   if (!reader?.reread) return result;
  77   const cleaned = stripOrderAnnotations(result);
  78   const updated = reader.reread(cleaned, options, onPhase);
  79   if (updated === cleaned) return result;
  80   onPhase?.('Orders');
  81   return withOrders(updated);
  82 }
