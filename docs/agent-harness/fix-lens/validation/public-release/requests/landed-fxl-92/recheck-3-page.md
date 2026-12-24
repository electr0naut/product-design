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
code that follows (this is part 3 of 4: the page and everything that writes to the document). For EACH item, read the code and answer:
- Verdict: fixed, partly fixed, not fixed, or cannot tell from this code.
- Why: the file and lines that do it, and what bounds the work or blocks the attack now.
- If not fully fixed: the exact input or steps that still show the problem, and its harm.
Then list anything the fixes themselves broke or newly opened (a limit applied after the work instead of
before; a check that can be bypassed; a new loop or regular expression on the visitor's input without a
bound; text from the log reaching markup; a request, storage or leak). Do not review items not listed
unless you find something that lets an attacker run code, change what the visitor sees, or leak the log.

THE FIXES TO RE-CHECK.
- G1. Bidi overrides and control characters in a file name or a value were shown raw (`ok<U+202E>gnp.log`
  read as ending `.png`). Fix: they are made visible in every text taken from the log or a file name.
- G2, G16. A card drew every field of its message, and session notes and pair rules were drawn for every
  session (200,000 fields blocked the page 2.9 s; 500,000 notes about 30 s per draw). Fix: at most 2,000
  fields and 2,000 findings per card, 10,000 field rows and 10,000 findings per page of cards, bounded
  session notes, with counts of what is not drawn.
- G3. Each filter list had one entry per distinct value, redrawn on every draw (1,000,008 entries, 30 s per
  click). Fix: at most 500 entries per list.
- G5. One long unbroken value (or a long run of characters without a glyph) made layout slow (120,000
  characters: more than 20 s). Fix: a text is shown up to 1,000 characters, with its length.
- G9. The refusal note of an earlier file stayed on the page while a later paste was shown. Fix: cleared.
- G18, G23 (page side). Close file left the worker alive with the closed file's analysis; opening a file or
  changing the language fetched the worker's modules after load. Fix: the page starts its worker when it
  loads; Close and Cancel ask it to close and end it only if it does not answer within 1 second (FXL-88).
- G19. An over-limit paste was copied and split before it was refused. Fix: a paste over 10,485,760 bytes
  is refused for its bytes, before any copy or split, with its own text (FXL-87).
- The `#lang` value cannot do more than choose `en` or `es`; no text of the log or of the catalogue reaches
  markup.

ANSWER FORMAT. One numbered entry per fix above, in that order, with its ID. Then "New findings", each with
title, file and line, how to reproduce, harm, severity (critical, high, medium, low or note, with the reason)
and fix. Then "Questions" (doubts you could not turn into a reproduction). End with one line:
"Re-checked N fixes: F fixed, P partly, X not fixed, C cannot tell; M new findings."
Do not pad: one line for a fix that is sound. Do not report style.

THE FILES (each line carries its number).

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

===== src/main.js =====
   1 import { analyse, reanalyse } from './analyse.js';
   2 import { draw, render } from './render.js';
   3 import { chooseLanguage, language, setLanguage, shownText, t, tn } from './i18n/index.js';
   4 
   5 document.querySelector('#not-started').remove();
   6 document.querySelector('main').hidden = false;
   7 setLanguage(chooseLanguage(location.hash, navigator.languages));
   8 
   9 const themeButton = document.querySelector('#theme-button');
  10 const systemTheme = window.matchMedia?.('(prefers-color-scheme: dark)');
  11 let override;
  12 const isDark = () => override ?? systemTheme?.matches ?? false;
  13 const updateThemeLabel = () => {
  14   themeButton.textContent = t(isDark() ? 'main.lightTheme' : 'main.darkTheme');
  15 };
  16 function labelPage() {
  17   document.documentElement.lang = language();
  18   for (const node of document.querySelectorAll('[data-i18n]')) {
  19     if (node !== themeButton) node.textContent = t(node.dataset.i18n);
  20   }
  21   for (const node of document.querySelectorAll('[data-i18n-placeholder]')) {
  22     node.placeholder = t(node.dataset.i18nPlaceholder);
  23   }
  24   for (const node of document.querySelectorAll('[data-i18n-aria-label]')) {
  25     node.ariaLabel = t(node.dataset.i18nAriaLabel);
  26   }
  27   for (const link of document.querySelectorAll('#language a')) {
  28     link.ariaCurrent = link.lang === language() ? 'true' : null;
  29   }
  30   document.querySelector('#timeline h2').textContent = t('page.timelineHeading');
  31   document.querySelector('#decode h2').textContent = t('page.decodeHeading');
  32   updateThemeLabel();
  33 }
  34 labelPage();
  35 systemTheme?.addEventListener?.('change', updateThemeLabel);
  36 themeButton.addEventListener('click', () => {
  37   override = !isDark();
  38   document.documentElement.className = override ? 'theme-dark' : 'theme-light';
  39   updateThemeLabel();
  40 });
  41 themeButton.hidden = false;
  42 
  43 const input = document.querySelector('#paste');
  44 const decodeButton = document.querySelector('#decode-button');
  45 const searchForm = document.querySelector('#search-form');
  46 const searchBox = document.querySelector('#search');
  47 const findButton = document.querySelector('#find');
  48 function enableSearch(enabled) {
  49   searchBox.disabled = !enabled;
  50   findButton.disabled = !enabled;
  51 }
  52 const orderTools = document.querySelector('#order-tools');
  53 const orderSort = document.querySelector('#order-sort');
  54 const orderFind = document.querySelector('#order-find');
  55 function resetOrderTools() {
  56   orderFind.form.reset();
  57   orderTools.hidden = false;
  58   orderSort.disabled = orderFind.disabled = true;
  59 }
  60 const chooser = document.querySelector('#file-input');
  61 const fileLine = document.querySelector('#file-line');
  62 const fileLabel = document.querySelector('#file-label');
  63 const closeButton = document.querySelector('#close-button');
  64 const progress = document.querySelector('#progress');
  65 const progressText = document.querySelector('#progress-text');
  66 const cancelButton = document.querySelector('#cancel-button');
  67 const segments = [...document.querySelectorAll('#progress-bar .segment')];
  68 const fileNote = document.querySelector('#file-note');
  69 const fileList = document.querySelector('#files');
  70 const retryButton = document.querySelector('#read-others');
  71 let openedFiles = [];
  72 let readyFiles = [];
  73 let retryFiles = [];
  74 const newView = () => ({ orderId: null, orderMessage: null, filters: {}, page: 1, orderPage: 1 });
  75 let view = newView();
  76 let result;
  77 // The submitted text can differ from the draft and need not be searchable.
  78 let submittedPaste;
  79 let pasteText;
  80 let sessionRules = {};
  81 let worker;
  82 let phase = 'empty';
  83 let sequence = 0;
  84 let latest;
  85 let generation = 0;
  86 // File work runs in post order. Keep retired requests until their replies arrive
  87 // so an untagged failure can still be attributed to the right file.
  88 const pending = [];
  89 let closeTimer;
  90 const isBusy = () => phase === 'reading' || phase === 'rules';
  91 const handlers = {
  92   showOrderTools(hasOrders) {
  93     orderTools.hidden = hasOrders === false;
  94     orderSort.disabled = orderFind.disabled = !hasOrders;
  95   },
  96   pick(id, number = null) {
  97     if (isBusy()) return;
  98     view.orderId = id;
  99     view.orderMessage = number;
 100     renderFirstPage();
 101   },
 102   clear() {
 103     if (isBusy()) return;
 104     view.orderId = null;
 105     view.orderMessage = null;
 106     renderFirstPage();
 107   },
 108   setFilter(key, value) {
 109     if (isBusy()) return;
 110     if (key == null) {
 111       view.filters = {};
 112       delete view.search;
 113       searchForm.reset();
 114     } else if (value == null) {
 115       delete view.filters[key];
 116     } else {
 117       view.filters[key] = value;
 118     }
 119     view.orderPage = 1;
 120     renderFirstPage();
 121   },
 122   setSessionRule(key, rule) {
 123     if (isBusy()) return;
 124     sessionRules = { ...sessionRules, [key]: rule };
 125     delete view.filters.session;
 126     if (phase === 'ready') {
 127       view.orderId = null;
 128       view.orderMessage = null;
 129       view.page = 1;
 130       delete view.tradePage;
 131       latest = undefined;
 132       phase = 'rules';
 133       orderSort.disabled = orderFind.disabled = true;
 134       showProgress();
 135       send({ type: 'rules', sessionRules });
 136       return;
 137     }
 138     result = reanalyse(result, sessionRules);
 139     handlers.clear();
 140   },
 141   setPage(page) {
 142     if (isBusy()) return;
 143     view.page = page;
 144     renderCurrent(true);
 145   },
 146   setOrderPage(page) {
 147     if (isBusy()) return;
 148     view.orderPage = page;
 149     renderCurrent();
 150   },
 151   setSessionPage(page) {
 152     if (isBusy()) return;
 153     view.sessionPage = page;
 154     renderCurrent();
 155   },
 156   setTradePage(page) {
 157     if (isBusy()) return;
 158     view.tradePage = page;
 159     renderCurrent();
 160   },
 161 };
 162 function scrollResults() {
 163   document.querySelector('.results').scrollIntoView?.();
 164 }
 165 function renderCurrent(scroll = false) {
 166   if (phase === 'ready') {
 167     const id = ++sequence;
 168     latest = { id, scroll };
 169     send({ type: 'view', view: { ...view, filters: { ...view.filters } }, id,
 170       ...(readyFiles.length > 1 ? { includeFileContext: true } : {}) });
 171   } else {
 172     render(result, view, handlers, pasteText);
 173     if (scroll) scrollResults();
 174   }
 175 }
 176 function renderFirstPage() {
 177   view.page = 1;
 178   delete view.tradePage;
 179   renderCurrent();
 180 }
 181 
 182 searchForm.addEventListener('submit', event => {
 183   event.preventDefault();
 184   if (searchBox.disabled || isBusy()) return;
 185   const query = searchBox.value.trim();
 186   if (query) view.search = query;
 187   else delete view.search;
 188   view.orderPage = 1;
 189   renderFirstPage();
 190 });
 191 
 192 function updateOrderList(key, control) {
 193   if (control.disabled || isBusy()) return;
 194   if (control.value) view[key] = control.value;
 195   else delete view[key];
 196   view.orderPage = 1;
 197   renderCurrent();
 198 }
 199 orderFind.form.addEventListener('submit', event => event.preventDefault());
 200 orderSort.addEventListener('change', () => updateOrderList('orderSort', orderSort));
 201 orderFind.addEventListener('input', () => updateOrderList('orderFind', orderFind));
 202 
 203 function decodePaste(text) {
 204   clearRetry();
 205   clearNote();
 206   sessionRules = {};
 207   submittedPaste = text;
 208   result = analyse(text);
 209   const searchable = result.ok && result.reader.id === 'fix' && (result.messages.length + result.errors.length > 0);
 210   pasteText = searchable ? text : undefined;
 211   view = newView();
 212   searchForm.reset();
 213   enableSearch(searchable);
 214   resetOrderTools();
 215   renderCurrent();
 216 }
 217 decodeButton.addEventListener('click', () => decodePaste(input.value));
 218 
 219 const sizeText = bytes => {
 220   if (bytes < 1024) return tn('main.bytes', bytes);
 221   if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
 222   return `${(bytes / 1048576).toFixed(1)} MB`;
 223 };
 224 const messageText = count => t(count === 1 ? 'main.messages.one' : 'main.messages.other', {
 225   count: count.toLocaleString('en-US'),
 226 });
 227 const progressKeys = new Map([
 228   ['Reading', 'main.stepReading'],
 229   ['Sessions', 'main.stepSessions'],
 230   ['Orders', 'main.stepOrders'],
 231   ['Preparing the page', 'main.stepPreparing'],
 232   ['Searching', 'main.stepSearching'],
 233 ]);
 234 function stepText(step) {
 235   const key = progressKeys.get(step);
 236   if (key) return t(key);
 237   const prefix = 'Reading ';
 238   return step.startsWith(prefix)
 239     ? t('main.stepReadingFile', { name: shownText(step.slice(prefix.length)) }) : shownText(step);
 240 }
 241 
 242 function showProgress({ step, bytesRead, bytesTotal, messages } = {}) {
 243   progress.hidden = false;
 244   cancelButton.hidden = step === 'Searching';
 245   progressText.textContent = step === undefined ? ''
 246     : t('main.progress', {
 247       step: stepText(step), read: sizeText(bytesRead), total: sizeText(bytesTotal), messages: messageText(messages),
 248     });
 249   const done = bytesTotal === 0 ? segments.length : Math.floor(segments.length * bytesRead / bytesTotal);
 250   segments.forEach((segment, i) => segment.classList.toggle('done', i < done));
 251 }
 252 
 253 function note(text) {
 254   fileNote.textContent = text;
 255   fileNote.hidden = false;
 256 }
 257 function clearNote() {
 258   fileNote.textContent = '';
 259   fileNote.hidden = true;
 260 }
 261 function clearRetry() {
 262   retryFiles = [];
 263   retryButton.hidden = true;
 264 }
 265 function resetView() {
 266   generation++;
 267   latest = undefined;
 268   result = undefined;
 269   submittedPaste = undefined;
 270   pasteText = undefined;
 271   searchForm.reset();
 272   enableSearch(false);
 273   resetOrderTools();
 274   sessionRules = {};
 275   view = newView();
 276   clearNote();
 277   clearRetry();
 278   drawFileList([]);
 279   closeButton.hidden = true;
 280   document.querySelector('#summary').replaceChildren();
 281   for (const selector of ['#timeline', '#decode']) {
 282     const section = document.querySelector(selector);
 283     section.replaceChildren(section.firstElementChild);
 284   }
 285 }
 286 function emptyPage() {
 287   resetView();
 288   phase = 'empty';
 289   openedFiles = [];
 290   chooser.form.reset();
 291   input.disabled = false;
 292   decodeButton.disabled = false;
 293   fileLabel.textContent = '';
 294   fileLine.hidden = true;
 295   progress.hidden = true;
 296   progressText.textContent = '';
 297 }
 298 function drawFileList(files) {
 299   readyFiles = files;
 300   fileList.replaceChildren();
 301   fileList.hidden = files.length < 2;
 302   if (fileList.hidden) return;
 303   files.forEach(({ name, bytes, messages, first, last }, index) => {
 304     const row = document.createElement('li');
 305     const text = document.createElement('span');
 306     text.textContent = t('main.fileRow', {
 307       name: shownText(name), size: sizeText(bytes), messages: messageText(messages),
 308       first: shownText(first ?? '-'), last: shownText(last ?? '-'),
 309     });
 310     row.append(text);
 311     function move(label, other) {
 312       const button = document.createElement('button');
 313       button.type = 'button';
 314       button.textContent = label;
 315       button.addEventListener('click', () => {
 316         if (phase === 'ready' && files === readyFiles) moveFile(index, other);
 317       });
 318       row.append(button);
 319     }
 320     if (index > 0) move(t('main.earlier'), index - 1);
 321     if (index < files.length - 1) move(t('main.later'), index + 1);
 322     fileList.append(row);
 323   });
 324 }
 325 function moveFile(index, other) {
 326   const order = readyFiles.map((_, i) => i);
 327   [order[index], order[other]] = [order[other], order[index]];
 328   const hadRules = Object.keys(sessionRules).length > 0;
 329   const bytes = readyFiles.reduce((sum, file) => sum + file.bytes, 0);
 330   resetView();
 331   phase = 'reading';
 332   fileLabel.textContent = t('main.fileLabel', { name: t('main.files', { count: order.length }), size: sizeText(bytes) });
 333   if (hadRules) note(t('main.rulesCleared'));
 334   showProgress();
 335   send({ type: 'order', order });
 336 }
 337 function clearCloseWait() {
 338   if (closeTimer === undefined) return;
 339   clearTimeout(closeTimer);
 340   closeTimer = undefined;
 341 }
 342 function endWorker() {
 343   clearCloseWait();
 344   const previous = worker;
 345   worker = undefined;
 346   pending.length = 0;
 347   previous?.terminate();
 348 }
 349 function send(message) {
 350   const request = { type: message.type, id: message.id, generation };
 351   pending.push(request);
 352   try {
 353     worker.postMessage(message);
 354   } catch {
 355     pending.pop();
 356     emptyPage();
 357     note(t('main.unexpected'));
 358   }
 359 }
 360 function onAnswer(answer) {
 361   if (answer.type === 'closed') {
 362     clearCloseWait();
 363     return;
 364   }
 365   if (closeTimer !== undefined) return;
 366   // View replies are correlated by ID. An absent earlier view reply was
 367   // superseded; lifecycle replies still belong to the FIFO head.
 368   const tagged = answer.type === 'presented' || (answer.type === 'failed' && answer.id !== undefined);
 369   const index = tagged ? pending.findIndex(request => request.type === 'view' && request.id === answer.id) : 0;
 370   const request = pending[index];
 371   if (!request) return;
 372   const reading = request.type === 'open' || request.type === 'rules' || request.type === 'order';
 373   switch (answer.type) {
 374     case 'progress':
 375       if (request.generation === generation && (answer.step === 'Searching'
 376         ? request.type === 'view' && phase === 'ready' : reading)) showProgress(answer);
 377       return;
 378     case 'ready':
 379     case 'refused':
 380       if (!reading) return;
 381       break;
 382     case 'presented':
 383     case 'failed':
 384       break;
 385     default:
 386       return;
 387   }
 388   let from = index;
 389   if (tagged) while (from > 0 && pending[from - 1].type === 'view') from--;
 390   pending.splice(from, index - from + 1);
 391   if (request.generation !== generation) return;
 392   switch (answer.type) {
 393     case 'ready':
 394       phase = 'ready';
 395       enableSearch(answer.messages > 0);
 396       drawFileList(answer.files ?? []);
 397       fileLabel.textContent = t('main.readyLabel', {
 398         name: shownText(answer.file), size: sizeText(answer.bytes), messages: messageText(answer.messages),
 399       });
 400       closeButton.hidden = false;
 401       progress.hidden = true;
 402       if (fileNote.hidden && answer.duplicates?.length) {
 403         note(t('main.repeatsLeftOut', { names: answer.duplicates.map(shownText).join(', ') }));
 404       }
 405       renderCurrent();
 406       break;
 407     case 'presented':
 408       if (phase !== 'ready' || latest?.id !== answer.id) break;
 409       {
 410         const scroll = latest.scroll;
 411         latest = undefined;
 412         progress.hidden = true;
 413         draw(answer.presented, handlers);
 414         if (scroll) scrollResults();
 415       }
 416       break;
 417     case 'refused': {
 418       const remaining = answer.damaged === true && answer.others > 0
 419         ? openedFiles.filter(file => file.name !== answer.file || file.size !== answer.bytes) : [];
 420       emptyPage();
 421       note(answer.reason);
 422       retryFiles = remaining;
 423       retryButton.hidden = !remaining.length;
 424       break;
 425     }
 426     case 'failed':
 427       if (tagged && latest?.id !== answer.id) break;
 428       emptyPage();
 429       note(shownText(answer.text));
 430       break;
 431   }
 432 }
 433 function startWorker() {
 434   const current = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
 435   current.addEventListener('message', event => {
 436     if (current === worker) onAnswer(event.data);
 437   });
 438   current.addEventListener('error', () => {
 439     if (current !== worker) return;
 440     if (closeTimer !== undefined) {
 441       replaceWorker();
 442       return;
 443     }
 444     endWorker();
 445     emptyPage();
 446     note(t('main.unexpected'));
 447   });
 448   return current;
 449 }
 450 function startIdleWorker() {
 451   try {
 452     worker = startWorker();
 453   } catch {
 454     // Pasting still works; opening a file will retry and report any failure.
 455   }
 456 }
 457 function replaceWorker() {
 458   endWorker();
 459   startIdleWorker();
 460 }
 461 function openFiles(files) {
 462   if (!files?.length) return;
 463   const selected = Array.from(files);
 464   if (isBusy() || closeTimer !== undefined) endWorker();
 465   emptyPage();
 466   openedFiles = selected;
 467   phase = 'reading';
 468   input.disabled = true;
 469   decodeButton.disabled = true;
 470   const name = selected.length === 1 ? shownText(selected[0].name) : t('main.files', { count: selected.length });
 471   const bytes = selected.reduce((sum, file) => sum + file.size, 0);
 472   fileLabel.textContent = t('main.fileLabel', { name, size: sizeText(bytes) });
 473   fileLine.hidden = false;
 474   showProgress();
 475   try {
 476     worker ??= startWorker();
 477     send(language() === 'es' ? { type: 'open', files: selected, language: 'es' } : { type: 'open', files: selected });
 478   } catch {
 479     emptyPage();
 480     note(t('main.unexpected'));
 481   }
 482 }
 483 
 484 document.querySelector('#open-button').addEventListener('click', () => chooser.click());
 485 chooser.addEventListener('change', () => openFiles(chooser.files));
 486 retryButton.addEventListener('click', () => openFiles(retryFiles));
 487 function discardFile() {
 488   emptyPage();
 489   pending.length = 0;
 490   const current = worker;
 491   if (!current) {
 492     replaceWorker();
 493     return;
 494   }
 495   // Arm before posting: the acknowledgement may arrive immediately.
 496   const timer = setTimeout(() => {
 497     if (current === worker && closeTimer === timer) replaceWorker();
 498   }, 1_000);
 499   closeTimer = timer;
 500   try {
 501     current.postMessage({ type: 'close' });
 502   } catch {
 503     if (current === worker) replaceWorker();
 504   }
 505 }
 506 cancelButton.addEventListener('click', () => {
 507   if (isBusy()) discardFile();
 508 });
 509 closeButton.addEventListener('click', () => {
 510   if (!closeButton.hidden) discardFile();
 511 });
 512 
 513 window.addEventListener('hashchange', () => {
 514   const next = chooseLanguage(location.hash, navigator.languages);
 515   if (next === language()) return;
 516   setLanguage(next);
 517   labelPage();
 518   if (openedFiles.length) {
 519     openFiles(openedFiles);
 520   } else if (submittedPaste !== undefined) {
 521     decodePaste(submittedPaste);
 522   }
 523 });
 524 
 525 const carriesFiles = event => Array.from(event.dataTransfer?.types ?? []).includes('Files');
 526 document.addEventListener('dragover', event => {
 527   if (!carriesFiles(event)) return;
 528   event.preventDefault();
 529   document.body.classList.add('dragging');
 530 });
 531 document.addEventListener('dragleave', event => {
 532   if (!event.relatedTarget) document.body.classList.remove('dragging');
 533 });
 534 document.addEventListener('drop', event => {
 535   document.body.classList.remove('dragging');
 536   if (!carriesFiles(event)) return;
 537   event.preventDefault();
 538   openFiles(event.dataTransfer.files);
 539 });
 540 
 541 startIdleWorker();

===== src/render.js =====
   1 import { present } from './present.js';
   2 import { shownText, t, tn } from './i18n/index.js';
   3 
   4 // Text and classes travel separately: call sites supply only fixed class names.
   5 function add(parent, tag, className, text) {
   6   const node = document.createElement(tag);
   7   if (className) node.className = className;
   8   if (text != null) node.textContent = shownText(text);
   9   parent.append(node);
  10   return node;
  11 }
  12 
  13 function button(parent, className, text, click, disabled = false) {
  14   const node = add(parent, 'button', null, text);
  15   node.classList.toggle(className, true);
  16   node.type = 'button';
  17   node.disabled = disabled;
  18   node.addEventListener('click', click);
  19   return node;
  20 }
  21 
  22 function tableBody(panel, className, labels) {
  23   const table = add(panel, 'table');
  24   table.classList.toggle(className, true);
  25   const head = add(table, 'thead');
  26   const columns = add(head, 'tr');
  27   for (const label of labels) add(columns, 'th', null, label);
  28   return add(table, 'tbody');
  29 }
  30 
  31 function drawStats(section, stats) {
  32   const strip = add(section, 'div', 'stats');
  33   for (const { style, text } of stats) {
  34     if (style === 'reader') add(strip, 'span', 'reader', text);
  35     else if (style === 'stat valid-stat') add(strip, 'span', 'stat valid-stat', text);
  36     else if (style === 'findings-stat') add(strip, 'span', 'findings-stat', text);
  37     else add(strip, 'span', 'stat', text);
  38   }
  39 }
  40 
  41 // Headings are asked for when the table is made, in the language in force then.
  42 function tradeColumns() {
  43   return [t('render.symbol'), t('render.buyOrders'), t('render.bought'), t('render.avgBuy'),
  44     t('render.sellOrders'), t('render.sold'), t('render.avgSell'), t('render.net')];
  45 }
  46 
  47 function drawTrades(section, { rows, empty, note, unmatched, leftOut, pager }, handlers) {
  48   const trades = add(section, 'div', 'trades');
  49   if (empty != null) add(trades, 'p', 'empty', empty);
  50   else {
  51     if (pager) drawPager(trades, pager, destination => handlers?.setTradePage?.(destination), 'trade-pager');
  52     const body = tableBody(trades, 'trade-table', tradeColumns());
  53     for (const values of rows) {
  54       const row = add(body, 'tr');
  55       for (const value of values) add(row, 'td', null, value);
  56     }
  57   }
  58   if (note != null) add(trades, 'p', 'note', note);
  59   if (unmatched != null) add(trades, 'p', 'note unmatched', unmatched);
  60   if (leftOut != null) add(trades, 'p', 'note left-out', leftOut);
  61 }
  62 
  63 const filtersBySection = new WeakMap();
  64 
  65 function sameValues(a, b) {
  66   return a.length === b.length && a.every((value, i) => value === b[i]);
  67 }
  68 
  69 function drawFilters(section, { selects, findings, file, clear }, handlers) {
  70   const previous = filtersBySection.get(section);
  71   const kept = new Map();
  72   filtersBySection.set(section, kept);
  73   const panel = add(section, 'div', 'filters');
  74   const all = t('render.all');
  75   const drawSelect = ({ key, label, values, more, selectedIndex, disabled = false }) => {
  76     let entry = previous?.get(key);
  77     if (entry && entry.label === label && entry.all === all && entry.more === more && sameValues(entry.values, values)) {
  78       panel.append(entry.wrapper);
  79     } else {
  80       const wrapper = add(panel, 'label', 'filter');
  81       add(wrapper, 'span', null, label);
  82       const select = add(wrapper, 'select');
  83       add(select, 'option', null, all);
  84       for (const value of values) add(select, 'option', null, value);
  85       if (more != null) add(wrapper, 'span', 'filter-more', more);
  86       const control = { wrapper, select, label, all, more, values: [...values] };
  87       select.addEventListener('change', () => control.handlers?.setFilter?.(key, control.values[select.selectedIndex - 1] ?? null));
  88       entry = control;
  89     }
  90     Object.assign(entry, { handlers });
  91     entry.select.selectedIndex = selectedIndex;
  92     entry.select.disabled = disabled;
  93     kept.set(key, entry);
  94   };
  95   selects.forEach(drawSelect);
  96   if (findings) {
  97     const label = add(panel, 'label', 'findings-filter');
  98     const checkbox = add(label, 'input');
  99     checkbox.type = 'checkbox';
 100     checkbox.checked = findings.checked;
 101     add(label, 'span', null, t('render.onlyFindings'));
 102     checkbox.addEventListener('change', () => handlers?.setFilter?.('findings', checkbox.checked ? true : null));
 103   }
 104   if (file) drawSelect(file);
 105   if (clear) button(panel, 'clear-filters', t('render.clearFilters'), () => handlers?.setFilter?.(null, null));
 106 }
 107 
 108 function sessionColumns() {
 109   return [t('render.session'), t('render.messages'), t('render.first'), t('render.last'),
 110     t('render.gaps'), t('render.tooLow'), t('render.resends'), t('render.rejects'),
 111     t('render.restarts'), t('render.late')];
 112 }
 113 
 114 function drawSessions(section, { rows, notes, rules, pager }, handlers) {
 115   const panel = add(section, 'div', 'sessions');
 116   if (pager) drawPager(panel, pager, destination => handlers?.setSessionPage?.(destination), 'session-pager');
 117   const body = tableBody(panel, 'session-table', sessionColumns());
 118   for (const { selected, caption, beginString, clean, filter, cells } of rows) {
 119     const row = add(body, 'tr');
 120     row.classList.toggle('selected', selected);
 121     const cell = add(row, 'td');
 122     button(cell, 'session-pick', caption, () => handlers?.setFilter?.('session', filter));
 123     add(cell, 'span', 'session-version', beginString);
 124     if (clean) add(cell, 'span', 'session-end', t('render.clean'));
 125     for (const value of cells) add(row, 'td', null, value);
 126   }
 127   for (const note of notes) add(panel, 'p', 'note session-note', note);
 128   for (const { text, label, key, next } of rules) {
 129     const paragraph = add(panel, 'p', 'pair-rule');
 130     add(paragraph, 'span', 'pair-text', text);
 131     button(paragraph, 'pair-switch', label, () => handlers?.setSessionRule?.(key, next));
 132   }
 133 }
 134 
 135 function pagerControls() {
 136   return [['page-first', t('render.pageFirst')], ['page-prev', t('render.pagePrevious')],
 137     ['page-next', t('render.pageNext')], ['page-last', t('render.pageLast')]];
 138 }
 139 
 140 function pagerNav(section, panelClass) {
 141   switch (panelClass) {
 142     case 'session-pager': return add(section, 'nav', 'pager session-pager');
 143     case 'trade-pager': return add(section, 'nav', 'pager trade-pager');
 144     case 'order-pager': return add(section, 'nav', 'pager order-pager');
 145     default: return add(section, 'nav', 'pager');
 146   }
 147 }
 148 
 149 function drawPager(section, { label, destinations, disabled }, goTo, panelClass) {
 150   const pager = pagerNav(section, panelClass);
 151   add(pager, 'span', 'page-info', label);
 152   for (const [i, [className, text]] of pagerControls().entries()) {
 153     button(pager, className, text, () => goTo(destinations[i]), disabled[i]);
 154   }
 155 }
 156 
 157 function drawOrderStory(section, { ids, terms, state, base }, handlers) {
 158   const story = add(section, 'div', 'order-story');
 159   add(story, 'strong', null, ids);
 160   if (terms != null) add(story, 'span', 'order-terms', terms);
 161   if (state != null) add(story, 'span', 'order-state', state);
 162   if (base != null) add(story, 'span', 'order-base', base);
 163   button(story, 'show-all', t('render.showAll'), () => handlers?.clear?.());
 164 }
 165 
 166 function orderColumns() {
 167   return [t('render.order'), t('render.orderSession'), t('render.terms'), t('render.state'),
 168     t('render.filled'), t('render.avgPx'), t('render.findings')];
 169 }
 170 
 171 function drawOrderList(section, { rows, pager, countLine }, handlers) {
 172   const panel = add(section, 'div', 'order-list');
 173   const body = tableBody(panel, 'order-table', orderColumns());
 174   for (const { selected, pick, caption, cells, findings, flagged } of rows) {
 175     const row = add(body, 'tr');
 176     row.classList.toggle('selected', selected);
 177     const cell = add(row, 'td');
 178     button(cell, 'order-pick', caption, () => handlers?.pick?.(...pick));
 179     for (const value of cells) add(row, 'td', null, value);
 180     if (flagged) add(row, 'td', 'flagged', findings);
 181     else add(row, 'td', null, findings);
 182   }
 183   if (pager) drawPager(panel, pager, destination => handlers?.setOrderPage?.(destination), 'order-pager');
 184   else if (countLine != null) add(panel, 'p', 'page-info', countLine);
 185 }
 186 
 187 // Translate the presentation's highlights to the fixed CSS classes used by the page.
 188 function eventClass(event) {
 189   if (event.gap) return 'event gap';
 190   if (event.reject) return 'event reject';
 191   if (event.warn) return 'event warn';
 192   return event.kind === 'order' ? 'event order' : 'event session';
 193 }
 194 
 195 function drawTimeline(section, { rows, empty }, handlers) {
 196   if (empty != null) {
 197     add(section, 'p', 'empty', empty);
 198     return;
 199   }
 200   const list = add(section, 'ol', 'events');
 201   for (const event of rows) {
 202     const row = add(list, 'li');
 203     row.className = eventClass(event);
 204     add(row, 'span', 'num', event.number);
 205     add(row, 'span', 'time', event.time);
 206     add(row, 'span', 'badge', event.badge);
 207     add(row, 'span', 'dir', event.direction);
 208     add(row, 'span', 'seq', event.seq);
 209     if (event.repeat != null) add(row, 'span', 'repeat', event.repeat);
 210     add(row, 'span', 'detail', event.detail);
 211     for (const { text, pick } of event.ids) {
 212       if (pick) button(row, 'order-link', text, () => handlers?.pick?.(...pick));
 213       else add(row, 'span', 'id', text);
 214     }
 215     if (event.ref != null) add(row, 'span', 'ref', event.ref);
 216     if (event.answer != null) {
 217       add(row, 'span', 'answer', event.answer);
 218       row.classList.toggle('warn', event.unanswered);
 219     }
 220   }
 221 }
 222 
 223 function fieldColumns() {
 224   return [t('render.tag'), t('render.field'), t('render.value'), t('render.meaning')];
 225 }
 226 
 227 function drawCard(section, message, handlers) {
 228   const card = message.malformed ? add(section, 'article', 'card malformed') : add(section, 'article', 'card');
 229   const head = add(card, 'header', 'card-head');
 230   add(head, 'span', 'num', message.number);
 231   add(head, 'h3', null, message.title);
 232   if (message.place != null) add(card, 'p', 'card-place', message.place);
 233   if (message.malformed) {
 234     add(card, 'p', 'error-text', message.error);
 235     return;
 236   }
 237   add(head, 'span', 'dir', message.direction);
 238   add(head, 'span', 'seq', message.seq);
 239   add(head, 'span', 'time', message.time);
 240   if (message.repeat != null) add(card, 'p', 'repeats', message.repeat);
 241   if (message.findings.length || message.moreFindings != null) {
 242     const list = add(card, 'ul', 'findings');
 243     for (const text of message.findings) add(list, 'li', 'finding', text);
 244   }
 245   if (message.moreFindings != null) add(card, 'p', 'more-findings', message.moreFindings);
 246   for (const note of message.notes) add(card, 'p', 'check-note', note);
 247   if (message.also != null) add(card, 'p', 'also', message.also);
 248   const body = tableBody(card, 'fields', fieldColumns());
 249   for (const field of message.fields) {
 250     const row = field.flagged ? add(body, 'tr', 'flagged') : add(body, 'tr');
 251     const tagCell = add(row, 'td');
 252     if (field.depth) {
 253       row.classList.toggle(field.depth, true);
 254       row.classList.toggle('entry-start', field.starts);
 255       if (field.starts) add(tagCell, 'span', 'entry-num', field.entry);
 256     }
 257     if (field.tag != null) tagCell.append(document.createTextNode(shownText(field.tag)));
 258     add(row, 'td', null, field.name);
 259     if (field.link) {
 260       const cell = add(row, 'td');
 261       button(cell, 'order-link', field.value, () => handlers?.pick?.(field.value, message.pickNumber));
 262     } else add(row, 'td', null, field.value);
 263     add(row, 'td', null, field.meaning);
 264   }
 265   if (message.moreFields != null) add(card, 'p', 'more-fields', message.moreFields);
 266 }
 267 
 268 /** Replace generated output without replacing the page's headings. */
 269 export function draw(presented, handlers) {
 270   const summary = document.querySelector('#summary');
 271   const timeline = document.querySelector('#timeline');
 272   const decode = document.querySelector('#decode');
 273   summary.replaceChildren();
 274   for (const section of [timeline, decode]) section.replaceChildren(section.firstElementChild);
 275   if (presented.refused) {
 276     filtersBySection.delete(summary);
 277     handlers?.showOrderTools?.();
 278     add(decode, 'p', 'warning', presented.warning);
 279     return;
 280   }
 281   const { story, stats, trades, orderList, filters, pager, sessions, cards, empty } = presented;
 282   handlers?.showOrderTools?.(orderList != null);
 283   if (story) drawOrderStory(summary, story, handlers);
 284   drawStats(summary, stats);
 285   drawTrades(summary, trades, handlers);
 286   if (orderList) drawOrderList(summary, orderList, handlers);
 287   drawFilters(summary, filters, handlers);
 288   drawTimeline(timeline, presented.timeline, handlers);
 289   if (empty != null) add(decode, 'p', 'empty', empty);
 290   for (const message of cards) drawCard(decode, message, handlers);
 291   if (pager) {
 292     const goTo = destination => handlers?.setPage?.(destination);
 293     drawPager(summary, pager, goTo);
 294     drawPager(decode, pager, goTo);
 295   }
 296   if (sessions) drawSessions(summary, sessions, handlers);
 297 }
 298 
 299 export function render(result, view, handlers, pasteText) {
 300   return draw(present(result, view, pasteText), handlers);
 301 }

===== src/present.js =====
   1 import { findOrder, orderGroups } from './orders.js';
   2 import { tradeSummary, leftOutFills } from './summary.js';
   3 import { ZERO, compare, exact, quotient, shown, subtract } from './decimal.js';
   4 import { filterOptions, applyFilters, hasFindings, parseQuery, matches } from './filters.js';
   5 import { PAGE_SIZE, pageOf, pageLabel, panelPageLabel } from './paging.js';
   6 import { LANGUAGES, language, t, tn } from './i18n/index.js';
   7 
   8 const direction = (sender, target) => `${sender ?? ''} → ${target ?? ''}`;
   9 const sequence = seqNum => seqNum == null ? '' : t('present.seq', { number: seqNum });
  10 const time = sendingTime => sendingTime?.slice(sendingTime.indexOf('-') + 1) ?? '';
  11 const NOT_AVAILABLE = '–';
  12 const CARD_LIMIT = 2000;
  13 const PAGE_BUDGET = 10000;
  14 const FILTER_LIMIT = 500;
  15 const displayCount = count => count.toLocaleString('en-US');
  16 // tn always substitutes the raw count. Pick the plural form before formatting it.
  17 const omission = (key, count) => count === 0 ? null
  18   : t(`${key}.${count === 1 ? 'one' : 'other'}`, { count: displayCount(count) });
  19 
  20 // Sums arrive from the summary as exact decimal text; the display scale lives in decimal.js.
  21 const figure = ({ text, rounded }) => rounded ? `≈${text}` : text;
  22 const sideQuantity = side => figure(shown(exact(side.filledQty)));
  23 const sideAverage = side => {
  24   const average = quotient(exact(side.notional), exact(side.pricedQty));
  25   return average === null ? NOT_AVAILABLE : figure(average);
  26 };
  27 const netText = (buy, sell) => {
  28   const net = subtract(exact(buy.filledQty), exact(sell.filledQty));
  29   const netShown = shown(net);
  30   const signed = compare(net, ZERO) > 0 && netShown.text !== '0' ? `+${netShown.text}` : netShown.text;
  31   return figure({ text: signed, rounded: netShown.rounded });
  32 };
  33 
  34 function statsOf({ reader, has, decoded, errors, events, groups, shown, total, narrowed }) {
  35   const orders = narrowed
  36     ? groups.filter(group => group.numbers.some(number => shown.has(number))).length
  37     : groups.length;
  38   const stats = [{ style: 'reader', text: reader.name }];
  39   const stat = (text, style = 'stat') => stats.push({ style, text });
  40   if (narrowed) {
  41     stat(t('present.shownOf', { shown: shown.size + errors.length, total, nouns: reader.noun[1] }));
  42   } else {
  43     stat(t('present.total', { count: total, noun: reader.noun[total === 1 ? 0 : 1] }));
  44     stat(tn('present.valid', decoded.length), 'stat valid-stat');
  45     stat(tn('present.malformed', errors.length));
  46   }
  47   if (has.sequence) stat(tn('present.gaps', events.filter(event => event.name === 'SequenceGap').length));
  48   stat(tn('present.orders', orders));
  49   if (has.findings) stat(tn('present.withFindings', decoded.filter(hasFindings).length), 'findings-stat');
  50   return stats;
  51 }
  52 
  53 function tradesOf(summary, leftOut) {
  54   const rows = summary.rows.map(({ symbol, buy, sell }) => [symbol, buy.orders, sideQuantity(buy), sideAverage(buy),
  55     sell.orders, sideQuantity(sell), sideAverage(sell), netText(buy, sell)]);
  56   return {
  57     rows,
  58     empty: rows.length ? null : t('present.noTrades'),
  59     note: rows.length ? t('present.tradeNote') : null,
  60     unmatched: rows.length && summary.unmatched > 0 ? tn('present.unmatched', summary.unmatched) : null,
  61     leftOut: leftOut === 0 ? null : tn('present.leftOut', leftOut),
  62   };
  63 }
  64 
  65 function selectedFilters(filters, has, chosen) {
  66   const entries = filters
  67     .filter(({ key }) => key !== 'session' && key !== 'findings' && chosen[key] != null)
  68     .map(({ key }) => [key, chosen[key]]);
  69   if (has.sessions && chosen.session != null) entries.push(['session', chosen.session]);
  70   if (has.findings && chosen.findings === true) entries.push(['findings', true]);
  71   return Object.fromEntries(entries);
  72 }
  73 
  74 function filterSelect(key, label, allValues, chosen, disabled = false) {
  75   const values = allValues.slice(0, FILTER_LIMIT);
  76   const more = allValues.length > FILTER_LIMIT
  77     ? t('present.filterMore', { shown: displayCount(values.length), count: displayCount(allValues.length) }) : null;
  78   return { key, label, values, more, selectedIndex: values.indexOf(chosen) + 1, disabled };
  79 }
  80 
  81 function filtersOf({ filters, has }, options, chosen, isFiltered) {
  82   return {
  83     selects: filters.map(({ key, label }) => {
  84       const values = Object.hasOwn(options, key) ? options[key] : [];
  85       return filterSelect(key, label, values, chosen[key], values.length === 0);
  86     }),
  87     findings: has.findings ? { checked: chosen.findings === true } : null,
  88     clear: isFiltered,
  89   };
  90 }
  91 
  92 function endpoint({ compId, subId, locationId }) {
  93   return compId + (subId ? `/${subId}` : '') + (locationId ? `@${locationId}` : '');
  94 }
  95 
  96 const sessionTime = sendingTime => sendingTime == null ? NOT_AVAILABLE : time(sendingTime);
  97 
  98 
  99 const sessionCaption = ({ a, b }) => `${endpoint(a)} ↔ ${endpoint(b)}`;
 100 
 101 function sessionsOf(sessions, pairs, chosenId, requestedPage) {
 102   const info = pageOf(sessions, requestedPage);
 103   const rows = info.items.map(session => {
 104     const { id, beginString, count, first, last, gaps, tooLow, resends, rejects, restarts, late } = session;
 105     const selected = id === chosenId;
 106     return {
 107       selected, caption: sessionCaption(session), beginString, clean: session.cleanEnd === true, filter: selected ? null : id,
 108       cells: [`${count.ab} → · ${count.ba} ←`, sessionTime(first), sessionTime(last),
 109         gaps, tooLow, resends, rejects, restarts, late],
 110     };
 111   });
 112   const notes = [];
 113   for (const session of info.items) {
 114     const note = session.heartbeat?.note;
 115     if (note != null) notes.push(`${sessionCaption(session)}: ${note}`);
 116   }
 117   const visiblePairs = new Set(info.items.map(session => session.pair));
 118   const rules = pairs.filter(({ key, basis }) => visiblePairs.has(key) && basis !== 'single').map(({ key, rule, compIds, text }) => {
 119     const next = rule === 'comp' ? 'sub' : 'comp';
 120     return {
 121       text: `${compIds.join(' ↔ ')}: ${text}`, key, next,
 122       label: t(next === 'sub' ? 'present.separate' : 'present.readAsOne'),
 123     };
 124   });
 125   return { rows, notes, rules, pager: pagerOf(info, false, 'sessions', panelPageLabel) };
 126 }
 127 
 128 function pagerOf(info, narrowed, nouns, labelOf = pageLabel) {
 129   const { page, pages } = info;
 130   if (pages <= 1) return null;
 131   return {
 132     label: labelOf(info, narrowed, nouns),
 133     destinations: [1, page - 1, page + 1, pages],
 134     disabled: [page === 1, page === 1, page === pages, page === pages],
 135   };
 136 }
 137 
 138 const hasText = value => value != null && value !== '';
 139 
 140 function orderTerms(orders) {
 141   const terms = orders.find(order => order.kind === 'new') ?? orders[0];
 142   if (!terms) return '';
 143   const { shown, orderQty, symbol, price } = terms;
 144   return [shown.side, orderQty, symbol, hasText(price) ? `@ ${price}` : '', shown.type].filter(hasText).join(' ');
 145 }
 146 
 147 // The banner reads the order book's entry for the picked order, not the last report.
 148 function orderStateText(entry) {
 149   const { state, filled, avgPx, ended } = entry;
 150   const asOf = state.asOf;
 151   const parts = [];
 152   if (hasText(state.shown)) parts.push(state.shown);
 153   if (hasText(state.rejReason)) parts.push(t('present.reason', { reason: state.rejReason }));
 154   if (hasText(state.text)) parts.push(`"${state.text}"`);
 155   const quantity = filled == null ? null : exact(filled);
 156   if (quantity !== null && compare(quantity, ZERO) > 0) {
 157     const text = figure(shown(quantity));
 158     parts.push(avgPx ? t('present.filledAt', { quantity: text, price: figure(avgPx) })
 159       : t('present.filled', { quantity: text }));
 160   }
 161   if (hasText(ended)) parts.push(endingText(ended));
 162   parts.push(t('present.asOf', { number: asOf }));
 163   return parts.join(' · ');
 164 }
 165 
 166 function orderStoryOf(group, orders, entry) {
 167   return {
 168     ids: [...group.clOrdIds, ...group.orderIds].join(' · '),
 169     terms: orderTerms(orders) || null,
 170     state: entry?.state ? orderStateText(entry) : null,
 171     base: entry?.base != null ? t('present.fillsCountedFrom', { number: entry.base }) : null,
 172   };
 173 }
 174 
 175 const orderFilledText = filled => {
 176   const quantity = filled == null ? null : exact(filled);
 177   return quantity === null ? NOT_AVAILABLE : figure(shown(quantity));
 178 };
 179 const orderAverageText = average => average == null ? NOT_AVAILABLE : figure(average);
 180 // Read producer text from either catalog; a view may reuse analysis created
 181 // before the current language was selected. Leave reader data and FIX names alone.
 182 const isCatalogText = (key, text) => LANGUAGES.some(code => text === t(key, undefined, code));
 183 const endingKeys = ['orderbook.filledInFull', 'orderbook.filledInPart', 'orderbook.cancelledNoFill'];
 184 function endingText(ended) {
 185   const key = endingKeys.find(key => isCatalogText(key, ended));
 186   return key ? t(key) : ended;
 187 }
 188 
 189 const orderCellState = entry => {
 190   const parts = [];
 191   if (entry.state && hasText(entry.state.shown)) parts.push(entry.state.shown);
 192   if (hasText(entry.ended)) parts.push(endingText(entry.ended));
 193   return parts.join(' · ');
 194 };
 195 
 196 function orderTermsOf(entry, byNumber) {
 197   const record = byNumber.get(entry.terms);
 198   return record?.order ? orderTerms([record.order]) : '';
 199 }
 200 
 201 const matchingOrders = (orders, passing) => orders.filter(entry => entry.numbers.some(number => passing.has(number)));
 202 
 203 function orderListOf(orders, byNumber, view, picked, isFiltered) {
 204   const query = view?.orderFind;
 205   let listed = query ? orders.filter(entry => entry.ids.some(id => id.includes(query))) : orders;
 206   const foundFewer = listed.length < orders.length;
 207   if (view?.orderSort === 'last') {
 208     listed = listed.toSorted((a, b) => b.numbers.at(-1) - a.numbers.at(-1));
 209   } else if (view?.orderSort === 'state') {
 210     const states = new Map(listed.map(entry => [entry, orderCellState(entry)]));
 211     const locale = language();
 212     listed = listed.toSorted((a, b) => states.get(a).localeCompare(states.get(b), locale)
 213       || a.numbers[0] - b.numbers[0]);
 214   }
 215   const info = pageOf(listed, view?.orderPage);
 216   return {
 217     rows: info.items.map(entry => ({
 218       selected: entry.numbers[0] === picked,
 219       caption: entry.ids.join(' · '),
 220       pick: [entry.ids[0], entry.numbers[0]],
 221       cells: [entry.sessions.join(', '), orderTermsOf(entry, byNumber), orderCellState(entry),
 222         orderFilledText(entry.filled), orderAverageText(entry.avgPx)],
 223       findings: entry.findings,
 224       flagged: entry.findings > 0,
 225     })),
 226     pager: pagerOf(info, isFiltered || foundFewer, 'orders', panelPageLabel),
 227     countLine: foundFewer && orders.length > PAGE_SIZE && info.pages === 1 && info.total > 0
 228       ? panelPageLabel(info, true, 'orders') : null,
 229   };
 230 }
 231 
 232 function timelineId(label, id, orderId, number) {
 233   if (id == null) return null;
 234   return { text: `${label} ${id}`, pick: hasText(id) && id === orderId ? [id, number] : null };
 235 }
 236 
 237 // A message's own event is the last one emitted for its number: the timeline appends
 238 // diagnostics for the same frame (a gap, a late heartbeat, a restart) before it.
 239 function ownEvents(events) {
 240   const last = new Map();
 241   for (const event of events) last.set(event.number, event);
 242   return new Set(last.values());
 243 }
 244 
 245 
 246 function timelineOf(events, ordersByNumber, byNumber) {
 247   if (!events.length) return { empty: t('present.noEvents'), rows: [] };
 248   const own = ownEvents(events);
 249   const rows = events.map(event => {
 250     const { name, number } = event;
 251     const order = ordersByNumber.get(number);
 252     const record = own.has(event) ? byNumber.get(number) : null;
 253     const unanswered = record != null && !Object.hasOwn(record, 'answers')
 254       && Object.hasOwn(record, 'answer') && record.answer == null;
 255     const testUnanswered = name === 'TestRequest' && isCatalogText('timeline.testNotAnswered', event.detail);
 256     return {
 257       // Resolve semantic highlighting here; the drawer maps these styles to CSS.
 258       gap: name === 'SequenceGap' || name === 'SequenceTooLow',
 259       reject: ['SessionReject', 'BusinessReject', 'CancelReject'].includes(name),
 260       warn: name === 'HeartbeatLate' || name === 'RestartWithoutLogout'
 261         || testUnanswered,
 262       kind: event.kind === 'order' ? 'order' : 'session',
 263       unanswered,
 264       number: `#${number}`, time: time(event.sendingTime), badge: name,
 265       direction: direction(event.sender, event.target), seq: sequence(event.seqNum),
 266       repeat: typeof event.repeats === 'number' ? t('present.repeatsEvent', { number: event.repeats }) : null,
 267       detail: testUnanswered ? t('timeline.testNotAnswered') : event.detail,
 268       ids: [timelineId('ClOrdID', event.clOrdId, order?.clOrdId, number),
 269         timelineId('OrderID', event.orderId, order?.orderId, number),
 270         timelineId('OrigClOrdID', event.origClOrdId, order?.origClOrdId, number)].filter(Boolean),
 271       ref: event.execRefId != null ? `ExecRefID ${event.execRefId}` : null,
 272       answer: answerText(record, unanswered),
 273     };
 274   });
 275   return { empty: null, rows };
 276 }
 277 
 278 const GROUP_DEPTH_CLASSES = ['depth-1', 'depth-2', 'depth-3', 'depth-4'];
 279 
 280 function alsoName(number, byNumber) {
 281   const to = byNumber.get(number)?.head?.to;
 282   return hasText(to) ? t('present.alsoTo', { number, target: to }) : `#${number}`;
 283 }
 284 
 285 function alsoSentence(also, self, byNumber) {
 286   if (!also || (Array.isArray(also) && !also.length)) return null;
 287   const many = !Array.isArray(also);
 288   // The shared prefix has one extra slot so skipping self still leaves enough peers.
 289   const shown = many ? also.first.length - 1 : also.length;
 290   const numbers = many ? also.first.filter(number => number !== self).slice(0, shown) : also;
 291   const items = numbers.map(number => alsoName(number, byNumber));
 292   const last = items[items.length - 1];
 293   const joined = items.length === 1 ? last : t('present.listAnd', { items: items.slice(0, -1).join(', '), last });
 294   return many
 295     ? t('present.alsoMany', { count: also.count.toLocaleString('en-US'), shown, list: joined })
 296     : tn('present.also', items.length, { list: joined });
 297 }
 298 
 299 function answerText(record, unanswered) {
 300   if (!record) return null;
 301   if (Object.hasOwn(record, 'answers')) return t('present.answers', { number: record.answers });
 302   if (!Object.hasOwn(record, 'answer')) return null;
 303   return unanswered ? t('present.notAnswered') : t('present.answeredBy', { number: record.answer });
 304 }
 305 
 306 // FIX labels may come from full or compact records. Match the producer's
 307 // exact label prefix, not a particular language or the first colon in the title.
 308 function titleOf({ label, number, supported }) {
 309   for (const code of LANGUAGES) {
 310     const prefix = t('decode.label', { number, title: '' }, code);
 311     if (label.startsWith(prefix)) {
 312       const title = label.slice(prefix.length);
 313       return supported && isCatalogText('decode.unknownValue', title) ? t('decode.unknownValue') : title;
 314     }
 315   }
 316   return label;
 317 }
 318 
 319 function meaningOf(text, supported) {
 320   if (supported === false) return '';
 321   if (supported !== true || text == null) return text;
 322   // FIX MultipleValueString meanings arrive separated by comma-space.
 323   return text.split(', ').map(part => isCatalogText('decode.unknownValue', part)
 324     ? t('decode.unknownValue') : part).join(', ');
 325 }
 326 
 327 function cardOf({ message, error, number }, hasGroups, byNumber, budget, detail = message) {
 328   if (!message) return { number: `#${number}`, title: t('present.malformedTitle'), malformed: true, error: error.text };
 329   const { from, to, seq, time } = message.head;
 330   const allFindings = message.findings ?? [];
 331   const fieldCount = Math.min(CARD_LIMIT, budget.fields, detail.fields.length);
 332   const findingCount = Math.min(CARD_LIMIT, budget.findings, allFindings.length);
 333   budget.fields -= fieldCount;
 334   budget.findings -= findingCount;
 335   // Even a finding not listed in the card can mark a visible field.
 336   const flagged = new Set();
 337   if (fieldCount > 0) {
 338     for (const { index } of allFindings) {
 339       if (index != null && index < fieldCount) flagged.add(index);
 340     }
 341   }
 342   const fields = detail.fields.slice(0, fieldCount).map((field, index) => {
 343     const group = hasGroups ? detail.groups?.[index] : undefined;
 344     const depth = group?.depth > 0 ? GROUP_DEPTH_CLASSES[Math.min(group.depth, GROUP_DEPTH_CLASSES.length) - 1] : null;
 345     const starts = group?.depth > 0 && group.starts === true;
 346     return {
 347       tag: field.tag, name: message.supported === false ? '' : field.name,
 348       value: field.value, meaning: meaningOf(field.enumName, message.supported),
 349       flagged: flagged.has(index), depth, starts, entry: starts ? group.entry : null,
 350       link: field.link === true,
 351     };
 352   });
 353   return {
 354     number: `#${number}`, title: titleOf(message),
 355     direction: direction(from, to), seq: sequence(seq), time,
 356     repeat: typeof message.repeats === 'number' ? t('present.repeatsMessage', { number: message.repeats }) : null,
 357     findings: allFindings.slice(0, findingCount).map(finding => finding.text),
 358     moreFindings: omission('present.moreFindings', allFindings.length - findingCount),
 359     notes: [...(message.notes ?? [])],
 360     also: alsoSentence(message.also, number, byNumber),
 361     fields, moreFields: omission('present.moreFields', detail.fields.length - fieldCount), pickNumber: number,
 362   };
 363 }
 364 
 365 function messageEntries(decoded, errors) {
 366   return [...decoded.map(message => ({ number: message.number, message })),
 367     ...errors.map(error => ({ number: error.number, error }))].sort((a, b) => a.number - b.number);
 368 }
 369 
 370 // Analysis produces a fresh result for each file, paste, or session-rule change.
 371 const dataByResult = new WeakMap();
 372 function sharedData(result) {
 373   let data = dataByResult.get(result);
 374   if (!data) {
 375     data = {
 376       groups: orderGroups(result.decoded),
 377       byNumber: new Map(result.decoded.map(record => [record.number, record])),
 378     };
 379     dataByResult.set(result, data);
 380   }
 381   return data;
 382 }
 383 
 384 const encoder = new TextEncoder();
 385 const pipe = 124;
 386 const foldASCII = byte => byte >= 65 && byte <= 90 ? byte + 32 : byte;
 387 const delimiters = ['^A', '<SOH>'].map(text => encoder.encode(text));
 388 
 389 // Like paste search, normalize separator spellings before folding case, and
 390 // surround a field pattern and its candidate with pipes for boundary checks.
 391 export function fileSearch(text) {
 392   const query = typeof text === 'string' ? parseQuery(text) : null;
 393   if (!query || query.kind === 'number') return query;
 394   const field = query.kind === 'field';
 395   const normalize = value => value.replace(/\x01|\^A|<SOH>/g, '|');
 396   const bytes = encoder.encode(field ? `|${query.tag}=${normalize(query.value)}|` : normalize(query.text));
 397   const pattern = field ? bytes : bytes.map(foldASCII);
 398   return { kind: query.kind, key: pattern.join(','), pattern };
 399 }
 400 
 401 // Keep only the length of the matched pattern prefix and a possible partial
 402 // delimiter between pieces. Even a frame larger than a piece needs no buffer.
 403 export function fileMatcher({ kind, pattern }) {
 404   const field = kind === 'field';
 405   // KMP fallback table: continue partial matches without rereading bytes.
 406   const fallback = new Uint32Array(pattern.length);
 407   for (let i = 1, prefix = 0; i < pattern.length; i++) {
 408     while (prefix && pattern[i] !== pattern[prefix]) prefix = fallback[prefix - 1];
 409     if (pattern[i] === pattern[prefix]) prefix++;
 410     fallback[i] = prefix;
 411   }
 412   let matched, delimiter, held;
 413   function compare(byte) {
 414     if (matched === pattern.length) return;
 415     if (!field) byte = foldASCII(byte);
 416     while (matched && byte !== pattern[matched]) matched = fallback[matched - 1];
 417     if (byte === pattern[matched]) matched++;
 418   }
 419   function flush() {
 420     for (let i = 0; i < held; i++) compare(delimiter[i]);
 421     held = 0;
 422   }
 423   return {
 424     start() {
 425       matched = held = 0;
 426       if (field) compare(pipe);
 427     },
 428     push(bytes, from, to) {
 429       for (let i = from; i < to && matched < pattern.length; i++) {
 430         const byte = bytes[i];
 431         if (held) {
 432           if (byte === delimiter[held]) {
 433             if (++held === delimiter.length) {
 434               held = 0;
 435               compare(pipe);
 436             }
 437             continue;
 438           }
 439           flush();
 440         }
 441         if (byte === delimiters[0][0] || byte === delimiters[1][0]) {
 442           delimiter = byte === delimiters[0][0] ? delimiters[0] : delimiters[1];
 443           held = 1;
 444         } else {
 445           compare(byte === 1 ? pipe : byte);
 446         }
 447       }
 448     },
 449     end() {
 450       flush();
 451       if (field) compare(pipe);
 452       return matched === pattern.length;
 453     },
 454   };
 455 }
 456 
 457 /** Select a view before reading any details for its visible cards. */
 458 export function prepareView(result, view, fileContext, pasteText, searchNumbers) {
 459   if (!result.ok) return { records: [], present: () => ({ refused: true, warning: result.limit.warning }) };
 460   const shared = sharedData(result);
 461   const { groups, byNumber } = shared;
 462   const group = view?.orderId == null ? null : findOrder(groups, view.orderId, view.orderMessage);
 463   const orders = result.orders ?? [];
 464   const entry = group ? orders.find(order => order.numbers[0] === group.numbers[0]) ?? null : null;
 465   const { reader, has, filters } = result;
 466   const chosen = selectedFilters(filters, has, view?.filters ?? {});
 467   const fileNames = fileContext?.names;
 468   const fileIndex = fileNames?.indexOf(view?.filters?.file) ?? -1;
 469   const inFile = ({ number }) => fileContext.locations.get(number).owner === fileIndex;
 470   const hasOtherFilters = Object.keys(chosen).length > 0;
 471   const query = typeof pasteText === 'string' && reader.id === 'fix' && view?.search != null
 472     ? parseQuery(view.search) : null;
 473   const isFiltered = hasOtherFilters || fileIndex !== -1 || query !== null || searchNumbers !== undefined;
 474   const total = result.decoded.length + result.errors.length;
 475   const narrowed = Boolean(group) || isFiltered;
 476   let passing = hasOtherFilters ? applyFilters(result.decoded, chosen) : result.decoded;
 477   if (fileIndex !== -1) passing = passing.filter(inFile);
 478   if (searchNumbers !== undefined) passing = passing.filter(({ number }) => searchNumbers.has(number));
 479   if (query !== null) {
 480     const candidates = new Map(result.messages.map(candidate => [candidate.number, candidate]));
 481     passing = passing.filter(({ number }) => {
 482       const { start, end } = candidates.get(number);
 483       return matches(query, pasteText.slice(start, end), number);
 484     });
 485   }
 486   let decoded = passing;
 487   let errors = result.errors;
 488   let events = result.timeline;
 489   const passingNumbers = isFiltered ? new Set(passing.map(message => message.number))
 490     : (shared.shown ??= new Set(byNumber.keys()));
 491   let shown = passingNumbers;
 492   let story = null;
 493   if (group) {
 494     const numbers = new Set(group.numbers);
 495     decoded = passing.filter(message => numbers.has(message.number));
 496     shown = new Set(decoded.map(message => message.number));
 497     const wholeOrder = result.decoded
 498       .filter(({ number, repeats }) => numbers.has(number) && typeof repeats !== 'number')
 499       .map(({ order }) => order);
 500     story = orderStoryOf(group, wholeOrder, entry);
 501   }
 502   if (narrowed) {
 503     errors = [];
 504     events = result.timeline.filter(event => shown.has(event.number));
 505   }
 506 
 507   const tradeScope = narrowed ? shown : undefined;
 508   const entries = narrowed ? messageEntries(decoded, errors) : (shared.entries ??= messageEntries(decoded, errors));
 509   const info = pageOf(entries, view?.page);
 510   const records = info.items.flatMap(({ message }) => message ? [message] : []);
 511   const ordersByNumber = new Map(records.map(({ number, order }) => [number, order]));
 512   const nouns = reader.noun[1];
 513   const summaries = () => ({
 514     stats: statsOf({ reader, has, decoded, errors, events, groups, shown, total, narrowed }),
 515     trades: tradesOf(tradeSummary(result.decoded, tradeScope), leftOutFills(result.decoded, tradeScope)),
 516   });
 517   const cacheSummaries = () => {
 518     const snapshot = summaries();
 519     shared.summaries.set(language(), snapshot);
 520     return snapshot;
 521   };
 522   const project = details => {
 523     const { stats, trades } = narrowed ? summaries() : ((shared.summaries ??= new Map()).get(language()) ?? cacheSummaries());
 524     // Page the already aggregated symbols, never the messages contributing to their totals.
 525     const tradeInfo = pageOf(trades.rows, view?.tradePage);
 526     const listed = isFiltered ? matchingOrders(orders, passingNumbers)
 527       : (shared.listed ??= matchingOrders(orders, passingNumbers));
 528     const options = (shared.options ??= filterOptions(result.decoded));
 529     const controls = filtersOf(result, options, chosen, isFiltered);
 530     if (fileNames) controls.file = filterSelect('file', t('present.file'), fileNames, view?.filters?.file);
 531     const budget = { fields: PAGE_BUDGET, findings: PAGE_BUDGET };
 532     return {
 533       story,
 534       stats: narrowed ? stats : stats.map(stat => ({ ...stat })),
 535       trades: { ...trades, rows: tradeInfo.items.map(row => [...row]), pager: pagerOf(tradeInfo, narrowed, 'symbols', panelPageLabel) },
 536       orderList: orders.length ? orderListOf(listed, byNumber, view, group?.numbers[0], isFiltered) : null,
 537       filters: controls,
 538       pager: pagerOf(info, narrowed, nouns),
 539       timeline: timelineOf(events.filter(event => ordersByNumber.has(event.number)), ordersByNumber, byNumber),
 540       cards: info.items.map(item => {
 541         const card = cardOf(item, has.groups, byNumber, budget, details?.get(item.number));
 542         if (fileContext) {
 543           const { owner, line } = fileContext.locations.get(item.number);
 544           card.place = t('present.place', { file: fileNames[owner], line: line.toLocaleString('en-US') });
 545         }
 546         return card;
 547       }),
 548       empty: info.items.length ? null : total === 0 ? reader.empty : t('present.noMatch', { nouns }),
 549       sessions: has.sessions && result.sessions?.length
 550         ? sessionsOf(result.sessions, result.pairs ?? [], chosen.session, view?.sessionPage) : null,
 551     };
 552   };
 553   return { records, present: project };
 554 }
 555 
 556 /** Project a pasted view into detached display data. */
 557 export function present(result, view, pasteText) {
 558   return prepareView(result, view, undefined, pasteText).present();
 559 }

===== src/paging.js =====
   1 import { t, tn } from './i18n/index.js';
   2 
   3 export const PAGE_SIZE = 200;
   4 
   5 const pageNumberFormat = new Intl.NumberFormat('en-US');
   6 
   7 export function pageOf(entries, requestedPage) {
   8   const total = entries.length;
   9   const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  10   const page = Number.isInteger(requestedPage)
  11     ? Math.min(pages, Math.max(1, requestedPage))
  12     : 1;
  13   const start = (page - 1) * PAGE_SIZE;
  14   const end = Math.min(total, start + PAGE_SIZE);
  15 
  16   return {
  17     page,
  18     pages,
  19     from: total === 0 ? 0 : start + 1,
  20     to: end,
  21     total,
  22     items: entries.slice(start, end),
  23   };
  24 }
  25 
  26 function pageText(key, { from, to, total }, narrowed, values) {
  27   const format = pageNumberFormat.format;
  28   return t(`paging.${key}${narrowed === true ? 'Shown' : ''}`, {
  29     ...values, from: format(from), to: format(to), total: format(total),
  30   });
  31 }
  32 
  33 export function pageLabel(info, narrowed, nouns = t('paging.messages')) {
  34   const label = nouns.charAt(0).toUpperCase() + nouns.slice(1);
  35   return pageText('items', info, narrowed, { label });
  36 }
  37 
  38 export function panelPageLabel(info, narrowed, panel) {
  39   return pageText(panel, info, narrowed);
  40 }

===== src/filters.js =====
   1 import { orderGroups } from './orders.js';
   2 
   3 /** Classify a submitted query, without altering the spelling of text or field values. */
   4 export function parseQuery(text) {
   5   const trimmed = text.trim();
   6   if (!trimmed) return null;
   7   const number = /^#(\d+)$/.exec(trimmed);
   8   if (number) return { kind: 'number', number: Number(number[1]) };
   9   const field = /^(\d+)=(.+)$/s.exec(trimmed);
  10   if (field) return { kind: 'field', tag: Number(field[1]), value: field[2] };
  11   return { kind: 'text', text: trimmed };
  12 }
  13 
  14 const pipeDelimited = text => text.replace(/\x01|\^A|<SOH>/g, '|');
  15 const asciiLower = text => text.replace(/[A-Z]/g, letter => letter.toLowerCase());
  16 
  17 /** Match against the raw text and original number of a single candidate. */
  18 export function matches(query, text, number) {
  19   if (query === null) return true;
  20   if (query.kind === 'number') return number === query.number;
  21   const normalized = pipeDelimited(text);
  22   if (query.kind === 'field') {
  23     return `|${normalized}|`.includes(`|${query.tag}=${pipeDelimited(query.value)}|`);
  24   }
  25   return asciiLower(normalized).includes(asciiLower(pipeDelimited(query.text)));
  26 }
  27 
  28 const filterKeys = decoded => Object.keys(decoded[0]?.filterValues ?? {});
  29 
  30 /** List the distinct nonempty values projected by the reader, per filter key. */
  31 export function filterOptions(decoded) {
  32   return Object.fromEntries(filterKeys(decoded).map(key => {
  33     const values = new Set();
  34     for (const { filterValues } of decoded) {
  35       const value = filterValues[key];
  36       if (value != null && value !== '') values.add(value);
  37     }
  38     return [key, [...values].sort()];
  39   }));
  40 }
  41 
  42 function accountMatches(decoded, account) {
  43   const matchingNumbers = new Set();
  44   for (const message of decoded) {
  45     if (message.filterValues.account === account) matchingNumbers.add(message.number);
  46   }
  47   // Expand Account matches over the original log before intersecting with other filters.
  48   for (const { numbers } of orderGroups(decoded)) {
  49     if (numbers.some(number => matchingNumbers.has(number))) {
  50       for (const number of numbers) matchingNumbers.add(number);
  51     }
  52   }
  53   return matchingNumbers;
  54 }
  55 
  56 export const hasFindings = message => (message.findings?.length ?? 0) > 0;
  57 
  58 /** Return the original messages that pass all active filters, in log order. */
  59 export function applyFilters(decoded, chosen) {
  60   const { session } = chosen;
  61   const findingsOnly = chosen.findings === true;
  62   const active = filterKeys(decoded).filter(key => key !== 'session' && key !== 'findings' && chosen[key] != null);
  63   if (session == null && active.length === 0 && !findingsOnly) return decoded;
  64 
  65   const accountNumbers = active.includes('account') ? accountMatches(decoded, chosen.account) : null;
  66   const exact = active.filter(key => key !== 'account');
  67   return decoded.filter(message => {
  68     if (session != null && message.session !== session) return false;
  69     if (accountNumbers !== null && !accountNumbers.has(message.number)) {
  70       return false;
  71     }
  72     return exact.every(key => message.filterValues[key] === chosen[key])
  73       && (!findingsOnly || hasFindings(message));
  74   });
  75 }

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
