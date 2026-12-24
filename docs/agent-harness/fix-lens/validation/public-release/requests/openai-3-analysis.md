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

YOUR ANGLE: the whole scope, part 3 of 3: the analysis of the decoded messages, the texts in both languages, and the build tool.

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
   1 import { t, tn } from './i18n/index.js';
   2 import { buildTimeline } from './timeline.js';
   3 import { identityOf, valueOf } from './core.js';
   4 
   5 function readMessage(message) {
   6   const { number } = message;
   7   const value = tag => valueOf(message, tag) ?? '';
   8   const end = (comp, sub, loc) => ({ compId: value(comp), subId: value(sub), locationId: value(loc) });
   9   const sender = end(49, 50, 142);
  10   const target = end(56, 57, 143);
  11   const senderKey = JSON.stringify(Object.values(sender));
  12   const targetKey = JSON.stringify(Object.values(target));
  13   const beginString = value(8);
  14   const compIds = [sender.compId, target.compId];
  15   return {
  16     number, message, sender, target, senderKey, beginString, compIds,
  17     pairKey: JSON.stringify([beginString, ...[...compIds].sort()]),
  18     fullKey: JSON.stringify([senderKey, targetKey].sort()),
  19     seq: value(34), logon: value(35) === 'A', possDup: value(43) === 'Y', time: value(52),
  20   };
  21 }
  22 
  23 // Update the predecessor only for eligible messages, including those that break the stream.
  24 function advance(streams, key, seq) {
  25   const expected = streams.get(key);
  26   streams.set(key, seq + 1n);
  27   return expected !== undefined && expected !== seq ? 1 : 0;
  28 }
  29 
  30 function sequenceBreaks(messages) {
  31   const compStreams = new Map();
  32   const subStreams = new Map();
  33   const breaks = { comp: 0, sub: 0 };
  34   const seen = new Set();
  35   for (const { seq, possDup, sender, senderKey, fullKey, message } of messages) {
  36     if (possDup || seq === '' || /\D/.test(seq)) continue;
  37     // Identical fields imply the same endpoints under either candidate rule.
  38     const key = identityOf(message);
  39     if (seen.has(key)) continue;
  40     seen.add(key);
  41     const number = BigInt(seq);
  42     breaks.comp += advance(compStreams, sender.compId, number);
  43     breaks.sub += advance(subStreams, JSON.stringify([fullKey, senderKey]), number);
  44   }
  45   return breaks;
  46 }
  47 
  48 function resolveRule(messages, chosen) {
  49   if (chosen === 'comp' || chosen === 'sub') {
  50     const text = t(chosen === 'sub' ? 'sessions.choseSub' : 'sessions.choseComp');
  51     return { rule: chosen, basis: 'chosen', breaks: null, text };
  52   }
  53   if (messages.every(message => message.fullKey === messages[0].fullKey)) {
  54     return { rule: 'comp', basis: 'single', breaks: null, text: '' };
  55   }
  56   const logons = messages.filter(message => message.logon);
  57   if (logons.length > 0) {
  58     const split = logons.some(message => message.fullKey !== logons[0].fullKey);
  59     const text = t(split ? 'sessions.logonsSplit' : 'sessions.logonsSame');
  60     return { rule: split ? 'sub' : 'comp', basis: 'logons', breaks: null, text };
  61   }
  62   const breaks = sequenceBreaks(messages);
  63   const split = breaks.sub < breaks.comp;
  64   const text = [
  65     t('sessions.noLogon'), tn('sessions.breaksComp', breaks.comp), tn('sessions.breaksSub', breaks.sub),
  66     t(split ? 'sessions.eachOwn' : 'sessions.oneSession'),
  67   ].join(' ');
  68   return { rule: split ? 'sub' : 'comp', basis: 'sequence', breaks, text };
  69 }
  70 
  71 const compEnd = ({ compId }) => ({ compId, subId: '', locationId: '' });
  72 
  73 function createSession(id, { pairKey, beginString, sender, target }, split) {
  74   return {
  75     id, pair: pairKey, beginString, a: split ? sender : compEnd(sender), b: split ? target : compEnd(target),
  76     count: { ab: 0, ba: 0 }, first: null, last: null, gaps: 0, tooLow: 0, resends: 0,
  77     rejects: 0, restarts: 0, late: 0, cleanEnd: false, heartbeat: null,
  78   };
  79 }
  80 
  81 export function composeSessions(messages, chosen = {}) {
  82   const log = messages.map(readMessage);
  83   const byPair = new Map();
  84   for (const message of log) {
  85     if (!byPair.has(message.pairKey)) byPair.set(message.pairKey, []);
  86     byPair.get(message.pairKey).push(message);
  87   }
  88   const pairs = [];
  89   const rules = new Map();
  90   for (const [key, group] of byPair) {
  91     const { beginString, compIds } = group[0];
  92     const decision = resolveRule(group, chosen[key]);
  93     pairs.push({ key, beginString, compIds, ...decision });
  94     rules.set(key, decision.rule);
  95   }
  96 
  97   // Keep numbering independent of pair traversal: sessions can interleave across pairs.
  98   const found = [];
  99   const bySession = new Map();
 100   const of = new Map();
 101   for (const message of log) {
 102     const { pairKey, fullKey, sender, senderKey, number, time } = message;
 103     const split = rules.get(pairKey) === 'sub';
 104     const key = split ? JSON.stringify([pairKey, fullKey]) : pairKey;
 105     if (!bySession.has(key)) {
 106       const session = createSession(found.length + 1, message, split);
 107       found.push(session);
 108       bySession.set(key, { session, firstSenderKey: senderKey });
 109     }
 110     const { session, firstSenderKey } = bySession.get(key);
 111     const sameEnd = split ? senderKey === firstSenderKey : sender.compId === session.a.compId;
 112     const direction = sameEnd ? 'ab' : 'ba';
 113     session.count[direction] += 1;
 114     if (time !== '') {
 115       session.first ??= time;
 116       session.last = time;
 117     }
 118     of.set(number, { session: session.id, direction });
 119   }
 120   return { pairs, sessions: found, of };
 121 }
 122 
 123 export function applySessionSummaries(sessions, { heartbeatBySession, lifecycleBySession }) {
 124   for (const session of sessions) {
 125     const { sawLogon, firstInterval, unreadable, late } = heartbeatBySession.get(session.id);
 126     let note = null;
 127     if (!sawLogon) note = t('sessions.noLogonInLog');
 128     else if (firstInterval === null) note = t('sessions.noInterval');
 129     else if (unreadable > 0) note = tn('sessions.unreadable', unreadable);
 130     session.heartbeat = { interval: firstInterval === null ? null : Number(firstInterval), note };
 131     session.late = late;
 132     const { lastType, restarts } = lifecycleBySession.get(session.id);
 133     session.cleanEnd = lastType.ab === '5' && lastType.ba === '5';
 134     session.restarts = restarts;
 135   }
 136 }
 137 
 138 export function sessions(messages, chosen = {}) {
 139   const composition = composeSessions(messages, chosen);
 140   applySessionSummaries(composition.sessions, buildTimeline(messages, composition));
 141   return composition;
 142 }

===== src/timeline.js =====
   1 import { t } from './i18n/index.js';
   2 import { enumName, lookup } from './dictionary.js';
   3 import { executionKind } from './execution.js';
   4 import { composeSessions } from './sessions.js';
   5 import { identityOf, valueOf } from './core.js';
   6 
   7 // Keep timeline labels independent of dictionary enum names.
   8 const SESSION_NAMES = {
   9   A: 'Logon', 5: 'Logout', 0: 'Heartbeat', 1: 'TestRequest',
  10   2: 'ResendRequest', 3: 'SessionReject', j: 'BusinessReject',
  11 };
  12 
  13 const ORDER_NAMES = {
  14   D: 'NewOrder', F: 'CancelRequest', G: 'ReplaceRequest', 9: 'CancelReject', H: 'OrderStatusRequest',
  15 };
  16 
  17 function integer(value) {
  18   return !value || /\D/.test(value) ? null : BigInt(value);
  19 }
  20 
  21 function describeReject(event, type, value, carried) {
  22   const parts = [];
  23   const refSeq = integer(value(45));
  24   if (refSeq !== null) {
  25     const reference = carried.get(refSeq);
  26     if (reference) {
  27       event.refNumber = reference.number;
  28       parts.push(t('timeline.rejects', { number: reference.number, name: reference.name }));
  29     } else {
  30       parts.push(t('timeline.rejectsMissing', { number: refSeq }));
  31     }
  32   }
  33 
  34   const version = value(8);
  35   if (type === '3') {
  36     const tag = value(371);
  37     if (tag) {
  38       const number = integer(tag);
  39       const name = number === null ? null : lookup(version, number)?.name;
  40       parts.push(name ? t('timeline.tagNamed', { tag, name }) : t('timeline.tag', { tag }));
  41     }
  42   } else {
  43     const msgType = value(372);
  44     if (msgType) parts.push(t('timeline.messageType', { type: msgType }));
  45   }
  46   const reasonTag = type === '3' ? 373 : 380;
  47   const reason = value(reasonTag);
  48   if (reason) parts.push(t('timeline.reason', { reason: enumName(version, reasonTag, reason) ?? reason }));
  49   const text = value(58);
  50   if (text) parts.push(text);
  51   event.detail = parts.length ? parts.join('; ') : null;
  52 }
  53 
  54 // Work with inclusive runs, never with one entry per requested number.
  55 function mergeRuns(runs) {
  56   runs.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  57   const merged = [];
  58   for (const [from, to] of runs) {
  59     const last = merged[merged.length - 1];
  60     if (!last || from > last[1] + 1n) merged.push([from, to]);
  61     else if (to > last[1]) last[1] = to;
  62   }
  63   return merged;
  64 }
  65 
  66 // Both inputs are sorted, merged runs. Retain a cut if it may span the next run too.
  67 function subtractRuns(runs, cuts) {
  68   const remaining = [];
  69   let i = 0;
  70   for (const [from, to] of runs) {
  71     let cursor = from;
  72     while (i < cuts.length && cuts[i][0] <= to) {
  73       const [start, end] = cuts[i];
  74       if (end >= cursor) {
  75         if (start > cursor) remaining.push([cursor, start - 1n]);
  76         cursor = end + 1n;
  77       }
  78       if (end >= to) break;
  79       i += 1;
  80     }
  81     if (cursor <= to) remaining.push([cursor, to]);
  82   }
  83   return remaining;
  84 }
  85 
  86 function queueRequest(event, begin, end, version, opposite) {
  87   if (begin === null || begin <= 0n || end === null || (end > 0n && end < begin)) {
  88     event.detail = t('timeline.badRange');
  89     return;
  90   }
  91   const latest = end === 0n ||
  92     (end === 999999n && (version === 'FIX.4.0' || version === 'FIX.4.1' || version === 'FIX.4.2'));
  93   const to = latest ? (opposite.highest > begin ? opposite.highest : begin) : end;
  94   opposite.pending.push({ event, begin, end, to, latest, resents: [], fills: [] });
  95 }
  96 
  97 function finishRequests(stream) {
  98   const numbers = runs => runs.map(([from, to]) => [Number(from), Number(to)]);
  99   for (const { event, begin, end, to, latest, resents, fills } of stream.pending) {
 100     const resent = mergeRuns(resents);
 101     const gapFilled = subtractRuns(mergeRuns(fills), resent);
 102     const unanswered = subtractRuns(subtractRuns([[begin, to]], resent), gapFilled);
 103     const parts = [t(latest ? 'timeline.askedLatest' : 'timeline.asked', { begin, end: to })];
 104     for (const [key, runs] of [['timeline.resent', resent], ['timeline.gapFilled', gapFilled], ['timeline.notAnswered', unanswered]]) {
 105       if (runs.length) parts.push(t(key, { runs: runs.map(([lo, hi]) => lo === hi ? `${lo}` : `${lo}-${hi}`).join(', ') }));
 106     }
 107     event.detail = parts.join('; ');
 108     event.resend = {
 109       begin: Number(begin), end: Number(end), to: Number(to),
 110       resent: numbers(resent), gapFilled: numbers(gapFilled), unanswered: numbers(unanswered),
 111     };
 112   }
 113   stream.pending.length = 0;
 114 }
 115 
 116 function recordAnswer(pending, seq, last, isGapFill) {
 117   for (const request of pending) {
 118     if (seq < request.begin || seq > request.to) continue;
 119     if (isGapFill) request.fills.push([seq, last < request.to ? last : request.to]);
 120     else request.resents.push([seq, seq]);
 121   }
 122 }
 123 
 124 // Round-trip through ISO to reject dates JavaScript would otherwise normalize.
 125 function utcMilliseconds(value) {
 126   const match = /^(\d{4})(\d{2})(\d{2})-(\d{2}:\d{2}:\d{2})(\.\d{3})?(?![\s\S])/.exec(value);
 127   if (!match) return null;
 128   const [, year, month, day, clock, fraction = '.000'] = match;
 129   const iso = `${year}-${month}-${day}T${clock}${fraction}Z`;
 130   const ms = Date.parse(iso);
 131   return Number.isFinite(ms) && new Date(ms).toISOString() === iso ? ms : null;
 132 }
 133 
 134 function checkHeartbeat(stats, stream, common, type, value, ms) {
 135   const { sendingTime, sender } = common;
 136   const previous = stream.lastTime;
 137   // Even an unreadable SendingTime is the predecessor of the next message.
 138   stream.lastTime = { text: sendingTime, ms };
 139   if (ms === null) stats.unreadable += 1;
 140   if (type === 'A') {
 141     const interval = integer(value(108));
 142     stats.sawLogon = true;
 143     stats.activeInterval = interval > 0n ? interval : null;
 144     stats.firstInterval ??= stats.activeInterval;
 145     return null;
 146   }
 147   const interval = stats.activeInterval;
 148   if (interval === null || ms === null || !previous || previous.ms === null ||
 149       BigInt(ms - previous.ms) <= interval * 1200n) return null;
 150   stats.late += 1;
 151   const detail = t('timeline.late', {
 152     sender, from: previous.text.slice(9), to: sendingTime.slice(9), interval,
 153   });
 154   return { ...common, kind: 'session', name: 'HeartbeatLate', detail };
 155 }
 156 
 157 function restartDetail(seq, expected, resetsNumbers, resetFlag, previousDay, day) {
 158   const parts = [t('timeline.restart')];
 159   if (resetsNumbers) parts.push(t('timeline.backToOne'));
 160   else if (seq !== null && expected !== undefined) {
 161     parts.push(seq === expected ? t('timeline.continued') : t('timeline.wentTo', { seq, expected }));
 162   }
 163   if (resetFlag) parts.push(t('timeline.resetFlag'));
 164   if (resetsNumbers && previousDay !== null && day !== null && day > previousDay) parts.push(t('timeline.dailyReset'));
 165   return parts.join('; ');
 166 }
 167 
 168 function trackLifecycle(state, common, type, direction, day) {
 169   const previous = state.previous;
 170   const reply = type === 'A' && previous?.type === 'A' && previous.direction !== direction && !previous.reply;
 171   state.previous = { type, direction, reply, day, number: common.number };
 172   state.lastType[direction] = type;
 173   if (type !== 'A' || !previous || reply) return null;
 174   state.restarts += 1;
 175   return previous;
 176 }
 177 
 178 function queueTestRequest(event, id, waiting) {
 179   if (!id) {
 180     event.detail = t('timeline.noTestReqId');
 181     return;
 182   }
 183   event.detail = t('timeline.testNotAnswered');
 184   if (!waiting.has(id)) waiting.set(id, []);
 185   waiting.get(id).push(event);
 186 }
 187 
 188 function answerTestRequests(event, id, waiting) {
 189   const requests = waiting.get(id);
 190   if (!requests) return;
 191   event.detail = t('timeline.answers', { number: requests[0].number });
 192   for (const request of requests) request.detail = t('timeline.answeredBy', { number: event.number });
 193   waiting.delete(id);
 194 }
 195 
 196 /** Build ordered FIX events with sequence state local to each session and direction. */
 197 export function timeline(messages, found = composeSessions(messages)) {
 198   return buildTimeline(messages, found).events;
 199 }
 200 
 201 /** Collect repeat links even for messages with no event of their own. */
 202 export function buildTimeline(messages, found) {
 203   const events = [];
 204   const repeatsByNumber = new Map();
 205   const heartbeatBySession = new Map();
 206   const lifecycleBySession = new Map();
 207   const streams = new Map();
 208   function streamFor(session, direction) {
 209     const key = `${session}:${direction}`;
 210     if (!streams.has(key)) {
 211       streams.set(key, {
 212         expected: undefined, carried: new Map(), firstByFields: new Map(), highest: 0n, pending: [],
 213         lastTime: null, testRequests: new Map(),
 214       });
 215     }
 216     return streams.get(key);
 217   }
 218   for (const message of messages) {
 219     const value = tag => valueOf(message, tag);
 220     const type = value(35);
 221     const seqNum = value(34);
 222     const { session, direction } = found.of.get(message.number);
 223     const common = {
 224       number: message.number, sendingTime: value(52), sender: value(49), target: value(56), seqNum,
 225       clOrdId: null, orderId: null, origClOrdId: null, execRefId: null, session, repeats: null,
 226     };
 227     const isGapFill = type === '4' && value(123) === 'Y';
 228     const stream = streamFor(session, direction);
 229     const identity = identityOf(message);
 230     let repeats = stream.firstByFields.get(identity) ?? null;
 231     let detail = null;
 232 
 233     // Copies bypass sequence tracking, including Logon restarts. Their identity survives restarts.
 234     if (repeats === null) stream.firstByFields.set(identity, message.number);
 235     const seq = repeats === null ? integer(seqNum) : null;
 236     const expectedBefore = stream.expected;
 237     const possDup = value(43) === 'Y';
 238     const resetFlag = type === 'A' && value(141) === 'Y';
 239     const resetsNumbers = type === 'A' && seq !== null && !possDup && (seq === 1n || resetFlag);
 240     if (seq !== null) {
 241       const seen = expectedBefore !== undefined;
 242       if (resetsNumbers) {
 243         if (seen) stream.expected = 1n;
 244         stream.carried.clear();
 245         stream.highest = 0n;
 246         finishRequests(stream);
 247       }
 248       if (!possDup && seq > stream.highest) stream.highest = seq;
 249       const next = type === '4' ? integer(value(36)) : null;
 250       // Non-identical resends still answer a request even if sequence tracking links them to an earlier frame.
 251       if (isGapFill && next !== null && next > seq) recordAnswer(stream.pending, seq, next - 1n, true);
 252       else if (type !== '4' && possDup) recordAnswer(stream.pending, seq, seq, false);
 253       const { expected, carried } = stream;
 254       const compare = seen && (type !== '4' || isGapFill);
 255       const sequenceEvent = (name, detail) => events.push({ ...common, kind: 'session', name, detail });
 256       if (compare && seq < expected) {
 257         if (possDup) {
 258           const first = carried.get(seq);
 259           if (first && first.type === type) repeats = first.number;
 260           sequenceEvent('Resent', repeats === null ? t('timeline.notBefore', { seq }) : t('timeline.repeats', { number: repeats }));
 261         } else {
 262           sequenceEvent('SequenceTooLow', t('timeline.expected', { expected, seq }));
 263         }
 264       } else {
 265         if (compare && seq > expected) sequenceEvent('SequenceGap', t('timeline.expected', { expected, seq }));
 266         if (next === null || next <= 0n) {
 267           stream.expected = seq + 1n;
 268         } else if (!seen || next > expected) {
 269           stream.expected = next;
 270         } else {
 271           detail = t('timeline.newSeqNo', { next, expected });
 272         }
 273       }
 274     }
 275 
 276     if (repeats !== null) {
 277       repeatsByNumber.set(message.number, repeats);
 278     } else {
 279       if (!heartbeatBySession.has(session)) {
 280         heartbeatBySession.set(session, {
 281           sawLogon: false, activeInterval: null, firstInterval: null, unreadable: 0, late: 0,
 282         });
 283       }
 284       const ms = utcMilliseconds(common.sendingTime);
 285       const late = checkHeartbeat(heartbeatBySession.get(session), stream, common, type, value, ms);
 286       if (late) events.push(late);
 287 
 288       // Use the session's log order, not either direction's sequence stream.
 289       if (!lifecycleBySession.has(session)) {
 290         lifecycleBySession.set(session, { previous: null, lastType: { ab: null, ba: null }, restarts: 0 });
 291       }
 292       const day = ms === null ? null : common.sendingTime.slice(0, 8);
 293       const predecessor = trackLifecycle(lifecycleBySession.get(session), common, type, direction, day);
 294       if (type === '5') detail = value(58) || null;
 295       if (predecessor) {
 296         detail = restartDetail(seq, expectedBefore, resetsNumbers, resetFlag, predecessor.day, day);
 297         if (predecessor.type !== '5') {
 298           events.push({ ...common, kind: 'session', name: 'RestartWithoutLogout',
 299             detail: t('timeline.noLogout', { number: predecessor.number }) });
 300         }
 301       }
 302     }
 303     const isOrder = type === '8' || Object.hasOwn(ORDER_NAMES, type);
 304     let name = null;
 305     if (type === '4') name = isGapFill ? 'GapFill' : 'Reset';
 306     else if (type === '8') name = executionKind(message, { stableName: true });
 307     else if (isOrder) name = ORDER_NAMES[type];
 308     else if (Object.hasOwn(SESSION_NAMES, type)) name = SESSION_NAMES[type];
 309     // Store the first original carrier's own label, not a diagnostic emitted for its frame.
 310     if (repeats === null && seq !== null && !stream.carried.has(seq)) {
 311       stream.carried.set(seq, { type, number: message.number, name: name ?? type });
 312     }
 313     if (name !== null) {
 314       const event = {
 315         ...common, kind: isOrder ? 'order' : 'session', name,
 316         clOrdId: isOrder ? value(11) : null,
 317         orderId: isOrder ? value(37) : null,
 318         origClOrdId: isOrder ? value(41) : null,
 319         execRefId: name === 'TradeCancel' || name === 'TradeCorrect' ? value(19) : null,
 320         detail, repeats,
 321       };
 322       const isReject = type === '3' || type === 'j';
 323       if (isReject) event.refNumber = null;
 324       if (repeats === null) {
 325         if (isReject || type === '2' || type === '1') {
 326           const opposite = streamFor(session, direction === 'ab' ? 'ba' : 'ab');
 327           if (type === '2') queueRequest(event, integer(value(7)), integer(value(16)), value(8), opposite);
 328           else if (type === '1') queueTestRequest(event, value(112), opposite.testRequests);
 329           else describeReject(event, type, value, opposite.carried);
 330         } else if (type === '0') {
 331           answerTestRequests(event, value(112), stream.testRequests);
 332         }
 333       }
 334       events.push(event);
 335     }
 336   }
 337   for (const stream of streams.values()) finishRequests(stream);
 338   return { events, repeatsByNumber, heartbeatBySession, lifecycleBySession };
 339 }

===== src/orderbook.js =====
   1 import { t } from './i18n/index.js';
   2 import { ZERO, add, agrees, compare, multiply, parse, quotient, subtract, text as format } from './decimal.js';
   3 
   4 const TERMINAL = new Set(['cancelled', 'rejected', 'expired', 'doneForDay']);
   5 const SOURCE_LIMIT = 10;
   6 const FILL_REASON = 'orderbook.notCheckedFill';
   7 const REFERENCE_REASON = 'orderbook.notCheckedReference';
   8 const TRUNCATED_REASON = 'orderbook.notCheckedTruncated';
   9 
  10 const present = value => value != null && value !== '';
  11 
  12 function executionKey({ executor, orderId }, execId) {
  13   return execId == null || execId === '' ? null : JSON.stringify([executor ?? '', orderId ?? '', execId]);
  14 }
  15 
  16 function requestKey({ statusReqId }) {
  17   return present(statusReqId) ? statusReqId : null;
  18 }
  19 
  20 // The other reports of this group that carry the same execution, in log order.
  21 function duplicates(records) {
  22   const keyed = new Map();
  23   for (const record of records) {
  24     const { order } = record;
  25     if (typeof record.repeats === 'number' || order == null) continue;
  26     if (order.report !== true || order.counts !== true) continue;
  27     const key = executionKey(order, order.execId);
  28     if (key === null) continue;
  29     const numbers = keyed.get(key);
  30     if (numbers) numbers.push(record.number);
  31     else keyed.set(key, [record.number]);
  32   }
  33   const also = new Map();
  34   for (const numbers of keyed.values()) {
  35     if (numbers.length < 2) continue;
  36     for (const number of numbers) also.set(number, numbers.filter(other => other !== number));
  37   }
  38   return also;
  39 }
  40 
  41 // Each status request takes the first later status report of its group that is still free.
  42 function statusAnswers(records) {
  43   const waiting = new Map();
  44   const answers = new Map();
  45   for (const record of records) {
  46     const { order } = record;
  47     if (typeof record.repeats === 'number' || order == null) continue;
  48     const key = requestKey(order);
  49     if (order.kind === 'statusRequest') {
  50       const queue = waiting.get(key);
  51       if (queue) queue.push(record.number);
  52       else waiting.set(key, [record.number]);
  53     } else if (order.kind === 'status') {
  54       const queue = waiting.get(key);
  55       if (!queue?.length) continue;
  56       answers.set(queue.shift(), record.number);
  57     }
  58   }
  59   for (const queue of waiting.values()) for (const number of queue) answers.set(number, null);
  60   return answers;
  61 }
  62 
  63 function executionAmounts({ lastQty, lastPx }) {
  64   const qty = parse(lastQty);
  65   const px = parse(lastPx);
  66   return qty && compare(qty, ZERO) > 0 && px ? { qty, notional: multiply(qty, px) } : null;
  67 }
  68 
  69 function note(walk, number, written) {
  70   const list = walk.notes.get(number);
  71   if (list) list.push(written);
  72   else walk.notes.set(number, [written]);
  73 }
  74 
  75 function finding(walk, number, rule, written, from) {
  76   const item = { rule, tag: null, index: null, text: written, from };
  77   const list = walk.findings.get(number);
  78   if (list) list.push(item);
  79   else walk.findings.set(number, [item]);
  80 }
  81 
  82 function totals(walk, execution, operation) {
  83   walk.qty = operation(walk.qty, execution.qty);
  84   if (walk.numerator !== null) walk.numerator = operation(walk.numerator, execution.notional);
  85 }
  86 
  87 // The executions that still count, in log order; a corrected execution keeps its fill's number.
  88 function source(walk) {
  89   const numbers = [];
  90   for (const execution of walk.list) if (!execution.removed) numbers.push(execution.number);
  91   const parts = walk.base === null ? [] : [t('orderbook.sourceBase', { number: walk.base, quantity: walk.baseQty })];
  92   for (const number of numbers.slice(0, SOURCE_LIMIT)) parts.push(`#${number}`);
  93   let written = parts.join(', ');
  94   if (numbers.length > SOURCE_LIMIT) written = t('orderbook.sourceMore', { list: written, count: numbers.length - SOURCE_LIMIT });
  95   return { written: written || t('orderbook.noFills'), from: walk.base === null ? numbers : [walk.base, ...numbers] };
  96 }
  97 
  98 function startAgain(walk, record, reason) {
  99   const { cumQty, avgPx } = record.order;
 100   walk.base = record.number;
 101   walk.baseQty = cumQty ?? null;
 102   walk.qty = parse(cumQty);
 103   const price = parse(avgPx);
 104   walk.numerator = walk.qty && price ? multiply(walk.qty, price) : null;
 105   walk.executions.clear();
 106   walk.list = [];
 107   note(walk, record.number, t(reason));
 108 }
 109 
 110 // A reason means the report cannot be applied to the executions we know about.
 111 function applyReport(walk, record, key) {
 112   const { order } = record;
 113   if (order.kind === 'fill') {
 114     const amounts = executionAmounts(order);
 115     if (!amounts) return FILL_REASON;
 116     const execution = { number: record.number, qty: amounts.qty, notional: amounts.notional, removed: false };
 117     if (key !== null) walk.executions.set(key, execution);
 118     walk.list.push(execution);
 119     totals(walk, execution, add);
 120   } else if (order.kind === 'tradeCancel' || order.kind === 'tradeCorrect') {
 121     const execution = walk.executions.get(executionKey(order, order.execRefId));
 122     if (!execution) return REFERENCE_REASON;
 123     if (order.kind === 'tradeCancel') {
 124       if (!execution.removed) {
 125         totals(walk, execution, subtract);
 126         execution.removed = true;
 127       }
 128     } else {
 129       if (!execution.removed) {
 130         const amounts = executionAmounts(order);
 131         if (!amounts) return FILL_REASON;
 132         totals(walk, execution, subtract);
 133         execution.qty = amounts.qty;
 134         execution.notional = amounts.notional;
 135         totals(walk, execution, add);
 136       }
 137       if (key !== null) walk.executions.set(key, execution);
 138     }
 139   }
 140   return null;
 141 }
 142 
 143 function truncates(walk, order) {
 144   const cumQty = parse(order.cumQty);
 145   return cumQty !== null && compare(cumQty, walk.qty) > 0;
 146 }
 147 
 148 function orderQuantity(walk, record) {
 149   const { orderQty } = record.order;
 150   if (present(orderQty)) return { qty: parse(orderQty), raw: orderQty, from: [], changed: false };
 151   if (walk.changedReplace) return { qty: null, raw: null, from: [], changed: true };
 152   const { number, order } = walk.terms;
 153   return { qty: parse(order.orderQty), raw: order.orderQty ?? null, from: [number], changed: false };
 154 }
 155 
 156 function needsOrderQuantity(state, cumQty, leavesQty) {
 157   if (!cumQty) return false;
 158   return state === 'filled' || (state !== null && !TERMINAL.has(state) && leavesQty !== null);
 159 }
 160 
 161 function fillChecks(walk, record, cumQty, avgPx) {
 162   const { order } = record;
 163   const number = record.number;
 164   let provenance = null;
 165   if (cumQty && compare(cumQty, walk.qty) !== 0) {
 166     provenance = source(walk);
 167     finding(walk, number, 'cum_qty',
 168       t('orderbook.cumQty', { cumQty: order.cumQty, total: format(walk.qty), source: provenance.written }), provenance.from);
 169   }
 170   if (!avgPx || walk.numerator === null) return;
 171   provenance ??= source(walk);
 172   if (compare(walk.qty, ZERO) === 0) {
 173     if (compare(avgPx, ZERO) !== 0) {
 174       finding(walk, number, 'avg_px',
 175         t('orderbook.avgPxZero', { avgPx: order.avgPx, source: provenance.written }), provenance.from);
 176     }
 177     return;
 178   }
 179   if (agrees(avgPx, walk.numerator, walk.qty)) return;
 180   const average = quotient(walk.numerator, walk.qty);
 181   finding(walk, number, 'avg_px',
 182     t('orderbook.avgPx', {
 183       avgPx: order.avgPx, average: `${average.rounded ? '≈' : ''}${average.text}`, source: provenance.written,
 184     }),
 185     provenance.from);
 186 }
 187 
 188 function quantityChecks(walk, record, cumQty, leavesQty) {
 189   const { order } = record;
 190   const number = record.number;
 191   const state = order.state ?? null;
 192   if (state === null) return;
 193   const quantity = orderQuantity(walk, record);
 194   if (leavesQty && TERMINAL.has(state)) {
 195     if (compare(leavesQty, ZERO) !== 0) {
 196       finding(walk, number, 'leaves_qty',
 197         t('orderbook.leavesTerminal', { leavesQty: order.leavesQty, status: order.shown?.status }), []);
 198     }
 199   } else if (leavesQty && quantity.qty && cumQty) {
 200     const difference = subtract(quantity.qty, cumQty);
 201     if (compare(leavesQty, difference) !== 0) {
 202       finding(walk, number, 'leaves_qty',
 203         t('orderbook.leavesDifference', {
 204           leavesQty: order.leavesQty, orderQty: quantity.raw, cumQty: order.cumQty, difference: format(difference),
 205         }),
 206         quantity.from);
 207     }
 208   }
 209   if (state === 'filled') {
 210     if (quantity.qty && cumQty && compare(cumQty, quantity.qty) !== 0) {
 211       finding(walk, number, 'status_qty',
 212         t('orderbook.filledCumQty', { cumQty: order.cumQty, orderQty: quantity.raw }), quantity.from);
 213     } else if (leavesQty && compare(leavesQty, ZERO) !== 0) {
 214       finding(walk, number, 'status_qty', t('orderbook.filledLeaves', { leavesQty: order.leavesQty }), []);
 215     }
 216   } else if (state === 'partiallyFilled' && cumQty && compare(cumQty, ZERO) <= 0) {
 217     finding(walk, number, 'status_qty', t('orderbook.partiallyFilled', { cumQty: order.cumQty }), []);
 218   }
 219   if (quantity.changed && needsOrderQuantity(state, cumQty, leavesQty)) {
 220     note(walk, number, t('orderbook.replaceNote'));
 221   }
 222 }
 223 
 224 function check(walk, record, restarted) {
 225   const { order } = record;
 226   const cumQty = parse(order.cumQty);
 227   const avgPx = parse(order.avgPx);
 228   const leavesQty = parse(order.leavesQty);
 229   if (!restarted && walk.qty !== null) fillChecks(walk, record, cumQty, avgPx);
 230   if (cumQty && walk.previous?.cumQty && order.kind !== 'tradeCancel' && order.kind !== 'tradeCorrect'
 231       && compare(cumQty, walk.previous.cumQty) < 0) {
 232     finding(walk, record.number, 'cum_down',
 233       t('orderbook.cumDown', { previous: walk.previous.raw, number: walk.previous.number, cumQty: order.cumQty }), [walk.previous.number]);
 234   }
 235   quantityChecks(walk, record, cumQty, leavesQty);
 236 }
 237 
 238 function walkReport(walk, record) {
 239   const { order } = record;
 240   const key = executionKey(order, order.execId);
 241   if (key !== null) {
 242     if (walk.seen.has(key)) return;
 243     walk.seen.add(key);
 244   }
 245   let restarted = false;
 246   if (walk.qty !== null) {
 247     let reason = applyReport(walk, record, key);
 248     if (reason === null && walk.first && !walk.hadNew && truncates(walk, order)) reason = TRUNCATED_REASON;
 249     if (reason !== null) {
 250       startAgain(walk, record, reason);
 251       restarted = true;
 252     }
 253   }
 254   walk.first = false;
 255   if (order.kind === 'fill') walk.lastFill = record.number;
 256   check(walk, record, restarted);
 257   walk.previous = { number: record.number, cumQty: parse(order.cumQty), raw: order.cumQty };
 258 }
 259 
 260 function replaceChanged(walk, record) {
 261   if (walk.changedReplace || record.order.kind !== 'replaceRequest') return;
 262   const before = walk.terms.order.orderQty;
 263   const after = record.order.orderQty;
 264   if (!present(before) || !present(after)) return;
 265   const left = parse(before);
 266   const right = parse(after);
 267   walk.changedReplace = left && right ? compare(left, right) !== 0 : before !== after;
 268 }
 269 
 270 // The last walked fill of a FOK order that was filled in part carries the finding.
 271 function fokPartial(walk, terms, qty) {
 272   if (qty === null || walk.lastFill === null) return;
 273   const orderQty = parse(terms.order.orderQty);
 274   if (!orderQty || compare(qty, ZERO) <= 0 || compare(qty, orderQty) >= 0) return;
 275   const provenance = source(walk);
 276   finding(walk, walk.lastFill, 'fok_partial',
 277     t('orderbook.fokPartial', { filled: format(qty), orderQty: terms.order.orderQty }), provenance.from);
 278 }
 279 
 280 function stateOf({ number, order }) {
 281   const word = order.state ?? null;
 282   const rejected = word === 'rejected';
 283   return {
 284     word, shown: order.shown?.status ?? null, asOf: number,
 285     rejReason: rejected ? order.shown?.rejReason ?? null : null,
 286     text: rejected ? order.text ?? null : null,
 287   };
 288 }
 289 
 290 function endedAs(tif, state, qty) {
 291   if (tif !== 'ioc' && tif !== 'fok') return null;
 292   if (state?.word === 'filled') return t('orderbook.filledInFull');
 293   if (qty === null || (state?.word !== 'cancelled' && state?.word !== 'expired')) return null;
 294   const sign = compare(qty, ZERO);
 295   if (sign > 0) return t('orderbook.filledInPart');
 296   return sign === 0 ? t('orderbook.cancelledNoFill') : null;
 297 }
 298 
 299 function readOrder(group, byNumber) {
 300   const records = group.numbers.map(number => byNumber.get(number));
 301   let firstNew = null;
 302   let firstNonRepeat = null;
 303   for (const record of records) {
 304     if (typeof record.repeats === 'number') continue;
 305     firstNonRepeat ??= record;
 306     if (record.order.kind === 'new') firstNew ??= record;
 307   }
 308   const terms = firstNew ?? firstNonRepeat ?? records[0];
 309   const walk = {
 310     seen: new Set(), executions: new Map(), list: [], qty: ZERO, numerator: ZERO, first: true,
 311     base: null, baseQty: null, notes: new Map(), findings: new Map(), previous: null,
 312     lastFill: null, terms, changedReplace: false, hadNew: false,
 313   };
 314   let lastStateReport = null;
 315   for (const record of records) {
 316     if (typeof record.repeats === 'number') continue;
 317     const { order } = record;
 318     replaceChanged(walk, record);
 319     if (order.report === true) {
 320       if (order.kind !== 'status') lastStateReport = record;
 321       if (order.counts === true) walkReport(walk, record);
 322     }
 323     if (order.kind === 'new') walk.hadNew = true;
 324   }
 325 
 326   const tif = terms.order.tif ?? null;
 327   const state = lastStateReport === null ? null : stateOf(lastStateReport);
 328   const { qty, numerator, base } = walk;
 329   if (tif === 'fok') fokPartial(walk, terms, qty);
 330   let findings = 0;
 331   for (const record of records) {
 332     findings += (record.findings?.length ?? 0) + (walk.findings.get(record.number)?.length ?? 0);
 333   }
 334   return {
 335     order: {
 336       ids: [...group.clOrdIds, ...group.orderIds], sessions: group.sessions, numbers: group.numbers,
 337       terms: terms.number, state, tif,
 338       ended: endedAs(tif, state, qty), filled: qty === null ? null : format(qty),
 339       avgPx: qty === null || numerator === null ? null : quotient(numerator, qty),
 340       base, findings,
 341     },
 342     findings: walk.findings,
 343     notes: walk.notes,
 344     also: duplicates(records),
 345     answers: statusAnswers(records),
 346   };
 347 }
 348 
 349 /** Read the order book from grouped reader-neutral facts, without changing either input. */
 350 export function orderBook(decoded, groups) {
 351   const byNumber = new Map(decoded.map(record => [record.number, record]));
 352   const orders = [];
 353   const findings = new Map();
 354   const notes = new Map();
 355   const also = new Map();
 356   const answers = new Map();
 357   for (const group of groups) {
 358     const read = readOrder(group, byNumber);
 359     orders.push(read.order);
 360     for (const [number, list] of read.findings) findings.set(number, list);
 361     for (const [number, list] of read.notes) notes.set(number, list);
 362     for (const [number, list] of read.also) also.set(number, list);
 363     for (const [request, answer] of read.answers) answers.set(request, answer);
 364   }
 365   return { orders, findings, notes, also, answers };
 366 }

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
  48   const orderId = value(37);
  49   const order = {
  50     kind: (report ? reportKinds.get(executionKind(message)) : requestKinds.get(type)) ?? 'other',
  51     report,
  52     client: reversed ? to : from,
  53     executor: reversed ? from : to,
  54     clOrdId: value(11), origClOrdId: value(41), orderId: orderId === 'NONE' ? null : orderId,
  55     execId: value(17), execRefId: value(19), symbol: value(55), side: sides.get(value(54)) ?? null,
  56     orderQty: value(38), price: value(44), lastQty: value(32), lastPx: value(31),
  57     cumQty: value(14), leavesQty: value(151), avgPx: value(6), account,
  58     state: orderStates.get(value(39)) ?? null, tif: timeInForce.get(value(59)) ?? null,
  59     statusReqId: value(790), text: value(58),
  60     shown: { side: shown(54), type: shown(40), status: shown(39), rejReason: shown(103) },
  61     counts: message.supported === true && (message.repeats === null || message.repeats === undefined),
  62   };
  63   return { head, order, filterValues, ...links };
  64 }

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
  21 function replayExecutions(decoded) {
  22   const executions = [];
  23   const unmatchedNumbers = [];
  24   const executors = new Map();
  25 
  26   // Index all fills before replaying adjustments in log order.
  27   for (const fillPass of [true, false]) {
  28     for (const { number, order } of decoded) {
  29       if (order?.counts !== true) continue;
  30       const { kind, executor, execId, execRefId, lastQty, lastPx, symbol, side } = order;
  31       if (fillPass ? kind !== 'fill' : kind !== 'tradeCancel' && kind !== 'tradeCorrect') continue;
  32       const leftOut = kind !== 'tradeCancel' && hasNonDecimalFigures(order);
  33       if (kind === 'fill' && leftOut) continue;
  34 
  35       const executorId = executor ?? '';
  36       const orderId = order.orderId ?? '';
  37       let orders = executors.get(executorId);
  38       let reports = orders?.get(orderId);
  39       if (execId && reports?.has(execId)) continue;
  40 
  41       function remember(execution) {
  42         if (!execId) return;
  43         if (!orders) {
  44           orders = new Map();
  45           executors.set(executorId, orders);
  46         }
  47         if (!reports) {
  48           reports = new Map();
  49           orders.set(orderId, reports);
  50         }
  51         reports.set(execId, execution);
  52       }
  53 
  54       if (kind !== 'fill') {
  55         const execution = execRefId ? reports?.get(execRefId) : undefined;
  56         if (execution) {
  57           if (leftOut) {
  58             // Keep the correction's ExecID without reviving the cancelled fill.
  59             if (!execution.active) remember(execution);
  60             continue;
  61           }
  62           if (kind === 'tradeCancel') {
  63             if (execution.active) {
  64               execution.active = false;
  65               remember(execution);
  66             }
  67           } else if (!execution.active) {
  68             remember(execution);
  69           } else {
  70             const qty = parse(lastQty);
  71             if (qty !== null && compare(qty, ZERO) > 0) {
  72               execution.qty = qty;
  73               execution.px = parse(lastPx);
  74               remember(execution);
  75             }
  76           }
  77           continue;
  78         }
  79         unmatchedNumbers.push(number);
  80         // Reserve the key for resend detection, even if there is no execution to reference.
  81         remember(null);
  82         if (kind === 'tradeCancel' || leftOut) continue;
  83       }
  84 
  85       const qty = parse(lastQty);
  86       if (!symbol || !side || qty === null || compare(qty, ZERO) <= 0) continue;
  87 
  88       // All aliases share one record, so cancellation deactivates them together.
  89       const execution = { number, symbol, side, qty, px: parse(lastPx), active: true };
  90       executions.push(execution);
  91       remember(execution);
  92     }
  93   }
  94   // Unmatched corrections can add executions during the second pass.
  95   executions.sort((a, b) => a.number - b.number);
  96   return { executions, unmatchedNumbers };
  97 }
  98 
  99 function emptySide() {
 100   return { orders: 0, orderedQty: ZERO, fills: 0, filledQty: ZERO, notional: ZERO, pricedQty: ZERO };
 101 }
 102 
 103 /** A public side: the exact sums as their text, the counts as numbers. */
 104 function sideRecord({ orders, orderedQty, fills, filledQty, notional, pricedQty }) {
 105   return { orders, orderedQty: text(orderedQty), fills, filledQty: text(filledQty),
 106     notional: text(notional), pricedQty: text(pricedQty) };
 107 }
 108 
 109 /** Replay the whole log, then summarize contributions from visible message numbers. */
 110 export function tradeSummary(decoded, shown) {
 111   const { executions, unmatchedNumbers } = replayExecutions(decoded);
 112   const visible = number => shown === undefined || shown.has(number);
 113   const bySymbol = new Map();
 114 
 115   function totalsFor(symbol, side) {
 116     let row = bySymbol.get(symbol);
 117     if (!row) {
 118       row = { symbol, buy: emptySide(), sell: emptySide() };
 119       bySymbol.set(symbol, row);
 120     }
 121     return row[side];
 122   }
 123 
 124   for (const { number, order } of decoded) {
 125     if (order?.counts !== true || order.kind !== 'new' || !visible(number)) continue;
 126     const { symbol, side, orderQty } = order;
 127     if (!symbol || !side) continue;
 128     const totals = totalsFor(symbol, side);
 129     totals.orders += 1;
 130     const orderedQty = parse(orderQty);
 131     if (orderedQty !== null) totals.orderedQty = add(totals.orderedQty, orderedQty);
 132   }
 133 
 134   for (const { number, symbol, side, qty, px, active } of executions) {
 135     if (!active || !visible(number)) continue;
 136     const totals = totalsFor(symbol, side);
 137     totals.fills += 1;
 138     totals.filledQty = add(totals.filledQty, qty);
 139     if (px !== null) {
 140       totals.notional = add(totals.notional, multiply(qty, px));
 141       totals.pricedQty = add(totals.pricedQty, qty);
 142     }
 143   }
 144 
 145   const rows = [...bySymbol.keys()].sort().map(symbol => {
 146     const { buy, sell } = bySymbol.get(symbol);
 147     return { symbol, buy: sideRecord(buy), sell: sideRecord(sell) };
 148   });
 149   const unmatched = unmatchedNumbers.filter(visible).length;
 150   return { rows, unmatched };
 151 }

===== src/i18n/index.js =====
   1 import en from './en.js';
   2 import es from './es.js';
   3 
   4 export const LANGUAGES = Object.freeze(['en', 'es']);
   5 let currentLanguage = 'en';
   6 
   7 export function setLanguage(code) {
   8   currentLanguage = LANGUAGES.includes(code) ? code : 'en';
   9 }
  10 
  11 export function language() {
  12   return currentLanguage;
  13 }
  14 
  15 // A caller reading an existing label can inspect its source locale without switching the UI.
  16 export function t(key, values, code = currentLanguage) {
  17   const catalog = code === 'es' ? es : en;
  18   if (!Object.hasOwn(catalog, key)) throw new Error(`No text for ${key}`);
  19   return catalog[key].replace(/\{(\w+)\}/g, (place, word) => {
  20     if (!Object.hasOwn(values ?? {}, word)) throw new Error(`No value for ${place} in ${key}`);
  21     return String(values[word]);
  22   });
  23 }
  24 
  25 export function tn(key, count, values) {
  26   return t(`${key}.${count === 1 ? 'one' : 'other'}`, { ...values, count });
  27 }
  28 
  29 export function chooseLanguage(hash, preferred) {
  30   if (hash === '#lang=en') return 'en';
  31   if (hash === '#lang=es') return 'es';
  32   const first = preferred?.[0]?.toLowerCase();
  33   return first === 'es' || first?.startsWith('es-') ? 'es' : 'en';
  34 }

===== src/i18n/en.js =====
   1 export default Object.freeze({
   2   'page.tagline': 'Runs entirely in this page. Nothing you paste is sent, stored or logged.',
   3   'page.language': 'Language',
   4   'page.notStarted': 'FIX Lens did not start. Open it through a web server, not as a file from disk.',
   5   'page.openFile': 'Open a log file',
   6   'page.dropHint': 'or drop a file anywhere on this page',
   7   'page.closeFile': 'Close file',
   8   'page.cancel': 'Cancel',
   9   'page.readOthers': 'Read the other files',
  10   'page.pasteLabel': 'Paste FIX log',
  11   'page.decode': 'Decode',
  12   'page.search': 'Search',
  13   'page.searchPlaceholder': 'text, tag=value or #number',
  14   'page.find': 'Find',
  15   'page.sortOrders': 'Sort orders by',
  16   'page.sortFirst': 'First message',
  17   'page.sortLast': 'Last message',
  18   'page.sortState': 'State',
  19   'page.findOrders': 'Find orders by ID',
  20   'page.findOrdersPlaceholder': 'ClOrdID, OrderID or ExecID',
  21   'page.summary': 'Decode summary',
  22   'page.timelineHeading': 'Timeline',
  23   'page.decodeHeading': 'Decode',
  24   'page.aboutPrivacy': 'Nothing leaves your browser: the page makes no request with your data and stores nothing.',
  25   'page.aboutDictionary': 'FIX dictionary: FIX Trading Community Orchestra, Apache License 2.0.',
  26   'page.aboutAffiliation': 'FIX Lens is not affiliated with the FIX Trading Community.',
  27 
  28   'main.darkTheme': 'Dark theme',
  29   'main.lightTheme': 'Light theme',
  30   'main.bytes.one': '{count} byte',
  31   'main.bytes.other': '{count} bytes',
  32   'main.messages.one': '{count} message',
  33   'main.messages.other': '{count} messages',
  34   'main.progress': '{step}: {read} of {total}, {messages}',
  35   'main.stepReading': 'Reading',
  36   'main.stepReadingFile': 'Reading {name}',
  37   'main.stepSessions': 'Sessions',
  38   'main.stepOrders': 'Orders',
  39   'main.stepPreparing': 'Preparing the page',
  40   'main.stepSearching': 'Searching',
  41   'main.fileRow': '{name}, {size}, {messages}, {first} to {last}',
  42   'main.earlier': 'Earlier',
  43   'main.later': 'Later',
  44   'main.files': '{count} files',
  45   'main.fileLabel': '{name}, {size}',
  46   'main.readyLabel': '{name}, {size}, {messages}',
  47   'main.rulesCleared': 'Session rules were cleared because the order of the files changed',
  48 
  49   'filework.capture': '{name} is a network capture. FIX Lens cannot read it yet.',
  50   'filework.notText': '{name} is not a text file.',
  51   'filework.damaged': '{name} is damaged and cannot be read',
  52   'filework.openOne': 'Open at least one file.',
  53   'filework.files': '{count} files',
  54   'filework.empty': 'No FIX messages found in the file.',
  55   'filework.errorAt': 'Message {number}: {problem} at line {line}, column {column}',
  56   'filework.errorAtFile': 'Message {number}: {problem} at {file}, line {line}, column {column}',
  57   'filework.unknownType': 'Unknown message type: {type}',
  58   'filework.notReady': 'No file is ready.',
  59   'filework.badOrder': 'Order must list every file index once.',
  60 
  61   'pieces.tooLarge': 'Log has {bytes} bytes and {messages} message candidates; split the log into smaller chunks.',
  62 
  63   'limits.tooLarge': 'Log has {bytes} bytes and {messages} message candidates; split the log into smaller chunks.',
  64 
  65   'framing.error': 'Message {number}: {problem} at position {position}',
  66   'framing.noBeginString': 'no BeginString',
  67   'framing.fieldWithoutEquals': "field without '='",
  68   'framing.badTag': "bad tag '{tag}'",
  69   'framing.headerOrder': 'header order wrong',
  70   'framing.missingChecksum': 'missing CheckSum (tag 10)',
  71   'framing.checksumFormat': 'CheckSum format wrong',
  72   'framing.bodyLengthNotNumber': 'BodyLength (9) not a number',
  73   'framing.bodyLengthMismatch': 'BodyLength (9) says {expected}, actual {actual}',
  74   'framing.checksumMismatch': 'CheckSum mismatch',
  75 
  76   'decode.unknownValue': 'unknown value',
  77   'decode.unknownTag': 'Unknown tag {tag}',
  78   'decode.label': 'Message {number}: {title}',
  79   'decode.unsupported': 'unsupported version {version}',
  80 
  81   'validate.unknownTag': 'Unknown tag {tag}',
  82   'validate.required': '{label} is required in {name} and is missing',
  83   'validate.duplicate': '{label} appears more than once',
  84   'validate.emptyValue': '{label} has no value',
  85   'validate.notInCodeSet': '{label} has a value that is not in its code set',
  86   'validate.badFormat': '{label} does not have the form of {type}',
  87 
  88   'groups.unknownTag': 'Unknown tag {tag}',
  89   'groups.requiredInEntry': '{label} is required in each {group} entry and is missing from entry {entry}',
  90   'groups.count.one': '{label} says {value}, {count} entry found',
  91   'groups.count.other': '{label} says {value}, {count} entries found',
  92   'groups.outside': '{label} belongs to the {group} group and appears outside it',
  93   'groups.notInMessage': '{label} is not defined for {name} in {version}',
  94   'groups.first': 'A {group} entry must start with {label}',
  95 
  96   'execution.noExecType': 'ExecutionReport (no ExecType)',
  97   'execution.execType': 'ExecutionReport (ExecType {execType})',
  98 
  99   'sessions.choseSub': 'You chose to separate this pair by SubID and LocationID.',
 100   'sessions.choseComp': 'You chose to read this pair as one session.',
 101   'sessions.logonsSplit': 'Logons of this pair carry different SubIDs or LocationIDs, so each is its own session.',
 102   'sessions.logonsSame': 'The Logons of this pair carry the same SubIDs and LocationIDs, so it is one session.',
 103   'sessions.noLogon': 'No Logon for this pair.',
 104   'sessions.breaksComp.one': 'Read as one session its sequence numbers break {count} time;',
 105   'sessions.breaksComp.other': 'Read as one session its sequence numbers break {count} times;',
 106   'sessions.breaksSub.one': 'read by SubID and LocationID, {count} time.',
 107   'sessions.breaksSub.other': 'read by SubID and LocationID, {count} times.',
 108   'sessions.eachOwn': 'So each is its own session.',
 109   'sessions.oneSession': 'So it is one session.',
 110   'sessions.noLogonInLog': 'No Logon in the log, so late heartbeats are not checked.',
 111   'sessions.noInterval': 'The Logon has no usable HeartBtInt (108), so late heartbeats are not checked.',
 112   'sessions.unreadable.one': '{count} message has no readable SendingTime (52) and is not checked for late heartbeats.',
 113   'sessions.unreadable.other': '{count} messages have no readable SendingTime (52) and are not checked for late heartbeats.',
 114 
 115   'timeline.rejects': 'rejects #{number} ({name})',
 116   'timeline.rejectsMissing': 'rejects number {number}, which is not in this log',
 117   'timeline.tagNamed': 'tag {tag} {name}',
 118   'timeline.tag': 'tag {tag}',
 119   'timeline.messageType': 'message type {type}',
 120   'timeline.reason': 'reason: {reason}',
 121   'timeline.badRange': 'the range asked cannot be read',
 122   'timeline.asked': 'asked {begin} to {end}',
 123   'timeline.askedLatest': 'asked {begin} to the latest ({end})',
 124   'timeline.resent': 'resent {runs}',
 125   'timeline.gapFilled': 'gap-filled {runs}',
 126   'timeline.notAnswered': 'not answered {runs}',
 127   'timeline.late': 'nothing from {sender} between {from} and {to}; the interval is {interval} s',
 128   'timeline.restart': 'restart',
 129   'timeline.backToOne': 'numbers back to 1',
 130   'timeline.continued': 'numbers continued',
 131   'timeline.wentTo': 'numbers went to {seq}, expected {expected}',
 132   'timeline.resetFlag': 'ResetSeqNumFlag set',
 133   'timeline.dailyReset': 'daily reset',
 134   'timeline.noTestReqId': 'no TestReqID (112)',
 135   'timeline.testNotAnswered': 'not answered in this log',
 136   'timeline.answers': 'answers #{number}',
 137   'timeline.answeredBy': 'answered by #{number}',
 138   'timeline.notBefore': 'number {seq} is not in this log before it',
 139   'timeline.repeats': 'repeats #{number}',
 140   'timeline.expected': 'expected {expected}, received {seq}',
 141   'timeline.newSeqNo': 'NewSeqNo {next} is not above the expected {expected}; the expected number does not move',
 142   'timeline.noLogout': "the session's last message, #{number}, was not a Logout",
 143 
 144   'orderbook.notCheckedFill': 'Not checked: this fill has no usable quantity or price.',
 145   'orderbook.notCheckedReference': 'Not checked: it cancels or corrects an execution that is not in the log before it.',
 146   'orderbook.notCheckedTruncated': "Not checked: the order's first messages are not in the log.",
 147   'orderbook.replaceNote': 'LeavesQty and OrdStatus not checked against OrderQty: it changed by a replace.',
 148   'orderbook.sourceBase': '#{number} for {quantity}',
 149   'orderbook.sourceMore': '{list} and {count} more',
 150   'orderbook.noFills': 'no fills',
 151   'orderbook.cumQty': 'CumQty is {cumQty}; the fills give {total} ({source}).',
 152   'orderbook.avgPxZero': 'AvgPx is {avgPx}; the fills give 0 ({source}).',
 153   'orderbook.avgPx': 'AvgPx is {avgPx}; the fills give {average} ({source}).',
 154   'orderbook.leavesTerminal': 'LeavesQty is {leavesQty}; it is 0 for an order that is {status}.',
 155   'orderbook.leavesDifference': 'LeavesQty is {leavesQty}; OrderQty {orderQty} minus CumQty {cumQty} gives {difference}.',
 156   'orderbook.filledCumQty': 'OrdStatus is Filled, but CumQty {cumQty} is not OrderQty {orderQty}.',
 157   'orderbook.filledLeaves': 'OrdStatus is Filled, but LeavesQty is {leavesQty}.',
 158   'orderbook.partiallyFilled': 'OrdStatus is PartiallyFilled, but CumQty is {cumQty}.',
 159   'orderbook.cumDown': 'CumQty went down from {previous} (#{number}) to {cumQty} without a trade cancel or correction.',
 160   'orderbook.fokPartial': 'A FOK order was filled in part: {filled} of {orderQty}.',
 161   'orderbook.filledInFull': 'filled in full',
 162   'orderbook.filledInPart': 'filled in part, the rest cancelled',
 163   'orderbook.cancelledNoFill': 'cancelled without a fill',
 164 
 165   'present.seq': 'seq {number}',
 166   'present.tradeNote': 'Bought and sold are filled quantities from execution reports in this log, counted once per ExecID, after trade cancels and corrections.',
 167   'present.noTrades': 'No orders or fills in the messages shown.',
 168   'present.noEvents': 'No timeline events found.',
 169   'present.unmatched.one': '{count} trade cancel or correction refers to an execution that is not in this log.',
 170   'present.unmatched.other': '{count} trade cancels or corrections refer to an execution that is not in this log.',
 171   'present.leftOut.one': '{count} fill was left out because its quantity or price is not a number.',
 172   'present.leftOut.other': '{count} fills were left out because their quantity or price is not a number.',
 173   'present.shownOf': '{shown} of {total} {nouns}',
 174   'present.total': '{count} {noun}',
 175   'present.valid.one': '{count} valid',
 176   'present.valid.other': '{count} valid',
 177   'present.malformed.one': '{count} malformed',
 178   'present.malformed.other': '{count} malformed',
 179   'present.gaps.one': '{count} sequence gap',
 180   'present.gaps.other': '{count} sequence gaps',
 181   'present.orders.one': '{count} order',
 182   'present.orders.other': '{count} orders',
 183   'present.withFindings.one': '{count} with findings',
 184   'present.withFindings.other': '{count} with findings',
 185   'present.separate': 'Separate by SubID and LocationID',
 186   'present.readAsOne': 'Read as one session',
 187   'present.reason': 'reason: {reason}',
 188   'present.filledAt': '{quantity} filled @ {price}',
 189   'present.filled': '{quantity} filled',
 190   'present.asOf': 'as of message {number}',
 191   'present.fillsCountedFrom': 'fills counted from message {number}',
 192   'present.repeatsEvent': 'repeats #{number}',
 193   'present.alsoTo': '#{number} (to {target})',
 194   'present.listAnd': '{items} and {last}',
 195   'present.also.one': 'The same execution is in message {list}.',
 196   'present.also.other': 'The same execution is in messages {list}.',
 197   'present.answers': 'answers #{number}',
 198   'present.notAnswered': 'not answered',
 199   'present.answeredBy': 'answered by #{number}',
 200   'present.malformedTitle': 'Malformed message',
 201   'present.repeatsMessage': 'Repeats message #{number}.',
 202   'present.file': 'File',
 203   'present.place': '{file}, line {line}',
 204   'present.noMatch': 'No {nouns} match the current filters.',
 205 
 206   'paging.messages': 'messages',
 207   'paging.items': '{label} {from} to {to} of {total}',
 208   'paging.itemsShown': '{label} {from} to {to} of {total} shown',
 209   'paging.sessions': 'Sessions {from} to {to} of {total}',
 210   'paging.sessionsShown': 'Sessions {from} to {to} of {total} shown',
 211   'paging.orders': 'Orders {from} to {to} of {total}',
 212   'paging.ordersShown': 'Orders {from} to {to} of {total} shown',
 213   'paging.symbols': 'Symbols {from} to {to} of {total}',
 214   'paging.symbolsShown': 'Symbols {from} to {to} of {total} shown',
 215 
 216   'render.symbol': 'Symbol',
 217   'render.buyOrders': 'Buy orders',
 218   'render.bought': 'Bought',
 219   'render.avgBuy': 'Avg buy',
 220   'render.sellOrders': 'Sell orders',
 221   'render.sold': 'Sold',
 222   'render.avgSell': 'Avg sell',
 223   'render.net': 'Net',
 224   'render.all': 'All',
 225   'render.onlyFindings': 'Only messages with findings',
 226   'render.clearFilters': 'Clear filters',
 227   'render.session': 'Session',
 228   'render.messages': 'Messages',
 229   'render.first': 'First',
 230   'render.last': 'Last',
 231   'render.gaps': 'Gaps',
 232   'render.tooLow': 'Too low',
 233   'render.resends': 'Resends',
 234   'render.rejects': 'Rejects',
 235   'render.restarts': 'Restarts',
 236   'render.late': 'Late',
 237   'render.clean': 'clean',
 238   'render.pageFirst': 'First',
 239   'render.pagePrevious': 'Previous',
 240   'render.pageNext': 'Next',
 241   'render.pageLast': 'Last',
 242   'render.showAll': 'Show all messages',
 243   'render.order': 'Order',
 244   'render.orderSession': 'Session',
 245   'render.terms': 'Terms',
 246   'render.state': 'State',
 247   'render.filled': 'Filled',
 248   'render.avgPx': 'Avg px',
 249   'render.findings': 'Findings',
 250   'render.tag': 'Tag',
 251   'render.field': 'Field',
 252   'render.value': 'Value',
 253   'render.meaning': 'Meaning',
 254 
 255   'fix.name': 'FIX log',
 256   'fix.noun.one': 'message',
 257   'fix.noun.other': 'messages',
 258   'fix.empty': 'No FIX messages found in the pasted text.',
 259   'fix.account': 'Account',
 260   'fix.reread': 'Could not reread the FIX message.',
 261 
 262   'delimited.name': 'Order history (delimited)',
 263   'delimited.noun.one': 'row',
 264   'delimited.noun.other': 'rows',
 265   'delimited.empty': 'No rows found in the pasted text.',
 266   'delimited.label': 'Row',
 267   'delimited.account': 'Account',
 268   'delimited.client': 'Client',
 269   'delimited.executor': 'Executor',
 270   'delimited.rowError': 'Row {number}: {count} values where the header has {expected}',
 271   'delimited.tooLarge': 'Text has {bytes} bytes and {messages} rows; split it into smaller parts.',
 272 });

===== src/i18n/es.js =====
   1 export default Object.freeze({
   2   'page.tagline': 'Funciona por completo en esta página. Nada de lo que pegue se envía, se guarda ni se registra.',
   3   'page.language': 'Idioma',
   4   'page.notStarted': 'FIX Lens no se ha iniciado. Ábralo a través de un servidor web, no como un archivo del disco.',
   5   'page.openFile': 'Abrir un archivo de log',
   6   'page.dropHint': 'o suelte un archivo en cualquier parte de esta página',
   7   'page.closeFile': 'Cerrar archivo',
   8   'page.cancel': 'Cancelar',
   9   'page.readOthers': 'Leer los demás archivos',
  10   'page.pasteLabel': 'Pegar log FIX',
  11   'page.decode': 'Decodificar',
  12   'page.search': 'Buscar',
  13   'page.searchPlaceholder': 'texto, tag=valor o #número',
  14   'page.find': 'Buscar',
  15   'page.sortOrders': 'Ordenar las órdenes por',
  16   'page.sortFirst': 'Primer mensaje',
  17   'page.sortLast': 'Último mensaje',
  18   'page.sortState': 'Estado',
  19   'page.findOrders': 'Buscar órdenes por ID',
  20   'page.findOrdersPlaceholder': 'ClOrdID, OrderID o ExecID',
  21   'page.summary': 'Resumen de la decodificación',
  22   'page.timelineHeading': 'Cronología',
  23   'page.decodeHeading': 'Decodificación',
  24   'page.aboutPrivacy': 'Nada sale de su navegador: la página no hace ninguna petición con sus datos y no guarda nada.',
  25   'page.aboutDictionary': 'Diccionario FIX: FIX Trading Community Orchestra, Apache License 2.0.',
  26   'page.aboutAffiliation': 'FIX Lens no está afiliado a la FIX Trading Community.',
  27 
  28   'main.darkTheme': 'Tema oscuro',
  29   'main.lightTheme': 'Tema claro',
  30   'main.bytes.one': '{count} byte',
  31   'main.bytes.other': '{count} bytes',
  32   'main.messages.one': '{count} mensaje',
  33   'main.messages.other': '{count} mensajes',
  34   'main.progress': '{step}: {read} de {total}, {messages}',
  35   'main.stepReading': 'Leyendo',
  36   'main.stepReadingFile': 'Leyendo {name}',
  37   'main.stepSessions': 'Sesiones',
  38   'main.stepOrders': 'Órdenes',
  39   'main.stepPreparing': 'Preparando la página',
  40   'main.stepSearching': 'Buscando',
  41   'main.fileRow': '{name}, {size}, {messages}, {first} a {last}',
  42   'main.earlier': 'Antes',
  43   'main.later': 'Después',
  44   'main.files': '{count} archivos',
  45   'main.fileLabel': '{name}, {size}',
  46   'main.readyLabel': '{name}, {size}, {messages}',
  47   'main.rulesCleared': 'Las reglas de sesión se han borrado porque cambió el orden de los archivos',
  48 
  49   'filework.capture': '{name} es una captura de red. FIX Lens aún no puede leerla.',
  50   'filework.notText': '{name} no es un archivo de texto.',
  51   'filework.damaged': '{name} está dañado y no se puede leer',
  52   'filework.openOne': 'Abra al menos un archivo.',
  53   'filework.files': '{count} archivos',
  54   'filework.empty': 'No se han encontrado mensajes FIX en el archivo.',
  55   'filework.errorAt': 'Mensaje {number}: {problem} en la línea {line}, columna {column}',
  56   'filework.errorAtFile': 'Mensaje {number}: {problem} en {file}, línea {line}, columna {column}',
  57   'filework.unknownType': 'Tipo de mensaje desconocido: {type}',
  58   'filework.notReady': 'No hay ningún archivo listo.',
  59   'filework.badOrder': 'El orden debe incluir cada índice de archivo exactamente una vez.',
  60 
  61   'pieces.tooLarge': 'El log tiene {bytes} bytes y {messages} posibles mensajes; divídalo en partes más pequeñas.',
  62 
  63   'limits.tooLarge': 'El log tiene {bytes} bytes y {messages} posibles mensajes; divídalo en partes más pequeñas.',
  64 
  65   'framing.error': 'Mensaje {number}: {problem} en la posición {position}',
  66   'framing.noBeginString': 'sin BeginString',
  67   'framing.fieldWithoutEquals': "campo sin '='",
  68   'framing.badTag': "tag incorrecto '{tag}'",
  69   'framing.headerOrder': 'orden de la cabecera incorrecto',
  70   'framing.missingChecksum': 'falta CheckSum (tag 10)',
  71   'framing.checksumFormat': 'formato de CheckSum incorrecto',
  72   'framing.bodyLengthNotNumber': 'BodyLength (9) no es un número',
  73   'framing.bodyLengthMismatch': 'BodyLength (9) indica {expected}, la longitud real es {actual}',
  74   'framing.checksumMismatch': 'CheckSum no coincide',
  75 
  76   'decode.unknownValue': 'valor desconocido',
  77   'decode.unknownTag': 'Tag desconocido {tag}',
  78   'decode.label': 'Mensaje {number}: {title}',
  79   'decode.unsupported': 'versión no admitida {version}',
  80 
  81   'validate.unknownTag': 'Tag desconocido {tag}',
  82   'validate.required': '{label} es obligatorio en {name} y falta',
  83   'validate.duplicate': '{label} aparece más de una vez',
  84   'validate.emptyValue': '{label} no tiene valor',
  85   'validate.notInCodeSet': '{label} tiene un valor que no está en su conjunto de códigos',
  86   'validate.badFormat': '{label} no se ajusta al formato de {type}',
  87 
  88   'groups.unknownTag': 'Tag desconocido {tag}',
  89   'groups.requiredInEntry': '{label} es obligatorio en cada entrada de {group} y falta en la entrada {entry}',
  90   'groups.count.one': '{label} indica {value}, se encontró {count} entrada',
  91   'groups.count.other': '{label} indica {value}, se encontraron {count} entradas',
  92   'groups.outside': '{label} pertenece al grupo {group} y aparece fuera de él',
  93   'groups.notInMessage': '{label} no está definido para {name} en {version}',
  94   'groups.first': 'Una entrada de {group} debe empezar por {label}',
  95 
  96   'execution.noExecType': 'ExecutionReport (sin ExecType)',
  97   'execution.execType': 'ExecutionReport (ExecType {execType})',
  98 
  99   'sessions.choseSub': 'Ha elegido separar este par por SubID y LocationID.',
 100   'sessions.choseComp': 'Ha elegido leer este par como una sola sesión.',
 101   'sessions.logonsSplit': 'Los Logon de este par llevan SubID o LocationID distintos, así que cada uno es una sesión propia.',
 102   'sessions.logonsSame': 'Los Logon de este par llevan los mismos SubID y LocationID, así que es una sola sesión.',
 103   'sessions.noLogon': 'No hay Logon para este par.',
 104   'sessions.breaksComp.one': 'Leído como una sola sesión, la secuencia se interrumpe {count} vez;',
 105   'sessions.breaksComp.other': 'Leído como una sola sesión, la secuencia se interrumpe {count} veces;',
 106   'sessions.breaksSub.one': 'separado por SubID y LocationID, {count} vez.',
 107   'sessions.breaksSub.other': 'separado por SubID y LocationID, {count} veces.',
 108   'sessions.eachOwn': 'Así que cada uno es una sesión propia.',
 109   'sessions.oneSession': 'Así que es una sola sesión.',
 110   'sessions.noLogonInLog': 'No hay Logon en el log, así que no se comprueba si hay retrasos en los Heartbeat.',
 111   'sessions.noInterval': 'El Logon no tiene un HeartBtInt (108) utilizable, así que no se comprueba si hay retrasos en los Heartbeat.',
 112   'sessions.unreadable.one': '{count} mensaje no tiene un SendingTime (52) legible y queda fuera de la comprobación de retrasos en los Heartbeat.',
 113   'sessions.unreadable.other': '{count} mensajes no tienen un SendingTime (52) legible y quedan fuera de la comprobación de retrasos en los Heartbeat.',
 114 
 115   'timeline.rejects': 'rechaza #{number} ({name})',
 116   'timeline.rejectsMissing': 'rechaza el mensaje número {number}, que no está en este log',
 117   'timeline.tagNamed': 'tag {tag} {name}',
 118   'timeline.tag': 'tag {tag}',
 119   'timeline.messageType': 'tipo de mensaje {type}',
 120   'timeline.reason': 'motivo: {reason}',
 121   'timeline.badRange': 'no se puede leer el rango solicitado',
 122   'timeline.asked': 'pidió de {begin} a {end}',
 123   'timeline.askedLatest': 'pidió de {begin} al último ({end})',
 124   'timeline.resent': 'reenviados {runs}',
 125   'timeline.gapFilled': 'cubiertos con GapFill {runs}',
 126   'timeline.notAnswered': 'sin respuesta {runs}',
 127   'timeline.late': 'ningún mensaje de {sender} entre {from} y {to}; el intervalo es de {interval} s',
 128   'timeline.restart': 'reinicio',
 129   'timeline.backToOne': 'los números vuelven a 1',
 130   'timeline.continued': 'los números continúan',
 131   'timeline.wentTo': 'los números pasaron a {seq}, se esperaba {expected}',
 132   'timeline.resetFlag': 'ResetSeqNumFlag activado',
 133   'timeline.dailyReset': 'reinicio diario',
 134   'timeline.noTestReqId': 'sin TestReqID (112)',
 135   'timeline.testNotAnswered': 'sin respuesta en este log',
 136   'timeline.answers': 'responde a #{number}',
 137   'timeline.answeredBy': 'respondido por #{number}',
 138   'timeline.notBefore': 'el número {seq} no aparece en este log antes de este mensaje',
 139   'timeline.repeats': 'repite #{number}',
 140   'timeline.expected': 'se esperaba {expected}, se recibió {seq}',
 141   'timeline.newSeqNo': 'NewSeqNo {next} no es mayor que el esperado {expected}; el número esperado no cambia',
 142   'timeline.noLogout': 'el último mensaje de la sesión, #{number}, no fue un Logout',
 143 
 144   'orderbook.notCheckedFill': 'No comprobado: a esta ejecución le falta una cantidad o un precio utilizable.',
 145   'orderbook.notCheckedReference': 'No comprobado: cancela o corrige una ejecución que no aparece antes en el log.',
 146   'orderbook.notCheckedTruncated': 'No comprobado: los primeros mensajes de la orden no están en el log.',
 147   'orderbook.replaceNote': 'LeavesQty y OrdStatus no se comprueban con OrderQty: un reemplazo cambió OrderQty.',
 148   'orderbook.sourceBase': '#{number} por {quantity}',
 149   'orderbook.sourceMore': '{list} y {count} más',
 150   'orderbook.noFills': 'sin ejecuciones',
 151   'orderbook.cumQty': 'CumQty es {cumQty}; las ejecuciones dan {total} ({source}).',
 152   'orderbook.avgPxZero': 'AvgPx es {avgPx}; las ejecuciones dan 0 ({source}).',
 153   'orderbook.avgPx': 'AvgPx es {avgPx}; las ejecuciones dan {average} ({source}).',
 154   'orderbook.leavesTerminal': 'LeavesQty es {leavesQty}; es 0 para una orden con estado {status}.',
 155   'orderbook.leavesDifference': 'LeavesQty es {leavesQty}; OrderQty {orderQty} menos CumQty {cumQty} da {difference}.',
 156   'orderbook.filledCumQty': 'OrdStatus es Filled, pero CumQty {cumQty} no coincide con OrderQty {orderQty}.',
 157   'orderbook.filledLeaves': 'OrdStatus es Filled, pero LeavesQty es {leavesQty}.',
 158   'orderbook.partiallyFilled': 'OrdStatus es PartiallyFilled, pero CumQty es {cumQty}.',
 159   'orderbook.cumDown': 'CumQty bajó de {previous} (#{number}) a {cumQty} sin una cancelación ni una corrección de ejecución.',
 160   'orderbook.fokPartial': 'Una orden FOK se ejecutó en parte: {filled} de {orderQty}.',
 161   'orderbook.filledInFull': 'ejecutada por completo',
 162   'orderbook.filledInPart': 'ejecutada en parte, el resto cancelado',
 163   'orderbook.cancelledNoFill': 'cancelada sin ejecución',
 164 
 165   'present.seq': 'sec. {number}',
 166   'present.tradeNote': 'Comprado y vendido son las cantidades ejecutadas según los ExecutionReport de este log, contadas una vez por ExecID, tras aplicar las cancelaciones y correcciones de ejecución.',
 167   'present.noTrades': 'No hay órdenes ni ejecuciones en los mensajes mostrados.',
 168   'present.noEvents': 'No se han encontrado eventos en la cronología.',
 169   'present.unmatched.one': '{count} cancelación o corrección de ejecución se refiere a una ejecución que no está en este log.',
 170   'present.unmatched.other': '{count} cancelaciones o correcciones de ejecución se refieren a una ejecución que no está en este log.',
 171   'present.leftOut.one': 'Se dejó fuera {count} ejecución porque su cantidad o su precio no es un número.',
 172   'present.leftOut.other': 'Se dejaron fuera {count} ejecuciones porque su cantidad o su precio no es un número.',
 173   'present.shownOf': '{shown} de {total} {nouns}',
 174   'present.total': '{count} {noun}',
 175   'present.valid.one': '{count} válido',
 176   'present.valid.other': '{count} válidos',
 177   'present.malformed.one': '{count} mal formado',
 178   'present.malformed.other': '{count} mal formados',
 179   'present.gaps.one': '{count} salto de secuencia',
 180   'present.gaps.other': '{count} saltos de secuencia',
 181   'present.orders.one': '{count} orden',
 182   'present.orders.other': '{count} órdenes',
 183   'present.withFindings.one': '{count} con incidencias',
 184   'present.withFindings.other': '{count} con incidencias',
 185   'present.separate': 'Separar por SubID y LocationID',
 186   'present.readAsOne': 'Leer como una sola sesión',
 187   'present.reason': 'motivo: {reason}',
 188   'present.filledAt': '{quantity} ejecutado @ {price}',
 189   'present.filled': '{quantity} ejecutado',
 190   'present.asOf': 'hasta el mensaje {number}',
 191   'present.fillsCountedFrom': 'ejecuciones contadas desde el mensaje {number}',
 192   'present.repeatsEvent': 'repite #{number}',
 193   'present.alsoTo': '#{number} (a {target})',
 194   'present.listAnd': '{items} y {last}',
 195   'present.also.one': 'La misma ejecución está en el mensaje {list}.',
 196   'present.also.other': 'La misma ejecución está en los mensajes {list}.',
 197   'present.answers': 'responde a #{number}',
 198   'present.notAnswered': 'sin respuesta',
 199   'present.answeredBy': 'respondido por #{number}',
 200   'present.malformedTitle': 'Mensaje mal formado',
 201   'present.repeatsMessage': 'Repite el mensaje #{number}.',
 202   'present.file': 'Archivo',
 203   'present.place': '{file}, línea {line}',
 204   'present.noMatch': 'No hay {nouns} que coincidan con los filtros actuales.',
 205 
 206   'paging.messages': 'mensajes',
 207   'paging.items': '{label} {from} a {to} de {total}',
 208   'paging.itemsShown': '{label} {from} a {to} de {total} en pantalla',
 209   'paging.sessions': 'Sesiones {from} a {to} de {total}',
 210   'paging.sessionsShown': 'Sesiones {from} a {to} de {total} en pantalla',
 211   'paging.orders': 'Órdenes {from} a {to} de {total}',
 212   'paging.ordersShown': 'Órdenes {from} a {to} de {total} en pantalla',
 213   'paging.symbols': 'Símbolos {from} a {to} de {total}',
 214   'paging.symbolsShown': 'Símbolos {from} a {to} de {total} en pantalla',
 215 
 216   'render.symbol': 'Símbolo',
 217   'render.buyOrders': 'Órdenes de compra',
 218   'render.bought': 'Comprado',
 219   'render.avgBuy': 'Precio medio de compra',
 220   'render.sellOrders': 'Órdenes de venta',
 221   'render.sold': 'Vendido',
 222   'render.avgSell': 'Precio medio de venta',
 223   'render.net': 'Neto',
 224   'render.all': 'Todos',
 225   'render.onlyFindings': 'Solo mensajes con incidencias',
 226   'render.clearFilters': 'Quitar filtros',
 227   'render.session': 'Sesión',
 228   'render.messages': 'Mensajes',
 229   'render.first': 'Primero',
 230   'render.last': 'Último',
 231   'render.gaps': 'Saltos',
 232   'render.tooLow': 'Demasiado bajos',
 233   'render.resends': 'Reenvíos',
 234   'render.rejects': 'Rechazos',
 235   'render.restarts': 'Reinicios',
 236   'render.late': 'Tardíos',
 237   'render.clean': 'sin incidencias',
 238   'render.pageFirst': 'Primera',
 239   'render.pagePrevious': 'Anterior',
 240   'render.pageNext': 'Siguiente',
 241   'render.pageLast': 'Última',
 242   'render.showAll': 'Mostrar todos los mensajes',
 243   'render.order': 'Orden',
 244   'render.orderSession': 'Sesión',
 245   'render.terms': 'Condiciones',
 246   'render.state': 'Estado',
 247   'render.filled': 'Ejecutado',
 248   'render.avgPx': 'Precio medio',
 249   'render.findings': 'Incidencias',
 250   'render.tag': 'Tag',
 251   'render.field': 'Campo',
 252   'render.value': 'Valor',
 253   'render.meaning': 'Significado',
 254 
 255   'fix.name': 'Log FIX',
 256   'fix.noun.one': 'mensaje',
 257   'fix.noun.other': 'mensajes',
 258   'fix.empty': 'No se han encontrado mensajes FIX en el texto pegado.',
 259   'fix.account': 'Account',
 260   'fix.reread': 'No se pudo volver a leer el mensaje FIX.',
 261 
 262   'delimited.name': 'Historial de órdenes (formato delimitado)',
 263   'delimited.noun.one': 'fila',
 264   'delimited.noun.other': 'filas',
 265   'delimited.empty': 'No se han encontrado filas en el texto pegado.',
 266   'delimited.label': 'Fila',
 267   'delimited.account': 'Account',
 268   'delimited.client': 'Cliente',
 269   'delimited.executor': 'Ejecutor',
 270   'delimited.rowError': 'Fila {number}: {count} valores, pero la cabecera tiene {expected}',
 271   'delimited.tooLarge': 'El texto tiene {bytes} bytes y {messages} filas; divídalo en partes más pequeñas.',
 272 });

===== tools/build-release.mjs =====
   1 import { createHash } from 'node:crypto';
   2 import { lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
   3 import { dirname, join, resolve } from 'node:path';
   4 import { fileURLToPath } from 'node:url';
   5 
   6 const repo = fileURLToPath(new URL('../', import.meta.url));
   7 const entryTags = [
   8   ['styles.css', '<link rel="stylesheet" href="styles.css">'],
   9   ['src/main.js', '<script type="module" src="src/main.js">'],
  10 ];
  11 const notFound = '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><title>Not found</title></head><body>Not found.</body></html>\n';
  12 
  13 export const HEADERS = [
  14   ['Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests"],
  15   ['Strict-Transport-Security', 'max-age=31536000; includeSubDomains'],
  16   ['X-Content-Type-Options', 'nosniff'],
  17   ['X-Frame-Options', 'DENY'],
  18   ['Referrer-Policy', 'no-referrer'],
  19   ['Permissions-Policy', 'accelerometer=(), autoplay=(), camera=(), clipboard-read=(), clipboard-write=(), display-capture=(), encrypted-media=(), fullscreen=(), geolocation=(), gyroscope=(), hid=(), idle-detection=(), interest-cohort=(), magnetometer=(), microphone=(), midi=(), payment=(), picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), serial=(), usb=(), xr-spatial-tracking=()'],
  20   ['Cross-Origin-Opener-Policy', 'same-origin'],
  21   ['Cross-Origin-Embedder-Policy', 'require-corp'],
  22   ['Cross-Origin-Resource-Policy', 'same-origin'],
  23 ];
  24 
  25 function readRepoFile(path) {
  26   const file = join(repo, path);
  27   if (!lstatSync(file).isFile()) throw new Error(`Not a regular source file: ${path}`);
  28   return readFileSync(file);
  29 }
  30 
  31 function addSourceFiles(files, dir) {
  32   const source = join(repo, dir);
  33   if (!lstatSync(source).isDirectory()) throw new Error(`Not a source directory: ${dir}`);
  34   for (const entry of readdirSync(source, { withFileTypes: true })) {
  35     const path = `${dir}/${entry.name}`;
  36     if (entry.isDirectory()) addSourceFiles(files, path);
  37     else files.set(path, readRepoFile(path));
  38   }
  39 }
  40 
  41 function releasePage(files) {
  42   // Latin-1 maps each byte to one character, preserving all bytes outside the two edits.
  43   let page = readRepoFile('index.html').toString('latin1');
  44   for (const [asset, tag] of entryTags) {
  45     const parts = page.split(tag);
  46     if (parts.length !== 2) throw new Error(`Expected exactly one ${tag} in index.html`);
  47     const hash = createHash('sha384').update(files.get(asset)).digest('base64');
  48     page = parts.join(`${tag.slice(0, -1)} integrity="sha384-${hash}">`);
  49   }
  50   return Buffer.from(page, 'latin1');
  51 }
  52 
  53 export function buildRelease(out) {
  54   if (typeof out !== 'string' || out.length === 0) throw new Error('Usage: node tools/build-release.mjs <new folder>');
  55   const dest = resolve(out);
  56   const files = new Map([['styles.css', readRepoFile('styles.css')]]);
  57   addSourceFiles(files, 'src');
  58   files.set('index.html', releasePage(files));
  59   files.set('404.html', notFound);
  60   files.set('_headers', ['/*\n', ...HEADERS.map(([name, value]) => `  ${name}: ${value}\n`)].join(''));
  61   const manifest = [...files.keys()].sort().map((path) => {
  62     const hash = createHash('sha256').update(files.get(path)).digest('hex');
  63     return `${hash}  ${path}\n`;
  64   }).join('');
  65   files.set('SHA256SUMS', manifest);
  66 
  67   // Non-recursive creation refuses any existing destination before writing a file.
  68   mkdirSync(dest);
  69   for (const [path, bytes] of files) {
  70     const file = join(dest, path);
  71     mkdirSync(dirname(file), { recursive: true });
  72     writeFileSync(file, bytes, { flag: 'wx' });
  73   }
  74   return files.size;
  75 }
  76 
  77 if (import.meta.main ?? (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))) {
  78   try {
  79     const out = process.argv[2];
  80     const count = buildRelease(out);
  81     process.stdout.write(`${count} files written to ${out}\n`);
  82   } catch (error) {
  83     process.stderr.write(`${error.message}\n`);
  84     process.exitCode = 1;
  85   }
  86 }
