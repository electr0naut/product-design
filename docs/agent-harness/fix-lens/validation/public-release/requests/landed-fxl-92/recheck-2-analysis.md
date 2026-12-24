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
code that follows (this is part 2 of 4: the analysis of the decoded messages). For EACH item, read the code and answer:
- Verdict: fixed, partly fixed, not fixed, or cannot tell from this code.
- Why: the file and lines that do it, and what bounds the work or blocks the attack now.
- If not fully fixed: the exact input or steps that still show the problem, and its harm.
Then list anything the fixes themselves broke or newly opened (a limit applied after the work instead of
before; a check that can be bypassed; a new loop or regular expression on the visitor's input without a
bound; text from the log reaching markup; a request, storage or leak). Do not review items not listed
unless you find something that lets an attacker run code, change what the visitor sees, or leak the log.

THE FIXES TO RE-CHECK.
- G4. Reports sharing one ExecID each built a list of all the others: quadratic (10,000 pasted took 6 s and
  925 MB). Fix: only the first 20 of a duplicate list are kept, with the count.
- G6. Resend requests stayed pending and every PossDup or GapFill answer was compared with all of them; with
  answers in many separate runs every request listed every run (10,000 messages: 34 s, 4 GB). Fix: matching
  without the square, and at most 20 runs listed per request, the rest counted (FXL-89).
- G15. The sources of average-price findings grew with every fill (a 5.8 MB file crashed the tab). Fix: at most
  10 sources are listed, with the count of the others.
- G22 (analysis). A GapFill starting before the request got no credit; a message that is not an order
  message joined two orders; a repeated ExecID gave the order its shown state; the order list and the trade
  summary disagreed on a fill whose cancellation stands earlier in the log (now both drop it, FXL-90).
- G24. Both directions were counted as one where both CompIDs are equal. Fix: the direction is told apart by
  the whole sender end. Question: is the same needed in `sequenceBreaks` (timeline)?

ANSWER FORMAT. One numbered entry per fix above, in that order, with its ID. Then "New findings", each with
title, file and line, how to reproduce, harm, severity (critical, high, medium, low or note, with the reason)
and fix. Then "Questions" (doubts you could not turn into a reproduction). End with one line:
"Re-checked N fixes: F fixed, P partly, X not fixed, C cannot tell; M new findings."
Do not pad: one line for a fix that is sound. Do not report style.

THE FILES (each line carries its number).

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

===== src/validate.js =====
   1 import { baseType, lookup, messageDef } from './dictionary.js';
   2 import fix42Data from './dictionary/fix42.js';
   3 import fix44Data from './dictionary/fix44.js';
   4 import { readGroups } from './groups.js';
   5 import { isDecimal } from './decimal.js';
   6 import { t } from './i18n/index.js';
   7 
   8 export { isDecimal };
   9 
  10 const versions = new Map([
  11   ['FIX.4.2', validationVersion(fix42Data)],
  12   ['FIX.4.4', validationVersion(fix44Data)],
  13 ]);
  14 
  15 function validationVersion({ header, trailer }) {
  16   return { envelopeRequired: [...header.required, ...trailer.required], definitions: new Map() };
  17 }
  18 
  19 function isDate(value) {
  20   const match = /^([0-9]{4})([0-9]{2})([0-9]{2})$/.exec(value);
  21   if (!match) return false;
  22   const [, year, month, day] = match.map(Number);
  23   const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  24   const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  25   return month >= 1 && month <= 12 && day >= 1 && day <= days[month - 1];
  26 }
  27 
  28 function isTime(value) {
  29   return /^(?:[01][0-9]|2[0-3]):[0-5][0-9]:(?:[0-5][0-9]|60)(?:\.[0-9]{3})?$/.test(value);
  30 }
  31 
  32 function hasForm(kind, value) {
  33   switch (kind) {
  34     case 'int':
  35       return /^-?[0-9]+$/.test(value);
  36     case 'Length':
  37     case 'SeqNum':
  38     case 'NumInGroup':
  39       return /^[0-9]+$/.test(value);
  40     case 'Qty':
  41     case 'Price':
  42     case 'PriceOffset':
  43     case 'Amt':
  44     case 'float':
  45       return isDecimal(value);
  46     case 'char':
  47       return /^.$/u.test(value);
  48     case 'Boolean':
  49       return value === 'Y' || value === 'N';
  50     case 'UTCTimestamp':
  51       return value[8] === '-' && isDate(value.slice(0, 8)) && isTime(value.slice(9));
  52     case 'UTCTimeOnly':
  53       return isTime(value);
  54     case 'UTCDateOnly':
  55     case 'UTCDate':
  56     case 'LocalMktDate':
  57       return isDate(value);
  58     default:
  59       return true;
  60   }
  61 }
  62 
  63 export function checkValue(beginString, tag, value) {
  64   if (value === '') return 'empty_value';
  65 
  66   const field = lookup(beginString, tag);
  67   if (!field) return null;
  68   const { enumValues } = field;
  69   const kind = baseType(beginString, tag);
  70 
  71   if (kind === 'MultipleValueString') {
  72     const parts = value.split(' ');
  73     if (parts.includes('')) return 'bad_format';
  74     if (enumValues && parts.some((part) => !Object.hasOwn(enumValues, part))) return 'not_in_code_set';
  75     return null;
  76   }
  77   if (enumValues) return Object.hasOwn(enumValues, value) ? null : 'not_in_code_set';
  78   return hasForm(kind, value) ? null : 'bad_format';
  79 }
  80 
  81 function definitionFor(beginString, msgType, definitions) {
  82   const cached = definitions.get(msgType);
  83   if (cached) return cached;
  84   const def = messageDef(beginString, msgType);
  85   if (!def) return null;
  86   const definition = {
  87     name: def.name,
  88     required: def.required,
  89     allowed: new Set(def.fields),
  90   };
  91   // Cache only defined message types, not arbitrary values from the log.
  92   definitions.set(msgType, definition);
  93   return definition;
  94 }
  95 
  96 function fieldLabel(beginString, tag) {
  97   const field = lookup(beginString, tag);
  98   return field ? `${field.name} (${tag})` : t('validate.unknownTag', { tag });
  99 }
 100 
 101 function valueText(beginString, tag, rule) {
 102   const label = fieldLabel(beginString, tag);
 103   switch (rule) {
 104     case 'empty_value': return t('validate.emptyValue', { label });
 105     case 'not_in_code_set': return t('validate.notInCodeSet', { label });
 106     case 'bad_format': return t('validate.badFormat', { label, type: baseType(beginString, tag) });
 107   }
 108 }
 109 
 110 function isUserDefined(tag) {
 111   return (tag >= 5000 && tag <= 9999) || tag > 20000;
 112 }
 113 
 114 /** Report dictionary findings without changing the message or its framing validity. */
 115 export function validate(message) {
 116   const { fields } = message;
 117   const beginString = fields.find(field => field.tag === 8)?.value;
 118   const version = versions.get(beginString);
 119   if (!version) return [];
 120 
 121   const msgType = fields.find(field => field.tag === 35)?.value;
 122   const def = definitionFor(beginString, msgType, version.definitions);
 123   const name = def?.name ?? `MsgType ${msgType}`;
 124   const present = new Set(fields.map(field => field.tag));
 125   const findings = [];
 126   for (const tag of def?.required ?? version.envelopeRequired) {
 127     if (!present.has(tag)) {
 128       findings.push({ rule: 'required_missing', tag, index: null,
 129         text: t('validate.required', { label: fieldLabel(beginString, tag), name }) });
 130     }
 131   }
 132 
 133   const layout = def ? readGroups(message) : null;
 134   const seen = new Set();
 135   let nextFinding = 0;
 136   for (const [index, { tag, value }] of fields.entries()) {
 137     if (def && layout.rows[index].depth === 0 && def.allowed.has(tag) && !isUserDefined(tag)) {
 138       if (seen.has(tag)) {
 139         findings.push({ rule: 'duplicate_tag', tag, index,
 140           text: t('validate.duplicate', { label: fieldLabel(beginString, tag) }) });
 141       }
 142       seen.add(tag);
 143     }
 144     // The reader already orders structural findings by index and rule.
 145     while (layout?.findings[nextFinding]?.index === index) {
 146       findings.push(layout.findings[nextFinding++]);
 147     }
 148     const rule = checkValue(beginString, tag, value);
 149     if (rule !== null) findings.push({ rule, tag, index, text: valueText(beginString, tag, rule) });
 150   }
 151   return findings;
 152 }

===== src/sessions.js =====
   1 import { NUMBER_CHARS } from './decimal.js';
   2 import { t, tn } from './i18n/index.js';
   3 import { buildTimeline } from './timeline.js';
   4 import { identityOf, valueOf } from './core.js';
   5 
   6 function readMessage(message) {
   7   const { number } = message;
   8   const value = tag => valueOf(message, tag) ?? '';
   9   const end = (comp, sub, loc) => ({ compId: value(comp), subId: value(sub), locationId: value(loc) });
  10   const sender = end(49, 50, 142);
  11   const target = end(56, 57, 143);
  12   const senderKey = JSON.stringify(Object.values(sender));
  13   const targetKey = JSON.stringify(Object.values(target));
  14   const beginString = value(8);
  15   const compIds = [sender.compId, target.compId];
  16   return {
  17     number, message, sender, target, senderKey, beginString, compIds,
  18     pairKey: JSON.stringify([beginString, ...[...compIds].sort()]),
  19     fullKey: JSON.stringify([senderKey, targetKey].sort()),
  20     seq: value(34), logon: value(35) === 'A', possDup: value(43) === 'Y', time: value(52),
  21   };
  22 }
  23 
  24 // Update the predecessor only for eligible messages, including those that break the stream.
  25 function advance(streams, key, seq) {
  26   const expected = streams.get(key);
  27   streams.set(key, seq + 1n);
  28   return expected !== undefined && expected !== seq ? 1 : 0;
  29 }
  30 
  31 function sequenceBreaks(messages) {
  32   const compStreams = new Map();
  33   const subStreams = new Map();
  34   const breaks = { comp: 0, sub: 0 };
  35   const seen = new Set();
  36   for (const { seq, possDup, sender, senderKey, fullKey, message } of messages) {
  37     if (possDup || seq === '' || seq.length > NUMBER_CHARS || /\D/.test(seq)) continue;
  38     // Identical fields imply the same endpoints under either candidate rule.
  39     const key = identityOf(message);
  40     if (seen.has(key)) continue;
  41     seen.add(key);
  42     const number = BigInt(seq);
  43     breaks.comp += advance(compStreams, sender.compId, number);
  44     breaks.sub += advance(subStreams, JSON.stringify([fullKey, senderKey]), number);
  45   }
  46   return breaks;
  47 }
  48 
  49 function resolveRule(messages, chosen) {
  50   if (chosen === 'comp' || chosen === 'sub') {
  51     const text = t(chosen === 'sub' ? 'sessions.choseSub' : 'sessions.choseComp');
  52     return { rule: chosen, basis: 'chosen', breaks: null, text };
  53   }
  54   if (messages.every(message => message.fullKey === messages[0].fullKey)) {
  55     return { rule: 'comp', basis: 'single', breaks: null, text: '' };
  56   }
  57   const logons = messages.filter(message => message.logon);
  58   if (logons.length > 0) {
  59     const split = logons.some(message => message.fullKey !== logons[0].fullKey);
  60     const text = t(split ? 'sessions.logonsSplit' : 'sessions.logonsSame');
  61     return { rule: split ? 'sub' : 'comp', basis: 'logons', breaks: null, text };
  62   }
  63   const breaks = sequenceBreaks(messages);
  64   const split = breaks.sub < breaks.comp;
  65   const text = [
  66     t('sessions.noLogon'), tn('sessions.breaksComp', breaks.comp), tn('sessions.breaksSub', breaks.sub),
  67     t(split ? 'sessions.eachOwn' : 'sessions.oneSession'),
  68   ].join(' ');
  69   return { rule: split ? 'sub' : 'comp', basis: 'sequence', breaks, text };
  70 }
  71 
  72 const compEnd = ({ compId }) => ({ compId, subId: '', locationId: '' });
  73 
  74 function createSession(id, { pairKey, beginString, sender, target }, split) {
  75   return {
  76     id, pair: pairKey, beginString, a: split ? sender : compEnd(sender), b: split ? target : compEnd(target),
  77     count: { ab: 0, ba: 0 }, first: null, last: null, gaps: 0, tooLow: 0, resends: 0,
  78     rejects: 0, restarts: 0, late: 0, cleanEnd: false, heartbeat: null,
  79   };
  80 }
  81 
  82 export function composeSessions(messages, chosen = {}) {
  83   const log = messages.map(readMessage);
  84   const byPair = new Map();
  85   for (const message of log) {
  86     if (!byPair.has(message.pairKey)) byPair.set(message.pairKey, []);
  87     byPair.get(message.pairKey).push(message);
  88   }
  89   const pairs = [];
  90   const rules = new Map();
  91   for (const [key, group] of byPair) {
  92     const { beginString, compIds } = group[0];
  93     const decision = resolveRule(group, chosen[key]);
  94     pairs.push({ key, beginString, compIds, ...decision });
  95     rules.set(key, decision.rule);
  96   }
  97 
  98   // Keep numbering independent of pair traversal: sessions can interleave across pairs.
  99   const found = [];
 100   const bySession = new Map();
 101   const of = new Map();
 102   for (const message of log) {
 103     const { pairKey, fullKey, sender, senderKey, number, time } = message;
 104     const split = rules.get(pairKey) === 'sub';
 105     const key = split ? JSON.stringify([pairKey, fullKey]) : pairKey;
 106     if (!bySession.has(key)) {
 107       const session = createSession(found.length + 1, message, split);
 108       found.push(session);
 109       bySession.set(key, { session, firstSenderKey: senderKey });
 110     }
 111     const { session, firstSenderKey } = bySession.get(key);
 112     const compareFullEnd = split || session.a.compId === session.b.compId;
 113     const sameEnd = compareFullEnd ? senderKey === firstSenderKey : sender.compId === session.a.compId;
 114     const direction = sameEnd ? 'ab' : 'ba';
 115     session.count[direction] += 1;
 116     if (time !== '') {
 117       session.first ??= time;
 118       session.last = time;
 119     }
 120     of.set(number, { session: session.id, direction });
 121   }
 122   return { pairs, sessions: found, of };
 123 }
 124 
 125 export function applySessionSummaries(sessions, { heartbeatBySession, lifecycleBySession }) {
 126   for (const session of sessions) {
 127     const { sawLogon, firstInterval, unreadable, late } = heartbeatBySession.get(session.id);
 128     let note = null;
 129     if (!sawLogon) note = t('sessions.noLogonInLog');
 130     else if (firstInterval === null) note = t('sessions.noInterval');
 131     else if (unreadable > 0) note = tn('sessions.unreadable', unreadable);
 132     session.heartbeat = { interval: firstInterval === null ? null : Number(firstInterval), note };
 133     session.late = late;
 134     const { lastType, restarts } = lifecycleBySession.get(session.id);
 135     session.cleanEnd = lastType.ab === '5' && lastType.ba === '5';
 136     session.restarts = restarts;
 137   }
 138 }
 139 
 140 export function sessions(messages, chosen = {}) {
 141   const composition = composeSessions(messages, chosen);
 142   applySessionSummaries(composition.sessions, buildTimeline(messages, composition));
 143   return composition;
 144 }

===== src/timeline.js =====
   1 import { NUMBER_CHARS } from './decimal.js';
   2 import { t } from './i18n/index.js';
   3 import { enumName, lookup } from './dictionary.js';
   4 import { executionKind } from './execution.js';
   5 import { composeSessions } from './sessions.js';
   6 import { identityOf, valueOf } from './core.js';
   7 
   8 // Keep timeline labels independent of dictionary enum names.
   9 const SESSION_NAMES = {
  10   A: 'Logon', 5: 'Logout', 0: 'Heartbeat', 1: 'TestRequest',
  11   2: 'ResendRequest', 3: 'SessionReject', j: 'BusinessReject',
  12 };
  13 
  14 const ORDER_NAMES = {
  15   D: 'NewOrder', F: 'CancelRequest', G: 'ReplaceRequest', 9: 'CancelReject', H: 'OrderStatusRequest',
  16 };
  17 
  18 function integer(value) {
  19   return !value || value.length > NUMBER_CHARS || /\D/.test(value) ? null : BigInt(value);
  20 }
  21 
  22 function describeReject(event, type, value, carried) {
  23   const parts = [];
  24   const refSeq = integer(value(45));
  25   if (refSeq !== null) {
  26     const reference = carried.get(refSeq);
  27     if (reference) {
  28       event.refNumber = reference.number;
  29       parts.push(t('timeline.rejects', { number: reference.number, name: reference.name }));
  30     } else {
  31       parts.push(t('timeline.rejectsMissing', { number: refSeq }));
  32     }
  33   }
  34 
  35   const version = value(8);
  36   if (type === '3') {
  37     const tag = value(371);
  38     if (tag) {
  39       const number = integer(tag);
  40       const name = number === null ? null : lookup(version, number)?.name;
  41       parts.push(name ? t('timeline.tagNamed', { tag, name }) : t('timeline.tag', { tag }));
  42     }
  43   } else {
  44     const msgType = value(372);
  45     if (msgType) parts.push(t('timeline.messageType', { type: msgType }));
  46   }
  47   const reasonTag = type === '3' ? 373 : 380;
  48   const reason = value(reasonTag);
  49   if (reason) parts.push(t('timeline.reason', { reason: enumName(version, reasonTag, reason) ?? reason }));
  50   const text = value(58);
  51   if (text) parts.push(text);
  52   event.detail = parts.length ? parts.join('; ') : null;
  53 }
  54 
  55 const UNANSWERED = 0, GAP_FILLED = 1, RESENT = 2;
  56 const MAX_LISTED_RUNS = 20;
  57 
  58 // Index the half-open spans between adjacent answer endpoints, not individual FIX numbers.
  59 // A lazy floor raises coverage without losing the higher-priority resent runs below it.
  60 function resendCoverage(points) {
  61   const spans = Math.max(0, points.length - 1);
  62   const floor = new Uint8Array(4 * spans);
  63   const low = new Uint8Array(floor.length);
  64   const high = new Uint8Array(floor.length);
  65   const first = new Uint8Array(floor.length);
  66   const last = new Uint8Array(floor.length);
  67   const answered = new Uint32Array(floor.length);
  68   const resent = new Uint32Array(floor.length);
  69 
  70   function countAtFloor(node, level) {
  71     if (level <= low[node]) return answered[node];
  72     if (level === RESENT) return 1;
  73     // Everything but the resent runs becomes gap-filled: one run between each
  74     // pair of resent runs, and one at each edge that doesn't already end in resent.
  75     return 2 * resent[node] + 1 - (first[node] === RESENT) - (last[node] === RESENT);
  76   }
  77 
  78   function applyFloor(node, level) {
  79     if (level <= low[node]) return;
  80     answered[node] = countAtFloor(node, level);
  81     if (level === RESENT) resent[node] = 1;
  82     low[node] = level;
  83     high[node] = Math.max(high[node], level);
  84     first[node] = Math.max(first[node], level);
  85     last[node] = Math.max(last[node], level);
  86   }
  87 
  88   function raise(node, left, right, begin, end, level) {
  89     if (end <= left || right <= begin || level <= low[node]) return;
  90     if (begin <= left && right <= end) {
  91       floor[node] = level;
  92       applyFloor(node, level);
  93       return;
  94     }
  95     const mid = Math.floor((left + right) / 2), a = 2 * node, b = a + 1;
  96     raise(a, left, mid, begin, end, level);
  97     raise(b, mid, right, begin, end, level);
  98     low[node] = Math.min(low[a], low[b]);
  99     high[node] = Math.max(high[a], high[b]);
 100     first[node] = first[a];
 101     last[node] = last[b];
 102     const seam = last[a] === first[b] ? last[a] : UNANSWERED;
 103     answered[node] = answered[a] + answered[b] - (seam !== UNANSWERED);
 104     resent[node] = resent[a] + resent[b] - (seam === RESENT);
 105     applyFloor(node, floor[node]);
 106   }
 107 
 108   function count(node, left, right, begin, end, inherited, result) {
 109     const from = points[left], stop = points[right];
 110     if (end <= from || stop <= begin) return;
 111     const level = Math.max(inherited, low[node]);
 112     const uniform = level >= high[node];
 113     if (uniform || (begin <= from && stop <= end)) {
 114       const head = uniform ? level : Math.max(inherited, first[node]);
 115       const runs = uniform ? Number(level !== UNANSWERED) : countAtFloor(node, inherited);
 116       result.runs += runs - (head !== UNANSWERED && head === result.last);
 117       result.last = uniform ? level : Math.max(inherited, last[node]);
 118       result.allAnswered &&= level !== UNANSWERED;
 119       return;
 120     }
 121     const mid = Math.floor((left + right) / 2), child = 2 * node;
 122     const nextFloor = Math.max(inherited, floor[node]);
 123     count(child, left, mid, begin, end, nextFloor, result);
 124     count(child + 1, mid, right, begin, end, nextFloor, result);
 125   }
 126 
 127   function append(run, from, stop) {
 128     const last = run[run.length - 1];
 129     if (last && last[1] + 1n === from) last[1] = stop - 1n;
 130     else run.push([from, stop - 1n]);
 131   }
 132 
 133   function collect(node, left, right, begin, end, inherited, runs) {
 134     const from = points[left], stop = points[right];
 135     if (end <= from || stop <= begin) return;
 136     const level = Math.max(inherited, low[node]);
 137     if (level >= high[node]) {
 138       append(runs[level], from < begin ? begin : from, stop > end ? end : stop);
 139       return;
 140     }
 141     const mid = Math.floor((left + right) / 2), child = 2 * node;
 142     const nextFloor = Math.max(inherited, floor[node]);
 143     collect(child, left, mid, begin, end, nextFloor, runs);
 144     collect(child + 1, mid, right, begin, end, nextFloor, runs);
 145   }
 146 
 147   return {
 148     add(begin, end, level) { raise(1, 0, spans, begin, end, level); },
 149     summary(begin, end) {
 150       const result = { runs: 0, allAnswered: spans > 0 && points[0] <= begin && end <= points[spans], last: UNANSWERED };
 151       if (spans) count(1, 0, spans, begin, end, UNANSWERED, result);
 152       return result;
 153     },
 154     runs(begin, end) {
 155       const runs = [[], [], []];
 156       const from = points[0], stop = points[spans];
 157       if (!spans || end <= from || stop <= begin) append(runs[UNANSWERED], begin, end);
 158       else {
 159         if (begin < from) append(runs[UNANSWERED], begin, from);
 160         collect(1, 0, spans, begin, end, UNANSWERED, runs);
 161         if (stop < end) append(runs[UNANSWERED], stop, end);
 162       }
 163       return runs;
 164     },
 165   };
 166 }
 167 
 168 function queueRequest(event, begin, end, version, opposite) {
 169   if (begin === null || begin <= 0n || end === null || (end > 0n && end < begin)) {
 170     event.detail = t('timeline.badRange');
 171     return;
 172   }
 173   const latest = end === 0n ||
 174     (end === 999999n && (version === 'FIX.4.0' || version === 'FIX.4.1' || version === 'FIX.4.2'));
 175   const to = latest ? (opposite.highest > begin ? opposite.highest : begin) : end;
 176   opposite.resendLedger.push({ event, begin, end, to, latest, stop: to + 1n });
 177 }
 178 
 179 function writeResend({ event, begin, end, to, latest }, [unanswered, gapFilled, resent]) {
 180   const numbers = runs => runs.map(([from, to]) => [Number(from), Number(to)]);
 181   const parts = [t(latest ? 'timeline.askedLatest' : 'timeline.asked', { begin, end: to })];
 182   for (const [key, runs] of [['timeline.resent', resent], ['timeline.gapFilled', gapFilled], ['timeline.notAnswered', unanswered]]) {
 183     if (runs.length) parts.push(t(key, { runs: runs.map(([lo, hi]) => lo === hi ? `${lo}` : `${lo}-${hi}`).join(', ') }));
 184   }
 185   event.detail = parts.join('; ');
 186   event.resend = {
 187     begin: Number(begin), end: Number(end), to: Number(to),
 188     resent: numbers(resent), gapFilled: numbers(gapFilled), unanswered: numbers(unanswered),
 189   };
 190 }
 191 
 192 function writeResendSummary({ event, begin, end, to, latest }, { runs, allAnswered }) {
 193   const asked = t(latest ? 'timeline.askedLatest' : 'timeline.asked', { begin, end: to });
 194   const answer = t(allAnswered ? 'timeline.tooManyRuns' : 'timeline.tooManyRunsGaps', { count: runs });
 195   event.detail = `${asked}; ${answer}`;
 196   event.resend = {
 197     begin: Number(begin), end: Number(end), to: Number(to),
 198     resent: null, gapFilled: null, unanswered: null, runs, allAnswered,
 199   };
 200 }
 201 
 202 function finishRequests({ resendLedger: ledger }) {
 203   if (!ledger.length) return;
 204   const endpoints = new Set();
 205   for (const { event, begin, stop } of ledger) {
 206     if (event) continue;
 207     endpoints.add(begin);
 208     endpoints.add(stop);
 209   }
 210   const points = [...endpoints].sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
 211   const index = new Map(points.map((point, i) => [point, i]));
 212   const coverage = resendCoverage(points);
 213   // At a request, only answers later in this responding stream's epoch are indexed.
 214   for (let i = ledger.length - 1; i >= 0; i -= 1) {
 215     const item = ledger[i];
 216     const { begin, stop } = item;
 217     if (!item.event) coverage.add(index.get(begin), index.get(stop), item.level);
 218     else {
 219       const summary = coverage.summary(begin, stop);
 220       // A clipped range needs only logarithmically many summaries. Visit individual
 221       // runs only on the small path, where at most 20 answered and 21 unanswered runs fit.
 222       if (summary.runs > MAX_LISTED_RUNS) writeResendSummary(item, summary);
 223       else writeResend(item, coverage.runs(begin, stop));
 224     }
 225   }
 226   ledger.length = 0;
 227 }
 228 
 229 // Round-trip through ISO to reject dates JavaScript would otherwise normalize.
 230 function utcMilliseconds(value) {
 231   const match = /^(\d{4})(\d{2})(\d{2})-(\d{2}:\d{2}:\d{2})(\.\d{3})?(?![\s\S])/.exec(value);
 232   if (!match) return null;
 233   const [, year, month, day, clock, fraction = '.000'] = match;
 234   const iso = `${year}-${month}-${day}T${clock}${fraction}Z`;
 235   const ms = Date.parse(iso);
 236   return Number.isFinite(ms) && new Date(ms).toISOString() === iso ? ms : null;
 237 }
 238 
 239 function checkHeartbeat(stats, stream, common, type, value, ms) {
 240   const { sendingTime, sender } = common;
 241   const previous = stream.lastTime;
 242   // Even an unreadable SendingTime is the predecessor of the next message.
 243   stream.lastTime = { text: sendingTime, ms };
 244   if (ms === null) stats.unreadable += 1;
 245   if (type === 'A') {
 246     const interval = integer(value(108));
 247     stats.sawLogon = true;
 248     stats.activeInterval = interval > 0n ? interval : null;
 249     stats.firstInterval ??= stats.activeInterval;
 250     return null;
 251   }
 252   const interval = stats.activeInterval;
 253   if (interval === null || ms === null || !previous || previous.ms === null ||
 254       BigInt(ms - previous.ms) <= interval * 1200n) return null;
 255   stats.late += 1;
 256   const detail = t('timeline.late', {
 257     sender, from: previous.text.slice(9), to: sendingTime.slice(9), interval,
 258   });
 259   return { ...common, kind: 'session', name: 'HeartbeatLate', detail };
 260 }
 261 
 262 function restartDetail(seq, expected, resetsNumbers, resetFlag, previousDay, day) {
 263   const parts = [t('timeline.restart')];
 264   if (resetsNumbers) parts.push(t('timeline.backToOne'));
 265   else if (seq !== null && expected !== undefined) {
 266     parts.push(seq === expected ? t('timeline.continued') : t('timeline.wentTo', { seq, expected }));
 267   }
 268   if (resetFlag) parts.push(t('timeline.resetFlag'));
 269   if (resetsNumbers && previousDay !== null && day !== null && day > previousDay) parts.push(t('timeline.dailyReset'));
 270   return parts.join('; ');
 271 }
 272 
 273 function trackLifecycle(state, common, type, direction, day) {
 274   const previous = state.previous;
 275   const reply = type === 'A' && previous?.type === 'A' && previous.direction !== direction && !previous.reply;
 276   state.previous = { type, direction, reply, day, number: common.number };
 277   state.lastType[direction] = type;
 278   if (type !== 'A' || !previous || reply) return null;
 279   state.restarts += 1;
 280   return previous;
 281 }
 282 
 283 function queueTestRequest(event, id, waiting) {
 284   if (!id) {
 285     event.detail = t('timeline.noTestReqId');
 286     return;
 287   }
 288   event.detail = t('timeline.testNotAnswered');
 289   if (!waiting.has(id)) waiting.set(id, []);
 290   waiting.get(id).push(event);
 291 }
 292 
 293 function answerTestRequests(event, id, waiting) {
 294   const requests = waiting.get(id);
 295   if (!requests) return;
 296   event.detail = t('timeline.answers', { number: requests[0].number });
 297   for (const request of requests) request.detail = t('timeline.answeredBy', { number: event.number });
 298   waiting.delete(id);
 299 }
 300 
 301 /** Build ordered FIX events with sequence state local to each session and direction. */
 302 export function timeline(messages, found = composeSessions(messages)) {
 303   return buildTimeline(messages, found).events;
 304 }
 305 
 306 /** Collect repeat links even for messages with no event of their own. */
 307 export function buildTimeline(messages, found) {
 308   const events = [];
 309   const repeatsByNumber = new Map();
 310   const heartbeatBySession = new Map();
 311   const lifecycleBySession = new Map();
 312   const streams = new Map();
 313   function streamFor(session, direction) {
 314     const key = `${session}:${direction}`;
 315     if (!streams.has(key)) {
 316       streams.set(key, {
 317         expected: undefined, carried: new Map(), firstByFields: new Map(), highest: 0n, resendLedger: [],
 318         lastTime: null, testRequests: new Map(),
 319       });
 320     }
 321     return streams.get(key);
 322   }
 323   for (const message of messages) {
 324     const value = tag => valueOf(message, tag);
 325     const type = value(35);
 326     const seqNum = value(34);
 327     const { session, direction } = found.of.get(message.number);
 328     const common = {
 329       number: message.number, sendingTime: value(52), sender: value(49), target: value(56), seqNum,
 330       clOrdId: null, orderId: null, origClOrdId: null, execRefId: null, session, repeats: null,
 331     };
 332     const isGapFill = type === '4' && value(123) === 'Y';
 333     const stream = streamFor(session, direction);
 334     const identity = identityOf(message);
 335     let repeats = stream.firstByFields.get(identity) ?? null;
 336     let detail = null;
 337 
 338     // Copies bypass sequence tracking, including Logon restarts. Their identity survives restarts.
 339     if (repeats === null) stream.firstByFields.set(identity, message.number);
 340     const seq = repeats === null ? integer(seqNum) : null;
 341     const expectedBefore = stream.expected;
 342     const possDup = value(43) === 'Y';
 343     const resetFlag = type === 'A' && value(141) === 'Y';
 344     const resetsNumbers = type === 'A' && seq !== null && !possDup && (seq === 1n || resetFlag);
 345     if (seq !== null) {
 346       const seen = expectedBefore !== undefined;
 347       if (resetsNumbers) {
 348         if (seen) stream.expected = 1n;
 349         stream.carried.clear();
 350         stream.highest = 0n;
 351         finishRequests(stream);
 352       }
 353       if (!possDup && seq > stream.highest) stream.highest = seq;
 354       const next = type === '4' ? integer(value(36)) : null;
 355       // Non-identical resends still answer a request even if sequence tracking links them to an earlier frame.
 356       if (stream.resendLedger.length) {
 357         if (isGapFill && next !== null && next > seq) {
 358           stream.resendLedger.push({ begin: seq, stop: next, level: GAP_FILLED });
 359         } else if (type !== '4' && possDup) {
 360           stream.resendLedger.push({ begin: seq, stop: seq + 1n, level: RESENT });
 361         }
 362       }
 363       const { expected, carried } = stream;
 364       const compare = seen && (type !== '4' || isGapFill);
 365       const sequenceEvent = (name, detail) => events.push({ ...common, kind: 'session', name, detail });
 366       if (compare && seq < expected) {
 367         if (possDup) {
 368           const first = carried.get(seq);
 369           if (first && first.type === type) repeats = first.number;
 370           sequenceEvent('Resent', repeats === null ? t('timeline.notBefore', { seq }) : t('timeline.repeats', { number: repeats }));
 371         } else {
 372           sequenceEvent('SequenceTooLow', t('timeline.expected', { expected, seq }));
 373         }
 374       } else {
 375         if (compare && seq > expected) sequenceEvent('SequenceGap', t('timeline.expected', { expected, seq }));
 376         if (next === null || next <= 0n) {
 377           stream.expected = seq + 1n;
 378         } else if (!seen || next > expected) {
 379           stream.expected = next;
 380         } else {
 381           detail = t('timeline.newSeqNo', { next, expected });
 382         }
 383       }
 384     }
 385 
 386     if (repeats !== null) {
 387       repeatsByNumber.set(message.number, repeats);
 388     } else {
 389       if (!heartbeatBySession.has(session)) {
 390         heartbeatBySession.set(session, {
 391           sawLogon: false, activeInterval: null, firstInterval: null, unreadable: 0, late: 0,
 392         });
 393       }
 394       const ms = utcMilliseconds(common.sendingTime);
 395       const late = checkHeartbeat(heartbeatBySession.get(session), stream, common, type, value, ms);
 396       if (late) events.push(late);
 397 
 398       // Use the session's log order, not either direction's sequence stream.
 399       if (!lifecycleBySession.has(session)) {
 400         lifecycleBySession.set(session, { previous: null, lastType: { ab: null, ba: null }, restarts: 0 });
 401       }
 402       const day = ms === null ? null : common.sendingTime.slice(0, 8);
 403       const predecessor = trackLifecycle(lifecycleBySession.get(session), common, type, direction, day);
 404       if (type === '5') detail = value(58) || null;
 405       if (predecessor) {
 406         detail = restartDetail(seq, expectedBefore, resetsNumbers, resetFlag, predecessor.day, day);
 407         if (predecessor.type !== '5') {
 408           events.push({ ...common, kind: 'session', name: 'RestartWithoutLogout',
 409             detail: t('timeline.noLogout', { number: predecessor.number }) });
 410         }
 411       }
 412     }
 413     const isOrder = type === '8' || Object.hasOwn(ORDER_NAMES, type);
 414     let name = null;
 415     if (type === '4') name = isGapFill ? 'GapFill' : 'Reset';
 416     else if (type === '8') name = executionKind(message, { stableName: true });
 417     else if (isOrder) name = ORDER_NAMES[type];
 418     else if (Object.hasOwn(SESSION_NAMES, type)) name = SESSION_NAMES[type];
 419     // Store the first original carrier's own label, not a diagnostic emitted for its frame.
 420     if (repeats === null && seq !== null && !stream.carried.has(seq)) {
 421       stream.carried.set(seq, { type, number: message.number, name: name ?? type });
 422     }
 423     if (name !== null) {
 424       const event = {
 425         ...common, kind: isOrder ? 'order' : 'session', name,
 426         clOrdId: isOrder ? value(11) : null,
 427         orderId: isOrder ? value(37) : null,
 428         origClOrdId: isOrder ? value(41) : null,
 429         execRefId: name === 'TradeCancel' || name === 'TradeCorrect' ? value(19) : null,
 430         detail, repeats,
 431       };
 432       const isReject = type === '3' || type === 'j';
 433       if (isReject) event.refNumber = null;
 434       if (repeats === null) {
 435         if (isReject || type === '2' || type === '1') {
 436           const opposite = streamFor(session, direction === 'ab' ? 'ba' : 'ab');
 437           if (type === '2') queueRequest(event, integer(value(7)), integer(value(16)), value(8), opposite);
 438           else if (type === '1') queueTestRequest(event, value(112), opposite.testRequests);
 439           else describeReject(event, type, value, opposite.carried);
 440         } else if (type === '0') {
 441           answerTestRequests(event, value(112), stream.testRequests);
 442         }
 443       }
 444       events.push(event);
 445     }
 446   }
 447   for (const stream of streams.values()) finishRequests(stream);
 448   return { events, repeatsByNumber, heartbeatBySession, lifecycleBySession };
 449 }

===== src/orderbook.js =====
   1 import { t } from './i18n/index.js';
   2 import { settledAhead } from './summary.js';
   3 import { ZERO, add, agrees, compare, multiply, parse, quotient, subtract, text as format } from './decimal.js';
   4 
   5 const TERMINAL = new Set(['cancelled', 'rejected', 'expired', 'doneForDay']);
   6 const SOURCE_LIMIT = 10;
   7 const ALSO_LIMIT = 20;
   8 const FILL_REASON = 'orderbook.notCheckedFill';
   9 const REFERENCE_REASON = 'orderbook.notCheckedReference';
  10 const TRUNCATED_REASON = 'orderbook.notCheckedTruncated';
  11 
  12 const present = value => value != null && value !== '';
  13 
  14 function executionKey({ executor, orderId }, execId) {
  15   return execId == null || execId === '' ? null : JSON.stringify([executor ?? '', orderId ?? '', execId]);
  16 }
  17 
  18 function requestKey({ statusReqId }) {
  19   return present(statusReqId) ? statusReqId : null;
  20 }
  21 
  22 // The other reports of this group that carry the same execution, in log order.
  23 function duplicates(records) {
  24   const keyed = new Map();
  25   for (const record of records) {
  26     const { order } = record;
  27     if (typeof record.repeats === 'number' || order == null) continue;
  28     if (order.report !== true || order.counts !== true) continue;
  29     const key = executionKey(order, order.execId);
  30     if (key === null) continue;
  31     const numbers = keyed.get(key);
  32     if (numbers) numbers.push(record.number);
  33     else keyed.set(key, [record.number]);
  34   }
  35   const also = new Map();
  36   for (const numbers of keyed.values()) {
  37     if (numbers.length < 2) continue;
  38     // A shared prefix of one extra entry still gives each report twenty peers after omitting itself.
  39     const many = numbers.length > ALSO_LIMIT + 1
  40       ? { first: numbers.slice(0, ALSO_LIMIT + 1), count: numbers.length - 1 } : null;
  41     for (const number of numbers) also.set(number, many ?? numbers.filter(other => other !== number));
  42   }
  43   return also;
  44 }
  45 
  46 // Each status request takes the first later status report of its group that is still free.
  47 function statusAnswers(records) {
  48   const waiting = new Map();
  49   const answers = new Map();
  50   for (const record of records) {
  51     const { order } = record;
  52     if (typeof record.repeats === 'number' || order == null) continue;
  53     const key = requestKey(order);
  54     if (order.kind === 'statusRequest') {
  55       const queue = waiting.get(key);
  56       if (queue) queue.push(record.number);
  57       else waiting.set(key, [record.number]);
  58     } else if (order.kind === 'status') {
  59       const queue = waiting.get(key);
  60       if (!queue?.length) continue;
  61       answers.set(queue.shift(), record.number);
  62     }
  63   }
  64   for (const queue of waiting.values()) for (const number of queue) answers.set(number, null);
  65   return answers;
  66 }
  67 
  68 function executionAmounts({ lastQty, lastPx }) {
  69   const qty = parse(lastQty);
  70   const px = parse(lastPx);
  71   return qty && compare(qty, ZERO) > 0 && px ? { qty, notional: multiply(qty, px) } : null;
  72 }
  73 
  74 function note(walk, number, written) {
  75   const list = walk.notes.get(number);
  76   if (list) list.push(written);
  77   else walk.notes.set(number, [written]);
  78 }
  79 
  80 function finding(walk, number, rule, written, from) {
  81   const item = { rule, tag: null, index: null, text: written, from };
  82   const list = walk.findings.get(number);
  83   if (list) list.push(item);
  84   else walk.findings.set(number, [item]);
  85 }
  86 
  87 function totals(walk, execution, operation) {
  88   walk.qty = operation(walk.qty, execution.qty);
  89   if (walk.numerator !== null) walk.numerator = operation(walk.numerator, execution.notional);
  90 }
  91 
  92 // The executions that still count, in log order; a corrected execution keeps its fill's number.
  93 function source(walk) {
  94   const numbers = [];
  95   for (let fill = walk.firstFill; fill !== null && numbers.length < SOURCE_LIMIT; fill = fill.next) {
  96     numbers.push(fill.number);
  97   }
  98   const parts = walk.base === null ? [] : [t('orderbook.sourceBase', { number: walk.base, quantity: walk.baseQty })];
  99   for (const number of numbers) parts.push(`#${number}`);
 100   let written = parts.join(', ');
 101   if (walk.fillCount > SOURCE_LIMIT) written = t('orderbook.sourceMore', { list: written, count: walk.fillCount - SOURCE_LIMIT });
 102   return { written: written || t('orderbook.noFills'), from: walk.base === null ? numbers : [walk.base, ...numbers] };
 103 }
 104 
 105 function startAgain(walk, record, reason) {
 106   const { cumQty, avgPx } = record.order;
 107   walk.base = record.number;
 108   walk.baseQty = cumQty ?? null;
 109   walk.qty = parse(cumQty);
 110   const price = parse(avgPx);
 111   walk.numerator = walk.qty && price ? multiply(walk.qty, price) : null;
 112   walk.executions.clear();
 113   walk.aheadAliases?.clear();
 114   walk.firstFill = walk.lastActiveFill = null;
 115   walk.fillCount = 0;
 116   note(walk, record.number, t(reason));
 117 }
 118 
 119 // Only active fills are linked; the execution map keeps cancelled references resolvable.
 120 function appendFill(walk, fill) {
 121   fill.prev = walk.lastActiveFill;
 122   fill.next = null;
 123   if (walk.lastActiveFill === null) walk.firstFill = fill;
 124   else walk.lastActiveFill.next = fill;
 125   walk.lastActiveFill = fill;
 126   walk.fillCount += 1;
 127 }
 128 
 129 function removeFill(walk, fill) {
 130   const { prev, next } = fill;
 131   if (prev === null) walk.firstFill = next;
 132   else prev.next = next;
 133   if (next === null) walk.lastActiveFill = prev;
 134   else next.prev = prev;
 135   fill.prev = fill.next = null;
 136   fill.removed = true;
 137   walk.fillCount -= 1;
 138 }
 139 
 140 function countFill(walk, number, key, amounts) {
 141   const execution = { number, ...amounts, removed: amounts === null };
 142   if (key !== null) walk.executions.set(key, execution);
 143   const aliases = walk.aheadAliases?.get(number);
 144   if (aliases) {
 145     for (const alias of aliases) walk.executions.set(alias, execution);
 146     walk.aheadAliases.delete(number);
 147   }
 148   if (amounts !== null) {
 149     appendFill(walk, execution);
 150     totals(walk, execution, add);
 151   }
 152 }
 153 
 154 function applySettledFill(walk, record, key, settlement) {
 155   const { active, qty, px, number } = settlement;
 156   if (active && px === null) {
 157     startAgain(walk, record, FILL_REASON);
 158     return;
 159   }
 160   countFill(walk, record.number, key, active ? { qty, notional: multiply(qty, px) } : null);
 161   note(walk, record.number, t(active ? 'orderbook.correctedAhead' : 'orderbook.cancelledAhead', { number }));
 162 }
 163 
 164 // A reason means the report cannot be applied to the executions we know about.
 165 function applyReport(walk, record, key) {
 166   const { order } = record;
 167   if (order.kind === 'fill') {
 168     const amounts = executionAmounts(order);
 169     if (!amounts) return FILL_REASON;
 170     countFill(walk, record.number, key, amounts);
 171   } else if (order.kind === 'tradeCancel' || order.kind === 'tradeCorrect') {
 172     const execution = walk.executions.get(executionKey(order, order.execRefId));
 173     if (!execution) return REFERENCE_REASON;
 174     if (order.kind === 'tradeCancel') {
 175       if (!execution.removed) {
 176         totals(walk, execution, subtract);
 177         removeFill(walk, execution);
 178       }
 179     } else {
 180       if (!execution.removed) {
 181         const amounts = executionAmounts(order);
 182         if (!amounts) return FILL_REASON;
 183         totals(walk, execution, subtract);
 184         execution.qty = amounts.qty;
 185         execution.notional = amounts.notional;
 186         totals(walk, execution, add);
 187       }
 188       if (key !== null) walk.executions.set(key, execution);
 189     }
 190   }
 191   return null;
 192 }
 193 
 194 function truncates(walk, order) {
 195   const cumQty = parse(order.cumQty);
 196   return cumQty !== null && compare(cumQty, walk.qty) > 0;
 197 }
 198 
 199 function orderQuantity(walk, record) {
 200   const { orderQty } = record.order;
 201   if (present(orderQty)) return { qty: parse(orderQty), raw: orderQty, from: [], changed: false };
 202   if (walk.changedReplace) return { qty: null, raw: null, from: [], changed: true };
 203   const { number, order } = walk.terms;
 204   return { qty: parse(order.orderQty), raw: order.orderQty ?? null, from: [number], changed: false };
 205 }
 206 
 207 function needsOrderQuantity(state, cumQty, leavesQty) {
 208   if (!cumQty) return false;
 209   return state === 'filled' || (state !== null && !TERMINAL.has(state) && leavesQty !== null);
 210 }
 211 
 212 function fillChecks(walk, record, cumQty, avgPx) {
 213   const { order } = record;
 214   const number = record.number;
 215   let provenance = null;
 216   if (cumQty && compare(cumQty, walk.qty) !== 0) {
 217     provenance = source(walk);
 218     finding(walk, number, 'cum_qty',
 219       t('orderbook.cumQty', { cumQty: order.cumQty, total: format(walk.qty), source: provenance.written }), provenance.from);
 220   }
 221   if (!avgPx || walk.numerator === null) return;
 222   if (compare(walk.qty, ZERO) === 0) {
 223     if (compare(avgPx, ZERO) !== 0) {
 224       provenance ??= source(walk);
 225       finding(walk, number, 'avg_px',
 226         t('orderbook.avgPxZero', { avgPx: order.avgPx, source: provenance.written }), provenance.from);
 227     }
 228     return;
 229   }
 230   if (agrees(avgPx, walk.numerator, walk.qty)) return;
 231   provenance ??= source(walk);
 232   const average = quotient(walk.numerator, walk.qty);
 233   finding(walk, number, 'avg_px',
 234     t('orderbook.avgPx', {
 235       avgPx: order.avgPx, average: `${average.rounded ? '≈' : ''}${average.text}`, source: provenance.written,
 236     }),
 237     provenance.from);
 238 }
 239 
 240 function quantityChecks(walk, record, cumQty, leavesQty) {
 241   const { order } = record;
 242   const number = record.number;
 243   const state = order.state ?? null;
 244   if (state === null) return;
 245   const quantity = orderQuantity(walk, record);
 246   if (leavesQty && TERMINAL.has(state)) {
 247     if (compare(leavesQty, ZERO) !== 0) {
 248       finding(walk, number, 'leaves_qty',
 249         t('orderbook.leavesTerminal', { leavesQty: order.leavesQty, status: order.shown?.status }), []);
 250     }
 251   } else if (leavesQty && quantity.qty && cumQty) {
 252     const difference = subtract(quantity.qty, cumQty);
 253     if (compare(leavesQty, difference) !== 0) {
 254       finding(walk, number, 'leaves_qty',
 255         t('orderbook.leavesDifference', {
 256           leavesQty: order.leavesQty, orderQty: quantity.raw, cumQty: order.cumQty, difference: format(difference),
 257         }),
 258         quantity.from);
 259     }
 260   }
 261   if (state === 'filled') {
 262     if (quantity.qty && cumQty && compare(cumQty, quantity.qty) !== 0) {
 263       finding(walk, number, 'status_qty',
 264         t('orderbook.filledCumQty', { cumQty: order.cumQty, orderQty: quantity.raw }), quantity.from);
 265     } else if (leavesQty && compare(leavesQty, ZERO) !== 0) {
 266       finding(walk, number, 'status_qty', t('orderbook.filledLeaves', { leavesQty: order.leavesQty }), []);
 267     }
 268   } else if (state === 'partiallyFilled' && cumQty && compare(cumQty, ZERO) <= 0) {
 269     finding(walk, number, 'status_qty', t('orderbook.partiallyFilled', { cumQty: order.cumQty }), []);
 270   }
 271   if (quantity.changed && needsOrderQuantity(state, cumQty, leavesQty)) {
 272     note(walk, number, t('orderbook.replaceNote'));
 273   }
 274 }
 275 
 276 function check(walk, record, skipFillChecks, skipCumDown) {
 277   const { order } = record;
 278   const cumQty = parse(order.cumQty);
 279   const avgPx = parse(order.avgPx);
 280   const leavesQty = parse(order.leavesQty);
 281   if (!skipFillChecks && walk.qty !== null) fillChecks(walk, record, cumQty, avgPx);
 282   if (!skipCumDown && cumQty && walk.previous?.cumQty && order.kind !== 'tradeCancel' && order.kind !== 'tradeCorrect'
 283       && compare(cumQty, walk.previous.cumQty) < 0) {
 284     finding(walk, record.number, 'cum_down',
 285       t('orderbook.cumDown', { previous: walk.previous.raw, number: walk.previous.number, cumQty: order.cumQty }), [walk.previous.number]);
 286   }
 287   quantityChecks(walk, record, cumQty, leavesQty);
 288 }
 289 
 290 function walkReport(walk, record, ahead) {
 291   const { order } = record;
 292   const key = executionKey(order, order.execId);
 293   if (key !== null) {
 294     if (walk.seen.has(key)) return false;
 295     walk.seen.add(key);
 296   }
 297   const earlyFill = ahead?.earlyReports.get(record.number);
 298   const settlement = ahead?.fills.get(record.number);
 299   const intervening = record.number < walk.pendingThrough;
 300   let skipFillChecks = false;
 301   if (earlyFill !== undefined) {
 302     // Only the farthest outstanding fill matters to the strict-interior test.
 303     walk.pendingThrough = Math.max(walk.pendingThrough, earlyFill);
 304     skipFillChecks = true;
 305     if (walk.qty !== null) {
 306       note(walk, record.number, t(REFERENCE_REASON));
 307       if (order.kind === 'tradeCorrect' && key !== null) {
 308         walk.aheadAliases ??= new Map();
 309         const aliases = walk.aheadAliases.get(earlyFill);
 310         if (aliases) aliases.push(key);
 311         else walk.aheadAliases.set(earlyFill, [key]);
 312       }
 313     }
 314   } else if (settlement) {
 315     skipFillChecks = true;
 316     if (walk.qty !== null) applySettledFill(walk, record, key, settlement);
 317   } else if (walk.qty !== null) {
 318     let reason = applyReport(walk, record, key);
 319     if (reason === null && walk.first && !walk.hadNew && truncates(walk, order)) reason = TRUNCATED_REASON;
 320     if (reason !== null) {
 321       startAgain(walk, record, reason);
 322       skipFillChecks = true;
 323     }
 324   }
 325   walk.first = false;
 326   if (order.kind === 'fill' && settlement?.active !== false) walk.lastFill = record.number;
 327   check(walk, record, skipFillChecks, intervening || Boolean(settlement));
 328   if (!settlement) walk.previous = { number: record.number, cumQty: parse(order.cumQty), raw: order.cumQty };
 329   return true;
 330 }
 331 
 332 function replaceChanged(walk, record) {
 333   if (walk.changedReplace || record.order.kind !== 'replaceRequest') return;
 334   const before = walk.terms.order.orderQty;
 335   const after = record.order.orderQty;
 336   if (!present(before) || !present(after)) return;
 337   const left = parse(before);
 338   const right = parse(after);
 339   walk.changedReplace = left && right ? compare(left, right) !== 0 : before !== after;
 340 }
 341 
 342 // The last walked fill of a FOK order that was filled in part carries the finding.
 343 function fokPartial(walk, terms, qty) {
 344   if (qty === null || walk.lastFill === null) return;
 345   const orderQty = parse(terms.order.orderQty);
 346   if (!orderQty || compare(qty, ZERO) <= 0 || compare(qty, orderQty) >= 0) return;
 347   const provenance = source(walk);
 348   finding(walk, walk.lastFill, 'fok_partial',
 349     t('orderbook.fokPartial', { filled: format(qty), orderQty: terms.order.orderQty }), provenance.from);
 350 }
 351 
 352 function stateOf({ number, order }) {
 353   const word = order.state ?? null;
 354   const rejected = word === 'rejected';
 355   return {
 356     word, shown: order.shown?.status ?? null, asOf: number,
 357     rejReason: rejected ? order.shown?.rejReason ?? null : null,
 358     text: rejected ? order.text ?? null : null,
 359   };
 360 }
 361 
 362 function endedAs(tif, state, qty) {
 363   if (tif !== 'ioc' && tif !== 'fok') return null;
 364   if (state?.word === 'filled') return t('orderbook.filledInFull');
 365   if (qty === null || (state?.word !== 'cancelled' && state?.word !== 'expired')) return null;
 366   const sign = compare(qty, ZERO);
 367   if (sign > 0) return t('orderbook.filledInPart');
 368   return sign === 0 ? t('orderbook.cancelledNoFill') : null;
 369 }
 370 
 371 function readOrder(group, byNumber, ahead) {
 372   const records = group.numbers.map(number => byNumber.get(number));
 373   let firstNew = null;
 374   let firstNonRepeat = null;
 375   for (const record of records) {
 376     if (typeof record.repeats === 'number') continue;
 377     firstNonRepeat ??= record;
 378     if (record.order.kind === 'new') firstNew ??= record;
 379   }
 380   const terms = firstNew ?? firstNonRepeat ?? records[0];
 381   const walk = {
 382     seen: new Set(), executions: new Map(), qty: ZERO, numerator: ZERO, first: true,
 383     firstFill: null, lastActiveFill: null, fillCount: 0,
 384     base: null, baseQty: null, notes: new Map(), findings: new Map(), previous: null,
 385     lastFill: null, terms, changedReplace: false, hadNew: false,
 386     aheadAliases: null, pendingThrough: 0,
 387   };
 388   let lastStateReport = null;
 389   let fallbackStateReport = null;
 390   for (const record of records) {
 391     if (typeof record.repeats === 'number') continue;
 392     const { order } = record;
 393     replaceChanged(walk, record);
 394     if (order.report === true) {
 395       const repeated = order.counts === true && !walkReport(walk, record, ahead);
 396       if (!repeated && order.kind !== 'status') {
 397         if (ahead?.fills.has(record.number)) fallbackStateReport = record;
 398         else lastStateReport = record;
 399       }
 400     }
 401     if (order.kind === 'new') walk.hadNew = true;
 402   }
 403 
 404   const tif = terms.order.tif ?? null;
 405   const stateReport = lastStateReport ?? fallbackStateReport;
 406   const state = stateReport === null ? null : stateOf(stateReport);
 407   const { qty, numerator, base } = walk;
 408   if (tif === 'fok') fokPartial(walk, terms, qty);
 409   let findings = 0;
 410   for (const record of records) {
 411     findings += (record.findings?.length ?? 0) + (walk.findings.get(record.number)?.length ?? 0);
 412   }
 413   return {
 414     order: {
 415       ids: [...group.clOrdIds, ...group.orderIds], sessions: group.sessions, numbers: group.numbers,
 416       terms: terms.number, state, tif,
 417       ended: endedAs(tif, state, qty), filled: qty === null ? null : format(qty),
 418       avgPx: qty === null || numerator === null ? null : quotient(numerator, qty),
 419       base, findings,
 420     },
 421     findings: walk.findings,
 422     notes: walk.notes,
 423     also: duplicates(records),
 424     answers: statusAnswers(records),
 425   };
 426 }
 427 
 428 /** Read the order book from grouped reader-neutral facts, without changing either input. */
 429 export function orderBook(decoded, groups) {
 430   const ahead = settledAhead(decoded);
 431   const byNumber = new Map(decoded.map(record => [record.number, record]));
 432   const orders = [];
 433   const findings = new Map();
 434   const notes = new Map();
 435   const also = new Map();
 436   const answers = new Map();
 437   for (const group of groups) {
 438     const read = readOrder(group, byNumber, ahead);
 439     orders.push(read.order);
 440     for (const [number, list] of read.findings) findings.set(number, list);
 441     for (const [number, list] of read.notes) notes.set(number, list);
 442     for (const [number, list] of read.also) also.set(number, list);
 443     for (const [request, answer] of read.answers) answers.set(request, answer);
 444   }
 445   return { orders, findings, notes, also, answers };
 446 }

===== src/orders.js =====
   1 function root(node) {
   2   if (node.parent !== null) node.parent = root(node.parent);
   3   return node.parent ?? node;
   4 }
   5 
   6 function union(left, right) {
   7   let a = root(left);
   8   let b = root(right);
   9   if (a === b) return;
  10   if (a.size < b.size) [a, b] = [b, a];
  11   b.parent = a;
  12   a.size += b.size;
  13 }
  14 
  15 function mapFor(index, key) {
  16   let map = index.get(key);
  17   if (!map) {
  18     map = new Map();
  19     index.set(key, map);
  20   }
  21   return map;
  22 }
  23 
  24 /** Group by session/client-scoped ClOrdIDs and executor-scoped OrderIDs. */
  25 export function orderGroups(decoded) {
  26   const clientNodesBySession = new Map();
  27   const orderNodes = new Map();
  28   const sessionRanks = new Map();
  29   const messages = [];
  30 
  31   for (const { number, order, session: recordSession } of decoded) {
  32     const session = recordSession ?? '';
  33     // A session can first appear in a message that does not belong to an order.
  34     if (!sessionRanks.has(session)) sessionRanks.set(session, sessionRanks.size);
  35     if (order == null) continue;
  36     const { clOrdId, origClOrdId, orderId, client, executor } = order;
  37     const nodes = [];
  38     for (const [value, isOrderId] of [[clOrdId, false], [origClOrdId, false], [orderId, true]]) {
  39       if (value == null || value === '') continue;
  40       const partyNodes = isOrderId ? mapFor(orderNodes, executor ?? '')
  41         : mapFor(mapFor(clientNodesBySession, session), client ?? '');
  42       let node = partyNodes.get(value);
  43       if (!node) {
  44         node = { value, isOrderId, parent: null, size: 1 };
  45         partyNodes.set(value, node);
  46       }
  47       if (nodes.length > 0) union(nodes[0], node);
  48       nodes.push(node);
  49     }
  50     if (nodes.length > 0) messages.push({ number, session, nodes });
  51   }
  52 
  53   // A late message can join earlier orders. Replay only after roots are final
  54   // so group and identifier order follow the original order messages.
  55   const groups = new Map();
  56   for (const { number, session, nodes } of messages) {
  57     const key = root(nodes[0]);
  58     let group = groups.get(key);
  59     if (!group) {
  60       group = { clOrdIds: new Set(), orderIds: new Set(), sessions: new Set(), numbers: [] };
  61       groups.set(key, group);
  62     }
  63     group.sessions.add(session);
  64     group.numbers.push(number);
  65     for (const { isOrderId, value } of nodes) {
  66       (isOrderId ? group.orderIds : group.clOrdIds).add(value);
  67     }
  68   }
  69   const bySessionRank = (a, b) => sessionRanks.get(a) - sessionRanks.get(b);
  70   return Array.from(groups.values(), ({ clOrdIds, orderIds, sessions, numbers }) => ({
  71     clOrdIds: [...clOrdIds], orderIds: [...orderIds], sessions: [...sessions].sort(bySessionRank), numbers,
  72   }));
  73 }
  74 
  75 /** Prefer the group containing the message number, then the first exact ID match. */
  76 export function findOrder(groups, id, number) {
  77   if (number != null) {
  78     const group = groups.find(({ numbers }) => numbers.includes(number));
  79     if (group) return group;
  80   }
  81   return groups.find(({ clOrdIds, orderIds }) => clOrdIds.includes(id) || orderIds.includes(id)) ?? null;
  82 }

===== src/facts.js =====
   1 import { executionKind } from './execution.js';
   2 import { linkedFields, shownValueOf, valueOf } from './core.js';
   3 
   4 const orderIdTags = [11, 37, 41];
   5 const requestKinds = new Map([
   6   ['D', 'new'], ['F', 'cancelRequest'], ['G', 'replaceRequest'], ['9', 'cancelReject'], ['H', 'statusRequest'],
   7 ]);
   8 const reportKinds = new Map([
   9   ['Fill', 'fill'], ['TradeCancel', 'tradeCancel'], ['TradeCorrect', 'tradeCorrect'],
  10   ['OrderStatus', 'status'], ['Acknowledgement', 'acknowledgement'],
  11   ['Cancelled', 'cancelled'], ['Replaced', 'replaced'],
  12 ]);
  13 const sides = new Map([
  14   ['1', 'buy'], ['2', 'sell'], ['3', 'buy'], ['4', 'sell'], ['5', 'sell'], ['6', 'sell'],
  15 ]);
  16 
  17 const orderStates = new Map([
  18   ['0', 'new'], ['1', 'partiallyFilled'], ['2', 'filled'], ['3', 'doneForDay'], ['4', 'cancelled'],
  19   ['5', 'replaced'], ['6', 'pendingCancel'], ['7', 'stopped'], ['8', 'rejected'], ['9', 'suspended'],
  20   ['A', 'pendingNew'], ['B', 'calculated'], ['C', 'expired'], ['D', 'acceptedForBidding'], ['E', 'pendingReplace'],
  21 ]);
  22 const timeInForce = new Map([['3', 'ioc'], ['4', 'fok']]);
  23 
  24 /** Project the reader-neutral facts of a decoded FIX message without mutating it. */
  25 export function facts(message) {
  26   const value = tag => valueOf(message, tag);
  27   const shown = tag => shownValueOf(message, tag);
  28   const time = value(52);
  29   const from = value(49);
  30   const to = value(56);
  31   const account = value(1);
  32   const head = { time: time?.slice(time.indexOf('-') + 1) ?? null, from, to, seq: value(34) };
  33   const filterValues = {
  34     account, senderCompId: from, senderSubId: value(50), targetCompId: to, targetSubId: value(57),
  35   };
  36   const links = linkedFields(message);
  37 
  38   const type = value(35);
  39   const report = type === '8';
  40   // Logon, Heartbeat and Reject never describe an order, even if they carry identifiers.
  41   const sessionOnly = type === 'A' || type === '0' || type === '3';
  42   const orderWithoutIds = report || type === 'D' || type === 'H';
  43   if (sessionOnly || (!orderWithoutIds && !orderIdTags.some(tag => value(tag) !== null))) {
  44     return { head, order: null, filterValues, ...links };
  45   }
  46 
  47   const reversed = report || type === '9';
  48   const clOrdId = value(11);
  49   let origClOrdId = value(41);
  50   const rawOrderId = value(37);
  51   let orderId = rawOrderId === 'NONE' ? null : rawOrderId;
  52   if (!report && !requestKinds.has(type)) {
  53     // Attach other message types to one order without making them links between orders.
  54     if (clOrdId) origClOrdId = orderId = null;
  55     else if (origClOrdId) orderId = null;
  56   }
  57   const order = {
  58     kind: (report ? reportKinds.get(executionKind(message)) : requestKinds.get(type)) ?? 'other',
  59     report,
  60     client: reversed ? to : from,
  61     executor: reversed ? from : to,
  62     clOrdId, origClOrdId, orderId,
  63     execId: value(17), execRefId: value(19), symbol: value(55), side: sides.get(value(54)) ?? null,
  64     orderQty: value(38), price: value(44), lastQty: value(32), lastPx: value(31),
  65     cumQty: value(14), leavesQty: value(151), avgPx: value(6), account,
  66     state: orderStates.get(value(39)) ?? null, tif: timeInForce.get(value(59)) ?? null,
  67     statusReqId: value(790), text: value(58),
  68     shown: { side: shown(54), type: shown(40), status: shown(39), rejReason: shown(103) },
  69     counts: message.supported === true && (message.repeats === null || message.repeats === undefined),
  70   };
  71   return { head, order, filterValues, ...links };
  72 }

===== src/execution.js =====
   1 import { t } from './i18n/index.js';
   2 import { valueOf } from './core.js';
   3 
   4 /** Classify a FIX ExecutionReport using the first raw value of each tag. */
   5 export function executionKind(message, { stableName = false } = {}) {
   6   const value = tag => valueOf(message, tag);
   7   const version = value(8);
   8   const execType = value(150);
   9 
  10   if (version === 'FIX.4.2') {
  11     const transType = value(20);
  12     if (transType === '1') return 'TradeCancel';
  13     if (transType === '2') return 'TradeCorrect';
  14     if (transType === '3') return 'OrderStatus';
  15     if (execType === '1' || execType === '2') return 'Fill';
  16   } else if (version === 'FIX.4.4') {
  17     if (execType === 'H') return 'TradeCancel';
  18     if (execType === 'G') return 'TradeCorrect';
  19     if (execType === 'I') return 'OrderStatus';
  20     if (execType === 'F') return 'Fill';
  21   }
  22 
  23   if (execType === '0') return 'Acknowledgement';
  24   if (execType === '4') return 'Cancelled';
  25   if (execType === '5') return 'Replaced';
  26   // These legacy names identify timeline events, not localized display prose.
  27   if (stableName) return execType === null ? 'ExecutionReport (no ExecType)' : `ExecutionReport (ExecType ${execType})`;
  28   return execType === null ? t('execution.noExecType') : t('execution.execType', { execType });
  29 }

===== src/summary.js =====
   1 import { ZERO, add, compare, isDecimal, multiply, parse, text } from './decimal.js';
   2 
   3 function isNonDecimal(value) {
   4   return value != null && value !== '' && !isDecimal(value);
   5 }
   6 
   7 function hasNonDecimalFigures({ lastQty, lastPx }) {
   8   return isNonDecimal(lastQty) || isNonDecimal(lastPx);
   9 }
  10 
  11 /** Count visible fill and correction reports excluded for non-decimal syntax, including resends. */
  12 export function leftOutFills(decoded, shown) {
  13   let count = 0;
  14   for (const { number, supported, order } of decoded) {
  15     if (supported === false || (shown !== undefined && !shown.has(number))) continue;
  16     if ((order?.kind === 'fill' || order?.kind === 'tradeCorrect') && hasNonDecimalFigures(order)) count += 1;
  17   }
  18   return count;
  19 }
  20 
  21 // A fill and every report naming it share this executor/OrderID namespace.
  22 function executionIndex() {
  23   const executors = new Map();
  24   return ({ executor, orderId }, create = false) => {
  25     const executorId = executor ?? '';
  26     const id = orderId ?? '';
  27     let orders = executors.get(executorId);
  28     if (!orders && create) executors.set(executorId, orders = new Map());
  29     let reports = orders?.get(id);
  30     if (!reports && create) orders.set(id, reports = new Map());
  31     return reports;
  32   };
  33 }
  34 
  35 const adjusts = kind => kind === 'tradeCancel' || kind === 'tradeCorrect';
  36 
  37 function replayExecutions(decoded, ahead) {
  38   const executions = [];
  39   const unmatchedNumbers = [];
  40   const indexed = executionIndex();
  41 
  42   // Index fills first, then replay adjustments in log order. The order-book
  43   // projection needs only fills whose keys could affect one of those reports.
  44   for (const fillPass of [true, false]) {
  45     for (const { number, order } of (fillPass ? decoded : ahead?.adjustments ?? decoded)) {
  46       if (order?.counts !== true) continue;
  47       const { kind, execId, execRefId, lastQty, lastPx, symbol, side } = order;
  48       if (fillPass ? kind !== 'fill' : !adjusts(kind)) continue;
  49       if (fillPass && ahead && (!execId || !ahead.wanted(order)?.has(execId))) continue;
  50       const leftOut = kind !== 'tradeCancel' && hasNonDecimalFigures(order);
  51       if (kind === 'fill' && leftOut) continue;
  52 
  53       let reports = indexed(order);
  54       if (execId && reports?.has(execId)) continue;
  55 
  56       function remember(execution) {
  57         if (!execId) return;
  58         reports ??= indexed(order, true);
  59         reports.set(execId, execution);
  60       }
  61 
  62       if (kind !== 'fill') {
  63         const execution = execRefId ? reports?.get(execRefId) : undefined;
  64         if (execution) {
  65           let changed = false;
  66           if (kind === 'tradeCancel') {
  67             if (execution.active) {
  68               execution.active = false;
  69               remember(execution);
  70               changed = true;
  71             }
  72           } else if (!execution.active) {
  73             // Publish the correction's alias even if its figures are unusable.
  74             remember(execution);
  75           } else {
  76             if (leftOut) continue;
  77             const qty = parse(lastQty);
  78             if (qty === null || compare(qty, ZERO) <= 0) continue;
  79             execution.qty = qty;
  80             execution.px = parse(lastPx);
  81             remember(execution);
  82             changed = true;
  83           }
  84           if (ahead && execution.isFill && number < execution.number) {
  85             ahead.earlyReports.set(number, execution.number);
  86             if (changed) {
  87               // Snapshot now: later reports still mutate the shared execution.
  88               const { active, qty, px } = execution;
  89               ahead.fills.set(execution.number, { active, qty, px, number });
  90             }
  91           }
  92           continue;
  93         }
  94         if (!ahead) unmatchedNumbers.push(number);
  95         // Reserve the key for resend detection, even if there is no execution to reference.
  96         remember(null);
  97         if (kind === 'tradeCancel' || leftOut) continue;
  98       }
  99 
 100       const qty = parse(lastQty);
 101       if (!symbol || !side || qty === null || compare(qty, ZERO) <= 0) continue;
 102 
 103       // All aliases share one record, so cancellation deactivates them together.
 104       const execution = { number, symbol, side, qty, px: parse(lastPx), active: true };
 105       if (ahead) execution.isFill = fillPass;
 106       else executions.push(execution);
 107       remember(execution);
 108     }
 109   }
 110   // Unmatched corrections can add executions during the second pass.
 111   if (!ahead) executions.sort((a, b) => a.number - b.number);
 112   return { executions, unmatchedNumbers };
 113 }
 114 
 115 /** Project the shared replay onto reports that reach a fill later in the log. */
 116 export function settledAhead(decoded) {
 117   let ahead = null;
 118   for (const record of decoded) {
 119     const { order } = record;
 120     if (order?.counts !== true || !adjusts(order.kind)) continue;
 121     ahead ??= { adjustments: [], wanted: executionIndex(), earlyReports: new Map(), fills: new Map() };
 122     ahead.adjustments.push(record);
 123     // ExecID also matters: a fill carrying it takes precedence over this report.
 124     if (!order.execId && !order.execRefId) continue;
 125     const keys = ahead.wanted(order, true);
 126     if (order.execId) keys.set(order.execId, true);
 127     if (order.execRefId) keys.set(order.execRefId, true);
 128   }
 129   if (!ahead) return null;
 130   replayExecutions(decoded, ahead);
 131   const { earlyReports, fills } = ahead;
 132   return fills.size ? { earlyReports, fills } : null;
 133 }
 134 
 135 function emptySide() {
 136   return { orders: 0, orderedQty: ZERO, fills: 0, filledQty: ZERO, notional: ZERO, pricedQty: ZERO };
 137 }
 138 
 139 /** A public side: the exact sums as their text, the counts as numbers. */
 140 function sideRecord({ orders, orderedQty, fills, filledQty, notional, pricedQty }) {
 141   return { orders, orderedQty: text(orderedQty), fills, filledQty: text(filledQty),
 142     notional: text(notional), pricedQty: text(pricedQty) };
 143 }
 144 
 145 /** Replay the whole log, then summarize contributions from visible message numbers. */
 146 export function tradeSummary(decoded, shown) {
 147   const { executions, unmatchedNumbers } = replayExecutions(decoded);
 148   const visible = number => shown === undefined || shown.has(number);
 149   const bySymbol = new Map();
 150 
 151   function totalsFor(symbol, side) {
 152     let row = bySymbol.get(symbol);
 153     if (!row) {
 154       row = { symbol, buy: emptySide(), sell: emptySide() };
 155       bySymbol.set(symbol, row);
 156     }
 157     return row[side];
 158   }
 159 
 160   for (const { number, order } of decoded) {
 161     if (order?.counts !== true || order.kind !== 'new' || !visible(number)) continue;
 162     const { symbol, side, orderQty } = order;
 163     if (!symbol || !side) continue;
 164     const totals = totalsFor(symbol, side);
 165     totals.orders += 1;
 166     const orderedQty = parse(orderQty);
 167     if (orderedQty !== null) totals.orderedQty = add(totals.orderedQty, orderedQty);
 168   }
 169 
 170   for (const { number, symbol, side, qty, px, active } of executions) {
 171     if (!active || !visible(number)) continue;
 172     const totals = totalsFor(symbol, side);
 173     totals.fills += 1;
 174     totals.filledQty = add(totals.filledQty, qty);
 175     if (px !== null) {
 176       totals.notional = add(totals.notional, multiply(qty, px));
 177       totals.pricedQty = add(totals.pricedQty, qty);
 178     }
 179   }
 180 
 181   const rows = [...bySymbol.keys()].sort().map(symbol => {
 182     const { buy, sell } = bySymbol.get(symbol);
 183     return { symbol, buy: sideRecord(buy), sell: sideRecord(sell) };
 184   });
 185   const unmatched = unmatchedNumbers.filter(visible).length;
 186   return { rows, unmatched };
 187 }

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
