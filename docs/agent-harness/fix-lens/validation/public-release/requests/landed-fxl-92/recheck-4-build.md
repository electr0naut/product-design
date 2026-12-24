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
code that follows (this is part 4 of 4: the texts in both languages, the build and the headers). For EACH item, read the code and answer:
- Verdict: fixed, partly fixed, not fixed, or cannot tell from this code.
- Why: the file and lines that do it, and what bounds the work or blocks the attack now.
- If not fully fixed: the exact input or steps that still show the problem, and its harm.
Then list anything the fixes themselves broke or newly opened (a limit applied after the work instead of
before; a check that can be bypassed; a new loop or regular expression on the visitor's input without a
bound; text from the log reaching markup; a request, storage or leak). Do not review items not listed
unless you find something that lets an attacker run code, change what the visitor sees, or leak the log.

THE FIXES TO RE-CHECK.
- G13, Q6. The policy in the `<meta>` tag of index.html was weaker than the `_headers` one (no `object-src`,
  no `base-uri`, ...). Fix: as strict as the header's, except `upgrade-insecure-requests`, left out of the
  meta on purpose so the page still starts on plain HTTP; the header keeps it (FXL-91). Check every
  directive of both, and that the source audit compares the right text.
- G21. The builder published any file under `src`. Fix: it publishes only the files it lists.
- Q4. The dictionary builder did not check its vendor files against the commit `SOURCE.md` names. Fix:
  their SHA-256 are written in `SOURCE.md` and checked before building (FXL-91).
- G25 (note, unchanged on purpose). The integrity values cover the stylesheet and the entry module only;
  say whether that is still acceptable for a same-origin static page with this policy.
- The texts. Every key has both languages with the same placeholders; no text is treated as markup; the
  new refusal texts name the limit.

ANSWER FORMAT. One numbered entry per fix above, in that order, with its ID. Then "New findings", each with
title, file and line, how to reproduce, harm, severity (critical, high, medium, low or note, with the reason)
and fix. Then "Questions" (doubts you could not turn into a reproduction). End with one line:
"Re-checked N fixes: F fixed, P partly, X not fixed, C cannot tell; M new findings."
Do not pad: one line for a fix that is sound. Do not report style.

THE FILES (each line carries its number).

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
  29 const SHOWN_LIMIT = 1000;
  30 // Unicode mode matches a lone surrogate, but never either half of a whole pair.
  31 const hiddenCharacters = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u061C\u200E\u200F\u2028-\u202E\u2066-\u2069\uD800-\uDFFF\uFEFF]/gu;
  32 
  33 export function shownText(value) {
  34   const text = String(value);
  35   const start = text.slice(0, SHOWN_LIMIT).replace(hiddenCharacters,
  36     ch => `U+${ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`);
  37   return text.length <= SHOWN_LIMIT ? start : t('shown.cut', { start, count: text.length.toLocaleString('en-US') });
  38 }
  39 
  40 export function chooseLanguage(hash, preferred) {
  41   if (hash === '#lang=en') return 'en';
  42   if (hash === '#lang=es') return 'es';
  43   const first = preferred?.[0]?.toLowerCase();
  44   return first === 'es' || first?.startsWith('es-') ? 'es' : 'en';
  45 }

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
  48   'main.unexpected': 'FIX Lens could not read the log because of an unexpected error.',
  49   'main.repeatsLeftOut': 'Left out because the same file was chosen more than once: {names}',
  50 
  51   'filework.capture': '{name} is a network capture. FIX Lens cannot read it yet.',
  52   'filework.notText': '{name} is not a text file.',
  53   'filework.damaged': '{name} is damaged and cannot be read',
  54   'filework.tooManyMembers': '{name} has more than {limit} gzip members; FIX Lens does not read gzip files with that many.',
  55   'filework.openOne': 'Open at least one file.',
  56   'filework.files': '{count} files',
  57   'filework.empty': 'No FIX messages found in the file.',
  58   'filework.errorAt': 'Message {number}: {problem} at line {line}, column {column}',
  59   'filework.errorAtFile': 'Message {number}: {problem} at {file}, line {line}, column {column}',
  60   'filework.unknownType': 'Unknown message type: {type}',
  61   'filework.notReady': 'No file is ready.',
  62   'filework.badOrder': 'Order must list every file index once.',
  63   'filework.unexpected': 'FIX Lens could not read the log because of an unexpected error.',
  64 
  65   'pieces.tooLarge': 'Log has {bytes} bytes and {messages} message candidates; split the log into smaller chunks.',
  66   'pieces.lineTooLong': 'A line of the log is longer than {limit} bytes; FIX Lens does not read lines that long.',
  67   'pieces.tooManyFields': 'Log has more than {limit} fields; split the log into smaller chunks.',
  68 
  69   'limits.tooLarge': 'Log has {bytes} bytes and {messages} message candidates; split the log into smaller chunks.',
  70   'limits.tooManyBytes': 'Pasted text has {bytes} bytes; the limit is {limit} bytes. Split it into smaller parts.',
  71   'limits.tooManyFields': 'Pasted log has more than {limit} fields; split the log into smaller chunks.',
  72 
  73   'framing.error': 'Message {number}: {problem} at position {position}',
  74   'framing.noBeginString': 'no BeginString',
  75   'framing.fieldWithoutEquals': "field without '='",
  76   'framing.badTag': "bad tag '{tag}'",
  77   'framing.headerOrder': 'header order wrong',
  78   'framing.missingChecksum': 'missing CheckSum (tag 10)',
  79   'framing.checksumFormat': 'CheckSum format wrong',
  80   'framing.bodyLengthNotNumber': 'BodyLength (9) not a number',
  81   'framing.bodyLengthMismatch': 'BodyLength (9) says {expected}, actual {actual}',
  82   'framing.checksumMismatch': 'CheckSum mismatch',
  83   'framing.tooManyFields': 'more than {limit} fields',
  84 
  85   'decode.unknownValue': 'unknown value',
  86   'decode.unknownTag': 'Unknown tag {tag}',
  87   'decode.label': 'Message {number}: {title}',
  88   'decode.unsupported': 'unsupported version {version}',
  89 
  90   'validate.unknownTag': 'Unknown tag {tag}',
  91   'validate.required': '{label} is required in {name} and is missing',
  92   'validate.duplicate': '{label} appears more than once',
  93   'validate.emptyValue': '{label} has no value',
  94   'validate.notInCodeSet': '{label} has a value that is not in its code set',
  95   'validate.badFormat': '{label} does not have the form of {type}',
  96 
  97   'groups.unknownTag': 'Unknown tag {tag}',
  98   'groups.requiredInEntry': '{label} is required in each {group} entry and is missing from entry {entry}',
  99   'groups.count.one': '{label} says {value}, {count} entry found',
 100   'groups.count.other': '{label} says {value}, {count} entries found',
 101   'groups.outside': '{label} belongs to the {group} group and appears outside it',
 102   'groups.notInMessage': '{label} is not defined for {name} in {version}',
 103   'groups.first': 'A {group} entry must start with {label}',
 104 
 105   'execution.noExecType': 'ExecutionReport (no ExecType)',
 106   'execution.execType': 'ExecutionReport (ExecType {execType})',
 107 
 108   'sessions.choseSub': 'You chose to separate this pair by SubID and LocationID.',
 109   'sessions.choseComp': 'You chose to read this pair as one session.',
 110   'sessions.logonsSplit': 'Logons of this pair carry different SubIDs or LocationIDs, so each is its own session.',
 111   'sessions.logonsSame': 'The Logons of this pair carry the same SubIDs and LocationIDs, so it is one session.',
 112   'sessions.noLogon': 'No Logon for this pair.',
 113   'sessions.breaksComp.one': 'Read as one session its sequence numbers break {count} time;',
 114   'sessions.breaksComp.other': 'Read as one session its sequence numbers break {count} times;',
 115   'sessions.breaksSub.one': 'read by SubID and LocationID, {count} time.',
 116   'sessions.breaksSub.other': 'read by SubID and LocationID, {count} times.',
 117   'sessions.eachOwn': 'So each is its own session.',
 118   'sessions.oneSession': 'So it is one session.',
 119   'sessions.noLogonInLog': 'No Logon in the log, so late heartbeats are not checked.',
 120   'sessions.noInterval': 'The Logon has no usable HeartBtInt (108), so late heartbeats are not checked.',
 121   'sessions.unreadable.one': '{count} message has no readable SendingTime (52) and is not checked for late heartbeats.',
 122   'sessions.unreadable.other': '{count} messages have no readable SendingTime (52) and are not checked for late heartbeats.',
 123 
 124   'timeline.rejects': 'rejects #{number} ({name})',
 125   'timeline.rejectsMissing': 'rejects number {number}, which is not in this log',
 126   'timeline.tagNamed': 'tag {tag} {name}',
 127   'timeline.tag': 'tag {tag}',
 128   'timeline.messageType': 'message type {type}',
 129   'timeline.reason': 'reason: {reason}',
 130   'timeline.badRange': 'the range asked cannot be read',
 131   'timeline.asked': 'asked {begin} to {end}',
 132   'timeline.askedLatest': 'asked {begin} to the latest ({end})',
 133   'timeline.resent': 'resent {runs}',
 134   'timeline.gapFilled': 'gap-filled {runs}',
 135   'timeline.notAnswered': 'not answered {runs}',
 136   'timeline.tooManyRuns': 'answered in {count} separate runs, too many to list; every number was answered',
 137   'timeline.tooManyRunsGaps': 'answered in {count} separate runs, too many to list; some numbers were not answered',
 138   'timeline.late': 'nothing from {sender} between {from} and {to}; the interval is {interval} s',
 139   'timeline.restart': 'restart',
 140   'timeline.backToOne': 'numbers back to 1',
 141   'timeline.continued': 'numbers continued',
 142   'timeline.wentTo': 'numbers went to {seq}, expected {expected}',
 143   'timeline.resetFlag': 'ResetSeqNumFlag set',
 144   'timeline.dailyReset': 'daily reset',
 145   'timeline.noTestReqId': 'no TestReqID (112)',
 146   'timeline.testNotAnswered': 'not answered in this log',
 147   'timeline.answers': 'answers #{number}',
 148   'timeline.answeredBy': 'answered by #{number}',
 149   'timeline.notBefore': 'number {seq} is not in this log before it',
 150   'timeline.repeats': 'repeats #{number}',
 151   'timeline.expected': 'expected {expected}, received {seq}',
 152   'timeline.newSeqNo': 'NewSeqNo {next} is not above the expected {expected}; the expected number does not move',
 153   'timeline.noLogout': "the session's last message, #{number}, was not a Logout",
 154 
 155   'orderbook.notCheckedFill': 'Not checked: this fill has no usable quantity or price.',
 156   'orderbook.notCheckedReference': 'Not checked: it cancels or corrects an execution that is not in the log before it.',
 157   'orderbook.notCheckedTruncated': "Not checked: the order's first messages are not in the log.",
 158   'orderbook.cancelledAhead': 'Not counted: the trade cancel in message #{number}, which stands before it in the log, removes this execution.',
 159   'orderbook.correctedAhead': 'Counted with the quantity and price of the trade correction in message #{number}, which stands before it in the log; its CumQty and AvgPx are not checked.',
 160   'orderbook.replaceNote': 'LeavesQty and OrdStatus not checked against OrderQty: it changed by a replace.',
 161   'orderbook.sourceBase': '#{number} for {quantity}',
 162   'orderbook.sourceMore': '{list} and {count} more',
 163   'orderbook.noFills': 'no fills',
 164   'orderbook.cumQty': 'CumQty is {cumQty}; the fills give {total} ({source}).',
 165   'orderbook.avgPxZero': 'AvgPx is {avgPx}; the fills give 0 ({source}).',
 166   'orderbook.avgPx': 'AvgPx is {avgPx}; the fills give {average} ({source}).',
 167   'orderbook.leavesTerminal': 'LeavesQty is {leavesQty}; it is 0 for an order that is {status}.',
 168   'orderbook.leavesDifference': 'LeavesQty is {leavesQty}; OrderQty {orderQty} minus CumQty {cumQty} gives {difference}.',
 169   'orderbook.filledCumQty': 'OrdStatus is Filled, but CumQty {cumQty} is not OrderQty {orderQty}.',
 170   'orderbook.filledLeaves': 'OrdStatus is Filled, but LeavesQty is {leavesQty}.',
 171   'orderbook.partiallyFilled': 'OrdStatus is PartiallyFilled, but CumQty is {cumQty}.',
 172   'orderbook.cumDown': 'CumQty went down from {previous} (#{number}) to {cumQty} without a trade cancel or correction.',
 173   'orderbook.fokPartial': 'A FOK order was filled in part: {filled} of {orderQty}.',
 174   'orderbook.filledInFull': 'filled in full',
 175   'orderbook.filledInPart': 'filled in part, the rest cancelled',
 176   'orderbook.cancelledNoFill': 'cancelled without a fill',
 177 
 178   'present.seq': 'seq {number}',
 179   'present.tradeNote': 'Bought and sold are filled quantities from execution reports in this log, counted once per ExecID, after trade cancels and corrections.',
 180   'present.noTrades': 'No orders or fills in the messages shown.',
 181   'present.noEvents': 'No timeline events found.',
 182   'present.unmatched.one': '{count} trade cancel or correction refers to an execution that is not in this log.',
 183   'present.unmatched.other': '{count} trade cancels or corrections refer to an execution that is not in this log.',
 184   'present.leftOut.one': '{count} fill was left out because its quantity or price is not a number.',
 185   'present.leftOut.other': '{count} fills were left out because their quantity or price is not a number.',
 186   'present.shownOf': '{shown} of {total} {nouns}',
 187   'present.total': '{count} {noun}',
 188   'present.valid.one': '{count} valid',
 189   'present.valid.other': '{count} valid',
 190   'present.malformed.one': '{count} malformed',
 191   'present.malformed.other': '{count} malformed',
 192   'present.gaps.one': '{count} sequence gap',
 193   'present.gaps.other': '{count} sequence gaps',
 194   'present.orders.one': '{count} order',
 195   'present.orders.other': '{count} orders',
 196   'present.withFindings.one': '{count} with findings',
 197   'present.withFindings.other': '{count} with findings',
 198   'present.separate': 'Separate by SubID and LocationID',
 199   'present.readAsOne': 'Read as one session',
 200   'present.reason': 'reason: {reason}',
 201   'present.filledAt': '{quantity} filled @ {price}',
 202   'present.filled': '{quantity} filled',
 203   'present.asOf': 'as of message {number}',
 204   'present.fillsCountedFrom': 'fills counted from message {number}',
 205   'present.repeatsEvent': 'repeats #{number}',
 206   'present.alsoTo': '#{number} (to {target})',
 207   'present.listAnd': '{items} and {last}',
 208   'present.also.one': 'The same execution is in message {list}.',
 209   'present.also.other': 'The same execution is in messages {list}.',
 210   'present.alsoMany': 'The same execution is in {count} other messages. The first {shown} are {list}.',
 211   'present.answers': 'answers #{number}',
 212   'present.notAnswered': 'not answered',
 213   'present.answeredBy': 'answered by #{number}',
 214   'present.malformedTitle': 'Malformed message',
 215   'present.repeatsMessage': 'Repeats message #{number}.',
 216   'present.file': 'File',
 217   'present.place': '{file}, line {line}',
 218   'present.noMatch': 'No {nouns} match the current filters.',
 219   'present.moreFields.one': '{count} more field is not shown.',
 220   'present.moreFields.other': '{count} more fields are not shown.',
 221   'present.moreFindings.one': '{count} more finding is not shown.',
 222   'present.moreFindings.other': '{count} more findings are not shown.',
 223   'present.filterMore': 'The first {shown} of {count} values are listed.',
 224 
 225   'shown.cut': '{start}… ({count} characters in all)',
 226 
 227   'paging.messages': 'messages',
 228   'paging.items': '{label} {from} to {to} of {total}',
 229   'paging.itemsShown': '{label} {from} to {to} of {total} shown',
 230   'paging.sessions': 'Sessions {from} to {to} of {total}',
 231   'paging.sessionsShown': 'Sessions {from} to {to} of {total} shown',
 232   'paging.orders': 'Orders {from} to {to} of {total}',
 233   'paging.ordersShown': 'Orders {from} to {to} of {total} shown',
 234   'paging.symbols': 'Symbols {from} to {to} of {total}',
 235   'paging.symbolsShown': 'Symbols {from} to {to} of {total} shown',
 236 
 237   'render.symbol': 'Symbol',
 238   'render.buyOrders': 'Buy orders',
 239   'render.bought': 'Bought',
 240   'render.avgBuy': 'Avg buy',
 241   'render.sellOrders': 'Sell orders',
 242   'render.sold': 'Sold',
 243   'render.avgSell': 'Avg sell',
 244   'render.net': 'Net',
 245   'render.all': 'All',
 246   'render.onlyFindings': 'Only messages with findings',
 247   'render.clearFilters': 'Clear filters',
 248   'render.session': 'Session',
 249   'render.messages': 'Messages',
 250   'render.first': 'First',
 251   'render.last': 'Last',
 252   'render.gaps': 'Gaps',
 253   'render.tooLow': 'Too low',
 254   'render.resends': 'Resends',
 255   'render.rejects': 'Rejects',
 256   'render.restarts': 'Restarts',
 257   'render.late': 'Late',
 258   'render.clean': 'clean',
 259   'render.pageFirst': 'First',
 260   'render.pagePrevious': 'Previous',
 261   'render.pageNext': 'Next',
 262   'render.pageLast': 'Last',
 263   'render.showAll': 'Show all messages',
 264   'render.order': 'Order',
 265   'render.orderSession': 'Session',
 266   'render.terms': 'Terms',
 267   'render.state': 'State',
 268   'render.filled': 'Filled',
 269   'render.avgPx': 'Avg px',
 270   'render.findings': 'Findings',
 271   'render.tag': 'Tag',
 272   'render.field': 'Field',
 273   'render.value': 'Value',
 274   'render.meaning': 'Meaning',
 275 
 276   'fix.name': 'FIX log',
 277   'fix.noun.one': 'message',
 278   'fix.noun.other': 'messages',
 279   'fix.empty': 'No FIX messages found in the pasted text.',
 280   'fix.account': 'Account',
 281   'fix.reread': 'Could not reread the FIX message.',
 282 
 283   'delimited.name': 'Order history (delimited)',
 284   'delimited.noun.one': 'row',
 285   'delimited.noun.other': 'rows',
 286   'delimited.empty': 'No rows found in the pasted text.',
 287   'delimited.label': 'Row',
 288   'delimited.account': 'Account',
 289   'delimited.client': 'Client',
 290   'delimited.executor': 'Executor',
 291   'delimited.rowError': 'Row {number}: {count} values where the header has {expected}',
 292   'delimited.tooLarge': 'Text has {bytes} bytes and {messages} rows; split it into smaller parts.',
 293   'delimited.tooManyCells': 'Text has more than {limit} cells; split it into smaller parts.',
 294 });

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
  48   'main.unexpected': 'FIX Lens no ha podido leer el log por un error inesperado.',
  49   'main.repeatsLeftOut': 'No se han leído por haberse elegido el mismo archivo más de una vez: {names}',
  50 
  51   'filework.capture': '{name} es una captura de red. FIX Lens aún no puede leerla.',
  52   'filework.notText': '{name} no es un archivo de texto.',
  53   'filework.damaged': '{name} está dañado y no se puede leer',
  54   'filework.tooManyMembers': '{name} tiene más de {limit} miembros gzip; FIX Lens no lee archivos gzip con tantos miembros.',
  55   'filework.openOne': 'Abra al menos un archivo.',
  56   'filework.files': '{count} archivos',
  57   'filework.empty': 'No se han encontrado mensajes FIX en el archivo.',
  58   'filework.errorAt': 'Mensaje {number}: {problem} en la línea {line}, columna {column}',
  59   'filework.errorAtFile': 'Mensaje {number}: {problem} en {file}, línea {line}, columna {column}',
  60   'filework.unknownType': 'Tipo de mensaje desconocido: {type}',
  61   'filework.notReady': 'No hay ningún archivo listo.',
  62   'filework.badOrder': 'El orden debe incluir cada índice de archivo exactamente una vez.',
  63   'filework.unexpected': 'FIX Lens no ha podido leer el log por un error inesperado.',
  64 
  65   'pieces.tooLarge': 'El log tiene {bytes} bytes y {messages} posibles mensajes; divídalo en partes más pequeñas.',
  66   'pieces.lineTooLong': 'Una línea del log tiene más de {limit} bytes; FIX Lens no lee líneas tan largas.',
  67   'pieces.tooManyFields': 'El log tiene más de {limit} campos; divídalo en partes más pequeñas.',
  68 
  69   'limits.tooLarge': 'El log tiene {bytes} bytes y {messages} posibles mensajes; divídalo en partes más pequeñas.',
  70   'limits.tooManyBytes': 'El texto pegado tiene {bytes} bytes; el límite es de {limit} bytes. Divídalo en partes más pequeñas.',
  71   'limits.tooManyFields': 'El log pegado tiene más de {limit} campos; divídalo en partes más pequeñas.',
  72 
  73   'framing.error': 'Mensaje {number}: {problem} en la posición {position}',
  74   'framing.noBeginString': 'sin BeginString',
  75   'framing.fieldWithoutEquals': "campo sin '='",
  76   'framing.badTag': "tag incorrecto '{tag}'",
  77   'framing.headerOrder': 'orden de la cabecera incorrecto',
  78   'framing.missingChecksum': 'falta CheckSum (tag 10)',
  79   'framing.checksumFormat': 'formato de CheckSum incorrecto',
  80   'framing.bodyLengthNotNumber': 'BodyLength (9) no es un número',
  81   'framing.bodyLengthMismatch': 'BodyLength (9) indica {expected}, la longitud real es {actual}',
  82   'framing.checksumMismatch': 'CheckSum no coincide',
  83   'framing.tooManyFields': 'más de {limit} campos',
  84 
  85   'decode.unknownValue': 'valor desconocido',
  86   'decode.unknownTag': 'Tag desconocido {tag}',
  87   'decode.label': 'Mensaje {number}: {title}',
  88   'decode.unsupported': 'versión no admitida {version}',
  89 
  90   'validate.unknownTag': 'Tag desconocido {tag}',
  91   'validate.required': '{label} es obligatorio en {name} y falta',
  92   'validate.duplicate': '{label} aparece más de una vez',
  93   'validate.emptyValue': '{label} no tiene valor',
  94   'validate.notInCodeSet': '{label} tiene un valor que no está en su conjunto de códigos',
  95   'validate.badFormat': '{label} no se ajusta al formato de {type}',
  96 
  97   'groups.unknownTag': 'Tag desconocido {tag}',
  98   'groups.requiredInEntry': '{label} es obligatorio en cada entrada de {group} y falta en la entrada {entry}',
  99   'groups.count.one': '{label} indica {value}, se encontró {count} entrada',
 100   'groups.count.other': '{label} indica {value}, se encontraron {count} entradas',
 101   'groups.outside': '{label} pertenece al grupo {group} y aparece fuera de él',
 102   'groups.notInMessage': '{label} no está definido para {name} en {version}',
 103   'groups.first': 'Una entrada de {group} debe empezar por {label}',
 104 
 105   'execution.noExecType': 'ExecutionReport (sin ExecType)',
 106   'execution.execType': 'ExecutionReport (ExecType {execType})',
 107 
 108   'sessions.choseSub': 'Ha elegido separar este par por SubID y LocationID.',
 109   'sessions.choseComp': 'Ha elegido leer este par como una sola sesión.',
 110   'sessions.logonsSplit': 'Los Logon de este par llevan SubID o LocationID distintos, así que cada uno es una sesión propia.',
 111   'sessions.logonsSame': 'Los Logon de este par llevan los mismos SubID y LocationID, así que es una sola sesión.',
 112   'sessions.noLogon': 'No hay Logon para este par.',
 113   'sessions.breaksComp.one': 'Leído como una sola sesión, la secuencia se interrumpe {count} vez;',
 114   'sessions.breaksComp.other': 'Leído como una sola sesión, la secuencia se interrumpe {count} veces;',
 115   'sessions.breaksSub.one': 'separado por SubID y LocationID, {count} vez.',
 116   'sessions.breaksSub.other': 'separado por SubID y LocationID, {count} veces.',
 117   'sessions.eachOwn': 'Así que cada uno es una sesión propia.',
 118   'sessions.oneSession': 'Así que es una sola sesión.',
 119   'sessions.noLogonInLog': 'No hay Logon en el log, así que no se comprueba si hay retrasos en los Heartbeat.',
 120   'sessions.noInterval': 'El Logon no tiene un HeartBtInt (108) utilizable, así que no se comprueba si hay retrasos en los Heartbeat.',
 121   'sessions.unreadable.one': '{count} mensaje no tiene un SendingTime (52) legible y queda fuera de la comprobación de retrasos en los Heartbeat.',
 122   'sessions.unreadable.other': '{count} mensajes no tienen un SendingTime (52) legible y quedan fuera de la comprobación de retrasos en los Heartbeat.',
 123 
 124   'timeline.rejects': 'rechaza #{number} ({name})',
 125   'timeline.rejectsMissing': 'rechaza el mensaje número {number}, que no está en este log',
 126   'timeline.tagNamed': 'tag {tag} {name}',
 127   'timeline.tag': 'tag {tag}',
 128   'timeline.messageType': 'tipo de mensaje {type}',
 129   'timeline.reason': 'motivo: {reason}',
 130   'timeline.badRange': 'no se puede leer el rango solicitado',
 131   'timeline.asked': 'pidió de {begin} a {end}',
 132   'timeline.askedLatest': 'pidió de {begin} al último ({end})',
 133   'timeline.resent': 'reenviados {runs}',
 134   'timeline.gapFilled': 'cubiertos con GapFill {runs}',
 135   'timeline.notAnswered': 'sin respuesta {runs}',
 136   'timeline.tooManyRuns': 'respondida en {count} tramos separados, demasiados para listarlos; todos los números tuvieron respuesta',
 137   'timeline.tooManyRunsGaps': 'respondida en {count} tramos separados, demasiados para listarlos; algunos números no tuvieron respuesta',
 138   'timeline.late': 'ningún mensaje de {sender} entre {from} y {to}; el intervalo es de {interval} s',
 139   'timeline.restart': 'reinicio',
 140   'timeline.backToOne': 'los números vuelven a 1',
 141   'timeline.continued': 'los números continúan',
 142   'timeline.wentTo': 'los números pasaron a {seq}, se esperaba {expected}',
 143   'timeline.resetFlag': 'ResetSeqNumFlag activado',
 144   'timeline.dailyReset': 'reinicio diario',
 145   'timeline.noTestReqId': 'sin TestReqID (112)',
 146   'timeline.testNotAnswered': 'sin respuesta en este log',
 147   'timeline.answers': 'responde a #{number}',
 148   'timeline.answeredBy': 'respondido por #{number}',
 149   'timeline.notBefore': 'el número {seq} no aparece en este log antes de este mensaje',
 150   'timeline.repeats': 'repite #{number}',
 151   'timeline.expected': 'se esperaba {expected}, se recibió {seq}',
 152   'timeline.newSeqNo': 'NewSeqNo {next} no es mayor que el esperado {expected}; el número esperado no cambia',
 153   'timeline.noLogout': 'el último mensaje de la sesión, #{number}, no fue un Logout',
 154 
 155   'orderbook.notCheckedFill': 'No comprobado: a esta ejecución le falta una cantidad o un precio utilizable.',
 156   'orderbook.notCheckedReference': 'No comprobado: cancela o corrige una ejecución que no aparece antes en el log.',
 157   'orderbook.notCheckedTruncated': 'No comprobado: los primeros mensajes de la orden no están en el log.',
 158   'orderbook.cancelledAhead': 'No se cuenta: la cancelación de ejecución del mensaje #{number}, que aparece antes en el log, anula esta ejecución.',
 159   'orderbook.correctedAhead': 'Se cuenta con la cantidad y el precio de la corrección de ejecución del mensaje #{number}, que aparece antes en el log; su CumQty y su AvgPx no se comprueban.',
 160   'orderbook.replaceNote': 'LeavesQty y OrdStatus no se comprueban con OrderQty: un reemplazo cambió OrderQty.',
 161   'orderbook.sourceBase': '#{number} por {quantity}',
 162   'orderbook.sourceMore': '{list} y {count} más',
 163   'orderbook.noFills': 'sin ejecuciones',
 164   'orderbook.cumQty': 'CumQty es {cumQty}; las ejecuciones dan {total} ({source}).',
 165   'orderbook.avgPxZero': 'AvgPx es {avgPx}; las ejecuciones dan 0 ({source}).',
 166   'orderbook.avgPx': 'AvgPx es {avgPx}; las ejecuciones dan {average} ({source}).',
 167   'orderbook.leavesTerminal': 'LeavesQty es {leavesQty}; es 0 para una orden con estado {status}.',
 168   'orderbook.leavesDifference': 'LeavesQty es {leavesQty}; OrderQty {orderQty} menos CumQty {cumQty} da {difference}.',
 169   'orderbook.filledCumQty': 'OrdStatus es Filled, pero CumQty {cumQty} no coincide con OrderQty {orderQty}.',
 170   'orderbook.filledLeaves': 'OrdStatus es Filled, pero LeavesQty es {leavesQty}.',
 171   'orderbook.partiallyFilled': 'OrdStatus es PartiallyFilled, pero CumQty es {cumQty}.',
 172   'orderbook.cumDown': 'CumQty bajó de {previous} (#{number}) a {cumQty} sin una cancelación ni una corrección de ejecución.',
 173   'orderbook.fokPartial': 'Una orden FOK se ejecutó en parte: {filled} de {orderQty}.',
 174   'orderbook.filledInFull': 'ejecutada por completo',
 175   'orderbook.filledInPart': 'ejecutada en parte, el resto cancelado',
 176   'orderbook.cancelledNoFill': 'cancelada sin ejecución',
 177 
 178   'present.seq': 'sec. {number}',
 179   'present.tradeNote': 'Comprado y vendido son las cantidades ejecutadas según los ExecutionReport de este log, contadas una vez por ExecID, tras aplicar las cancelaciones y correcciones de ejecución.',
 180   'present.noTrades': 'No hay órdenes ni ejecuciones en los mensajes mostrados.',
 181   'present.noEvents': 'No se han encontrado eventos en la cronología.',
 182   'present.unmatched.one': '{count} cancelación o corrección de ejecución se refiere a una ejecución que no está en este log.',
 183   'present.unmatched.other': '{count} cancelaciones o correcciones de ejecución se refieren a una ejecución que no está en este log.',
 184   'present.leftOut.one': 'Se dejó fuera {count} ejecución porque su cantidad o su precio no es un número.',
 185   'present.leftOut.other': 'Se dejaron fuera {count} ejecuciones porque su cantidad o su precio no es un número.',
 186   'present.shownOf': '{shown} de {total} {nouns}',
 187   'present.total': '{count} {noun}',
 188   'present.valid.one': '{count} válido',
 189   'present.valid.other': '{count} válidos',
 190   'present.malformed.one': '{count} mal formado',
 191   'present.malformed.other': '{count} mal formados',
 192   'present.gaps.one': '{count} salto de secuencia',
 193   'present.gaps.other': '{count} saltos de secuencia',
 194   'present.orders.one': '{count} orden',
 195   'present.orders.other': '{count} órdenes',
 196   'present.withFindings.one': '{count} con incidencias',
 197   'present.withFindings.other': '{count} con incidencias',
 198   'present.separate': 'Separar por SubID y LocationID',
 199   'present.readAsOne': 'Leer como una sola sesión',
 200   'present.reason': 'motivo: {reason}',
 201   'present.filledAt': '{quantity} ejecutado @ {price}',
 202   'present.filled': '{quantity} ejecutado',
 203   'present.asOf': 'hasta el mensaje {number}',
 204   'present.fillsCountedFrom': 'ejecuciones contadas desde el mensaje {number}',
 205   'present.repeatsEvent': 'repite #{number}',
 206   'present.alsoTo': '#{number} (a {target})',
 207   'present.listAnd': '{items} y {last}',
 208   'present.also.one': 'La misma ejecución está en el mensaje {list}.',
 209   'present.also.other': 'La misma ejecución está en los mensajes {list}.',
 210   'present.alsoMany': 'La misma ejecución está en otros {count} mensajes. Los primeros {shown} son {list}.',
 211   'present.answers': 'responde a #{number}',
 212   'present.notAnswered': 'sin respuesta',
 213   'present.answeredBy': 'respondido por #{number}',
 214   'present.malformedTitle': 'Mensaje mal formado',
 215   'present.repeatsMessage': 'Repite el mensaje #{number}.',
 216   'present.file': 'Archivo',
 217   'present.place': '{file}, línea {line}',
 218   'present.noMatch': 'No hay {nouns} que coincidan con los filtros actuales.',
 219   'present.moreFields.one': 'No se muestra {count} campo más.',
 220   'present.moreFields.other': 'No se muestran {count} campos más.',
 221   'present.moreFindings.one': 'No se muestra {count} incidencia más.',
 222   'present.moreFindings.other': 'No se muestran {count} incidencias más.',
 223   'present.filterMore': 'Se listan los primeros {shown} de {count} valores.',
 224 
 225   'shown.cut': '{start}… ({count} caracteres en total)',
 226 
 227   'paging.messages': 'mensajes',
 228   'paging.items': '{label} {from} a {to} de {total}',
 229   'paging.itemsShown': '{label} {from} a {to} de {total} en pantalla',
 230   'paging.sessions': 'Sesiones {from} a {to} de {total}',
 231   'paging.sessionsShown': 'Sesiones {from} a {to} de {total} en pantalla',
 232   'paging.orders': 'Órdenes {from} a {to} de {total}',
 233   'paging.ordersShown': 'Órdenes {from} a {to} de {total} en pantalla',
 234   'paging.symbols': 'Símbolos {from} a {to} de {total}',
 235   'paging.symbolsShown': 'Símbolos {from} a {to} de {total} en pantalla',
 236 
 237   'render.symbol': 'Símbolo',
 238   'render.buyOrders': 'Órdenes de compra',
 239   'render.bought': 'Comprado',
 240   'render.avgBuy': 'Precio medio de compra',
 241   'render.sellOrders': 'Órdenes de venta',
 242   'render.sold': 'Vendido',
 243   'render.avgSell': 'Precio medio de venta',
 244   'render.net': 'Neto',
 245   'render.all': 'Todos',
 246   'render.onlyFindings': 'Solo mensajes con incidencias',
 247   'render.clearFilters': 'Quitar filtros',
 248   'render.session': 'Sesión',
 249   'render.messages': 'Mensajes',
 250   'render.first': 'Primero',
 251   'render.last': 'Último',
 252   'render.gaps': 'Saltos',
 253   'render.tooLow': 'Demasiado bajos',
 254   'render.resends': 'Reenvíos',
 255   'render.rejects': 'Rechazos',
 256   'render.restarts': 'Reinicios',
 257   'render.late': 'Tardíos',
 258   'render.clean': 'sin incidencias',
 259   'render.pageFirst': 'Primera',
 260   'render.pagePrevious': 'Anterior',
 261   'render.pageNext': 'Siguiente',
 262   'render.pageLast': 'Última',
 263   'render.showAll': 'Mostrar todos los mensajes',
 264   'render.order': 'Orden',
 265   'render.orderSession': 'Sesión',
 266   'render.terms': 'Condiciones',
 267   'render.state': 'Estado',
 268   'render.filled': 'Ejecutado',
 269   'render.avgPx': 'Precio medio',
 270   'render.findings': 'Incidencias',
 271   'render.tag': 'Tag',
 272   'render.field': 'Campo',
 273   'render.value': 'Valor',
 274   'render.meaning': 'Significado',
 275 
 276   'fix.name': 'Log FIX',
 277   'fix.noun.one': 'mensaje',
 278   'fix.noun.other': 'mensajes',
 279   'fix.empty': 'No se han encontrado mensajes FIX en el texto pegado.',
 280   'fix.account': 'Account',
 281   'fix.reread': 'No se pudo volver a leer el mensaje FIX.',
 282 
 283   'delimited.name': 'Historial de órdenes (formato delimitado)',
 284   'delimited.noun.one': 'fila',
 285   'delimited.noun.other': 'filas',
 286   'delimited.empty': 'No se han encontrado filas en el texto pegado.',
 287   'delimited.label': 'Fila',
 288   'delimited.account': 'Account',
 289   'delimited.client': 'Cliente',
 290   'delimited.executor': 'Ejecutor',
 291   'delimited.rowError': 'Fila {number}: {count} valores, pero la cabecera tiene {expected}',
 292   'delimited.tooLarge': 'El texto tiene {bytes} bytes y {messages} filas; divídalo en partes más pequeñas.',
 293   'delimited.tooManyCells': 'El texto tiene más de {limit} celdas; divídalo en partes más pequeñas.',
 294 });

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
  13 export const SOURCE_FILES = [
  14   'src/analyse.js',
  15   'src/core.js',
  16   'src/decimal.js',
  17   'src/decode.js',
  18   'src/dictionary.js',
  19   'src/dictionary/LICENSE',
  20   'src/dictionary/SOURCE.md',
  21   'src/dictionary/fix42.js',
  22   'src/dictionary/fix44.js',
  23   'src/execution.js',
  24   'src/facts.js',
  25   'src/filework.js',
  26   'src/filters.js',
  27   'src/framing.js',
  28   'src/groups.js',
  29   'src/i18n/en.js',
  30   'src/i18n/es.js',
  31   'src/i18n/index.js',
  32   'src/limits.js',
  33   'src/main.js',
  34   'src/orderbook.js',
  35   'src/orders.js',
  36   'src/paging.js',
  37   'src/pieces.js',
  38   'src/present.js',
  39   'src/readers/delimited.js',
  40   'src/readers/fix.js',
  41   'src/readers/index.js',
  42   'src/render.js',
  43   'src/sessions.js',
  44   'src/summary.js',
  45   'src/timeline.js',
  46   'src/validate.js',
  47   'src/worker.js',
  48 ];
  49 
  50 export const HEADERS = [
  51   ['Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests"],
  52   ['Strict-Transport-Security', 'max-age=31536000; includeSubDomains'],
  53   ['X-Content-Type-Options', 'nosniff'],
  54   ['X-Frame-Options', 'DENY'],
  55   ['Referrer-Policy', 'no-referrer'],
  56   ['Permissions-Policy', 'accelerometer=(), autoplay=(), camera=(), clipboard-read=(), clipboard-write=(), display-capture=(), encrypted-media=(), fullscreen=(), geolocation=(), gyroscope=(), hid=(), idle-detection=(), interest-cohort=(), magnetometer=(), microphone=(), midi=(), payment=(), picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), serial=(), usb=(), xr-spatial-tracking=()'],
  57   ['Cross-Origin-Opener-Policy', 'same-origin'],
  58   ['Cross-Origin-Embedder-Policy', 'require-corp'],
  59   ['Cross-Origin-Resource-Policy', 'same-origin'],
  60 ];
  61 
  62 // The first three directives are ignored in a meta tag. Keep upgrades header-only
  63 // as well, so standalone pages can still load their assets over plain HTTP.
  64 const headerOnly = new Set(['frame-ancestors', 'report-uri', 'sandbox', 'upgrade-insecure-requests']);
  65 const [, headerPolicy] = HEADERS.find(([name]) => name === 'Content-Security-Policy');
  66 export const META_POLICY = headerPolicy.split('; ')
  67   .filter((directive) => !headerOnly.has(directive.split(' ')[0]))
  68   .join('; ');
  69 const metaTag = `<meta http-equiv="Content-Security-Policy" content="${META_POLICY}">`;
  70 
  71 function readRepoFile(path) {
  72   const file = join(repo, path);
  73   if (!lstatSync(file).isFile()) throw new Error(`Not a regular source file: ${path}`);
  74   return readFileSync(file);
  75 }
  76 
  77 function checkSourceFiles(remaining, dir) {
  78   const source = join(repo, dir);
  79   const info = lstatSync(source, { throwIfNoEntry: false });
  80   if (!info) return;
  81   if (!info.isDirectory()) throw new Error(`Not a source directory: ${dir}`);
  82   for (const entry of readdirSync(source, { withFileTypes: true })) {
  83     const path = `${dir}/${entry.name}`;
  84     if (entry.isDirectory()) checkSourceFiles(remaining, path);
  85     else {
  86       if (!remaining.delete(path)) throw new Error(`Unexpected source file: ${path}`);
  87       if (!entry.isFile()) throw new Error(`Not a regular source file: ${path}`);
  88     }
  89   }
  90 }
  91 
  92 function releasePage(files) {
  93   // Latin-1 maps each byte to one character, preserving all bytes outside the two edits.
  94   let page = readRepoFile('index.html').toString('latin1');
  95   if (page.split(metaTag).length !== 2) throw new Error(`Expected exactly one ${metaTag} in index.html`);
  96   for (const [asset, tag] of entryTags) {
  97     const parts = page.split(tag);
  98     if (parts.length !== 2) throw new Error(`Expected exactly one ${tag} in index.html`);
  99     const hash = createHash('sha384').update(files.get(asset)).digest('base64');
 100     page = parts.join(`${tag.slice(0, -1)} integrity="sha384-${hash}">`);
 101   }
 102   return Buffer.from(page, 'latin1');
 103 }
 104 
 105 export function buildRelease(out) {
 106   if (typeof out !== 'string' || out.length === 0) throw new Error('Usage: node tools/build-release.mjs <new folder>');
 107   const dest = resolve(out);
 108   const files = new Map([['styles.css', readRepoFile('styles.css')]]);
 109   const missing = new Set(SOURCE_FILES);
 110   checkSourceFiles(missing, 'src');
 111   if (missing.size) throw new Error(`Missing source files: ${[...missing].join(', ')}`);
 112   for (const path of SOURCE_FILES) files.set(path, readRepoFile(path));
 113   files.set('index.html', releasePage(files));
 114   files.set('404.html', notFound);
 115   files.set('_headers', ['/*\n', ...HEADERS.map(([name, value]) => `  ${name}: ${value}\n`)].join(''));
 116   const manifest = [...files.keys()].sort().map((path) => {
 117     const hash = createHash('sha256').update(files.get(path)).digest('hex');
 118     return `${hash}  ${path}\n`;
 119   }).join('');
 120   files.set('SHA256SUMS', manifest);
 121 
 122   // Non-recursive creation refuses any existing destination before writing a file.
 123   mkdirSync(dest);
 124   for (const [path, bytes] of files) {
 125     const file = join(dest, path);
 126     mkdirSync(dirname(file), { recursive: true });
 127     writeFileSync(file, bytes, { flag: 'wx' });
 128   }
 129   return files.size;
 130 }
 131 
 132 if (import.meta.main ?? (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))) {
 133   try {
 134     const out = process.argv[2];
 135     const count = buildRelease(out);
 136     process.stdout.write(`${count} files written to ${out}\n`);
 137   } catch (error) {
 138     process.stderr.write(`${error.message}\n`);
 139     process.exitCode = 1;
 140   }
 141 }

===== tools/audit-source.mjs =====
   1 // Offline policy checks. Kept separate from both Vitest and the browser bundle.
   2 import { readFileSync } from 'node:fs';
   3 import { JSDOM } from 'jsdom';
   4 
   5 const forbidden = [
   6   /\bfetch\b/, /\bXMLHttpRequest\b/, /\bWebSocket\b/, /\bsendBeacon\b/, /\bEventSource\b/,
   7   /\bwindow\s*\.\s*open\b/, /(?:\blocation\b|\.\s*href)\s*=(?!=)/, /\bsetAttribute\s*\(/,
   8   /\blocalStorage\b/, /\bsessionStorage\b/, /\bindexedDB\b/, /\bdocument\s*\.\s*cookie\b/,
   9   /\bcookieStore\b/, /\bcaches\b/, /\bopenDatabase\b/, /\bnavigator\s*\.\s*storage\b/,
  10   /\bserviceWorker\b/, /\bWorker\b/, /\bSharedWorker\b/, /\bimportScripts\b/,
  11   /\bFileReader\b/, /\bcreateObjectURL\b/,
  12   /\bconsole\b/, /\binnerHTML\b/, /\bouterHTML\b/, /\binsertAdjacentHTML\b/,
  13   /\bdocument\s*\.\s*write\b/, /\bDOMParser\b/, /\bcreateContextualFragment\b/,
  14   /\bsetHTMLUnsafe\b/, /\bsrcdoc\b/, /\beval\b/, /\bnew\s+Function\b/,
  15 ];
  16 export const cspValue = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
  17 function stripComments(source) {
  18   return source.replace(/<!--[^]*?-->|\/\*[^]*?\*\/|(^|[^:])\/\/[^\r\n]*/gm, (_match, prefix = '') => prefix + ' ');
  19 }
  20 const sourcePatterns = [
  21   ...forbidden,
  22   /\bimport\s*\(/,
  23   /\b(?:from\s*|import\s*)['"][^'"\r\n]+\.json['"]/,
  24   /\.\s*(?:id|name|title|src|value|style|cssText)\s*(?:=(?![=>])|(?:\*\*|>>>|>>|<<|&&|\|\||\?\?|[+\-*/%&^|])=)/,
  25 ];
  26 // Only this same-origin module constructor is allowed, and only once in the page entry point.
  27 const fileWorker = "new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })";
  28 const mainPath = 'src/main.js';
  29 const mainFile = new URL(`../${mainPath}`, import.meta.url);
  30 export function auditSource(source, path) {
  31   let code = stripComments(source);
  32   if (code.includes(fileWorker)) {
  33     // Legacy callers supply only text; recognize the entry point by its full on-disk source.
  34     const isMain = path === undefined ? source === readFileSync(mainFile, 'utf8') : path === mainPath;
  35     if (isMain) code = code.replace(fileWorker, ' ');
  36   }
  37   return sourcePatterns.filter(pattern => pattern.test(code)).map(String);
  38 }
  39 export function auditPage(source) {
  40   const doc = new JSDOM(source).window.document;
  41   const tags = [...doc.querySelectorAll('meta[http-equiv]')].filter(tag => tag.getAttribute('http-equiv').toLowerCase() === 'content-security-policy');
  42   if (tags.length !== 1 || doc.head.firstElementChild !== tags[0] || tags[0].getAttribute('content') !== cspValue) return false;
  43   return auditElements(doc);
  44 }
  45 function auditElements(root) {
  46   if (root.querySelector('script:not([src]), style, [style]')) return false;
  47   for (const element of root.querySelectorAll('*')) {
  48     if (element.getAttributeNames().some(name => /^on./i.test(name))) return false;
  49     if (element.localName === 'template' && !auditElements(element.content)) return false;
  50   }
  51   return true;
  52 }
  53 export function auditDataModule(source) {
  54   const prefix = 'export default ';
  55   const module = source.replace(/\r?\n$/, '');
  56   if (!module.startsWith(prefix) || !module.endsWith(';')) return false;
  57   try {
  58     JSON.parse(module.slice(prefix.length, -1));
  59     return true;
  60   } catch (error) {
  61     if (!(error instanceof SyntaxError)) throw error;
  62     return false;
  63   }
  64 }

===== tools/build-dictionary.mjs =====
   1 import { createHash } from 'node:crypto';
   2 import { readFileSync, writeFileSync, mkdirSync } from 'fs';
   3 import { join, dirname } from 'path';
   4 import { fileURLToPath } from 'url';
   5 
   6 const __filename = fileURLToPath(import.meta.url);
   7 const __dirname = dirname(__filename);
   8 const root = join(__dirname, '..');
   9 
  10 // Read the commit hash from SOURCE.md
  11 const sourceMd = readFileSync(join(root, 'vendor/orchestra/SOURCE.md'), 'utf-8');
  12 const commitMatch = sourceMd.match(/Commit:\s*([a-f0-9]{40})/);
  13 if (!commitMatch) {
  14   throw new Error('Could not find commit hash in vendor/orchestra/SOURCE.md');
  15 }
  16 const commit = commitMatch[1];
  17 
  18 const recordedHashes = new Map();
  19 const hashRecord = /^(?:[-*] )?SHA-256 (OrchestraFIX42\.xml|OrchestraFIX44\.xml|LICENSE): ([0-9a-f]{64})[ \t\r]*$/;
  20 for (const line of sourceMd.split('\n')) {
  21   const match = hashRecord.exec(line);
  22   if (match && !recordedHashes.has(match[1])) recordedHashes.set(match[1], match[2]);
  23 }
  24 
  25 // Verify every input before parsing or writing, then reuse the checked bytes.
  26 const verified = ['OrchestraFIX42.xml', 'OrchestraFIX44.xml', 'LICENSE'].map((name) => {
  27   const hash = recordedHashes.get(name);
  28   if (!hash) throw new Error(`vendor/orchestra/SOURCE.md records no SHA-256 for ${name}`);
  29   const bytes = readFileSync(join(root, 'vendor/orchestra', name));
  30   const actual = createHash('sha256').update(bytes).digest('hex');
  31   if (actual !== hash) {
  32     throw new Error(`vendor/orchestra/${name} is not the file recorded in vendor/orchestra/SOURCE.md: its SHA-256 is ${actual}, recorded is ${hash}`);
  33   }
  34   return { name, hash, bytes };
  35 });
  36 
  37 // Read the small subset of Orchestra XML needed for dictionary generation.
  38 // Attribute values can contain XML entities and either kind of quote.
  39 function attributes(tag) {
  40   const result = {};
  41   for (const match of tag.matchAll(/([\w:-]+)\s*=\s*("[^"]*"|'[^']*')/g)) {
  42     result[match[1]] = match[2].slice(1, -1).replace(/&(#x[0-9a-f]+|#[0-9]+|amp|lt|gt|quot|apos);/gi, (entity, key) => {
  43       if (key[0] === '#') return String.fromCodePoint(key[1].toLowerCase() === 'x' ? parseInt(key.slice(2), 16) : parseInt(key.slice(1), 10));
  44       return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[key.toLowerCase()];
  45     });
  46   }
  47   return result;
  48 }
  49 
  50 // Tokenize only elements and attributes in the pinned XML. Keep direct children
  51 // so structure references in annotations or other repository sections are ignored.
  52 function parseElements(xml) {
  53   const root = { children: [] };
  54   const stack = [root];
  55   const tokens = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<(\/)?(?:[\w-]+:)?([\w-]+)\b((?:"[^"]*"|'[^']*'|[^'"<>])*)>/g;
  56   for (const [, closing, name, attrs] of xml.matchAll(tokens)) {
  57     if (!name) continue;
  58     if (closing) {
  59       if (stack.pop()?.name !== name) throw new Error(`Unexpected XML closing tag: ${name}`);
  60       continue;
  61     }
  62     const element = { name, attrs: attributes(attrs), children: [] };
  63     stack.at(-1).children.push(element);
  64     if (!attrs.endsWith('/')) stack.push(element);
  65   }
  66   if (stack.length !== 1) throw new Error('Unclosed Orchestra XML element');
  67   return child(root, 'repository');
  68 }
  69 
  70 function child(element, name) {
  71   return element.children.find((entry) => entry.name === name);
  72 }
  73 
  74 function entries(element, name) {
  75   return element.children.filter((entry) => entry.name === name);
  76 }
  77 
  78 function sortedObject(entries, compare) {
  79   return Object.fromEntries([...entries.keys()].sort(compare).map((key) => [key, entries.get(key)]));
  80 }
  81 
  82 const numeric = (a, b) => Number(a) - Number(b);
  83 
  84 function fieldDictionary(repository) {
  85   const codeSets = new Map(entries(child(repository, 'codeSets'), 'codeSet').map((codeSet) => {
  86     const { name, type: base } = codeSet.attrs;
  87     const codes = new Map();
  88     for (const { attrs: { value, name: codeName } } of entries(codeSet, 'code')) {
  89       if (value && codeName) codes.set(value, codeName);
  90     }
  91     return [name, { base, enumValues: sortedObject(codes) }];
  92   }));
  93   const fields = new Map();
  94   for (const { attrs: { id, name, type } } of entries(child(repository, 'fields'), 'field')) {
  95     if (id && name && type) fields.set(id, { name, type, ...codeSets.get(type) });
  96   }
  97   return sortedObject(fields, numeric);
  98 }
  99 
 100 function structureDictionary(repository) {
 101   const componentList = entries(child(repository, 'components'), 'component');
 102   const components = new Map(componentList.map((entry) => [entry.attrs.id, entry]));
 103   const groupList = entries(child(repository, 'groups'), 'group');
 104   const groupDefinitions = new Map(groupList.map((entry) => [entry.attrs.id, {
 105     entry, count: Number(child(entry, 'numInGroup').attrs.id)
 106   }]));
 107   const standardHeader = componentList.find((entry) => entry.attrs.name === 'StandardHeader');
 108   const standardTrailer = componentList.find((entry) => entry.attrs.name === 'StandardTrailer');
 109 
 110   function expand(level, omitStandard = false) {
 111     const fields = [];
 112     const required = [];
 113     const groups = {};
 114 
 115     function append(element, requiredPath) {
 116       for (const ref of element.children) {
 117         const { id, presence } = ref.attrs;
 118         const isRequired = requiredPath && presence === 'required';
 119         let tag;
 120         if (ref.name === 'componentRef') {
 121           const component = components.get(id);
 122           if (!component) throw new Error(`Unknown Orchestra component: ${id}`);
 123           if (!omitStandard || (component !== standardHeader && component !== standardTrailer)) {
 124             append(component, isRequired);
 125           }
 126           continue;
 127         }
 128         if (ref.name === 'groupRef') {
 129           const group = groupDefinitions.get(id);
 130           if (!group) throw new Error(`Unknown Orchestra group: ${id}`);
 131           tag = group.count;
 132           groups[tag] = id;
 133         } else if (ref.name === 'fieldRef') {
 134           tag = Number(id);
 135         } else {
 136           continue;
 137         }
 138         fields.push(tag);
 139         if (isRequired) required.push(tag);
 140       }
 141     }
 142 
 143     append(level, true);
 144     return { fields, required, groups };
 145   }
 146 
 147   const header = expand(standardHeader);
 148   const trailer = expand(standardTrailer);
 149   const messages = new Map();
 150   for (const message of entries(child(repository, 'messages'), 'message')) {
 151     const { msgType, name } = message.attrs;
 152     messages.set(msgType, { name, ...expand(child(message, 'structure'), true) });
 153   }
 154 
 155   // Start at the header and message bodies, then follow nested group references.
 156   const reachable = new Set();
 157   const addRefs = (level) => {
 158     for (const id of Object.values(level.groups)) reachable.add(id);
 159   };
 160   addRefs(header);
 161   for (const message of messages.values()) addRefs(message);
 162   const groups = new Map();
 163   for (const id of reachable) {
 164     const { entry, count } = groupDefinitions.get(id);
 165     const members = expand(entry);
 166     groups.set(id, { count, first: members.fields[0], ...members });
 167     addRefs(members);
 168   }
 169   return { header, trailer, messages: sortedObject(messages), groups: sortedObject(groups, numeric) };
 170 }
 171 
 172 function parseOrchestra(bytes) {
 173   const repository = parseElements(bytes.toString('utf-8'));
 174   return { fields: fieldDictionary(repository), ...structureDictionary(repository), commit };
 175 }
 176 
 177 const [fix42, fix44, license] = verified;
 178 const output42 = parseOrchestra(fix42.bytes);
 179 const output44 = parseOrchestra(fix44.bytes);
 180 
 181 // Create output directory
 182 const dictDir = process.argv[2] || join(root, 'src/dictionary');
 183 mkdirSync(dictDir, { recursive: true });
 184 
 185 // Write native JavaScript modules with deterministic formatting
 186 writeFileSync(join(dictDir, 'fix42.js'), 'export default ' + JSON.stringify(output42) + ';\n');
 187 writeFileSync(join(dictDir, 'fix44.js'), 'export default ' + JSON.stringify(output44) + ';\n');
 188 
 189 // Copy LICENSE
 190 writeFileSync(join(dictDir, 'LICENSE'), license.bytes);
 191 
 192 // Create SOURCE.md
 193 const hashLines = verified.map(({ name, hash }) => `- SHA-256 ${name}: ${hash}`).join('\n');
 194 const sourceContent = `# Dictionary Source
 195 
 196 Generated from FIX Orchestra files.
 197 
 198 - Commit: ${commit}
 199 - Source: vendor/orchestra/SOURCE.md
 200 ${hashLines}
 201 `;
 202 writeFileSync(join(dictDir, 'SOURCE.md'), sourceContent);
 203 
 204 console.log('Dictionary build complete');

===== src/dictionary/SOURCE.md =====
   1 # Dictionary Source
   2 
   3 Generated from FIX Orchestra files.
   4 
   5 - Commit: ed111f1bd84bb4e7209e52f939aefe83b86cbc7f
   6 - Source: vendor/orchestra/SOURCE.md
   7 - SHA-256 OrchestraFIX42.xml: a64db207c0510eb98b7e4950a055abeb9acb372ce0e847695428bfee2e499091
   8 - SHA-256 OrchestraFIX44.xml: a36262895e90bbcad2948e0c98072173a571a253ba63107a89617441c67a9f86
   9 - SHA-256 LICENSE: b40930bbcf80744c86c46a12bc9da056641d722716c378f5659b9e555ef833e1

===== index.html =====
   1 <!doctype html>
   2 <html lang="en">
   3 <head>
   4   <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
   5   <meta charset="utf-8">
   6   <meta name="referrer" content="no-referrer">
   7   <meta name="viewport" content="width=device-width, initial-scale=1">
   8   <title>FIX Lens</title>
   9   <link rel="stylesheet" href="styles.css">
  10 </head>
  11 <body>
  12   <header class="masthead">
  13     <div>
  14       <h1>FIX Lens</h1>
  15       <p data-i18n="page.tagline">Runs entirely in this page. Nothing you paste is sent, stored or logged.</p>
  16     </div>
  17     <button id="theme-button" type="button" hidden data-i18n="main.darkTheme">Dark theme</button>
  18     <nav id="language" aria-label="Language" data-i18n-aria-label="page.language"><a href="#lang=en" lang="en" hreflang="en">English</a> <a href="#lang=es" lang="es" hreflang="es">Español</a></nav>
  19   </header>
  20   <p id="not-started" data-i18n="page.notStarted">FIX Lens did not start. Open it through a web server, not as a file from disk.</p>
  21   <main hidden>
  22     <form class="input-panel">
  23       <button id="open-button" type="button" data-i18n="page.openFile">Open a log file</button>
  24       <input id="file-input" type="file" multiple hidden>
  25       <span class="drop-hint" data-i18n="page.dropHint">or drop a file anywhere on this page</span>
  26       <div id="file-line" hidden>
  27         <span id="file-label"></span>
  28         <button id="close-button" type="button" hidden data-i18n="page.closeFile">Close file</button>
  29       </div>
  30       <ol id="files" hidden></ol>
  31       <div id="progress" hidden>
  32         <div id="progress-bar" aria-hidden="true">
  33           <span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span>
  34           <span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span>
  35           <span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span>
  36           <span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span>
  37         </div>
  38         <span id="progress-text" role="status"></span>
  39         <button id="cancel-button" type="button" data-i18n="page.cancel">Cancel</button>
  40       </div>
  41       <p id="file-note" role="status" hidden></p>
  42       <button id="read-others" type="button" hidden data-i18n="page.readOthers">Read the other files</button>
  43       <label for="paste" data-i18n="page.pasteLabel">Paste FIX log</label>
  44       <textarea id="paste" autocomplete="off" spellcheck="false" autocapitalize="off" autocorrect="off" translate="no"></textarea>
  45       <button id="decode-button" type="button" data-i18n="page.decode">Decode</button>
  46     </form>
  47     <form id="search-form">
  48       <label for="search" data-i18n="page.search">Search</label>
  49       <input id="search" type="search" maxlength="200" placeholder="text, tag=value or #number" data-i18n-placeholder="page.searchPlaceholder" autocomplete="off" disabled>
  50       <button id="find" type="submit" disabled data-i18n="page.find">Find</button>
  51     </form>
  52     <div id="order-tools">
  53       <form>
  54         <label for="order-sort" data-i18n="page.sortOrders">Sort orders by</label>
  55         <select id="order-sort" disabled>
  56           <option value="first" data-i18n="page.sortFirst">First message</option>
  57           <option value="last" data-i18n="page.sortLast">Last message</option>
  58           <option value="state" data-i18n="page.sortState">State</option>
  59         </select>
  60         <input id="order-find" type="search" aria-label="Find orders by ID" data-i18n-aria-label="page.findOrders" maxlength="100"
  61           placeholder="ClOrdID, OrderID or ExecID" data-i18n-placeholder="page.findOrdersPlaceholder" autocomplete="off" disabled>
  62       </form>
  63     </div>
  64     <section id="summary" aria-label="Decode summary" data-i18n-aria-label="page.summary" aria-live="polite"></section>
  65     <div class="results">
  66       <section id="timeline"><h2>Timeline</h2></section>
  67       <section id="decode"><h2>Decode</h2></section>
  68     </div>
  69   </main>
  70   <footer id="about">
  71     <p data-i18n="page.aboutPrivacy">Nothing leaves your browser: the page makes no request with your data and stores nothing.</p>
  72     <p data-i18n="page.aboutDictionary">FIX dictionary: FIX Trading Community Orchestra, Apache License 2.0.</p>
  73     <p data-i18n="page.aboutAffiliation">FIX Lens is not affiliated with the FIX Trading Community.</p>
  74   </footer>
  75   <script type="module" src="src/main.js"></script>
  76 </body>
  77 </html>

===== release folder: index.html =====
   1 <!doctype html>
   2 <html lang="en">
   3 <head>
   4   <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
   5   <meta charset="utf-8">
   6   <meta name="referrer" content="no-referrer">
   7   <meta name="viewport" content="width=device-width, initial-scale=1">
   8   <title>FIX Lens</title>
   9   <link rel="stylesheet" href="styles.css" integrity="sha384-SEMeolG5EAbcRAeq4dXm5GhrZyCCmDzYfZAcrKIMO/UgT1DylEpzBJCXNvFADI8K">
  10 </head>
  11 <body>
  12   <header class="masthead">
  13     <div>
  14       <h1>FIX Lens</h1>
  15       <p data-i18n="page.tagline">Runs entirely in this page. Nothing you paste is sent, stored or logged.</p>
  16     </div>
  17     <button id="theme-button" type="button" hidden data-i18n="main.darkTheme">Dark theme</button>
  18     <nav id="language" aria-label="Language" data-i18n-aria-label="page.language"><a href="#lang=en" lang="en" hreflang="en">English</a> <a href="#lang=es" lang="es" hreflang="es">Español</a></nav>
  19   </header>
  20   <p id="not-started" data-i18n="page.notStarted">FIX Lens did not start. Open it through a web server, not as a file from disk.</p>
  21   <main hidden>
  22     <form class="input-panel">
  23       <button id="open-button" type="button" data-i18n="page.openFile">Open a log file</button>
  24       <input id="file-input" type="file" multiple hidden>
  25       <span class="drop-hint" data-i18n="page.dropHint">or drop a file anywhere on this page</span>
  26       <div id="file-line" hidden>
  27         <span id="file-label"></span>
  28         <button id="close-button" type="button" hidden data-i18n="page.closeFile">Close file</button>
  29       </div>
  30       <ol id="files" hidden></ol>
  31       <div id="progress" hidden>
  32         <div id="progress-bar" aria-hidden="true">
  33           <span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span>
  34           <span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span>
  35           <span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span>
  36           <span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span>
  37         </div>
  38         <span id="progress-text" role="status"></span>
  39         <button id="cancel-button" type="button" data-i18n="page.cancel">Cancel</button>
  40       </div>
  41       <p id="file-note" role="status" hidden></p>
  42       <button id="read-others" type="button" hidden data-i18n="page.readOthers">Read the other files</button>
  43       <label for="paste" data-i18n="page.pasteLabel">Paste FIX log</label>
  44       <textarea id="paste" autocomplete="off" spellcheck="false" autocapitalize="off" autocorrect="off" translate="no"></textarea>
  45       <button id="decode-button" type="button" data-i18n="page.decode">Decode</button>
  46     </form>
  47     <form id="search-form">
  48       <label for="search" data-i18n="page.search">Search</label>
  49       <input id="search" type="search" maxlength="200" placeholder="text, tag=value or #number" data-i18n-placeholder="page.searchPlaceholder" autocomplete="off" disabled>
  50       <button id="find" type="submit" disabled data-i18n="page.find">Find</button>
  51     </form>
  52     <div id="order-tools">
  53       <form>
  54         <label for="order-sort" data-i18n="page.sortOrders">Sort orders by</label>
  55         <select id="order-sort" disabled>
  56           <option value="first" data-i18n="page.sortFirst">First message</option>
  57           <option value="last" data-i18n="page.sortLast">Last message</option>
  58           <option value="state" data-i18n="page.sortState">State</option>
  59         </select>
  60         <input id="order-find" type="search" aria-label="Find orders by ID" data-i18n-aria-label="page.findOrders" maxlength="100"
  61           placeholder="ClOrdID, OrderID or ExecID" data-i18n-placeholder="page.findOrdersPlaceholder" autocomplete="off" disabled>
  62       </form>
  63     </div>
  64     <section id="summary" aria-label="Decode summary" data-i18n-aria-label="page.summary" aria-live="polite"></section>
  65     <div class="results">
  66       <section id="timeline"><h2>Timeline</h2></section>
  67       <section id="decode"><h2>Decode</h2></section>
  68     </div>
  69   </main>
  70   <footer id="about">
  71     <p data-i18n="page.aboutPrivacy">Nothing leaves your browser: the page makes no request with your data and stores nothing.</p>
  72     <p data-i18n="page.aboutDictionary">FIX dictionary: FIX Trading Community Orchestra, Apache License 2.0.</p>
  73     <p data-i18n="page.aboutAffiliation">FIX Lens is not affiliated with the FIX Trading Community.</p>
  74   </footer>
  75   <script type="module" src="src/main.js" integrity="sha384-rl1Xh2sGtgpzNxHQk2VYn/ndSGrs/OAmCY0f6bWU1gjKaSSDZlmRwDpNXNOoNW63"></script>
  76 </body>
  77 </html>

===== release folder: _headers =====
   1 /*
   2   Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; worker-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests
   3   Strict-Transport-Security: max-age=31536000; includeSubDomains
   4   X-Content-Type-Options: nosniff
   5   X-Frame-Options: DENY
   6   Referrer-Policy: no-referrer
   7   Permissions-Policy: accelerometer=(), autoplay=(), camera=(), clipboard-read=(), clipboard-write=(), display-capture=(), encrypted-media=(), fullscreen=(), geolocation=(), gyroscope=(), hid=(), idle-detection=(), interest-cohort=(), magnetometer=(), microphone=(), midi=(), payment=(), picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), serial=(), usb=(), xr-spatial-tracking=()
   8   Cross-Origin-Opener-Policy: same-origin
   9   Cross-Origin-Embedder-Policy: require-corp
  10   Cross-Origin-Resource-Policy: same-origin

===== release folder: 404.html =====
   1 <!doctype html>
   2 <html lang="en"><head><meta charset="utf-8"><title>Not found</title></head><body>Not found.</body></html>

===== release folder: SHA256SUMS =====
   1 a1eca93cd50ec4b190d132d03a7f69c0252d4a26a159288e99de3de5e567142f  404.html
   2 ebd5419705544ab72a64f998911d0d222b66f99730029574e4e169424bfc5ae8  _headers
   3 e8726e2821ffb045e12f8c3e16666fa2e9559ef750fc97f9e3f78c14eb735e94  index.html
   4 e2145acdcea11c4bf82471bef12417c8e2c247dce1eac31013e0f4dc3158ac80  src/analyse.js
   5 ad11ea8add1373a73ca9e2e8e60b1980d147d688778c0e6495d1524a6ea0ba4b  src/core.js
   6 1b368dc7489e5664c2bc37d83999055bdf7b00570840ce36bf324c4f69b1fb86  src/decimal.js
   7 098edcf9935fde0a65d5925b7f208404e173b22c1819a0fd598a72faf21d79f0  src/decode.js
   8 f1e2c1de7bb01a4b07e26e0c3e9123e0c0e9ce2abe44183c7c65ff49f668784f  src/dictionary.js
   9 b40930bbcf80744c86c46a12bc9da056641d722716c378f5659b9e555ef833e1  src/dictionary/LICENSE
  10 d97d2e19534a0d4e1e80a95e070ab91bde493740ac6969bbb0e7cb22f88e3d72  src/dictionary/SOURCE.md
  11 e929df0ca5943948229ee3826b335a986c918f71a434b527bd8bb5468cf6442b  src/dictionary/fix42.js
  12 fe47ceadd37eeb0a9049ee37a23cc1faf1199f27ec9bd2e2068ec7fa4ca29bce  src/dictionary/fix44.js
  13 819ec610cf920e5c82e775c0197c67804b5a397ad5cd761c37005451b6e5c598  src/execution.js
  14 e095b4f192712a0d7f536df72bf012e32a227b5d169f7d912a28601b4b1957ba  src/facts.js
  15 35df51896b7b64dc7aa4d4845901f0ed7a9a4c708ec86d6d60c95ed64396ead5  src/filework.js
  16 da33fefdeb7eda3504e4117013648207371200d285b6e1e277e59017fd918b53  src/filters.js
  17 08cb2a10c1958cc5e9e3ac675f96c6474469badf20e65261f74f50c673703f37  src/framing.js
  18 39c13375acbb4a47b2833560771a5d522d8818032bbb4c5786e9d457f87dbf05  src/groups.js
  19 d81817aec4aa9f609085e6db14ab23cb36c33827f2b2a6e70709baac694669ae  src/i18n/en.js
  20 f4190a220fe854129ea4e8bcc211bd3dd77e58f553189994fd9f364b27970a8b  src/i18n/es.js
  21 82b61410a001072f2d9b36176ae526de0a904c746659eb4660f77db35bedd287  src/i18n/index.js
  22 832265f7b7a094b686d99a3b551613a9cbb01cd6280f42552dc47d59d155f298  src/limits.js
  23 08abb31a2860a68a1eb968bb5ebac67ee16c59c4e112c5c551d8ec1ed5ba36b5  src/main.js
  24 dbeeeaaa41ecadf230cbfacf383062523482fb198ca7d706620d29c65edfd96a  src/orderbook.js
  25 6ae3cb234db321bd513a2478aba533f83f99e6d800413c0b54349678d5e1dbd1  src/orders.js
  26 71d8bd8b5669ea5073c864586a9de9745d5d806a87c94f76c2291a2e39179f3e  src/paging.js
  27 cefac5d678fa8315763e8217608c59f0a775346114112d55e7d516d57ab8a4a6  src/pieces.js
  28 7170eb3330961d9a29cb0ba0396ecdb228756b37977d66e6bf2fb58a07c8b061  src/present.js
  29 46644b826bd8914b8d92e498c8192279df73d979a9eb7662a9f54bd3e287719e  src/readers/delimited.js
  30 ded38f3d7af68ff26dc6a34f66b9cb5a5fbe8b782e5b8e701e52827cd1ee19be  src/readers/fix.js
  31 a0f8775363768a652dc6dd9e70a6673c66ec1a32da1d72488b094a5dc9bc97c8  src/readers/index.js
  32 b641c00c36834d130447e945e48c1f4f5be305862948ad9f0680ec821c837331  src/render.js
  33 02b3978ed11a5cb095ddb6963e93faf8f96b66fad0837f54c22f62465b4f1443  src/sessions.js
  34 1b2e2a8b38d5951f36ef5ec8c1c13e3bd74bdc31797929a2f4857fa015417f2c  src/summary.js
  35 a38361569a7ec9addda8e8dde636d614b0a345e6e88c00048064a7a3109f67d8  src/timeline.js
  36 df3dff46d1c0ef1f3e45b25892bec5ce66c5b35515b24c6b8d3131f1bdc797ea  src/validate.js
  37 878387a19f3a1612a8b5a7c095b6df72419482b33de007db10e68c49998e13be  src/worker.js
  38 c5d0e9423afe82c91cacc551cbedc8da1e2d86a202bf94d4b05d7d0e36e037c9  styles.css
