You are one of several independent security reviewers of FIX Lens. You do not see the others' work.
Review only; change nothing; run nothing. Everything you need is in this message.

WHAT IT IS. A static web page that reads FIX protocol logs (pasted text, or files: plain, gzip, delimited
captures) entirely in the visitor's browser and shows sessions, orders, a timeline and findings, in English
or Spanish (`#lang=es` in the address). No server code, no third-party code at run time, no build step except
`tools/build-release.mjs`, which copies the files into a release folder, adds integrity values to index.html,
and writes `_headers` (response headers for Cloudflare Pages), `404.html` and `SHA256SUMS`. The folder is
uploaded by hand to Cloudflare Pages on a `*.pages.dev` address. The page is public: anyone can open it and
anyone can give a victim a hostile log file or a hostile link.

THREATS IN SCOPE.
1. Hostile log content: script or markup in any field, file name, JSON or capture (XSS); huge or crafted
   input that freezes or crashes the tab (parser denial of service, gzip bombs, regular expression
   backtracking, memory).
2. Supply chain: the build tool; a file changed between review and upload.
3. Hosting and domain: account takeover, subdomain takeover, defacement, what the headers do not cover.
4. Browser hardening: the headers, the content security policy, framing, mixed content, referrer leaks.
5. Privacy: no request after load, no storage, nothing about the log in the address.
6. The Spanish version: the same checks, and no translated text treated as markup; the `#lang` value.
7. Anything else you see that lets an attacker run code, change what the visitor sees, or leak the log.

YOUR ANGLE: the whole scope, part 2 of 3: everything that reads the visitor's input (files, gzip, framing, readers).

ANSWER FORMAT. A numbered list of findings. For each one:
- Title
- File and line (the files below carry line numbers)
- How to reproduce: the exact input or steps. A point with no way to reproduce it goes under "Questions".
- Harm
- Severity: critical, high, medium, low or note, with the reason
- Fix
Then "Questions" (doubts you could not turn into a reproduction), then one line: "Reviewed N files, M findings."
Do not pad: if a part is sound, say so in one line. Do not report style.

THE FILES.

===== src/filework.js =====
   1 import { createPieceReader, PIECE_BYTES } from './pieces.js';
   2 import { coreRecord, valueOf } from './core.js';
   3 import { analyseRecords, readRecordCard, reanalyse } from './analyse.js';
   4 import { fileMatcher, fileSearch, prepareView } from './present.js';
   5 import { setLanguage, t, tn } from './i18n/index.js';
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
  19     return t('filework.capture', { name });
  20   }
  21   return prefix.includes(0) ? t('filework.notText', { name }) : null;
  22 }
  23 
  24 class DamagedGzip extends Error {
  25   constructor(file) {
  26     super(t('filework.damaged', { name: file.name }));
  27     this.file = file;
  28   }
  29 }
  30 
  31 function gzipInput(file, prefix) {
  32   let input = prefix;
  33   let cursor = 0;
  34   let storedRead = prefix.length;
  35   let readFailure;
  36   const stored = new ReadableStream({
  37     async pull(controller) {
  38       if (cursor === input.length) {
  39         if (storedRead === file.size) {
  40           controller.close();
  41           return;
  42         }
  43         const end = Math.min(file.size, (Math.floor(storedRead / PIECE_BYTES) + 1) * PIECE_BYTES);
  44         try {
  45           input = await readBytes(file, storedRead, end);
  46         } catch (error) {
  47           // Keep file I/O failures distinct from native header, data and trailer errors.
  48           readFailure = new Error(String(error?.message ?? error));
  49           controller.error(readFailure);
  50           return;
  51         }
  52         storedRead = end;
  53         cursor = 0;
  54       }
  55       const end = Math.min(input.length, cursor + GZIP_FEED_BYTES);
  56       controller.enqueue(input.subarray(cursor, end));
  57       cursor = end;
  58     },
  59   }, { highWaterMark: 0 });
  60   const output = stored.pipeThrough(new DecompressionStream('gzip')).getReader();
  61   let carry = null;
  62   let finished = false;
  63   return {
  64     get storedRead() { return storedRead; },
  65     async take(max = PIECE_BYTES) {
  66       if (finished) return null;
  67       if (!carry?.length) {
  68         try {
  69           do {
  70             const { done, value } = await output.read();
  71             if (done) {
  72               finished = true;
  73               return null;
  74             }
  75             carry = value;
  76           } while (!carry.length);
  77         } catch (error) {
  78           if (readFailure && error === readFailure) throw error;
  79           throw new DamagedGzip(file);
  80         }
  81       }
  82       const piece = carry.subarray(0, max);
  83       carry = piece.length < carry.length ? carry.subarray(piece.length) : null;
  84       return piece;
  85     },
  86     async close() {
  87       try { await output.cancel(); }
  88       catch { /* An errored stream is already stopped. */ }
  89       finally { output.releaseLock(); }
  90     },
  91   };
  92 }
  93 
  94 // Keep only the bounded logical prefix for sniffing/sorting. Replay its pieces into the shared reader.
  95 async function probeGzip(source, size) {
  96   const { gzip, probe } = source;
  97   const prefix = new Uint8Array(size);
  98   let length = 0;
  99   for (const piece of probe) {
 100     prefix.set(piece, length);
 101     length += piece.length;
 102   }
 103   while (length < size) {
 104     const piece = await gzip.take(size - length);
 105     if (!piece) break;
 106     probe.push(piece);
 107     prefix.set(piece, length);
 108     length += piece.length;
 109   }
 110   return prefix.subarray(0, length);
 111 }
 112 
 113 function uniqueFiles(input) {
 114   const seen = new Set();
 115   const files = [];
 116   const duplicates = new Set();
 117   for (const file of input) {
 118     const key = JSON.stringify([file.name, file.size, file.lastModified]);
 119     if (seen.has(key)) duplicates.add(file.name);
 120     else {
 121       seen.add(key);
 122       files.push(file);
 123     }
 124   }
 125   return { files, duplicates: [...duplicates] };
 126 }
 127 
 128 // Match the timeline's UTC round-trip check: Date.parse alone normalizes some invalid dates.
 129 function utcMilliseconds(value) {
 130   const match = /^(\d{4})(\d{2})(\d{2})-(\d{2}:\d{2}:\d{2})(\.\d{3})?(?![\s\S])/.exec(value);
 131   if (!match) return null;
 132   const [, year, month, day, clock, fraction = '.000'] = match;
 133   const iso = `${year}-${month}-${day}T${clock}${fraction}Z`;
 134   const ms = Date.parse(iso);
 135   return Number.isFinite(ms) && new Date(ms).toISOString() === iso ? ms : null;
 136 }
 137 
 138 function firstInstant(prefix) {
 139   const reader = createPieceReader();
 140   for (const batch of [() => reader.push(prefix), () => reader.end()]) {
 141     for (const candidate of batch().candidates) {
 142       if (candidate.error) continue;
 143       const ms = utcMilliseconds(valueOf(candidate, 52));
 144       if (ms !== null) return ms;
 145     }
 146   }
 147   return Infinity;
 148 }
 149 
 150 function compareSources(a, b) {
 151   const x = a.file;
 152   const y = b.file;
 153   // Resolve collator-equal names and identical names deterministically, too.
 154   return a.instant - b.instant || fileNames.compare(x.name, y.name) ||
 155     (x.name < y.name ? -1 : x.name > y.name ? 1 : 0) || x.size - y.size ||
 156     (x.lastModified ?? -Infinity) - (y.lastModified ?? -Infinity);
 157 }
 158 
 159 // The framing error only exposes the rendered sentence. Recover its problem
 160 // through the catalog framing template so it can be placed in this file's terms.
 161 function problemOf(error) {
 162   const mark = '\u0000';
 163   const frame = t('framing.error', { number: error.number, problem: mark, position: error.position });
 164   const [before, after] = frame.split(mark);
 165   if (!before || !after || !error.text.startsWith(before) || !error.text.endsWith(after)) return error.text;
 166   return error.text.slice(before.length, error.text.length - after.length);
 167 }
 168 
 169 function fileError({ error, offset, line, column }, source) {
 170   const localLine = source ? line - source.lineBase : line;
 171   const localColumn = source ? Math.min(column, offset - source.start + 1) : column;
 172   const errorColumn = localColumn + error.position - (offset + 1);
 173   const problem = problemOf(error);
 174   const text = source
 175     ? t('filework.errorAtFile', { number: error.number, problem, file: source.file.name,
 176       line: localLine, column: errorColumn })
 177     : t('filework.errorAt', { number: error.number, problem, line: localLine, column: errorColumn });
 178   return { ...error, text };
 179 }
 180 
 181 // Reserve literal names too, so no choice can select multiple source files.
 182 function displayNames(sources) {
 183   const reserved = new Set(sources.map(({ file }) => file.name));
 184   const counts = new Map();
 185   return sources.map(({ file: { name } }) => {
 186     let occurrence = (counts.get(name) ?? 0) + 1;
 187     let label = name;
 188     if (occurrence > 1) {
 189       label = `${name} (${occurrence})`;
 190       while (reserved.has(label)) label = `${name} (${++occurrence})`;
 191     }
 192     counts.set(name, occurrence);
 193     return label;
 194   });
 195 }
 196 
 197 function sourceIndex(sources, offset) {
 198   let low = 0;
 199   let high = sources.length;
 200   while (low < high) {
 201     const mid = Math.floor((low + high) / 2);
 202     if (sources[mid].end <= offset) low = mid + 1;
 203     else high = mid;
 204   }
 205   return low;
 206 }
 207 
 208 async function readRecord(sources, offset, length) {
 209   const index = sourceIndex(sources, offset);
 210   const first = sources[index];
 211   const end = offset + length;
 212   if (end <= first.end) return readBytes(first.blob ?? first.file, offset - first.start, end - first.start);
 213 
 214   const bytes = new Uint8Array(length);
 215   for (let i = index; i < sources.length && sources[i].start < end; i++) {
 216     const source = sources[i];
 217     const from = Math.max(offset, source.start);
 218     const to = Math.min(end, source.end);
 219     if (from < to) {
 220       bytes.set(await readBytes(source.blob ?? source.file, from - source.start, to - source.start), from - offset);
 221     }
 222   }
 223   return bytes;
 224 }
 225 
 226 function isPermutation(order, count) {
 227   if (!Array.isArray(order) || order.length !== count) return false;
 228   const seen = new Set();
 229   for (const index of order) {
 230     if (!Number.isInteger(index) || index < 0 || index >= count || seen.has(index)) return false;
 231     seen.add(index);
 232   }
 233   return true;
 234 }
 235 
 236 export function createFileWork(post, { now = () => performance.now() } = {}) {
 237   let current = null;
 238   let queue = Promise.resolve();
 239   let viewBatch;
 240 
 241   function progress(set, step, messages, bytesRead = set.bytes) {
 242     post({ type: 'progress', step, bytesRead, bytesTotal: set.bytes, messages });
 243   }
 244 
 245   function complete(set, result, messages) {
 246     progress(set, 'Preparing the page', messages);
 247     current = { set, result, messages };
 248     post({ type: 'ready', file: set.name, bytes: set.bytes, messages,
 249       files: set.sources.map(source => source.stats), duplicates: set.duplicates });
 250   }
 251 
 252   async function open(input, language) {
 253     // Every open, including a failing one, selects the language before any read.
 254     setLanguage(language);
 255     current = null;
 256     if (!Array.isArray(input) || !input.length) throw new Error(t('filework.openOne'));
 257     const { files, duplicates } = uniqueFiles(input);
 258     const inputs = [];
 259     try {
 260       for (const file of files) {
 261         let prefix = await readBytes(file, 0, Math.min(SNIFF_BYTES, file.size));
 262         const source = { file };
 263         inputs.push(source);
 264         if (prefix[0] === 0x1f && prefix[1] === 0x8b) {
 265           source.probeStarted = now();
 266           source.gzip = gzipInput(file, prefix);
 267           source.probe = [];
 268           prefix = await probeGzip(source, SNIFF_BYTES);
 269         }
 270         const reason = binaryReason(prefix, file.name);
 271         if (reason) {
 272           post({ type: 'refused', reason, file: file.name, bytes: file.size, messages: 0 });
 273           return;
 274         }
 275       }
 276       if (inputs.length > 1) {
 277         for (const source of inputs) {
 278           const { file, gzip } = source;
 279           const prefix = gzip ? await probeGzip(source, PIECE_BYTES)
 280             : await readBytes(file, 0, Math.min(PIECE_BYTES, file.size));
 281           source.instant = firstInstant(prefix);
 282         }
 283         inputs.sort(compareSources);
 284       }
 285       await scan(inputs, duplicates);
 286     } catch (error) {
 287       if (!(error instanceof DamagedGzip)) throw error;
 288       const { file } = error;
 289       post({ type: 'refused', reason: error.message, file: file.name, bytes: file.size,
 290         messages: 0, damaged: true, others: files.length - 1 });
 291     } finally {
 292       await Promise.all(inputs.map(source => source.gzip?.close()));
 293     }
 294   }
 295 
 296   async function scan(inputs, duplicates) {
 297     current = null;
 298     const sources = inputs.map(({ file, blob }) => ({ file, blob, start: 0, end: 0, lineBase: 0,
 299       stats: { name: file.name, bytes: file.size, messages: 0, first: null, last: null } }));
 300     const bytes = sources.reduce((sum, { file }) => sum + file.size, 0);
 301     const multi = sources.length > 1;
 302     const set = { name: multi ? t('filework.files', { count: sources.length }) : sources[0].file.name,
 303       bytes, duplicates, sources };
 304     const reader = createPieceReader();
 305     const records = [];
 306     const errors = [];
 307     const locations = multi ? new Map() : null;
 308     const count = () => records.length + errors.length;
 309     let owner = 0;
 310     function collect({ candidates, refused }) {
 311       if (refused) {
 312         const { warning, bytes, messages } = refused;
 313         post({ type: 'refused', reason: warning, file: set.name, bytes, messages });
 314         return false;
 315       }
 316       for (const candidate of candidates) {
 317         while (candidate.offset >= sources[owner].end) owner++;
 318         const source = sources[owner];
 319         source.stats.messages++;
 320         locations?.set(candidate.number, { owner, line: candidate.line - source.lineBase });
 321         if (candidate.error) errors.push(fileError(candidate, multi ? source : null));
 322         else {
 323           const record = coreRecord(candidate);
 324           records.push(record);
 325           const time = valueOf(record, 52);
 326           if (time !== null) {
 327             source.stats.first ??= time;
 328             source.stats.last = time;
 329           }
 330         }
 331       }
 332       return true;
 333     }
 334 
 335     const reading = file => multi ? `Reading ${file.name}` : 'Reading';
 336     let breaks = 0;
 337     let afterCR = false;
 338     let logicalEnd = 0;
 339     let storedBase = 0;
 340     for (let i = 0; i < sources.length; i++) {
 341       const source = sources[i];
 342       const { file, blob } = source;
 343       const { gzip, probe, probeStarted } = inputs[i];
 344       const parts = [];
 345       let last = probeStarted ?? now();
 346       let lastRead = 0;
 347       progress(set, reading(file), count(), storedBase);
 348       source.start = source.end = logicalEnd;
 349       source.lineBase = breaks;
 350       function accept(piece) {
 351         // A leading LF paired with the previous file's CR is still a local line break.
 352         if (source.end === source.start && afterCR && piece[0] === 10) source.lineBase--;
 353         source.end = logicalEnd += piece.length;
 354         if (!collect(reader.push(piece))) return false;
 355         // Save the global line origin for the next source.
 356         if (i < sources.length - 1) {
 357           for (let j = 0; j < piece.length; j++) {
 358             const byte = piece[j];
 359             if (byte === 13 || (byte === 10 && !afterCR)) breaks++;
 360             afterCR = byte === 13;
 361           }
 362         }
 363         return true;
 364       }
 365       function report(storedRead) {
 366         if (storedRead === lastRead || storedRead === file.size) return;
 367         const time = now();
 368         if (time - last >= 100) {
 369           progress(set, reading(file), count(), storedBase + storedRead);
 370           last = time;
 371           lastRead = storedRead;
 372         }
 373       }
 374       if (gzip) {
 375         // The probe may already have read several stored slices before sorting.
 376         for (const piece of probe) {
 377           if (!accept(piece)) return;
 378           parts.push(new Blob([piece]));
 379         }
 380         probe.length = 0;
 381         report(gzip.storedRead);
 382         for (let piece; (piece = await gzip.take());) {
 383           if (!accept(piece)) return;
 384           parts.push(new Blob([piece]));
 385           report(gzip.storedRead);
 386         }
 387         source.blob = new Blob(parts);
 388       } else {
 389         const data = blob ?? file;
 390         for (let start = 0; start < data.size; start += PIECE_BYTES) {
 391           const end = Math.min(data.size, start + PIECE_BYTES);
 392           if (!accept(await readBytes(data, start, end))) return;
 393           if (!blob) report(end);
 394         }
 395       }
 396       storedBase += file.size;
 397     }
 398     if (!collect(reader.end())) return;
 399     const messages = count();
 400     progress(set, reading(sources.at(-1).file), messages);
 401     const result = analyseRecords(records, errors, {}, step => progress(set, step, messages));
 402     const metadata = { ...result.reader, empty: t('filework.empty') };
 403     if (locations) set.fileContext = { locations, names: displayNames(sources) };
 404     complete(set, { ...result, reader: metadata }, messages);
 405   }
 406 
 407   async function search(set, records, query, stopped) {
 408     if (query.kind === 'number') {
 409       return new Set(records.some(record => record.number === query.number) ? [query.number] : []);
 410     }
 411     const matcher = fileMatcher(query);
 412     const found = new Set();
 413     const bytesTotal = set.sources.at(-1).end;
 414     let index = 0;
 415     let last = now();
 416     const report = bytesRead => post({ type: 'progress', step: 'Searching', bytesRead, bytesTotal, messages: index });
 417     matcher.start();
 418     report(0);
 419     for (const { file, blob, start, end } of set.sources) {
 420       for (let offset = start; offset < end; offset += PIECE_BYTES) {
 421         if (stopped()) return;
 422         const next = Math.min(end, offset + PIECE_BYTES);
 423         const bytes = await readBytes(blob ?? file, offset - start, next - start);
 424         if (stopped()) return;
 425         while (index < records.length && records[index].offset < next) {
 426           const { number, offset: from, length } = records[index];
 427           const to = from + length;
 428           matcher.push(bytes, Math.max(0, from - offset), Math.min(to, next) - offset);
 429           if (to > next) break;
 430           if (matcher.end()) found.add(number);
 431           matcher.start();
 432           index++;
 433         }
 434         const time = now();
 435         if (time - last >= 100) {
 436           report(next);
 437           last = time;
 438         }
 439       }
 440     }
 441     return found;
 442   }
 443 
 444   function sameQuery(a, b) {
 445     return a === b || (a != null && b != null && a.kind === b.kind &&
 446       (a.kind === 'number' ? a.number === b.number : a.key === b.key));
 447   }
 448 
 449   async function presentFile(request) {
 450     const { message, batch, query } = request;
 451     const { result, set } = current;
 452     const superseded = () => batch.coalescing && batch.latest !== request;
 453     if (superseded()) return;
 454     if (query) batch.coalescing = true;
 455     if (!query) delete set.search;
 456     else if (!sameQuery(query, set.search?.query)) {
 457       delete set.search;
 458       const stopped = () => superseded() && !sameQuery(query, batch.latest.query);
 459       if (stopped()) return;
 460       const numbers = await search(set, result.messages, query, stopped);
 461       if (numbers === undefined || stopped()) return;
 462       set.search = { query, numbers };
 463     }
 464     if (superseded()) return;
 465     const page = prepareView(result, message.view, message.includeFileContext ? set.fileContext : undefined,
 466       undefined, set.search?.numbers);
 467     const details = new Map();
 468     for (const { number, offset, length } of page.records) {
 469       const bytes = await readRecord(set.sources, offset, length);
 470       if (superseded()) return;
 471       details.set(number, readRecordCard(bytes));
 472     }
 473     post({ type: 'presented', id: message.id, presented: page.present(details) });
 474   }
 475 
 476   async function work(message, request) {
 477     const type = message?.type;
 478     if (type === 'open') return open(message.files, message.language);
 479     if (type !== 'view' && type !== 'rules' && type !== 'order') {
 480       throw new Error(t('filework.unknownType', { type: String(type) }));
 481     }
 482     if (!current) throw new Error(t('filework.notReady'));
 483 
 484     const { set, result, messages } = current;
 485     if (type === 'order') {
 486       if (!isPermutation(message.order, set.sources.length)) throw new Error(t('filework.badOrder'));
 487       return scan(message.order.map(index => set.sources[index]), set.duplicates);
 488     }
 489     if (type === 'rules') {
 490       const updated = reanalyse(result, message.sessionRules, step => progress(set, step, messages));
 491       complete(set, updated, messages);
 492     } else {
 493       await presentFile(request);
 494     }
 495   }
 496 
 497   function handle(message) {
 498     // Update the newest view outside the FIFO so a read can see it when it
 499     // yields. Lifecycle work starts a fresh batch and stays in post order.
 500     let request;
 501     if (message?.type === 'view') {
 502       viewBatch ??= { coalescing: false };
 503       request = { message, query: fileSearch(message.view?.search), batch: viewBatch };
 504       viewBatch.latest = request;
 505     } else viewBatch = undefined;
 506     queue = queue.then(async () => {
 507       try {
 508         await work(message, request);
 509       } catch (error) {
 510         if (request?.batch.coalescing && request.batch.latest !== request) return;
 511         const tagged = request?.query || request?.batch.coalescing;
 512         post({ type: 'failed', text: String(error?.message ?? error), ...(tagged ? { id: message.id } : {}) });
 513       } finally {
 514         if (request && request.batch.latest === request) {
 515           request.batch.latest = undefined;
 516           request.batch.coalescing = false;
 517         }
 518       }
 519     });
 520     return queue;
 521   }
 522 
 523   return { handle };
 524 }

===== src/framing.js =====
   1 import { t } from './i18n/index.js';
   2 // Scan the pasted string without rewriting it: offsets are UTF-16 code units.
   3 const SOH = "\x01";
   4 const encoder = new TextEncoder();
   5 const isLineEnd = ch => ch === "\n" || ch === "\r";
   6 const isDigitAt = (text, i) => {
   7   const code = text.charCodeAt(i);
   8   return code >= 48 && code <= 57;
   9 };
  10 const isTag = tag => /^[1-9][0-9]{0,8}$/.test(tag);
  11 const isChecksum = field => /^10=[0-9]{3}$/.test(field);
  12 
  13 function findMessageStart(text, from) {
  14   let start = text.indexOf("8=FIX", from);
  15   while (start !== -1 && isDigitAt(text, start - 1)) {
  16     start = text.indexOf("8=FIX", start + 1);
  17   }
  18   return start;
  19 }
  20 
  21 function detectDelimiter(text, start, limit) {
  22   for (let i = start; i < limit && !isLineEnd(text[i]); i++) {
  23     if (text[i] === SOH || text[i] === "|") return text[i];
  24     if (text[i] === "^" && i + 2 <= limit && text.startsWith("^A", i)) return "^A";
  25     if (text[i] === "<" && i + 5 <= limit && text.startsWith("<SOH>", i)) return "<SOH>";
  26   }
  27   return "";
  28 }
  29 
  30 function startsTag(text, start, limit) {
  31   let i = start;
  32   while (i < limit && isDigitAt(text, i)) i++;
  33   return i > start && i < limit && text[i] === "=";
  34 }
  35 
  36 function findFieldBoundary(text, position, delim, limit) {
  37   let end = position;
  38   for (; end < limit && !isLineEnd(text[end]); end++) {
  39     if (!delim || text[end] !== delim[0] || !text.startsWith(delim, end)) continue;
  40     const next = end + delim.length;
  41     if (next > limit) continue;
  42     if (delim === SOH || next === limit || isLineEnd(text[next]) ||
  43         (end - position === 6 && isChecksum(text.slice(position, end))) ||
  44         startsTag(text, next, limit)) {
  45       return { end, next };
  46     }
  47     // A literal spelling cannot overlap another occurrence of itself.
  48     end = next - 1;
  49   }
  50   // No separator: keep the final piece, but do not consume the line break.
  51   return { end, next: end };
  52 }
  53 
  54 // The same scan supplies both public field offsets and validation's wire spans.
  55 function scanCandidate(text, start, limit) {
  56   const delim = detectDelimiter(text, start, limit);
  57   const pieces = [];
  58   let position = start;
  59   while (position < limit && !isLineEnd(text[position])) {
  60     // Once inside a candidate, only a real separator can introduce a new one.
  61     if (position !== start && text.startsWith("8=FIX", position)) break;
  62     const { end, next } = findFieldBoundary(text, position, delim, limit);
  63     const field = text.slice(position, end);
  64     const equals = field.indexOf("=");
  65     pieces.push({ field, equals, position, separated: next > end });
  66     position = next;
  67     if (isChecksum(field)) {
  68       // Keep the prior end convention for a checksum with no explicit delimiter.
  69       if (next === end && position < limit && isLineEnd(text[position])) {
  70         position += text[position] === "\r" && text[position + 1] === "\n" && position + 1 < limit ? 2 : 1;
  71       }
  72       break;
  73     }
  74   }
  75   return { delim, pieces, end: position };
  76 }
  77 
  78 // Return the length of a delimiter ending at offset, without crossing the line start.
  79 function delimiterLengthBefore(text, start, offset) {
  80   if (offset <= start) return 0;
  81   switch (text[offset - 1]) {
  82     case SOH:
  83     case "|": return 1;
  84     case "A": return offset - 2 >= start && text.startsWith("^A", offset - 2) ? 2 : 0;
  85     case ">": return offset - 5 >= start && text.startsWith("<SOH>", offset - 5) ? 5 : 0;
  86     default: return 0;
  87   }
  88 }
  89 
  90 function isHeadlessLine(text, start, end) {
  91   let trimmedEnd = end;
  92   while (trimmedEnd > start && (text[trimmedEnd - 1] === " " || text[trimmedEnd - 1] === "\t")) trimmedEnd--;
  93   trimmedEnd -= delimiterLengthBefore(text, start, trimmedEnd);
  94   const checksumStart = trimmedEnd - 6;
  95   if (!delimiterLengthBefore(text, start, checksumStart) ||
  96       !isChecksum(text.slice(checksumStart, trimmedEnd))) return false;
  97 
  98   for (let i = start; i + 3 <= checksumStart; i++) {
  99     if (text.startsWith("35=", i) && (i === start || delimiterLengthBefore(text, start, i))) return true;
 100   }
 101   return false;
 102 }
 103 
 104 /** Return candidates in discovery order, with exclusive ends and original offsets. */
 105 export function splitMessages(text) {
 106   if (typeof text !== "string" || text.length === 0) return [];
 107   const candidates = [];
 108   const addCandidate = (start, end, fields) => {
 109     candidates.push({ number: candidates.length + 1, start, end, fields });
 110   };
 111 
 112   // Cache the next normal start across lines without candidates.
 113   let start = findMessageStart(text, 0);
 114   for (let lineStart = 0; lineStart < text.length;) {
 115     let lineEnd = lineStart;
 116     while (lineEnd < text.length && !isLineEnd(text[lineEnd])) lineEnd++;
 117 
 118     if (start !== -1 && start < lineEnd) {
 119       do {
 120         const { pieces, end } = scanCandidate(text, start, text.length);
 121         const fields = [];
 122         for (const { field, equals, position } of pieces) {
 123           const tag = field.slice(0, equals);
 124           if (equals !== -1 && isTag(tag)) {
 125             fields.push({ tag: Number(tag), value: field.slice(equals + 1), position });
 126           }
 127         }
 128         addCandidate(start, end, fields);
 129         start = findMessageStart(text, end);
 130       } while (start !== -1 && start < lineEnd);
 131     } else if (isHeadlessLine(text, lineStart, lineEnd)) {
 132       addCandidate(lineStart, lineEnd, []);
 133     }
 134 
 135     lineStart = lineEnd + (text[lineEnd] === "\r" && text[lineEnd + 1] === "\n" ? 2 : 1);
 136   }
 137   return candidates;
 138 }
 139 
 140 // Retry with ISO-8859-1 only if the candidate is representable and non-ASCII.
 141 function matchesSingleByteCounts(pieces, expectedLength, expectedChecksum) {
 142   let hasNonAscii = false;
 143   let length = 0;
 144   let sum = 0;
 145   // The final piece is the already-validated ASCII checksum field.
 146   for (let i = 0; i < pieces.length - 1; i++) {
 147     const { field, separated } = pieces[i];
 148     if (i >= 2) length += field.length + Number(separated);
 149     if (separated) sum++;
 150     for (let j = 0; j < field.length; j++) {
 151       const code = field.charCodeAt(j);
 152       if (code > 0xff) return false;
 153       if (code >= 0x80) hasNonAscii = true;
 154       sum += code;
 155     }
 156   }
 157   return hasNonAscii && length === expectedLength && sum % 256 === expectedChecksum;
 158 }
 159 
 160 /** Return the first validation error (one-based position), or null. */
 161 export function checkMessage(candidate, text, { bytes = false, offset = 0 } = {}) {
 162   const { number, start, end } = candidate;
 163   function error(rule, localOffset, problem) {
 164     const position = offset + localOffset + 1;
 165     return { number, position, rule, text: t('framing.error', { number, problem, position }) };
 166   }
 167 
 168   if (candidate.fields.length === 0) return error("no_begin_string", start, t('framing.noBeginString'));
 169   const { delim, pieces } = scanCandidate(text, start, end);
 170 
 171   // The ordering is deliberate: a later missing '=' wins over an earlier bad tag.
 172   for (const { equals, position } of pieces) {
 173     if (equals === -1) return error("field_without_equals", position, t('framing.fieldWithoutEquals'));
 174   }
 175   for (const { field, equals, position } of pieces) {
 176     const tag = field.slice(0, equals);
 177     if (!isTag(tag)) return error("bad_tag", position, t('framing.badTag', { tag }));
 178   }
 179 
 180   const headerError = offset => error("header_order", offset, t('framing.headerOrder'));
 181   if (!delim || pieces.length < 3) return headerError(start);
 182   for (const [i, tag] of ["8=", "9=", "35="].entries()) {
 183     if (!pieces[i].field.startsWith(tag)) return headerError(pieces[i].position);
 184   }
 185 
 186   const checksum = pieces.at(-1);
 187   if (!checksum.field.startsWith("10=")) return error("missing_checksum", end, t('framing.missingChecksum'));
 188   if (!isChecksum(checksum.field)) return error("checksum_format", checksum.position, t('framing.checksumFormat'));
 189 
 190   const bodyLength = pieces[1];
 191   const lengthValue = bodyLength.field.slice(2);
 192   if (!/^[0-9]+$/.test(lengthValue)) return error("body_length", bodyLength.position, t('framing.bodyLengthNotNumber'));
 193 
 194   // Only actual separators contribute a wire SOH. Literal spellings stay in
 195   // the field text. In byte mode each code unit is already a wire byte.
 196   let actualLength = 0;
 197   let sum = 0;
 198   for (let i = 0; i < pieces.length - 1; i++) {
 199     const { field, separated } = pieces[i];
 200     if (bytes) {
 201       if (i >= 2) actualLength += field.length;
 202       for (let j = 0; j < field.length; j++) sum += field.charCodeAt(j);
 203     } else {
 204       const encoded = encoder.encode(field);
 205       if (i >= 2) actualLength += encoded.length;
 206       for (const byte of encoded) sum += byte;
 207     }
 208     if (separated) {
 209       if (i >= 2) actualLength++;
 210       sum++;
 211     }
 212   }
 213   const expectedLength = Number(lengthValue);
 214   const expectedChecksum = Number(checksum.field.slice(3));
 215   if (actualLength === expectedLength && sum % 256 === expectedChecksum) return null;
 216   if (!bytes && matchesSingleByteCounts(pieces, expectedLength, expectedChecksum)) return null;
 217 
 218   // In paste mode, report the original UTF-8 error if the retry failed.
 219   if (actualLength !== expectedLength) {
 220     return error("body_length", bodyLength.position, t('framing.bodyLengthMismatch', { expected: expectedLength, actual: actualLength }));
 221   }
 222   return error("checksum", checksum.position, t('framing.checksumMismatch'));
 223 }

===== src/readers/index.js =====
   1 import { fixReader } from './fix.js';
   2 import { delimitedReader } from './delimited.js';
   3 
   4 export const READERS = [fixReader, delimitedReader];
   5 
   6 export function readerFor(text, id) {
   7   if (id !== undefined) {
   8     const named = READERS.find(reader => reader.id === id);
   9     if (named) return named;
  10   }
  11   let best = fixReader;
  12   let highest = 0;
  13   for (const reader of READERS) {
  14     const score = reader.detect(text);
  15     if (score > highest) {
  16       highest = score;
  17       best = reader;
  18     }
  19   }
  20   return best;
  21 }

===== src/readers/fix.js =====
   1 import { t, tn } from '../i18n/index.js';
   2 import { checkLimits } from '../limits.js';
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
  27   const limit = checkLimits(text);
  28   const metadata = readerMetadata();
  29   if (!limit.ok) {
  30     return { ok: false, limit, messages: [], errors: [], decoded: [], timeline: [], pairs: [], sessions: [], ...metadata };
  31   }
  32   const messages = [];
  33   const errors = [];
  34   for (const candidate of splitMessages(text)) {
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
   2 const aliases = {
   3   time: ['time', 'timestamp', 'datetime', 'transacttime'],
   4   kind: ['event', 'type', 'exectype', 'status'],
   5   clOrdId: ['clordid', 'clientorderid'],
   6   origClOrdId: ['origclordid', 'originalclientorderid'],
   7   orderId: ['orderid'],
   8   execId: ['execid', 'executionid'],
   9   execRefId: ['execrefid'],
  10   symbol: ['symbol', 'instrument'],
  11   side: ['side'],
  12   orderQty: ['orderqty', 'quantity', 'qty'],
  13   price: ['price', 'limitprice'],
  14   lastQty: ['lastqty', 'fillqty', 'filledqty'],
  15   lastPx: ['lastpx', 'fillprice'],
  16   cumQty: ['cumqty'],
  17   leavesQty: ['leavesqty'],
  18   avgPx: ['avgpx', 'averageprice'],
  19   account: ['account'],
  20   client: ['client', 'sender'],
  21   executor: ['broker', 'venue', 'executor', 'target'],
  22 };
  23 const factByName = new Map(Object.entries(aliases).flatMap(([fact, names]) => names.map(name => [name, fact])));
  24 const factOf = name => factByName.get(name.toLowerCase().replace(/[ _-]/g, ''));
  25 const orderIds = ['clOrdId', 'origClOrdId', 'orderId'];
  26 const rawOrderFacts = Object.keys(aliases).filter(key => !['time', 'kind', 'side'].includes(key));
  27 const filterKeys = ['account', 'client', 'executor'];
  28 const kinds = new Map([
  29   ['new', ['new', false]], ['cancel request', ['cancelRequest', false]], ['replace request', ['replaceRequest', false]],
  30   ['fill', ['fill', true]], ['trade', ['fill', true]], ['partial fill', ['fill', true]],
  31   ['cancelled', ['cancelled', true]], ['canceled', ['cancelled', true]], ['replaced', ['replaced', true]],
  32   ['acknowledged', ['acknowledgement', true]], ['ack', ['acknowledgement', true]],
  33   ['trade cancel', ['tradeCancel', true]], ['bust', ['tradeCancel', true]], ['trade correct', ['tradeCorrect', true]],
  34   ['rejected', ['other', true]],
  35 ]);
  36 const sides = new Map([['buy', 'buy'], ['b', 'buy'], ['1', 'buy'], ['sell', 'sell'], ['s', 'sell'], ['2', 'sell']]);
  37 const word = value => value?.trim().toLowerCase();
  38 
  39 function* lines(text) {
  40   // Do not trim line contents: spaces in cells and tab separators are significant.
  41   for (const [line] of text.replace(/^\uFEFF/, '').matchAll(/[^\r\n]+/g)) {
  42     if (/[^ ]/.test(line)) yield line;
  43   }
  44 }
  45 
  46 function quotedEnd(line, start) {
  47   let quote = line.indexOf('"', start + 1);
  48   while (quote !== -1 && line[quote + 1] === '"') quote = line.indexOf('"', quote + 2);
  49   return quote === -1 ? line.length : quote;
  50 }
  51 
  52 function split(line, delimiter) {
  53   if (!line.includes('"')) return line.split(delimiter);
  54   const cells = [];
  55   let start = 0;
  56   do {
  57     let value = '';
  58     let suffix = start;
  59     if (line[start] === '"') {
  60       const quote = quotedEnd(line, start);
  61       value = line.slice(start + 1, quote).replaceAll('""', '"');
  62       suffix = Math.min(quote + 1, line.length);
  63     }
  64     const end = line.indexOf(delimiter, suffix);
  65     cells.push(value + line.slice(suffix, end === -1 ? line.length : end));
  66     if (end === -1) break;
  67     start = end + 1;
  68   } while (start <= line.length);
  69   return cells;
  70 }
  71 
  72 function delimiterFor(line) {
  73   const counts = { ',': 0, ';': 0, '\t': 0 };
  74   let cellStart = true;
  75   for (let index = 0; index < line.length; index++) {
  76     const char = line[index];
  77     if (char === '"' && cellStart) {
  78       // The separator is not known yet. Ignore all candidates inside quoted cells.
  79       index = quotedEnd(line, index);
  80       cellStart = false;
  81     } else {
  82       cellStart = Object.hasOwn(counts, char);
  83       if (cellStart) counts[char]++;
  84     }
  85   }
  86   let best = ',';
  87   for (const candidate of [';', '\t']) {
  88     if (counts[candidate] > counts[best]) best = candidate;
  89   }
  90   return best;
  91 }
  92 
  93 function header(line) {
  94   const delimiter = delimiterFor(line ?? '');
  95   const names = line === undefined ? [] : split(line, delimiter);
  96   const keys = names.map(factOf);
  97   const columns = new Map();
  98   keys.forEach((key, index) => {
  99     if (key !== undefined && !columns.has(key)) columns.set(key, index);
 100   });
 101   return { delimiter, names, keys, columns };
 102 }
 103 
 104 function detect(text) {
 105   // Bound where the header can start, not where it must end.
 106   const lineEnd = /[\r\n]/g;
 107   lineEnd.lastIndex = 4096 - 1;
 108   const end = lineEnd.exec(text)?.index ?? text.length;
 109   const { columns } = header(lines(text.slice(0, end)).next().value);
 110   return columns.has('symbol') && columns.has('side') && orderIds.some(key => columns.has(key)) ? 0.9 : 0;
 111 }
 112 
 113 function record(number, values, { names, keys, columns }, filters) {
 114   const fact = key => values[columns.get(key)] || null;
 115   const label = fact('kind');
 116   const event = kinds.get(word(label));
 117   const [kind, report] = event ?? ['other', false];
 118   const client = fact('client');
 119   const executor = fact('executor');
 120   const rawSide = fact('side');
 121   const order = event || orderIds.some(key => fact(key) !== null) ? {
 122     ...Object.fromEntries(rawOrderFacts.map(key => [key, fact(key)])),
 123     kind, report, counts: true, side: sides.get(word(rawSide)) ?? null,
 124     state: null, tif: null, statusReqId: null, text: null,
 125     shown: { side: rawSide, type: null, status: report ? label : null, rejReason: null },
 126   } : null;
 127   return {
 128     number, label: label ?? t('delimited.label'),
 129     head: { time: fact('time'), from: report ? executor : client, to: report ? client : executor, seq: null },
 130     order,
 131     filterValues: Object.fromEntries(filters.map(({ key }) => [key, fact(key)])),
 132     fields: names.map((name, index) => {
 133       const value = values[index];
 134       const field = { name, value, enumName: null, known: true };
 135       if (value !== '' && orderIds.includes(keys[index])) field.link = true;
 136       return field;
 137     }),
 138   };
 139 }
 140 
 141 function read(text) {
 142   const bytes = new TextEncoder().encode(text).length;
 143   const maxRows = 10_000;
 144   const fitsBytes = bytes <= 10_485_760;
 145   const source = lines(text);
 146   const headerLine = source.next().value;
 147   const rows = [];
 148   let messages = 0;
 149   for (const line of source) {
 150     messages++;
 151     if (fitsBytes && messages <= maxRows) rows.push(line);
 152   }
 153   const ok = fitsBytes && messages <= maxRows;
 154   const warning = ok ? null : t('delimited.tooLarge', { bytes, messages });
 155   const reading = {
 156     ok, limit: { ok, bytes, messages, warning },
 157     reader: {
 158       id: delimitedReader.id, name: delimitedReader.name, noun: delimitedReader.noun, empty: delimitedReader.empty,
 159     },
 160     has: { sequence: false, sessions: false, findings: true, groups: false },
 161     filters: [], messages: [], errors: [], decoded: [], timeline: [], pairs: [], sessions: [],
 162   };
 163   if (!ok) return reading;
 164 
 165   const layout = header(headerLine);
 166   const expected = layout.names.length;
 167   reading.filters = filterKeys.filter(key => layout.columns.has(key)).map(key => ({ key, label: t(`delimited.${key}`) }));
 168   rows.forEach((line, index) => {
 169     const number = index + 1;
 170     const values = split(line, layout.delimiter);
 171     if (values.length === expected) {
 172       reading.decoded.push(record(number, values, layout, reading.filters));
 173     } else {
 174       reading.errors.push({
 175         number, position: null, rule: 'columns', text: t('delimited.rowError', { number, count: values.length, expected }),
 176       });
 177     }
 178   });
 179   return reading;
 180 }
 181 
 182 export const delimitedReader = {
 183   id: 'delimited',
 184   get name() { return t('delimited.name'); },
 185   get noun() { return [tn('delimited.noun', 1), tn('delimited.noun', 2)]; },
 186   get empty() { return t('delimited.empty'); },
 187   detect, read,
 188 };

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
   1 import { groupDef, lookup, messageDef } from './dictionary.js';
   2 import { t, tn } from './i18n/index.js';
   3 
   4 const definitions = new Map();
   5 const ruleOrder = {
   6   not_in_message: 0,
   7   group_outside: 1,
   8   group_first: 2,
   9   group_count: 3,
  10   required_missing: 4,
  11 };
  12 
  13 function definitionFor(beginString, msgType) {
  14   let byType = definitions.get(beginString);
  15   const cached = byType?.get(msgType);
  16   if (cached) return cached;
  17   const def = messageDef(beginString, msgType);
  18   if (!def) return null;
  19 
  20   const owners = new Map();
  21   const compiled = new Map();
  22   function compileChildren(groups) {
  23     const children = new Map();
  24     // Visit in count-tag order, registering each group before its children.
  25     for (const key of Object.keys(groups).sort((a, b) => a - b)) {
  26       const tag = Number(key);
  27       const id = groups[key];
  28       let group = compiled.get(id);
  29       if (!group) {
  30         const shape = groupDef(beginString, id);
  31         const name = lookup(beginString, tag).name;
  32         group = { name, fields: new Set(shape.fields), first: shape.first, required: shape.required };
  33         compiled.set(id, group);
  34         for (const member of shape.fields) {
  35           if (!owners.has(member)) owners.set(member, name);
  36         }
  37         group.children = compileChildren(shape.groups);
  38       }
  39       children.set(tag, group);
  40     }
  41     return children;
  42   }
  43 
  44   const definition = {
  45     name: def.name, fields: new Set(def.fields), children: compileChildren(def.groups), owners,
  46   };
  47   // Do not cache arbitrary versions or message types found in input.
  48   if (!byType) definitions.set(beginString, byType = new Map());
  49   byType.set(msgType, definition);
  50   return definition;
  51 }
  52 
  53 function fieldLabel(beginString, tag) {
  54   const field = lookup(beginString, tag);
  55   return field ? `${field.name} (${tag})` : t('groups.unknownTag', { tag });
  56 }
  57 
  58 function isUserDefined(tag) {
  59   return (tag >= 5000 && tag <= 9999) || tag > 20000;
  60 }
  61 
  62 function groupRow(stack, depth, starts = false) {
  63   return { depth, entry: depth === 0 ? null : stack[depth].entry, starts };
  64 }
  65 
  66 /** Read repeating groups without changing the message or validating its values. */
  67 export function readGroups({ fields }) {
  68   const beginString = fields.find(field => field.tag === 8)?.value;
  69   const msgType = fields.find(field => field.tag === 35)?.value;
  70   const def = definitionFor(beginString, msgType);
  71   const findings = [];
  72   if (!def) return { rows: fields.map(() => groupRow([], 0)), findings };
  73 
  74   const rows = [];
  75   const stack = [{ def }];
  76   const label = tag => fieldLabel(beginString, tag);
  77 
  78   function finishEntry(frame) {
  79     if (!frame.entry) return;
  80     for (const tag of frame.def.required) {
  81       if (!frame.seen.has(tag)) {
  82         findings.push({ rule: 'required_missing', tag, index: frame.start,
  83           text: t('groups.requiredInEntry', {
  84             label: label(tag), group: frame.def.name, entry: frame.entry,
  85           }) });
  86       }
  87     }
  88   }
  89 
  90   function closeGroup() {
  91     const frame = stack.pop();
  92     finishEntry(frame);
  93     const { tag, value } = fields[frame.countIndex];
  94     if (value !== '' && !/[^0-9]/.test(value) && Number(value) !== frame.entry) {
  95       findings.push({ rule: 'group_count', tag, index: frame.countIndex,
  96         text: tn('groups.count', frame.entry, {
  97           label: label(tag), value,
  98         }) });
  99     }
 100   }
 101 
 102   for (const [index, { tag }] of fields.entries()) {
 103     let depth = stack.length - 1;
 104     while (depth >= 0 && !stack[depth].def.fields.has(tag)) depth--;
 105     if (depth < 0) {
 106       // An unmatched tag neither closes a group nor starts an entry.
 107       depth = stack.length - 1;
 108       while (depth > 0 && !stack[depth].entry) depth--;
 109       rows.push(groupRow(stack, depth));
 110       const owner = def.owners.get(tag);
 111       if (owner !== undefined) {
 112         findings.push({ rule: 'group_outside', tag, index,
 113           text: t('groups.outside', { label: label(tag), group: owner }) });
 114       } else if (!isUserDefined(tag)) {
 115         findings.push({ rule: 'not_in_message', tag, index,
 116           text: t('groups.notInMessage', {
 117             label: label(tag), name: def.name, version: beginString,
 118           }) });
 119       }
 120       continue;
 121     }
 122 
 123     while (stack.length - 1 > depth) closeGroup();
 124     const frame = stack[depth];
 125     let starts = false;
 126     if (depth > 0) {
 127       const { first, name } = frame.def;
 128       starts = tag === first || !frame.entry || frame.seen.has(tag);
 129       if (starts) {
 130         finishEntry(frame);
 131         frame.entry++;
 132         frame.start = index;
 133         frame.seen.clear();
 134         if (tag !== first) {
 135           findings.push({ rule: 'group_first', tag, index,
 136             text: t('groups.first', { group: name, label: label(first) }) });
 137         }
 138       }
 139       frame.seen.add(tag);
 140     }
 141     rows.push(groupRow(stack, depth, starts));
 142     const child = frame.def.children.get(tag);
 143     if (child) stack.push({ def: child, countIndex: index, entry: 0, start: null, seen: new Set() });
 144   }
 145 
 146   while (stack.length > 1) closeGroup();
 147   findings.sort((a, b) => a.index - b.index || ruleOrder[a.rule] - ruleOrder[b.rule]);
 148   return { rows, findings };
 149 }

===== src/limits.js =====
   1 import { t } from './i18n/index.js';
   2 import { splitMessages } from "./framing.js";
   3 
   4 /** Measure a pasted log before processing it further. */
   5 export function checkLimits(text) {
   6   const bytes = new TextEncoder().encode(text).length;
   7   const messages = splitMessages(text).length;
   8   const ok = bytes <= 10_485_760 && messages <= 10_000;
   9   const warning = ok
  10     ? null
  11     : t('limits.tooLarge', { bytes, messages });
  12   return { ok, bytes, messages, warning };
  13 }

===== src/decimal.js =====
   1 // A decimal is a signed integer times 10 to the power of minus its scale.
   2 const decimalPattern = /^-?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/;
   3 
   4 export function isDecimal(value) {
   5   return typeof value === 'string' && decimalPattern.test(value);
   6 }
   7 
   8 const DISPLAY_SCALE = 8;
   9 const powerOfTen = scale => 10n ** BigInt(scale);
  10 const abs = units => units < 0n ? -units : units;
  11 const unitsAtScale = (decimal, scale) => decimal.units * powerOfTen(scale - decimal.scale);
  12 
  13 export const ZERO = Object.freeze({ units: 0n, scale: 0 });
  14 
  15 export function parse(value) {
  16   if (!isDecimal(value)) return null;
  17   const [whole, fraction = ''] = value.split('.');
  18   return { units: BigInt(whole + fraction), scale: fraction.length };
  19 }
  20 
  21 export function add(a, b) {
  22   const scale = Math.max(a.scale, b.scale);
  23   return { units: unitsAtScale(a, scale) + unitsAtScale(b, scale), scale };
  24 }
  25 
  26 export function subtract(a, b) {
  27   const scale = Math.max(a.scale, b.scale);
  28   return { units: unitsAtScale(a, scale) - unitsAtScale(b, scale), scale };
  29 }
  30 
  31 export function multiply(a, b) {
  32   return { units: a.units * b.units, scale: a.scale + b.scale };
  33 }
  34 
  35 export function compare(a, b) {
  36   const { units } = subtract(a, b);
  37   return units < 0n ? -1 : units > 0n ? 1 : 0;
  38 }
  39 
  40 export function text({ units, scale }) {
  41   if (units === 0n) return '0';
  42   if (scale === 0) return units.toString();
  43   const digits = abs(units).toString().padStart(scale + 1, '0');
  44   const point = digits.length - scale;
  45   let end = digits.length;
  46   while (end > point && digits[end - 1] === '0') end -= 1;
  47   const whole = digits.slice(0, point);
  48   const fraction = digits.slice(point, end);
  49   return (units < 0n ? '-' : '') + whole + (fraction ? `.${fraction}` : '');
  50 }
  51 
  52 // The ratio passed here is already expressed in units of the last display place.
  53 function roundedDisplay(numerator, denominator) {
  54   const magnitude = abs(numerator);
  55   const divisor = abs(denominator);
  56   const remainder = magnitude % divisor;
  57   let units = magnitude / divisor;
  58   if (remainder * 2n >= divisor) units += 1n;
  59   if ((numerator < 0n) !== (denominator < 0n)) units = -units;
  60   return { text: text({ units, scale: DISPLAY_SCALE }), rounded: remainder !== 0n };
  61 }
  62 
  63 export function shown(d) {
  64   if (d.scale <= DISPLAY_SCALE) return { text: text(d), rounded: false };
  65   return roundedDisplay(d.units, powerOfTen(d.scale - DISPLAY_SCALE));
  66 }
  67 
  68 export function quotient(a, b) {
  69   if (b.units === 0n) return null;
  70   const shift = DISPLAY_SCALE + b.scale - a.scale;
  71   return shift >= 0
  72     ? roundedDisplay(a.units * powerOfTen(shift), b.units)
  73     : roundedDisplay(a.units, b.units * powerOfTen(-shift));
  74 }
  75 
  76 export function agrees(reported, numerator, denominator) {
  77   if (denominator.units === 0n) return false;
  78   const product = multiply(reported, denominator);
  79   const difference = subtract(product, numerator);
  80   // Cross multiplication scales the tolerance by |denominator| too.
  81   const tolerance = { units: abs(denominator.units), scale: product.scale };
  82   return abs(difference.units) < unitsAtScale(tolerance, difference.scale);
  83 }

===== src/dictionary.js =====
   1 import fix42Data from './dictionary/fix42.js';
   2 import fix44Data from './dictionary/fix44.js';
   3 
   4 const dictionaries = {
   5   'FIX.4.2': fix42Data,
   6   'FIX.4.4': fix44Data
   7 };
   8 
   9 export function lookup(beginString, tag) {
  10   if (!Object.hasOwn(dictionaries, beginString)) {
  11     return null;
  12   }
  13   const dict = dictionaries[beginString];
  14   if (!Object.hasOwn(dict.fields, String(tag))) {
  15     return null;
  16   }
  17   
  18   const field = dict.fields[String(tag)];
  19   
  20   return {
  21     name: field.name,
  22     type: field.type,
  23     ...(field.enumValues && { enumValues: field.enumValues })
  24   };
  25 }
  26 
  27 export function enumName(beginString, tag, value) {
  28   const field = lookup(beginString, tag);
  29   if (!field || !field.enumValues) {
  30     return null;
  31   }
  32   
  33   return Object.hasOwn(field.enumValues, String(value))
  34     ? field.enumValues[String(value)]
  35     : null;
  36 }
  37 
  38 function dictionaryFor(beginString) {
  39   return Object.hasOwn(dictionaries, beginString) ? dictionaries[beginString] : null;
  40 }
  41 
  42 function ownEntry(entries, key) {
  43   return Object.hasOwn(entries, key) ? entries[key] : null;
  44 }
  45 
  46 export function baseType(beginString, tag) {
  47   const dict = dictionaryFor(beginString);
  48   const field = dict && ownEntry(dict.fields, String(tag));
  49   return field?.base ?? field?.type ?? null;
  50 }
  51 
  52 export function messageDef(beginString, msgType) {
  53   const dict = dictionaryFor(beginString);
  54   const message = dict && ownEntry(dict.messages, String(msgType));
  55   if (!message) return null;
  56   const { header, trailer } = dict;
  57   return {
  58     name: message.name,
  59     fields: [...header.fields, ...message.fields, ...trailer.fields],
  60     required: [...header.required, ...message.required, ...trailer.required],
  61     groups: { ...header.groups, ...message.groups, ...trailer.groups }
  62   };
  63 }
  64 
  65 export function groupDef(beginString, id) {
  66   const dict = dictionaryFor(beginString);
  67   return dict && ownEntry(dict.groups, String(id));
  68 }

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

===== src/worker.js =====
   1 import { createFileWork } from './filework.js';
   2 
   3 const work = createFileWork(message => self.postMessage(message));
   4 self.onmessage = event => work.handle(event.data);
