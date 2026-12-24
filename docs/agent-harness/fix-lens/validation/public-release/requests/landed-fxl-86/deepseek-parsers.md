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

YOUR ANGLE: the parsers: denial of service, gzip, regular expressions, memory. For each loop and each regular expression that runs on the visitor's input say what bounds it; find the input that makes the tab slow or makes it run out of memory, and check the limits are applied before the work, not after.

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
   1 import { createPieceReader, FILE_LIMITS, PIECE_BYTES } from './pieces.js';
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
  33 function gzipInput(file, prefix) {
  34   let storedRead = prefix.length;
  35   let carry;
  36   let finished = false;
  37 
  38   async function* storedPieces() {
  39     let input = prefix;
  40     for (;;) {
  41       // Hold a possible split magic byte until we can feed it with its lookahead.
  42       let limit = input.length;
  43       const hold = storedRead < file.size && input[limit - 1] === 0x1f;
  44       if (hold) limit--;
  45       for (let start = 0; start < limit;) {
  46         let end = Math.min(limit, start + GZIP_FEED_BYTES);
  47         const segment = input.subarray(start, end);
  48         for (let next = segment.indexOf(0x1f, 1); next >= 0; next = segment.indexOf(0x1f, next + 1)) {
  49           if (input[start + next + 1] === 0x8b) {
  50             end = start + next;
  51             break;
  52           }
  53         }
  54         yield input.subarray(start, end);
  55         start = end;
  56       }
  57       if (storedRead === file.size) return;
  58       const end = Math.min(file.size, (Math.floor(storedRead / PIECE_BYTES) + 1) * PIECE_BYTES);
  59       input = await readBytes(file, storedRead, end);
  60       storedRead = end;
  61       if (hold) {
  62         const joined = new Uint8Array(input.length + 1);
  63         joined[0] = 0x1f;
  64         joined.set(input, 1);
  65         input = joined;
  66       }
  67     }
  68   }
  69 
  70   async function* inflate() {
  71     let reader;
  72     let writer;
  73     let pending;
  74     let produced;
  75     let fed;
  76     let trailer;
  77     function startMember() {
  78       const stream = new DecompressionStream('gzip');
  79       reader = stream.readable.getReader();
  80       writer = stream.writable.getWriter();
  81       pending = null;
  82       produced = fed = trailer = 0;
  83     }
  84     async function stopMember() {
  85       try { await reader.cancel(); }
  86       catch { /* An errored stream is already stopped. */ }
  87       finally {
  88         reader.releaseLock();
  89         writer.releaseLock();
  90         reader = null;
  91       }
  92     }
  93     // Read while a write is in flight, including when its output backpressures
  94     // the writer. Keep a single outstanding read when a write has no output.
  95     async function* drain(write, closing = false) {
  96       const written = write.then(() => null, error => ({ error }));
  97       for (;;) {
  98         pending ??= reader.read().then(result => ({ result }), error => ({ error }));
  99         const next = closing ? await pending : await Promise.race([pending, written]);
 100         if (next === null) return;
 101         if ('error' in next) throw next.error;
 102         pending = null;
 103         if (next.result.done) break;
 104         produced = (produced + next.result.value.length) >>> 0;
 105         if (next.result.value.length) yield next.result.value;
 106       }
 107       const failure = await written;
 108       if (failure) throw failure.error;
 109     }
 110     function invalidGzip(error) {
 111       return error instanceof TypeError || error?.code === 'Z_DATA_ERROR' || error?.code === 'Z_BUF_ERROR';
 112     }
 113     function checkDamage(error) {
 114       if (!invalidGzip(error)) throw error;
 115       throw new DamagedGzip(file);
 116     }
 117     try {
 118       startMember();
 119       for await (const piece of storedPieces()) {
 120         const before = produced;
 121         try {
 122           yield* drain(writer.write(piece));
 123         } catch (error) {
 124           // Single-member engines reject the first write of the next member.
 125           // Accept that boundary only with a complete preceding ISIZE and no
 126           // output from the rejected write. False magic within data just passes.
 127           if (!invalidGzip(error) || fed < 8 || piece[0] !== 0x1f || piece[1] !== 0x8b ||
 128               trailer !== produced || before !== produced) checkDamage(error);
 129           await stopMember();
 130           startMember();
 131           try { yield* drain(writer.write(piece)); }
 132           catch (retryError) { checkDamage(retryError); }
 133         }
 134         fed += piece.length;
 135         for (const byte of piece.subarray(-4)) trailer = ((trailer >>> 8) | (byte << 24)) >>> 0;
 136       }
 137       try { yield* drain(writer.close(), true); }
 138       catch (error) { checkDamage(error); }
 139     } finally {
 140       if (reader) await stopMember();
 141     }
 142   }
 143 
 144   const expanded = inflate();
 145   return {
 146     get storedRead() { return storedRead; },
 147     async take(max = PIECE_BYTES) {
 148       if (finished) return null;
 149       if (!carry?.length) {
 150         const { done, value } = await expanded.next();
 151         if (done) {
 152           finished = true;
 153           return null;
 154         }
 155         carry = value;
 156       }
 157       const piece = carry.subarray(0, max);
 158       carry = piece.length < carry.length ? carry.subarray(piece.length) : null;
 159       return piece;
 160     },
 161     async close() {
 162       carry = null;
 163       await expanded.return();
 164     },
 165   };
 166 }
 167 
 168 // Keep only the bounded logical prefix for sniffing/sorting. Replay its pieces into the shared reader.
 169 async function probeGzip(source, size) {
 170   const { gzip, probe } = source;
 171   const prefix = new Uint8Array(size);
 172   let length = 0;
 173   for (const piece of probe) {
 174     prefix.set(piece, length);
 175     length += piece.length;
 176   }
 177   while (length < size) {
 178     const piece = await gzip.take(size - length);
 179     if (!piece) break;
 180     probe.push(piece);
 181     prefix.set(piece, length);
 182     length += piece.length;
 183   }
 184   return prefix.subarray(0, length);
 185 }
 186 
 187 function uniqueFiles(input) {
 188   const seen = new Set();
 189   const files = [];
 190   const duplicates = new Set();
 191   for (const file of input) {
 192     const key = JSON.stringify([file.name, file.size, file.lastModified]);
 193     if (seen.has(key)) duplicates.add(file.name);
 194     else {
 195       seen.add(key);
 196       files.push(file);
 197     }
 198   }
 199   return { files, duplicates: [...duplicates] };
 200 }
 201 
 202 // Match the timeline's UTC round-trip check: Date.parse alone normalizes some invalid dates.
 203 function utcMilliseconds(value) {
 204   const match = /^(\d{4})(\d{2})(\d{2})-(\d{2}:\d{2}:\d{2})(\.\d{3})?(?![\s\S])/.exec(value);
 205   if (!match) return null;
 206   const [, year, month, day, clock, fraction = '.000'] = match;
 207   const iso = `${year}-${month}-${day}T${clock}${fraction}Z`;
 208   const ms = Date.parse(iso);
 209   return Number.isFinite(ms) && new Date(ms).toISOString() === iso ? ms : null;
 210 }
 211 
 212 function firstInstant(prefix) {
 213   const reader = createPieceReader();
 214   for (const batch of [() => reader.push(prefix), () => reader.end()]) {
 215     for (const candidate of batch().candidates) {
 216       if (candidate.error) continue;
 217       const ms = utcMilliseconds(valueOf(candidate, 52));
 218       if (ms !== null) return ms;
 219     }
 220   }
 221   return Infinity;
 222 }
 223 
 224 function compareSources(a, b) {
 225   const x = a.file;
 226   const y = b.file;
 227   // Resolve collator-equal names and identical names deterministically, too.
 228   return a.instant - b.instant || fileNames.compare(x.name, y.name) ||
 229     (x.name < y.name ? -1 : x.name > y.name ? 1 : 0) || x.size - y.size ||
 230     (x.lastModified ?? -Infinity) - (y.lastModified ?? -Infinity);
 231 }
 232 
 233 // The framing error only exposes the rendered sentence. Recover its problem
 234 // through the catalog framing template so it can be placed in this file's terms.
 235 function problemOf(error) {
 236   const mark = '\u0000';
 237   const frame = t('framing.error', { number: error.number, problem: mark, position: error.position });
 238   const [before, after] = frame.split(mark);
 239   if (!before || !after || !error.text.startsWith(before) || !error.text.endsWith(after)) return error.text;
 240   return error.text.slice(before.length, error.text.length - after.length);
 241 }
 242 
 243 function fileError({ error, offset, line, column }, source) {
 244   const localLine = source ? line - source.lineBase : line;
 245   const localColumn = source ? Math.min(column, offset - source.start + 1) : column;
 246   const errorColumn = localColumn + error.position - (offset + 1);
 247   const problem = problemOf(error);
 248   const text = source
 249     ? t('filework.errorAtFile', { number: error.number, problem, file: source.file.name,
 250       line: localLine, column: errorColumn })
 251     : t('filework.errorAt', { number: error.number, problem, line: localLine, column: errorColumn });
 252   return { ...error, text };
 253 }
 254 
 255 // Reserve literal names too, so no choice can select multiple source files.
 256 function displayNames(sources) {
 257   const reserved = new Set(sources.map(({ file }) => file.name));
 258   const counts = new Map();
 259   return sources.map(({ file: { name } }) => {
 260     let occurrence = (counts.get(name) ?? 0) + 1;
 261     let label = name;
 262     if (occurrence > 1) {
 263       label = `${name} (${occurrence})`;
 264       while (reserved.has(label)) label = `${name} (${++occurrence})`;
 265     }
 266     counts.set(name, occurrence);
 267     return label;
 268   });
 269 }
 270 
 271 function sourceIndex(sources, offset) {
 272   let low = 0;
 273   let high = sources.length;
 274   while (low < high) {
 275     const mid = Math.floor((low + high) / 2);
 276     if (sources[mid].end <= offset) low = mid + 1;
 277     else high = mid;
 278   }
 279   return low;
 280 }
 281 
 282 async function readRecord(sources, offset, length) {
 283   const index = sourceIndex(sources, offset);
 284   const first = sources[index];
 285   const end = offset + length;
 286   if (end <= first.end) return readBytes(first.blob ?? first.file, offset - first.start, end - first.start);
 287 
 288   const bytes = new Uint8Array(length);
 289   for (let i = index; i < sources.length && sources[i].start < end; i++) {
 290     const source = sources[i];
 291     const from = Math.max(offset, source.start);
 292     const to = Math.min(end, source.end);
 293     if (from < to) {
 294       bytes.set(await readBytes(source.blob ?? source.file, from - source.start, to - source.start), from - offset);
 295     }
 296   }
 297   return bytes;
 298 }
 299 
 300 function isPermutation(order, count) {
 301   if (!Array.isArray(order) || order.length !== count) return false;
 302   const seen = new Set();
 303   for (const index of order) {
 304     if (!Number.isInteger(index) || index < 0 || index >= count || seen.has(index)) return false;
 305     seen.add(index);
 306   }
 307   return true;
 308 }
 309 
 310 export function createFileWork(post, { now = () => performance.now(), limits = FILE_LIMITS } = {}) {
 311   let current = null;
 312   let openLanguage;
 313   let queue = Promise.resolve();
 314   let viewBatch;
 315 
 316   function progress(set, step, messages, bytesRead = set.bytes) {
 317     post({ type: 'progress', step, bytesRead, bytesTotal: set.bytes, messages });
 318   }
 319 
 320   function complete(set, result, messages) {
 321     progress(set, 'Preparing the page', messages);
 322     current = { set, result, messages };
 323     post({ type: 'ready', file: set.name, bytes: set.bytes, messages,
 324       files: set.sources.map(source => source.stats), duplicates: set.duplicates });
 325   }
 326 
 327   async function open(input, language) {
 328     // Every open, including a failing one, selects the language before any read.
 329     openLanguage = language;
 330     setLanguage(openLanguage);
 331     current = null;
 332     if (!Array.isArray(input) || !input.length) throw new ProtocolError(t('filework.openOne'));
 333     const { files, duplicates } = uniqueFiles(input);
 334     const inputs = [];
 335     let keptBytes = 0;
 336     const multi = files.length > 1;
 337     try {
 338       for (const file of files) {
 339         let prefix = await readBytes(file, 0, Math.min(SNIFF_BYTES, file.size));
 340         const source = { file };
 341         inputs.push(source);
 342         if (prefix[0] === 0x1f && prefix[1] === 0x8b) {
 343           source.probeStarted = now();
 344           source.gzip = gzipInput(file, prefix);
 345           source.probe = [];
 346           prefix = await probeGzip(source, SNIFF_BYTES);
 347         }
 348         const reason = binaryReason(prefix, file.name);
 349         if (reason) {
 350           post({ type: 'refused', reason, file: file.name, bytes: file.size, messages: 0 });
 351           return;
 352         }
 353         if (multi) {
 354           if (source.gzip) {
 355             prefix = await probeGzip(source, PIECE_BYTES);
 356             keptBytes += prefix.length;
 357             if (keptBytes > limits.bytes) {
 358               const bytes = keptBytes;
 359               const messages = 0;
 360               post({ type: 'refused', reason: t('pieces.tooLarge', { bytes, messages }),
 361                 file: t('filework.files', { count: files.length }), bytes, messages });
 362               return;
 363             }
 364           } else prefix = await readBytes(file, 0, Math.min(PIECE_BYTES, file.size));
 365           source.instant = firstInstant(prefix);
 366         }
 367       }
 368       if (multi) inputs.sort(compareSources);
 369       await scan(inputs, duplicates);
 370     } catch (error) {
 371       if (!(error instanceof DamagedGzip)) throw error;
 372       const { file } = error;
 373       post({ type: 'refused', reason: error.message, file: file.name, bytes: file.size,
 374         messages: 0, damaged: true, others: files.length - 1 });
 375     } finally {
 376       await Promise.all(inputs.map(source => source.gzip?.close()));
 377     }
 378   }
 379 
 380   async function scan(inputs, duplicates) {
 381     current = null;
 382     const sources = inputs.map(({ file, blob }) => ({ file, blob, start: 0, end: 0, lineBase: 0,
 383       stats: { name: file.name, bytes: file.size, messages: 0, first: null, last: null } }));
 384     const bytes = sources.reduce((sum, { file }) => sum + file.size, 0);
 385     const multi = sources.length > 1;
 386     const set = { name: multi ? t('filework.files', { count: sources.length }) : sources[0].file.name,
 387       bytes, duplicates, sources };
 388     const reader = createPieceReader(limits);
 389     const records = [];
 390     const errors = [];
 391     const locations = multi ? new Map() : null;
 392     const count = () => records.length + errors.length;
 393     let owner = 0;
 394     function collect({ candidates, refused }) {
 395       if (refused) {
 396         const { warning, bytes, messages } = refused;
 397         post({ type: 'refused', reason: warning, file: set.name, bytes, messages });
 398         return false;
 399       }
 400       for (const candidate of candidates) {
 401         while (candidate.offset >= sources[owner].end) owner++;
 402         const source = sources[owner];
 403         source.stats.messages++;
 404         locations?.set(candidate.number, { owner, line: candidate.line - source.lineBase });
 405         if (candidate.error) errors.push(fileError(candidate, multi ? source : null));
 406         else {
 407           const record = coreRecord(candidate);
 408           records.push(record);
 409           const time = valueOf(record, 52);
 410           if (time !== null) {
 411             source.stats.first ??= time;
 412             source.stats.last = time;
 413           }
 414         }
 415       }
 416       return true;
 417     }
 418 
 419     const reading = file => multi ? `Reading ${file.name}` : 'Reading';
 420     let breaks = 0;
 421     let afterCR = false;
 422     let logicalEnd = 0;
 423     let storedBase = 0;
 424     for (let i = 0; i < sources.length; i++) {
 425       const source = sources[i];
 426       const { file, blob } = source;
 427       const { gzip, probe, probeStarted } = inputs[i];
 428       const parts = [];
 429       let last = probeStarted ?? now();
 430       let lastRead = 0;
 431       progress(set, reading(file), count(), storedBase);
 432       source.start = source.end = logicalEnd;
 433       source.lineBase = breaks;
 434       function accept(piece) {
 435         // A leading LF paired with the previous file's CR is still a local line break.
 436         if (source.end === source.start && afterCR && piece[0] === 10) source.lineBase--;
 437         source.end = logicalEnd += piece.length;
 438         if (!collect(reader.push(piece))) return false;
 439         // Save the global line origin for the next source.
 440         if (i < sources.length - 1) {
 441           for (let j = 0; j < piece.length; j++) {
 442             const byte = piece[j];
 443             if (byte === 13 || (byte === 10 && !afterCR)) breaks++;
 444             afterCR = byte === 13;
 445           }
 446         }
 447         return true;
 448       }
 449       function report(storedRead) {
 450         if (storedRead === lastRead || storedRead === file.size) return;
 451         const time = now();
 452         if (time - last >= 100) {
 453           progress(set, reading(file), count(), storedBase + storedRead);
 454           last = time;
 455           lastRead = storedRead;
 456         }
 457       }
 458       if (gzip) {
 459         // The probe may already have read several stored slices before sorting.
 460         for (const piece of probe) {
 461           if (!accept(piece)) return;
 462           parts.push(new Blob([piece]));
 463         }
 464         probe.length = 0;
 465         report(gzip.storedRead);
 466         for (let piece; (piece = await gzip.take());) {
 467           if (!accept(piece)) return;
 468           parts.push(new Blob([piece]));
 469           report(gzip.storedRead);
 470         }
 471         source.blob = new Blob(parts);
 472       } else {
 473         const data = blob ?? file;
 474         for (let start = 0; start < data.size; start += PIECE_BYTES) {
 475           const end = Math.min(data.size, start + PIECE_BYTES);
 476           if (!accept(await readBytes(data, start, end))) return;
 477           if (!blob) report(end);
 478         }
 479       }
 480       storedBase += file.size;
 481     }
 482     if (!collect(reader.end())) return;
 483     const messages = count();
 484     progress(set, reading(sources.at(-1).file), messages);
 485     const result = analyseRecords(records, errors, {}, step => progress(set, step, messages));
 486     const metadata = { ...result.reader, empty: t('filework.empty') };
 487     if (locations) set.fileContext = { locations, names: displayNames(sources) };
 488     complete(set, { ...result, reader: metadata }, messages);
 489   }
 490 
 491   async function search(set, records, query, stopped) {
 492     if (query.kind === 'number') {
 493       return new Set(records.some(record => record.number === query.number) ? [query.number] : []);
 494     }
 495     const matcher = fileMatcher(query);
 496     const found = new Set();
 497     const bytesTotal = set.sources.at(-1).end;
 498     let index = 0;
 499     let last = now();
 500     const report = bytesRead => post({ type: 'progress', step: 'Searching', bytesRead, bytesTotal, messages: index });
 501     matcher.start();
 502     report(0);
 503     for (const { file, blob, start, end } of set.sources) {
 504       for (let offset = start; offset < end; offset += PIECE_BYTES) {
 505         if (stopped()) return;
 506         const next = Math.min(end, offset + PIECE_BYTES);
 507         const bytes = await readBytes(blob ?? file, offset - start, next - start);
 508         if (stopped()) return;
 509         while (index < records.length && records[index].offset < next) {
 510           const { number, offset: from, length } = records[index];
 511           const to = from + length;
 512           matcher.push(bytes, Math.max(0, from - offset), Math.min(to, next) - offset);
 513           if (to > next) break;
 514           if (matcher.end()) found.add(number);
 515           matcher.start();
 516           index++;
 517         }
 518         const time = now();
 519         if (time - last >= 100) {
 520           report(next);
 521           last = time;
 522         }
 523       }
 524     }
 525     return found;
 526   }
 527 
 528   function sameQuery(a, b) {
 529     return a === b || (a != null && b != null && a.kind === b.kind &&
 530       (a.kind === 'number' ? a.number === b.number : a.key === b.key));
 531   }
 532 
 533   async function presentFile(request) {
 534     const { message, batch, query } = request;
 535     const { result, set } = current;
 536     const superseded = () => batch.coalescing && batch.latest !== request;
 537     if (superseded()) return;
 538     if (query) batch.coalescing = true;
 539     if (!query) delete set.search;
 540     else if (!sameQuery(query, set.search?.query)) {
 541       delete set.search;
 542       const stopped = () => superseded() && !sameQuery(query, batch.latest.query);
 543       if (stopped()) return;
 544       const numbers = await search(set, result.messages, query, stopped);
 545       if (numbers === undefined || stopped()) return;
 546       set.search = { query, numbers };
 547     }
 548     if (superseded()) return;
 549     const page = prepareView(result, message.view, message.includeFileContext ? set.fileContext : undefined,
 550       undefined, set.search?.numbers);
 551     const details = new Map();
 552     for (const { number, offset, length } of page.records) {
 553       const bytes = await readRecord(set.sources, offset, length);
 554       if (superseded()) return;
 555       details.set(number, readRecordCard(bytes));
 556     }
 557     post({ type: 'presented', id: message.id, presented: page.present(details) });
 558   }
 559 
 560   async function work(message, request) {
 561     const type = message?.type;
 562     if (type === 'open') return open(message.files, message.language);
 563     if (type !== 'view' && type !== 'rules' && type !== 'order') {
 564       throw new ProtocolError(t('filework.unknownType', { type: String(type) }));
 565     }
 566     if (!current) throw new ProtocolError(t('filework.notReady'));
 567 
 568     const { set, result, messages } = current;
 569     if (type === 'order') {
 570       if (!isPermutation(message.order, set.sources.length)) throw new ProtocolError(t('filework.badOrder'));
 571       return scan(message.order.map(index => set.sources[index]), set.duplicates);
 572     }
 573     if (type === 'rules') {
 574       const updated = reanalyse(result, message.sessionRules, step => progress(set, step, messages));
 575       complete(set, updated, messages);
 576     } else {
 577       await presentFile(request);
 578     }
 579   }
 580 
 581   function handle(message) {
 582     // Update the newest view outside the FIFO so a read can see it when it
 583     // yields. Lifecycle work starts a fresh batch and stays in post order.
 584     let request;
 585     if (message?.type === 'view') {
 586       viewBatch ??= { coalescing: false };
 587       request = { message, query: fileSearch(message.view?.search), batch: viewBatch };
 588       viewBatch.latest = request;
 589     } else viewBatch = undefined;
 590     queue = queue.then(async () => {
 591       try {
 592         setLanguage(openLanguage);
 593         await work(message, request);
 594       } catch (error) {
 595         if (request?.batch.coalescing && request.batch.latest !== request) return;
 596         const tagged = request?.query || request?.batch.coalescing;
 597         setLanguage(openLanguage);
 598         const text = error instanceof ProtocolError ? error.message : t('filework.unexpected');
 599         post({ type: 'failed', text, ...(tagged ? { id: message.id } : {}) });
 600       } finally {
 601         if (request && request.batch.latest === request) {
 602           request.batch.latest = undefined;
 603           request.batch.coalescing = false;
 604         }
 605       }
 606     });
 607     return queue;
 608   }
 609 
 610   return { handle };
 611 }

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
  13 function detectDelimiter(text, start, limit) {
  14   for (let i = start; i < limit && !isLineEnd(text[i]); i++) {
  15     if (text[i] === SOH || text[i] === "|") return text[i];
  16     if (text[i] === "^" && i + 2 <= limit && text.startsWith("^A", i)) return "^A";
  17     if (text[i] === "<" && i + 5 <= limit && text.startsWith("<SOH>", i)) return "<SOH>";
  18   }
  19   return "";
  20 }
  21 
  22 function startsTag(text, start, limit) {
  23   let i = start;
  24   while (i < limit && isDigitAt(text, i)) i++;
  25   return i > start && i < limit && text[i] === "=";
  26 }
  27 
  28 function findFieldBoundary(text, position, delim, limit) {
  29   let end = position;
  30   for (; end < limit && !isLineEnd(text[end]); end++) {
  31     if (!delim || text[end] !== delim[0] || !text.startsWith(delim, end)) continue;
  32     const next = end + delim.length;
  33     if (next > limit) continue;
  34     if (delim === SOH || next === limit || isLineEnd(text[next]) ||
  35         (end - position === 6 && isChecksum(text.slice(position, end))) ||
  36         startsTag(text, next, limit)) {
  37       return { end, next };
  38     }
  39     // A literal spelling cannot overlap another occurrence of itself.
  40     end = next - 1;
  41   }
  42   // No separator: keep the final piece, but do not consume the line break.
  43   return { end, next: end };
  44 }
  45 
  46 // The same scan supplies both public field offsets and validation's wire spans.
  47 function scanCandidate(text, start, limit) {
  48   const delim = detectDelimiter(text, start, limit);
  49   const pieces = [];
  50   let position = start;
  51   while (position < limit && !isLineEnd(text[position])) {
  52     // Once inside a candidate, only a real separator can introduce a new one.
  53     if (position !== start && text.startsWith("8=FIX", position)) break;
  54     const { end, next } = findFieldBoundary(text, position, delim, limit);
  55     const field = text.slice(position, end);
  56     const equals = field.indexOf("=");
  57     pieces.push({ field, equals, position, separated: next > end });
  58     position = next;
  59     if (isChecksum(field)) {
  60       // Keep the prior end convention for a checksum with no explicit delimiter.
  61       if (next === end && position < limit && isLineEnd(text[position])) {
  62         position += text[position] === "\r" && text[position + 1] === "\n" && position + 1 < limit ? 2 : 1;
  63       }
  64       break;
  65     }
  66   }
  67   return { delim, pieces, end: position };
  68 }
  69 
  70 // Return the length of a delimiter ending at offset, without crossing the line start.
  71 function delimiterLengthBefore(text, start, offset) {
  72   if (offset <= start) return 0;
  73   switch (text[offset - 1]) {
  74     case SOH:
  75     case "|": return 1;
  76     case "A": return offset - 2 >= start && text.startsWith("^A", offset - 2) ? 2 : 0;
  77     case ">": return offset - 5 >= start && text.startsWith("<SOH>", offset - 5) ? 5 : 0;
  78     default: return 0;
  79   }
  80 }
  81 
  82 function isHeadlessLine(text, start, end) {
  83   let trimmedEnd = end;
  84   while (trimmedEnd > start && (text[trimmedEnd - 1] === " " || text[trimmedEnd - 1] === "\t")) trimmedEnd--;
  85   trimmedEnd -= delimiterLengthBefore(text, start, trimmedEnd);
  86   const checksumStart = trimmedEnd - 6;
  87   if (!delimiterLengthBefore(text, start, checksumStart) ||
  88       !isChecksum(text.slice(checksumStart, trimmedEnd))) return false;
  89 
  90   for (let i = start; i + 3 <= checksumStart; i++) {
  91     if (text.startsWith("35=", i) && (i === start || delimiterLengthBefore(text, start, i))) return true;
  92   }
  93   return false;
  94 }
  95 
  96 /** Return candidates in discovery order, with exclusive ends and original offsets. */
  97 export function splitMessages(text, most = Infinity) {
  98   if (typeof text !== "string" || text.length === 0 || most <= 0) return [];
  99   // For large stretches of ordinary log text neither kind of candidate is
 100   // possible without one of these markers. Native searches skip those runs.
 101   if (text.length > 65_536 && !text.includes("8=FIX") && !text.includes("10=")) return [];
 102   const candidates = [];
 103   const addCandidate = (start, end, fields) => {
 104     candidates.push({ number: candidates.length + 1, start, end, fields });
 105   };
 106 
 107   // Scan starts and line ends together so reaching the cap does not require
 108   // first finding the end of a long line or the start of another message.
 109   const markers = /8=FIX|\r\n?|\n/g;
 110   let lineStart = 0;
 111   let framedLine = false;
 112   for (let match; (match = markers.exec(text));) {
 113     const start = match.index;
 114     if (match[0] === "8=FIX") {
 115       if (isDigitAt(text, start - 1)) continue;
 116       const { pieces, end } = scanCandidate(text, start, text.length);
 117       const fields = [];
 118       for (const { field, equals, position } of pieces) {
 119         const tag = field.slice(0, equals);
 120         if (equals !== -1 && isTag(tag)) {
 121           fields.push({ tag: Number(tag), value: field.slice(equals + 1), position });
 122         }
 123       }
 124       addCandidate(start, end, fields);
 125       if (candidates.length >= most) return candidates;
 126       markers.lastIndex = end;
 127       // A bare checksum can consume the line break itself.
 128       framedLine = !isLineEnd(text[end - 1]);
 129       if (!framedLine) lineStart = end;
 130     } else {
 131       if (!framedLine && isHeadlessLine(text, lineStart, start)) {
 132         addCandidate(lineStart, start, []);
 133         if (candidates.length >= most) return candidates;
 134       }
 135       lineStart = markers.lastIndex;
 136       framedLine = false;
 137     }
 138   }
 139   if (!framedLine && lineStart < text.length && isHeadlessLine(text, lineStart, text.length)) {
 140     addCandidate(lineStart, text.length, []);
 141   }
 142   return candidates;
 143 }
 144 
 145 // Retry with ISO-8859-1 only if the candidate is representable and non-ASCII.
 146 function matchesSingleByteCounts(pieces, expectedLength, expectedChecksum) {
 147   let hasNonAscii = false;
 148   let length = 0;
 149   let sum = 0;
 150   // The final piece is the already-validated ASCII checksum field.
 151   for (let i = 0; i < pieces.length - 1; i++) {
 152     const { field, separated } = pieces[i];
 153     if (i >= 2) length += field.length + Number(separated);
 154     if (separated) sum++;
 155     for (let j = 0; j < field.length; j++) {
 156       const code = field.charCodeAt(j);
 157       if (code > 0xff) return false;
 158       if (code >= 0x80) hasNonAscii = true;
 159       sum += code;
 160     }
 161   }
 162   return hasNonAscii && length === expectedLength && sum % 256 === expectedChecksum;
 163 }
 164 
 165 /** Return the first validation error (one-based position), or null. */
 166 export function checkMessage(candidate, text, { bytes = false, offset = 0 } = {}) {
 167   const { number, start, end } = candidate;
 168   function error(rule, localOffset, problem) {
 169     const position = offset + localOffset + 1;
 170     return { number, position, rule, text: t('framing.error', { number, problem, position }) };
 171   }
 172 
 173   if (candidate.fields.length === 0) return error("no_begin_string", start, t('framing.noBeginString'));
 174   const { delim, pieces } = scanCandidate(text, start, end);
 175 
 176   // The ordering is deliberate: a later missing '=' wins over an earlier bad tag.
 177   for (const { equals, position } of pieces) {
 178     if (equals === -1) return error("field_without_equals", position, t('framing.fieldWithoutEquals'));
 179   }
 180   for (const { field, equals, position } of pieces) {
 181     const tag = field.slice(0, equals);
 182     if (!isTag(tag)) return error("bad_tag", position, t('framing.badTag', { tag }));
 183   }
 184 
 185   const headerError = offset => error("header_order", offset, t('framing.headerOrder'));
 186   if (!delim || pieces.length < 3) return headerError(start);
 187   for (const [i, tag] of ["8=", "9=", "35="].entries()) {
 188     if (!pieces[i].field.startsWith(tag)) return headerError(pieces[i].position);
 189   }
 190 
 191   const checksum = pieces.at(-1);
 192   if (!checksum.field.startsWith("10=")) return error("missing_checksum", end, t('framing.missingChecksum'));
 193   if (!isChecksum(checksum.field)) return error("checksum_format", checksum.position, t('framing.checksumFormat'));
 194 
 195   const bodyLength = pieces[1];
 196   const lengthValue = bodyLength.field.slice(2);
 197   if (!/^[0-9]+$/.test(lengthValue)) return error("body_length", bodyLength.position, t('framing.bodyLengthNotNumber'));
 198 
 199   // Only actual separators contribute a wire SOH. Literal spellings stay in
 200   // the field text. In byte mode each code unit is already a wire byte.
 201   let actualLength = 0;
 202   let sum = 0;
 203   for (let i = 0; i < pieces.length - 1; i++) {
 204     const { field, separated } = pieces[i];
 205     if (bytes) {
 206       if (i >= 2) actualLength += field.length;
 207       for (let j = 0; j < field.length; j++) sum += field.charCodeAt(j);
 208     } else {
 209       const encoded = encoder.encode(field);
 210       if (i >= 2) actualLength += encoded.length;
 211       for (const byte of encoded) sum += byte;
 212     }
 213     if (separated) {
 214       if (i >= 2) actualLength++;
 215       sum++;
 216     }
 217   }
 218   const expectedLength = Number(lengthValue);
 219   const expectedChecksum = Number(checksum.field.slice(3));
 220   if (actualLength === expectedLength && sum % 256 === expectedChecksum) return null;
 221   if (!bytes && matchesSingleByteCounts(pieces, expectedLength, expectedChecksum)) return null;
 222 
 223   // In paste mode, report the original UTF-8 error if the retry failed.
 224   if (actualLength !== expectedLength) {
 225     return error("body_length", bodyLength.position, t('framing.bodyLengthMismatch', { expected: expectedLength, actual: actualLength }));
 226   }
 227   return error("checksum", checksum.position, t('framing.checksumMismatch'));
 228 }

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
  39 function* lines(text, from = text[0] === '\uFEFF' ? 1 : 0) {
  40   // Do not trim line contents: spaces in cells and tab separators are significant.
  41   const linePattern = /[^\r\n]+/g;
  42   linePattern.lastIndex = from;
  43   for (const match of text.matchAll(linePattern)) {
  44     if (/[^ ]/.test(match[0])) yield match;
  45   }
  46 }
  47 
  48 function closingQuote(line, from) {
  49   let quote = line.indexOf('"', from);
  50   while (quote !== -1 && line[quote + 1] === '"') quote = line.indexOf('"', quote + 2);
  51   return quote;
  52 }
  53 
  54 // Only a quote at the start of a cell opens it. After its closing quote,
  55 // any suffix is literal until the next delimiter, just as in split().
  56 function continuesRow(line, delimiter, quoted) {
  57   let start = 0;
  58   let suffix = 0;
  59   if (quoted) {
  60     const quote = closingQuote(line, 0);
  61     if (quote === -1) return true;
  62     suffix = quote + 1;
  63   }
  64   while (true) {
  65     if (suffix === start && line[start] === '"') {
  66       const quote = closingQuote(line, start + 1);
  67       if (quote === -1) return true;
  68       suffix = quote + 1;
  69     }
  70     const end = line.indexOf(delimiter, suffix);
  71     if (end === -1) return false;
  72     start = suffix = end + 1;
  73   }
  74 }
  75 
  76 function* logicalRows(text, source, delimiter) {
  77   let pending = null;
  78   for (const match of source) {
  79     const [line] = match;
  80     if (continuesRow(line, delimiter, pending !== null)) {
  81       pending ??= match.index;
  82     } else {
  83       yield [pending ?? match.index, match.index + line.length];
  84       pending = null;
  85     }
  86   }
  87   // No join is committed for an unfinished row. Scan only its physical suffix
  88   // again rather than buffering lines while searching for the closing quote.
  89   if (pending !== null) {
  90     for (const match of lines(text, pending)) yield [match.index, match.index + match[0].length];
  91   }
  92 }
  93 
  94 function split(line, delimiter) {
  95   if (!line.includes('"')) return line.split(delimiter);
  96   const cells = [];
  97   let start = 0;
  98   do {
  99     let value = '';
 100     let suffix = start;
 101     if (line[start] === '"') {
 102       const close = closingQuote(line, start + 1);
 103       const quote = close === -1 ? line.length : close;
 104       value = line.slice(start + 1, quote).replaceAll('""', '"');
 105       suffix = Math.min(quote + 1, line.length);
 106     }
 107     const end = line.indexOf(delimiter, suffix);
 108     cells.push(value + line.slice(suffix, end === -1 ? line.length : end));
 109     if (end === -1) break;
 110     start = end + 1;
 111   } while (start <= line.length);
 112   return cells;
 113 }
 114 
 115 function delimiterFor(line) {
 116   const counts = { ',': 0, ';': 0, '\t': 0 };
 117   let cellStart = true;
 118   for (let index = 0; index < line.length; index++) {
 119     const char = line[index];
 120     if (char === '"' && cellStart) {
 121       // The separator is not known yet. Ignore all candidates inside quoted cells.
 122       const quote = closingQuote(line, index + 1);
 123       index = quote === -1 ? line.length : quote;
 124       cellStart = false;
 125     } else {
 126       cellStart = Object.hasOwn(counts, char);
 127       if (cellStart) counts[char]++;
 128     }
 129   }
 130   let best = ',';
 131   for (const candidate of [';', '\t']) {
 132     if (counts[candidate] > counts[best]) best = candidate;
 133   }
 134   return best;
 135 }
 136 
 137 function header(line, delimiter = delimiterFor(line ?? '')) {
 138   const names = line === undefined ? [] : split(line, delimiter);
 139   const keys = names.map(factOf);
 140   const columns = new Map();
 141   keys.forEach((key, index) => {
 142     if (key !== undefined && !columns.has(key)) columns.set(key, index);
 143   });
 144   return { delimiter, names, keys, columns };
 145 }
 146 
 147 function detect(text) {
 148   // Bound where the header can start, not where it must end.
 149   const lineEnd = /[\r\n]/g;
 150   lineEnd.lastIndex = 4096 - 1;
 151   const end = lineEnd.exec(text)?.index ?? text.length;
 152   const { columns } = header(lines(text.slice(0, end)).next().value?.[0]);
 153   return columns.has('symbol') && columns.has('side') && orderIds.some(key => columns.has(key)) ? 0.9 : 0;
 154 }
 155 
 156 function record(number, values, { names, keys, columns }, filters) {
 157   const fact = key => values[columns.get(key)] || null;
 158   const label = fact('kind');
 159   const event = kinds.get(word(label));
 160   const [kind, report] = event ?? ['other', false];
 161   const client = fact('client');
 162   const executor = fact('executor');
 163   const rawSide = fact('side');
 164   const order = event || orderIds.some(key => fact(key) !== null) ? {
 165     ...Object.fromEntries(rawOrderFacts.map(key => [key, fact(key)])),
 166     kind, report, counts: true, side: sides.get(word(rawSide)) ?? null,
 167     state: null, tif: null, statusReqId: null, text: null,
 168     shown: { side: rawSide, type: null, status: report ? label : null, rejReason: null },
 169   } : null;
 170   return {
 171     number, label: label ?? t('delimited.label'),
 172     head: { time: fact('time'), from: report ? executor : client, to: report ? client : executor, seq: null },
 173     order,
 174     filterValues: Object.fromEntries(filters.map(({ key }) => [key, fact(key)])),
 175     fields: names.map((name, index) => {
 176       const value = values[index];
 177       const field = { name, value, enumName: null, known: true };
 178       if (value !== '' && orderIds.includes(keys[index])) field.link = true;
 179       return field;
 180     }),
 181   };
 182 }
 183 
 184 function read(text) {
 185   const bytes = new TextEncoder().encode(text).length;
 186   const maxRows = 10_000;
 187   const fitsBytes = bytes <= 10_485_760;
 188   const source = lines(text);
 189   const headerLine = source.next().value?.[0];
 190   const delimiter = delimiterFor(headerLine ?? '');
 191   const rows = [];
 192   let messages = 0;
 193   for (const range of logicalRows(text, source, delimiter)) {
 194     messages++;
 195     if (fitsBytes && messages <= maxRows) rows.push(range);
 196   }
 197   const ok = fitsBytes && messages <= maxRows;
 198   const warning = ok ? null : t('delimited.tooLarge', { bytes, messages });
 199   const reading = {
 200     ok, limit: { ok, bytes, messages, warning },
 201     reader: {
 202       id: delimitedReader.id, name: delimitedReader.name, noun: delimitedReader.noun, empty: delimitedReader.empty,
 203     },
 204     has: { sequence: false, sessions: false, findings: true, groups: false },
 205     filters: [], messages: [], errors: [], decoded: [], timeline: [], pairs: [], sessions: [],
 206   };
 207   if (!ok) return reading;
 208 
 209   const layout = header(headerLine, delimiter);
 210   const expected = layout.names.length;
 211   reading.filters = filterKeys.filter(key => layout.columns.has(key)).map(key => ({ key, label: t(`delimited.${key}`) }));
 212   rows.forEach(([start, end], index) => {
 213     const number = index + 1;
 214     // Normalize line ends and skip empty or space-only continuation lines, as lines() does.
 215     const line = text.slice(start, end).replace(/[\r\n]+(?: +[\r\n]+)*/g, '\n');
 216     const values = split(line, layout.delimiter);
 217     if (values.length === expected) {
 218       reading.decoded.push(record(number, values, layout, reading.filters));
 219     } else {
 220       reading.errors.push({
 221         number, position: null, rule: 'columns', text: t('delimited.rowError', { number, count: values.length, expected }),
 222       });
 223     }
 224   });
 225   return reading;
 226 }
 227 
 228 export const delimitedReader = {
 229   id: 'delimited',
 230   get name() { return t('delimited.name'); },
 231   get noun() { return [tn('delimited.noun', 1), tn('delimited.noun', 2)]; },
 232   get empty() { return t('delimited.empty'); },
 233   detect, read,
 234 };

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
   4 function utf8Length(text) {
   5   // Like TextEncoder, use three bytes for an unpaired surrogate (U+FFFD).
   6   let bytes = text.length;
   7   for (let i = 0; i < text.length; i++) {
   8     const code = text.charCodeAt(i);
   9     if (code < 0x80) continue;
  10     if (code < 0x800) bytes++;
  11     else {
  12       bytes += 2;
  13       if (code >= 0xd800 && code <= 0xdbff) {
  14         const next = text.charCodeAt(i + 1);
  15         if (next >= 0xdc00 && next <= 0xdfff) i++;
  16       }
  17     }
  18   }
  19   return bytes;
  20 }
  21 
  22 /** Frame a pasted log once for both the limit and the reader. */
  23 export function framePaste(text) {
  24   const bytes = utf8Length(text === undefined ? '' : String(text));
  25   const candidates = splitMessages(text, 10_001);
  26   const messages = candidates.length;
  27   const ok = bytes <= 10_485_760 && messages <= 10_000;
  28   const warning = ok
  29     ? null
  30     : t('limits.tooLarge', { bytes, messages });
  31   return { limit: { ok, bytes, messages, warning }, candidates: ok ? candidates : [] };
  32 }
  33 
  34 export function checkLimits(text) {
  35   return framePaste(text).limit;
  36 }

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
