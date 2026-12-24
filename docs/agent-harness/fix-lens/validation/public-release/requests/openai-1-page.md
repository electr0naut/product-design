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

YOUR ANGLE: the whole scope, part 1 of 3: the page, how it starts, and everything that writes to the document.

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

===== index.html =====
   1 <!doctype html>
   2 <html lang="en">
   3 <head>
   4   <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; form-action 'none'">
   5   <meta charset="utf-8">
   6   <meta name="viewport" content="width=device-width, initial-scale=1">
   7   <title>FIX Lens</title>
   8   <link rel="stylesheet" href="styles.css">
   9 </head>
  10 <body>
  11   <header class="masthead">
  12     <div>
  13       <h1>FIX Lens</h1>
  14       <p data-i18n="page.tagline">Runs entirely in this page. Nothing you paste is sent, stored or logged.</p>
  15     </div>
  16     <button id="theme-button" type="button" hidden data-i18n="main.darkTheme">Dark theme</button>
  17     <nav id="language" aria-label="Language" data-i18n-aria-label="page.language"><a href="#lang=en" lang="en" hreflang="en">English</a> <a href="#lang=es" lang="es" hreflang="es">Español</a></nav>
  18   </header>
  19   <p id="not-started" data-i18n="page.notStarted">FIX Lens did not start. Open it through a web server, not as a file from disk.</p>
  20   <main hidden>
  21     <form class="input-panel">
  22       <button id="open-button" type="button" data-i18n="page.openFile">Open a log file</button>
  23       <input id="file-input" type="file" multiple hidden>
  24       <span class="drop-hint" data-i18n="page.dropHint">or drop a file anywhere on this page</span>
  25       <div id="file-line" hidden>
  26         <span id="file-label"></span>
  27         <button id="close-button" type="button" hidden data-i18n="page.closeFile">Close file</button>
  28       </div>
  29       <ol id="files" hidden></ol>
  30       <div id="progress" hidden>
  31         <div id="progress-bar" aria-hidden="true">
  32           <span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span>
  33           <span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span>
  34           <span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span>
  35           <span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span><span class="segment"></span>
  36         </div>
  37         <span id="progress-text" role="status"></span>
  38         <button id="cancel-button" type="button" data-i18n="page.cancel">Cancel</button>
  39       </div>
  40       <p id="file-note" role="status" hidden></p>
  41       <button id="read-others" type="button" hidden data-i18n="page.readOthers">Read the other files</button>
  42       <label for="paste" data-i18n="page.pasteLabel">Paste FIX log</label>
  43       <textarea id="paste" autocomplete="off" spellcheck="false" autocapitalize="off" autocorrect="off" translate="no"></textarea>
  44       <button id="decode-button" type="button" data-i18n="page.decode">Decode</button>
  45     </form>
  46     <form id="search-form">
  47       <label for="search" data-i18n="page.search">Search</label>
  48       <input id="search" type="search" maxlength="200" placeholder="text, tag=value or #number" data-i18n-placeholder="page.searchPlaceholder" autocomplete="off" disabled>
  49       <button id="find" type="submit" disabled data-i18n="page.find">Find</button>
  50     </form>
  51     <div id="order-tools">
  52       <form>
  53         <label for="order-sort" data-i18n="page.sortOrders">Sort orders by</label>
  54         <select id="order-sort" disabled>
  55           <option value="first" data-i18n="page.sortFirst">First message</option>
  56           <option value="last" data-i18n="page.sortLast">Last message</option>
  57           <option value="state" data-i18n="page.sortState">State</option>
  58         </select>
  59         <input id="order-find" type="search" aria-label="Find orders by ID" data-i18n-aria-label="page.findOrders" maxlength="100"
  60           placeholder="ClOrdID, OrderID or ExecID" data-i18n-placeholder="page.findOrdersPlaceholder" autocomplete="off" disabled>
  61       </form>
  62     </div>
  63     <section id="summary" aria-label="Decode summary" data-i18n-aria-label="page.summary" aria-live="polite"></section>
  64     <div class="results">
  65       <section id="timeline"><h2>Timeline</h2></section>
  66       <section id="decode"><h2>Decode</h2></section>
  67     </div>
  68   </main>
  69   <footer id="about">
  70     <p data-i18n="page.aboutPrivacy">Nothing leaves your browser: the page makes no request with your data and stores nothing.</p>
  71     <p data-i18n="page.aboutDictionary">FIX dictionary: FIX Trading Community Orchestra, Apache License 2.0.</p>
  72     <p data-i18n="page.aboutAffiliation">FIX Lens is not affiliated with the FIX Trading Community.</p>
  73   </footer>
  74   <script type="module" src="src/main.js"></script>
  75 </body>
  76 </html>

===== src/main.js =====
   1 import { analyse, reanalyse } from './analyse.js';
   2 import { draw, render } from './render.js';
   3 import { chooseLanguage, language, setLanguage, t, tn } from './i18n/index.js';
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
  89 const isBusy = () => phase === 'reading' || phase === 'rules';
  90 const handlers = {
  91   showOrderTools(hasOrders) {
  92     orderTools.hidden = hasOrders === false;
  93     orderSort.disabled = orderFind.disabled = !hasOrders;
  94   },
  95   pick(id, number = null) {
  96     if (isBusy()) return;
  97     view.orderId = id;
  98     view.orderMessage = number;
  99     renderFirstPage();
 100   },
 101   clear() {
 102     if (isBusy()) return;
 103     view.orderId = null;
 104     view.orderMessage = null;
 105     renderFirstPage();
 106   },
 107   setFilter(key, value) {
 108     if (isBusy()) return;
 109     if (key == null) {
 110       view.filters = {};
 111       delete view.search;
 112       searchForm.reset();
 113     } else if (value == null) {
 114       delete view.filters[key];
 115     } else {
 116       view.filters[key] = value;
 117     }
 118     view.orderPage = 1;
 119     renderFirstPage();
 120   },
 121   setSessionRule(key, rule) {
 122     if (isBusy()) return;
 123     sessionRules = { ...sessionRules, [key]: rule };
 124     delete view.filters.session;
 125     if (phase === 'ready') {
 126       view.orderId = null;
 127       view.orderMessage = null;
 128       view.page = 1;
 129       delete view.tradePage;
 130       latest = undefined;
 131       phase = 'rules';
 132       orderSort.disabled = orderFind.disabled = true;
 133       showProgress();
 134       send({ type: 'rules', sessionRules });
 135       return;
 136     }
 137     result = reanalyse(result, sessionRules);
 138     handlers.clear();
 139   },
 140   setPage(page) {
 141     if (isBusy()) return;
 142     view.page = page;
 143     renderCurrent(true);
 144   },
 145   setOrderPage(page) {
 146     if (isBusy()) return;
 147     view.orderPage = page;
 148     renderCurrent();
 149   },
 150   setSessionPage(page) {
 151     if (isBusy()) return;
 152     view.sessionPage = page;
 153     renderCurrent();
 154   },
 155   setTradePage(page) {
 156     if (isBusy()) return;
 157     view.tradePage = page;
 158     renderCurrent();
 159   },
 160 };
 161 function scrollResults() {
 162   document.querySelector('.results').scrollIntoView?.();
 163 }
 164 function renderCurrent(scroll = false) {
 165   if (phase === 'ready') {
 166     const id = ++sequence;
 167     latest = { id, scroll };
 168     send({ type: 'view', view: { ...view, filters: { ...view.filters } }, id,
 169       ...(readyFiles.length > 1 ? { includeFileContext: true } : {}) });
 170   } else {
 171     render(result, view, handlers, pasteText);
 172     if (scroll) scrollResults();
 173   }
 174 }
 175 function renderFirstPage() {
 176   view.page = 1;
 177   delete view.tradePage;
 178   renderCurrent();
 179 }
 180 
 181 searchForm.addEventListener('submit', event => {
 182   event.preventDefault();
 183   if (searchBox.disabled || isBusy()) return;
 184   const query = searchBox.value.trim();
 185   if (query) view.search = query;
 186   else delete view.search;
 187   view.orderPage = 1;
 188   renderFirstPage();
 189 });
 190 
 191 function updateOrderList(key, control) {
 192   if (control.disabled || isBusy()) return;
 193   if (control.value) view[key] = control.value;
 194   else delete view[key];
 195   view.orderPage = 1;
 196   renderCurrent();
 197 }
 198 orderFind.form.addEventListener('submit', event => event.preventDefault());
 199 orderSort.addEventListener('change', () => updateOrderList('orderSort', orderSort));
 200 orderFind.addEventListener('input', () => updateOrderList('orderFind', orderFind));
 201 
 202 function decodePaste(text) {
 203   if (!retryButton.hidden) {
 204     clearRetry();
 205     clearNote();
 206   }
 207   sessionRules = {};
 208   submittedPaste = text;
 209   result = analyse(text);
 210   const searchable = result.ok && result.reader.id === 'fix' && (result.messages.length + result.errors.length > 0);
 211   pasteText = searchable ? text : undefined;
 212   view = newView();
 213   searchForm.reset();
 214   enableSearch(searchable);
 215   resetOrderTools();
 216   renderCurrent();
 217 }
 218 decodeButton.addEventListener('click', () => decodePaste(input.value));
 219 
 220 const sizeText = bytes => {
 221   if (bytes < 1024) return tn('main.bytes', bytes);
 222   if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
 223   return `${(bytes / 1048576).toFixed(1)} MB`;
 224 };
 225 const messageText = count => t(count === 1 ? 'main.messages.one' : 'main.messages.other', {
 226   count: count.toLocaleString('en-US'),
 227 });
 228 const progressKeys = new Map([
 229   ['Reading', 'main.stepReading'],
 230   ['Sessions', 'main.stepSessions'],
 231   ['Orders', 'main.stepOrders'],
 232   ['Preparing the page', 'main.stepPreparing'],
 233   ['Searching', 'main.stepSearching'],
 234 ]);
 235 function stepText(step) {
 236   const key = progressKeys.get(step);
 237   if (key) return t(key);
 238   const prefix = 'Reading ';
 239   return step.startsWith(prefix) ? t('main.stepReadingFile', { name: step.slice(prefix.length) }) : step;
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
 307       name, size: sizeText(bytes), messages: messageText(messages), first: first ?? '-', last: last ?? '-',
 308     });
 309     row.append(text);
 310     function move(label, other) {
 311       const button = document.createElement('button');
 312       button.type = 'button';
 313       button.textContent = label;
 314       button.addEventListener('click', () => {
 315         if (phase === 'ready' && files === readyFiles) moveFile(index, other);
 316       });
 317       row.append(button);
 318     }
 319     if (index > 0) move(t('main.earlier'), index - 1);
 320     if (index < files.length - 1) move(t('main.later'), index + 1);
 321     fileList.append(row);
 322   });
 323 }
 324 function moveFile(index, other) {
 325   const order = readyFiles.map((_, i) => i);
 326   [order[index], order[other]] = [order[other], order[index]];
 327   const hadRules = Object.keys(sessionRules).length > 0;
 328   const bytes = readyFiles.reduce((sum, file) => sum + file.bytes, 0);
 329   resetView();
 330   phase = 'reading';
 331   fileLabel.textContent = t('main.fileLabel', { name: t('main.files', { count: order.length }), size: sizeText(bytes) });
 332   if (hadRules) note(t('main.rulesCleared'));
 333   showProgress();
 334   send({ type: 'order', order });
 335 }
 336 function endWorker() {
 337   const previous = worker;
 338   worker = undefined;
 339   pending.length = 0;
 340   previous?.terminate();
 341 }
 342 function send(message) {
 343   const request = { type: message.type, id: message.id, generation };
 344   pending.push(request);
 345   try {
 346     worker.postMessage(message);
 347   } catch (error) {
 348     pending.pop();
 349     emptyPage();
 350     note(error.message);
 351   }
 352 }
 353 function onAnswer(answer) {
 354   // View replies are correlated by ID. An absent earlier view reply was
 355   // superseded; lifecycle replies still belong to the FIFO head.
 356   const tagged = answer.type === 'presented' || (answer.type === 'failed' && answer.id !== undefined);
 357   const index = tagged ? pending.findIndex(request => request.type === 'view' && request.id === answer.id) : 0;
 358   const request = pending[index];
 359   if (!request) return;
 360   const reading = request.type === 'open' || request.type === 'rules' || request.type === 'order';
 361   switch (answer.type) {
 362     case 'progress':
 363       if (request.generation === generation && (answer.step === 'Searching'
 364         ? request.type === 'view' && phase === 'ready' : reading)) showProgress(answer);
 365       return;
 366     case 'ready':
 367     case 'refused':
 368       if (!reading) return;
 369       break;
 370     case 'presented':
 371     case 'failed':
 372       break;
 373     default:
 374       return;
 375   }
 376   let from = index;
 377   if (tagged) while (from > 0 && pending[from - 1].type === 'view') from--;
 378   pending.splice(from, index - from + 1);
 379   if (request.generation !== generation) return;
 380   switch (answer.type) {
 381     case 'ready':
 382       phase = 'ready';
 383       enableSearch(answer.messages > 0);
 384       drawFileList(answer.files ?? []);
 385       fileLabel.textContent = t('main.readyLabel', {
 386         name: answer.file, size: sizeText(answer.bytes), messages: messageText(answer.messages),
 387       });
 388       closeButton.hidden = false;
 389       progress.hidden = true;
 390       renderCurrent();
 391       break;
 392     case 'presented':
 393       if (phase !== 'ready' || latest?.id !== answer.id) break;
 394       {
 395         const scroll = latest.scroll;
 396         latest = undefined;
 397         progress.hidden = true;
 398         draw(answer.presented, handlers);
 399         if (scroll) scrollResults();
 400       }
 401       break;
 402     case 'refused': {
 403       const remaining = answer.damaged === true && answer.others > 0
 404         ? openedFiles.filter(file => file.name !== answer.file || file.size !== answer.bytes) : [];
 405       emptyPage();
 406       note(answer.reason);
 407       retryFiles = remaining;
 408       retryButton.hidden = !remaining.length;
 409       break;
 410     }
 411     case 'failed':
 412       if (tagged && latest?.id !== answer.id) break;
 413       emptyPage();
 414       note(answer.text);
 415       break;
 416   }
 417 }
 418 function startWorker() {
 419   const current = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
 420   current.addEventListener('message', event => {
 421     if (current === worker) onAnswer(event.data);
 422   });
 423   current.addEventListener('error', event => {
 424     if (current !== worker) return;
 425     endWorker();
 426     emptyPage();
 427     note(event.message);
 428   });
 429   return current;
 430 }
 431 function openFiles(files) {
 432   if (!files?.length) return;
 433   const selected = Array.from(files);
 434   if (isBusy()) endWorker();
 435   emptyPage();
 436   openedFiles = selected;
 437   phase = 'reading';
 438   input.disabled = true;
 439   decodeButton.disabled = true;
 440   const name = selected.length === 1 ? selected[0].name : t('main.files', { count: selected.length });
 441   const bytes = selected.reduce((sum, file) => sum + file.size, 0);
 442   fileLabel.textContent = t('main.fileLabel', { name, size: sizeText(bytes) });
 443   fileLine.hidden = false;
 444   showProgress();
 445   try {
 446     worker ??= startWorker();
 447     send(language() === 'es' ? { type: 'open', files: selected, language: 'es' } : { type: 'open', files: selected });
 448   } catch (error) {
 449     emptyPage();
 450     note(error.message);
 451   }
 452 }
 453 
 454 document.querySelector('#open-button').addEventListener('click', () => chooser.click());
 455 chooser.addEventListener('change', () => openFiles(chooser.files));
 456 retryButton.addEventListener('click', () => openFiles(retryFiles));
 457 cancelButton.addEventListener('click', () => {
 458   if (!isBusy()) return;
 459   endWorker();
 460   emptyPage();
 461 });
 462 closeButton.addEventListener('click', () => {
 463   if (closeButton.hidden) return;
 464   emptyPage();
 465 });
 466 
 467 window.addEventListener('hashchange', () => {
 468   const next = chooseLanguage(location.hash, navigator.languages);
 469   if (next === language()) return;
 470   setLanguage(next);
 471   labelPage();
 472   if (openedFiles.length) {
 473     const files = openedFiles;
 474     endWorker();
 475     openFiles(files);
 476   } else if (submittedPaste !== undefined) {
 477     decodePaste(submittedPaste);
 478   }
 479 });
 480 
 481 const carriesFiles = event => Array.from(event.dataTransfer?.types ?? []).includes('Files');
 482 document.addEventListener('dragover', event => {
 483   if (!carriesFiles(event)) return;
 484   event.preventDefault();
 485   document.body.classList.add('dragging');
 486 });
 487 document.addEventListener('dragleave', event => {
 488   if (!event.relatedTarget) document.body.classList.remove('dragging');
 489 });
 490 document.addEventListener('drop', event => {
 491   document.body.classList.remove('dragging');
 492   if (!carriesFiles(event)) return;
 493   event.preventDefault();
 494   openFiles(event.dataTransfer.files);
 495 });

===== src/worker.js =====
   1 import { createFileWork } from './filework.js';
   2 
   3 const work = createFileWork(message => self.postMessage(message));
   4 self.onmessage = event => work.handle(event.data);

===== src/render.js =====
   1 import { present } from './present.js';
   2 import { t, tn } from './i18n/index.js';
   3 
   4 // Text and classes travel separately: call sites supply only fixed class names.
   5 function add(parent, tag, className, text) {
   6   const node = document.createElement(tag);
   7   if (className) node.className = className;
   8   if (text != null) node.textContent = text;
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
  63 function drawFilters(section, { selects, findings, file, clear }, handlers) {
  64   const panel = add(section, 'div', 'filters');
  65   const drawSelect = ({ key, label, values, selectedIndex, disabled = false }) => {
  66     const wrapper = add(panel, 'label', 'filter');
  67     add(wrapper, 'span', null, label);
  68     const select = add(wrapper, 'select');
  69     add(select, 'option', null, t('render.all'));
  70     for (const value of values) add(select, 'option', null, value);
  71     select.selectedIndex = selectedIndex;
  72     select.disabled = disabled;
  73     select.addEventListener('change', () => handlers?.setFilter?.(key, values[select.selectedIndex - 1] ?? null));
  74   };
  75   selects.forEach(drawSelect);
  76   if (findings) {
  77     const label = add(panel, 'label', 'findings-filter');
  78     const checkbox = add(label, 'input');
  79     checkbox.type = 'checkbox';
  80     checkbox.checked = findings.checked;
  81     add(label, 'span', null, t('render.onlyFindings'));
  82     checkbox.addEventListener('change', () => handlers?.setFilter?.('findings', checkbox.checked ? true : null));
  83   }
  84   if (file) drawSelect(file);
  85   if (clear) button(panel, 'clear-filters', t('render.clearFilters'), () => handlers?.setFilter?.(null, null));
  86 }
  87 
  88 function sessionColumns() {
  89   return [t('render.session'), t('render.messages'), t('render.first'), t('render.last'),
  90     t('render.gaps'), t('render.tooLow'), t('render.resends'), t('render.rejects'),
  91     t('render.restarts'), t('render.late')];
  92 }
  93 
  94 function drawSessions(section, { rows, notes, rules, pager }, handlers) {
  95   const panel = add(section, 'div', 'sessions');
  96   if (pager) drawPager(panel, pager, destination => handlers?.setSessionPage?.(destination), 'session-pager');
  97   const body = tableBody(panel, 'session-table', sessionColumns());
  98   for (const { selected, caption, beginString, clean, filter, cells } of rows) {
  99     const row = add(body, 'tr');
 100     row.classList.toggle('selected', selected);
 101     const cell = add(row, 'td');
 102     button(cell, 'session-pick', caption, () => handlers?.setFilter?.('session', filter));
 103     add(cell, 'span', 'session-version', beginString);
 104     if (clean) add(cell, 'span', 'session-end', t('render.clean'));
 105     for (const value of cells) add(row, 'td', null, value);
 106   }
 107   for (const note of notes) add(panel, 'p', 'note session-note', note);
 108   for (const { text, label, key, next } of rules) {
 109     const paragraph = add(panel, 'p', 'pair-rule');
 110     add(paragraph, 'span', 'pair-text', text);
 111     button(paragraph, 'pair-switch', label, () => handlers?.setSessionRule?.(key, next));
 112   }
 113 }
 114 
 115 function pagerControls() {
 116   return [['page-first', t('render.pageFirst')], ['page-prev', t('render.pagePrevious')],
 117     ['page-next', t('render.pageNext')], ['page-last', t('render.pageLast')]];
 118 }
 119 
 120 function pagerNav(section, panelClass) {
 121   switch (panelClass) {
 122     case 'session-pager': return add(section, 'nav', 'pager session-pager');
 123     case 'trade-pager': return add(section, 'nav', 'pager trade-pager');
 124     case 'order-pager': return add(section, 'nav', 'pager order-pager');
 125     default: return add(section, 'nav', 'pager');
 126   }
 127 }
 128 
 129 function drawPager(section, { label, destinations, disabled }, goTo, panelClass) {
 130   const pager = pagerNav(section, panelClass);
 131   add(pager, 'span', 'page-info', label);
 132   for (const [i, [className, text]] of pagerControls().entries()) {
 133     button(pager, className, text, () => goTo(destinations[i]), disabled[i]);
 134   }
 135 }
 136 
 137 function drawOrderStory(section, { ids, terms, state, base }, handlers) {
 138   const story = add(section, 'div', 'order-story');
 139   add(story, 'strong', null, ids);
 140   if (terms != null) add(story, 'span', 'order-terms', terms);
 141   if (state != null) add(story, 'span', 'order-state', state);
 142   if (base != null) add(story, 'span', 'order-base', base);
 143   button(story, 'show-all', t('render.showAll'), () => handlers?.clear?.());
 144 }
 145 
 146 function orderColumns() {
 147   return [t('render.order'), t('render.orderSession'), t('render.terms'), t('render.state'),
 148     t('render.filled'), t('render.avgPx'), t('render.findings')];
 149 }
 150 
 151 function drawOrderList(section, { rows, pager, countLine }, handlers) {
 152   const panel = add(section, 'div', 'order-list');
 153   const body = tableBody(panel, 'order-table', orderColumns());
 154   for (const { selected, pick, caption, cells, findings, flagged } of rows) {
 155     const row = add(body, 'tr');
 156     row.classList.toggle('selected', selected);
 157     const cell = add(row, 'td');
 158     button(cell, 'order-pick', caption, () => handlers?.pick?.(...pick));
 159     for (const value of cells) add(row, 'td', null, value);
 160     if (flagged) add(row, 'td', 'flagged', findings);
 161     else add(row, 'td', null, findings);
 162   }
 163   if (pager) drawPager(panel, pager, destination => handlers?.setOrderPage?.(destination), 'order-pager');
 164   else if (countLine != null) add(panel, 'p', 'page-info', countLine);
 165 }
 166 
 167 // Translate the presentation's highlights to the fixed CSS classes used by the page.
 168 function eventClass(event) {
 169   if (event.gap) return 'event gap';
 170   if (event.reject) return 'event reject';
 171   if (event.warn) return 'event warn';
 172   return event.kind === 'order' ? 'event order' : 'event session';
 173 }
 174 
 175 function drawTimeline(section, { rows, empty }, handlers) {
 176   if (empty != null) {
 177     add(section, 'p', 'empty', empty);
 178     return;
 179   }
 180   const list = add(section, 'ol', 'events');
 181   for (const event of rows) {
 182     const row = add(list, 'li');
 183     row.className = eventClass(event);
 184     add(row, 'span', 'num', event.number);
 185     add(row, 'span', 'time', event.time);
 186     add(row, 'span', 'badge', event.badge);
 187     add(row, 'span', 'dir', event.direction);
 188     add(row, 'span', 'seq', event.seq);
 189     if (event.repeat != null) add(row, 'span', 'repeat', event.repeat);
 190     add(row, 'span', 'detail', event.detail);
 191     for (const { text, pick } of event.ids) {
 192       if (pick) button(row, 'order-link', text, () => handlers?.pick?.(...pick));
 193       else add(row, 'span', 'id', text);
 194     }
 195     if (event.ref != null) add(row, 'span', 'ref', event.ref);
 196     if (event.answer != null) {
 197       add(row, 'span', 'answer', event.answer);
 198       row.classList.toggle('warn', event.unanswered);
 199     }
 200   }
 201 }
 202 
 203 function fieldColumns() {
 204   return [t('render.tag'), t('render.field'), t('render.value'), t('render.meaning')];
 205 }
 206 
 207 function drawCard(section, message, handlers) {
 208   const card = message.malformed ? add(section, 'article', 'card malformed') : add(section, 'article', 'card');
 209   const head = add(card, 'header', 'card-head');
 210   add(head, 'span', 'num', message.number);
 211   add(head, 'h3', null, message.title);
 212   if (message.place != null) add(card, 'p', 'card-place', message.place);
 213   if (message.malformed) {
 214     add(card, 'p', 'error-text', message.error);
 215     return;
 216   }
 217   add(head, 'span', 'dir', message.direction);
 218   add(head, 'span', 'seq', message.seq);
 219   add(head, 'span', 'time', message.time);
 220   if (message.repeat != null) add(card, 'p', 'repeats', message.repeat);
 221   if (message.findings.length) {
 222     const list = add(card, 'ul', 'findings');
 223     for (const text of message.findings) add(list, 'li', 'finding', text);
 224   }
 225   for (const note of message.notes) add(card, 'p', 'check-note', note);
 226   if (message.also != null) add(card, 'p', 'also', message.also);
 227   const body = tableBody(card, 'fields', fieldColumns());
 228   for (const field of message.fields) {
 229     const row = field.flagged ? add(body, 'tr', 'flagged') : add(body, 'tr');
 230     const tagCell = add(row, 'td');
 231     if (field.depth) {
 232       row.classList.toggle(field.depth, true);
 233       row.classList.toggle('entry-start', field.starts);
 234       if (field.starts) add(tagCell, 'span', 'entry-num', field.entry);
 235     }
 236     if (field.tag != null) tagCell.append(document.createTextNode(field.tag));
 237     add(row, 'td', null, field.name);
 238     if (field.link) {
 239       const cell = add(row, 'td');
 240       button(cell, 'order-link', field.value, () => handlers?.pick?.(field.value, message.pickNumber));
 241     } else add(row, 'td', null, field.value);
 242     add(row, 'td', null, field.meaning);
 243   }
 244 }
 245 
 246 /** Replace generated output without replacing the page's headings. */
 247 export function draw(presented, handlers) {
 248   const summary = document.querySelector('#summary');
 249   const timeline = document.querySelector('#timeline');
 250   const decode = document.querySelector('#decode');
 251   summary.replaceChildren();
 252   for (const section of [timeline, decode]) section.replaceChildren(section.firstElementChild);
 253   if (presented.refused) {
 254     handlers?.showOrderTools?.();
 255     add(decode, 'p', 'warning', presented.warning);
 256     return;
 257   }
 258   const { story, stats, trades, orderList, filters, pager, sessions, cards, empty } = presented;
 259   handlers?.showOrderTools?.(orderList != null);
 260   if (story) drawOrderStory(summary, story, handlers);
 261   drawStats(summary, stats);
 262   drawTrades(summary, trades, handlers);
 263   if (orderList) drawOrderList(summary, orderList, handlers);
 264   drawFilters(summary, filters, handlers);
 265   drawTimeline(timeline, presented.timeline, handlers);
 266   if (empty != null) add(decode, 'p', 'empty', empty);
 267   for (const message of cards) drawCard(decode, message, handlers);
 268   if (pager) {
 269     const goTo = destination => handlers?.setPage?.(destination);
 270     drawPager(summary, pager, goTo);
 271     drawPager(decode, pager, goTo);
 272   }
 273   if (sessions) drawSessions(summary, sessions, handlers);
 274 }
 275 
 276 export function render(result, view, handlers, pasteText) {
 277   return draw(present(result, view, pasteText), handlers);
 278 }

===== src/present.js =====
   1 import { findOrder, orderGroups } from './orders.js';
   2 import { tradeSummary, leftOutFills } from './summary.js';
   3 import { ZERO, compare, parse, quotient, shown, subtract } from './decimal.js';
   4 import { filterOptions, applyFilters, hasFindings, parseQuery, matches } from './filters.js';
   5 import { PAGE_SIZE, pageOf, pageLabel, panelPageLabel } from './paging.js';
   6 import { LANGUAGES, language, t, tn } from './i18n/index.js';
   7 
   8 const direction = (sender, target) => `${sender ?? ''} → ${target ?? ''}`;
   9 const sequence = seqNum => seqNum == null ? '' : t('present.seq', { number: seqNum });
  10 const time = sendingTime => sendingTime?.slice(sendingTime.indexOf('-') + 1) ?? '';
  11 const NOT_AVAILABLE = '–';
  12 
  13 // Sums arrive from the summary as exact decimal text; the display scale lives in decimal.js.
  14 const figure = ({ text, rounded }) => rounded ? `≈${text}` : text;
  15 const sideQuantity = side => figure(shown(parse(side.filledQty)));
  16 const sideAverage = side => {
  17   const average = quotient(parse(side.notional), parse(side.pricedQty));
  18   return average === null ? NOT_AVAILABLE : figure(average);
  19 };
  20 const netText = (buy, sell) => {
  21   const net = subtract(parse(buy.filledQty), parse(sell.filledQty));
  22   const netShown = shown(net);
  23   const signed = compare(net, ZERO) > 0 && netShown.text !== '0' ? `+${netShown.text}` : netShown.text;
  24   return figure({ text: signed, rounded: netShown.rounded });
  25 };
  26 
  27 function statsOf({ reader, has, decoded, errors, events, groups, shown, total, narrowed }) {
  28   const orders = narrowed
  29     ? groups.filter(group => group.numbers.some(number => shown.has(number))).length
  30     : groups.length;
  31   const stats = [{ style: 'reader', text: reader.name }];
  32   const stat = (text, style = 'stat') => stats.push({ style, text });
  33   if (narrowed) {
  34     stat(t('present.shownOf', { shown: shown.size + errors.length, total, nouns: reader.noun[1] }));
  35   } else {
  36     stat(t('present.total', { count: total, noun: reader.noun[total === 1 ? 0 : 1] }));
  37     stat(tn('present.valid', decoded.length), 'stat valid-stat');
  38     stat(tn('present.malformed', errors.length));
  39   }
  40   if (has.sequence) stat(tn('present.gaps', events.filter(event => event.name === 'SequenceGap').length));
  41   stat(tn('present.orders', orders));
  42   if (has.findings) stat(tn('present.withFindings', decoded.filter(hasFindings).length), 'findings-stat');
  43   return stats;
  44 }
  45 
  46 function tradesOf(summary, leftOut) {
  47   const rows = summary.rows.map(({ symbol, buy, sell }) => [symbol, buy.orders, sideQuantity(buy), sideAverage(buy),
  48     sell.orders, sideQuantity(sell), sideAverage(sell), netText(buy, sell)]);
  49   return {
  50     rows,
  51     empty: rows.length ? null : t('present.noTrades'),
  52     note: rows.length ? t('present.tradeNote') : null,
  53     unmatched: rows.length && summary.unmatched > 0 ? tn('present.unmatched', summary.unmatched) : null,
  54     leftOut: leftOut === 0 ? null : tn('present.leftOut', leftOut),
  55   };
  56 }
  57 
  58 function selectedFilters(filters, has, chosen) {
  59   const entries = filters
  60     .filter(({ key }) => key !== 'session' && key !== 'findings' && chosen[key] != null)
  61     .map(({ key }) => [key, chosen[key]]);
  62   if (has.sessions && chosen.session != null) entries.push(['session', chosen.session]);
  63   if (has.findings && chosen.findings === true) entries.push(['findings', true]);
  64   return Object.fromEntries(entries);
  65 }
  66 
  67 function filtersOf({ filters, has }, options, chosen, isFiltered) {
  68   return {
  69     selects: filters.map(({ key, label }) => {
  70       const values = Object.hasOwn(options, key) ? options[key] : [];
  71       return { key, label, values: [...values], selectedIndex: values.indexOf(chosen[key]) + 1, disabled: values.length === 0 };
  72     }),
  73     findings: has.findings ? { checked: chosen.findings === true } : null,
  74     clear: isFiltered,
  75   };
  76 }
  77 
  78 function endpoint({ compId, subId, locationId }) {
  79   return compId + (subId ? `/${subId}` : '') + (locationId ? `@${locationId}` : '');
  80 }
  81 
  82 const sessionTime = sendingTime => sendingTime == null ? NOT_AVAILABLE : time(sendingTime);
  83 
  84 
  85 const sessionCaption = ({ a, b }) => `${endpoint(a)} ↔ ${endpoint(b)}`;
  86 
  87 function sessionsOf(sessions, pairs, chosenId, requestedPage) {
  88   const info = pageOf(sessions, requestedPage);
  89   const rows = info.items.map(session => {
  90     const { id, beginString, count, first, last, gaps, tooLow, resends, rejects, restarts, late } = session;
  91     const selected = id === chosenId;
  92     return {
  93       selected, caption: sessionCaption(session), beginString, clean: session.cleanEnd === true, filter: selected ? null : id,
  94       cells: [`${count.ab} → · ${count.ba} ←`, sessionTime(first), sessionTime(last),
  95         gaps, tooLow, resends, rejects, restarts, late],
  96     };
  97   });
  98   const notes = [];
  99   for (const session of sessions) {
 100     const note = session.heartbeat?.note;
 101     if (note != null) notes.push(`${sessionCaption(session)}: ${note}`);
 102   }
 103   const rules = pairs.filter(({ basis }) => basis !== 'single').map(({ key, rule, compIds, text }) => {
 104     const next = rule === 'comp' ? 'sub' : 'comp';
 105     return {
 106       text: `${compIds.join(' ↔ ')}: ${text}`, key, next,
 107       label: t(next === 'sub' ? 'present.separate' : 'present.readAsOne'),
 108     };
 109   });
 110   return { rows, notes, rules, pager: pagerOf(info, false, 'sessions', panelPageLabel) };
 111 }
 112 
 113 function pagerOf(info, narrowed, nouns, labelOf = pageLabel) {
 114   const { page, pages } = info;
 115   if (pages <= 1) return null;
 116   return {
 117     label: labelOf(info, narrowed, nouns),
 118     destinations: [1, page - 1, page + 1, pages],
 119     disabled: [page === 1, page === 1, page === pages, page === pages],
 120   };
 121 }
 122 
 123 const hasText = value => value != null && value !== '';
 124 
 125 function orderTerms(orders) {
 126   const terms = orders.find(order => order.kind === 'new') ?? orders[0];
 127   if (!terms) return '';
 128   const { shown, orderQty, symbol, price } = terms;
 129   return [shown.side, orderQty, symbol, hasText(price) ? `@ ${price}` : '', shown.type].filter(hasText).join(' ');
 130 }
 131 
 132 // The banner reads the order book's entry for the picked order, not the last report.
 133 function orderStateText(entry) {
 134   const { state, filled, avgPx, ended } = entry;
 135   const asOf = state.asOf;
 136   const parts = [];
 137   if (hasText(state.shown)) parts.push(state.shown);
 138   if (hasText(state.rejReason)) parts.push(t('present.reason', { reason: state.rejReason }));
 139   if (hasText(state.text)) parts.push(`"${state.text}"`);
 140   const quantity = filled == null ? null : parse(filled);
 141   if (quantity !== null && compare(quantity, ZERO) > 0) {
 142     const text = figure(shown(quantity));
 143     parts.push(avgPx ? t('present.filledAt', { quantity: text, price: figure(avgPx) })
 144       : t('present.filled', { quantity: text }));
 145   }
 146   if (hasText(ended)) parts.push(endingText(ended));
 147   parts.push(t('present.asOf', { number: asOf }));
 148   return parts.join(' · ');
 149 }
 150 
 151 function orderStoryOf(group, orders, entry) {
 152   return {
 153     ids: [...group.clOrdIds, ...group.orderIds].join(' · '),
 154     terms: orderTerms(orders) || null,
 155     state: entry?.state ? orderStateText(entry) : null,
 156     base: entry?.base != null ? t('present.fillsCountedFrom', { number: entry.base }) : null,
 157   };
 158 }
 159 
 160 const orderFilledText = filled => {
 161   const quantity = filled == null ? null : parse(filled);
 162   return quantity === null ? NOT_AVAILABLE : figure(shown(quantity));
 163 };
 164 const orderAverageText = average => average == null ? NOT_AVAILABLE : figure(average);
 165 // Read producer text from either catalog; a view may reuse analysis created
 166 // before the current language was selected. Leave reader data and FIX names alone.
 167 const isCatalogText = (key, text) => LANGUAGES.some(code => text === t(key, undefined, code));
 168 const endingKeys = ['orderbook.filledInFull', 'orderbook.filledInPart', 'orderbook.cancelledNoFill'];
 169 function endingText(ended) {
 170   const key = endingKeys.find(key => isCatalogText(key, ended));
 171   return key ? t(key) : ended;
 172 }
 173 
 174 const orderCellState = entry => {
 175   const parts = [];
 176   if (entry.state && hasText(entry.state.shown)) parts.push(entry.state.shown);
 177   if (hasText(entry.ended)) parts.push(endingText(entry.ended));
 178   return parts.join(' · ');
 179 };
 180 
 181 function orderTermsOf(entry, byNumber) {
 182   const record = byNumber.get(entry.terms);
 183   return record?.order ? orderTerms([record.order]) : '';
 184 }
 185 
 186 const matchingOrders = (orders, passing) => orders.filter(entry => entry.numbers.some(number => passing.has(number)));
 187 
 188 function orderListOf(orders, byNumber, view, picked, isFiltered) {
 189   const query = view?.orderFind;
 190   let listed = query ? orders.filter(entry => entry.ids.some(id => id.includes(query))) : orders;
 191   const foundFewer = listed.length < orders.length;
 192   if (view?.orderSort === 'last') {
 193     listed = listed.toSorted((a, b) => b.numbers.at(-1) - a.numbers.at(-1));
 194   } else if (view?.orderSort === 'state') {
 195     const states = new Map(listed.map(entry => [entry, orderCellState(entry)]));
 196     const locale = language();
 197     listed = listed.toSorted((a, b) => states.get(a).localeCompare(states.get(b), locale)
 198       || a.numbers[0] - b.numbers[0]);
 199   }
 200   const info = pageOf(listed, view?.orderPage);
 201   return {
 202     rows: info.items.map(entry => ({
 203       selected: entry.numbers[0] === picked,
 204       caption: entry.ids.join(' · '),
 205       pick: [entry.ids[0], entry.numbers[0]],
 206       cells: [entry.sessions.join(', '), orderTermsOf(entry, byNumber), orderCellState(entry),
 207         orderFilledText(entry.filled), orderAverageText(entry.avgPx)],
 208       findings: entry.findings,
 209       flagged: entry.findings > 0,
 210     })),
 211     pager: pagerOf(info, isFiltered || foundFewer, 'orders', panelPageLabel),
 212     countLine: foundFewer && orders.length > PAGE_SIZE && info.pages === 1 && info.total > 0
 213       ? panelPageLabel(info, true, 'orders') : null,
 214   };
 215 }
 216 
 217 function timelineId(label, id, orderId, number) {
 218   if (id == null) return null;
 219   return { text: `${label} ${id}`, pick: hasText(id) && id === orderId ? [id, number] : null };
 220 }
 221 
 222 // A message's own event is the last one emitted for its number: the timeline appends
 223 // diagnostics for the same frame (a gap, a late heartbeat, a restart) before it.
 224 function ownEvents(events) {
 225   const last = new Map();
 226   for (const event of events) last.set(event.number, event);
 227   return new Set(last.values());
 228 }
 229 
 230 
 231 function timelineOf(events, ordersByNumber, byNumber) {
 232   if (!events.length) return { empty: t('present.noEvents'), rows: [] };
 233   const own = ownEvents(events);
 234   const rows = events.map(event => {
 235     const { name, number } = event;
 236     const order = ordersByNumber.get(number);
 237     const record = own.has(event) ? byNumber.get(number) : null;
 238     const unanswered = record != null && !Object.hasOwn(record, 'answers')
 239       && Object.hasOwn(record, 'answer') && record.answer == null;
 240     const testUnanswered = name === 'TestRequest' && isCatalogText('timeline.testNotAnswered', event.detail);
 241     return {
 242       // Resolve semantic highlighting here; the drawer maps these styles to CSS.
 243       gap: name === 'SequenceGap' || name === 'SequenceTooLow',
 244       reject: ['SessionReject', 'BusinessReject', 'CancelReject'].includes(name),
 245       warn: name === 'HeartbeatLate' || name === 'RestartWithoutLogout'
 246         || testUnanswered,
 247       kind: event.kind === 'order' ? 'order' : 'session',
 248       unanswered,
 249       number: `#${number}`, time: time(event.sendingTime), badge: name,
 250       direction: direction(event.sender, event.target), seq: sequence(event.seqNum),
 251       repeat: typeof event.repeats === 'number' ? t('present.repeatsEvent', { number: event.repeats }) : null,
 252       detail: testUnanswered ? t('timeline.testNotAnswered') : event.detail,
 253       ids: [timelineId('ClOrdID', event.clOrdId, order?.clOrdId, number),
 254         timelineId('OrderID', event.orderId, order?.orderId, number),
 255         timelineId('OrigClOrdID', event.origClOrdId, order?.origClOrdId, number)].filter(Boolean),
 256       ref: event.execRefId != null ? `ExecRefID ${event.execRefId}` : null,
 257       answer: answerText(record, unanswered),
 258     };
 259   });
 260   return { empty: null, rows };
 261 }
 262 
 263 const GROUP_DEPTH_CLASSES = ['depth-1', 'depth-2', 'depth-3', 'depth-4'];
 264 
 265 function alsoName(number, byNumber) {
 266   const to = byNumber.get(number)?.head?.to;
 267   return hasText(to) ? t('present.alsoTo', { number, target: to }) : `#${number}`;
 268 }
 269 
 270 function alsoSentence(numbers, byNumber) {
 271   const items = numbers.map(number => alsoName(number, byNumber));
 272   const last = items[items.length - 1];
 273   const joined = items.length === 1 ? last : t('present.listAnd', { items: items.slice(0, -1).join(', '), last });
 274   return tn('present.also', items.length, { list: joined });
 275 }
 276 
 277 function answerText(record, unanswered) {
 278   if (!record) return null;
 279   if (Object.hasOwn(record, 'answers')) return t('present.answers', { number: record.answers });
 280   if (!Object.hasOwn(record, 'answer')) return null;
 281   return unanswered ? t('present.notAnswered') : t('present.answeredBy', { number: record.answer });
 282 }
 283 
 284 // FIX labels may come from full or compact records. Match the producer's
 285 // exact label prefix, not a particular language or the first colon in the title.
 286 function titleOf({ label, number, supported }) {
 287   for (const code of LANGUAGES) {
 288     const prefix = t('decode.label', { number, title: '' }, code);
 289     if (label.startsWith(prefix)) {
 290       const title = label.slice(prefix.length);
 291       return supported && isCatalogText('decode.unknownValue', title) ? t('decode.unknownValue') : title;
 292     }
 293   }
 294   return label;
 295 }
 296 
 297 function meaningOf(text, supported) {
 298   if (supported === false) return '';
 299   if (supported !== true || text == null) return text;
 300   // FIX MultipleValueString meanings arrive separated by comma-space.
 301   return text.split(', ').map(part => isCatalogText('decode.unknownValue', part)
 302     ? t('decode.unknownValue') : part).join(', ');
 303 }
 304 
 305 function cardOf({ message, error, number }, hasGroups, byNumber, detail = message) {
 306   if (!message) return { number: `#${number}`, title: t('present.malformedTitle'), malformed: true, error: error.text };
 307   const { from, to, seq, time } = message.head;
 308   const flagged = new Set(message.findings?.map(finding => finding.index));
 309   const fields = detail.fields.map((field, index) => {
 310     const group = hasGroups ? detail.groups?.[index] : undefined;
 311     const depth = group?.depth > 0 ? GROUP_DEPTH_CLASSES[Math.min(group.depth, GROUP_DEPTH_CLASSES.length) - 1] : null;
 312     const starts = group?.depth > 0 && group.starts === true;
 313     return {
 314       tag: field.tag, name: message.supported === false ? '' : field.name,
 315       value: field.value, meaning: meaningOf(field.enumName, message.supported),
 316       flagged: flagged.has(index), depth, starts, entry: starts ? group.entry : null,
 317       link: field.link === true,
 318     };
 319   });
 320   return {
 321     number: `#${number}`, title: titleOf(message),
 322     direction: direction(from, to), seq: sequence(seq), time,
 323     repeat: typeof message.repeats === 'number' ? t('present.repeatsMessage', { number: message.repeats }) : null,
 324     findings: hasFindings(message) ? message.findings.map(finding => finding.text) : [],
 325     notes: [...(message.notes ?? [])],
 326     also: message.also?.length ? alsoSentence(message.also, byNumber) : null,
 327     fields, pickNumber: number,
 328   };
 329 }
 330 
 331 function messageEntries(decoded, errors) {
 332   return [...decoded.map(message => ({ number: message.number, message })),
 333     ...errors.map(error => ({ number: error.number, error }))].sort((a, b) => a.number - b.number);
 334 }
 335 
 336 // Analysis produces a fresh result for each file, paste, or session-rule change.
 337 const dataByResult = new WeakMap();
 338 function sharedData(result) {
 339   let data = dataByResult.get(result);
 340   if (!data) {
 341     data = {
 342       groups: orderGroups(result.decoded),
 343       byNumber: new Map(result.decoded.map(record => [record.number, record])),
 344     };
 345     dataByResult.set(result, data);
 346   }
 347   return data;
 348 }
 349 
 350 const encoder = new TextEncoder();
 351 const pipe = 124;
 352 const foldASCII = byte => byte >= 65 && byte <= 90 ? byte + 32 : byte;
 353 const delimiters = ['^A', '<SOH>'].map(text => encoder.encode(text));
 354 
 355 // Like paste search, normalize separator spellings before folding case, and
 356 // surround a field pattern and its candidate with pipes for boundary checks.
 357 export function fileSearch(text) {
 358   const query = typeof text === 'string' ? parseQuery(text) : null;
 359   if (!query || query.kind === 'number') return query;
 360   const field = query.kind === 'field';
 361   const normalize = value => value.replace(/\x01|\^A|<SOH>/g, '|');
 362   const bytes = encoder.encode(field ? `|${query.tag}=${normalize(query.value)}|` : normalize(query.text));
 363   const pattern = field ? bytes : bytes.map(foldASCII);
 364   return { kind: query.kind, key: pattern.join(','), pattern };
 365 }
 366 
 367 // Keep only the length of the matched pattern prefix and a possible partial
 368 // delimiter between pieces. Even a frame larger than a piece needs no buffer.
 369 export function fileMatcher({ kind, pattern }) {
 370   const field = kind === 'field';
 371   // KMP fallback table: continue partial matches without rereading bytes.
 372   const fallback = new Uint32Array(pattern.length);
 373   for (let i = 1, prefix = 0; i < pattern.length; i++) {
 374     while (prefix && pattern[i] !== pattern[prefix]) prefix = fallback[prefix - 1];
 375     if (pattern[i] === pattern[prefix]) prefix++;
 376     fallback[i] = prefix;
 377   }
 378   let matched, delimiter, held;
 379   function compare(byte) {
 380     if (matched === pattern.length) return;
 381     if (!field) byte = foldASCII(byte);
 382     while (matched && byte !== pattern[matched]) matched = fallback[matched - 1];
 383     if (byte === pattern[matched]) matched++;
 384   }
 385   function flush() {
 386     for (let i = 0; i < held; i++) compare(delimiter[i]);
 387     held = 0;
 388   }
 389   return {
 390     start() {
 391       matched = held = 0;
 392       if (field) compare(pipe);
 393     },
 394     push(bytes, from, to) {
 395       for (let i = from; i < to && matched < pattern.length; i++) {
 396         const byte = bytes[i];
 397         if (held) {
 398           if (byte === delimiter[held]) {
 399             if (++held === delimiter.length) {
 400               held = 0;
 401               compare(pipe);
 402             }
 403             continue;
 404           }
 405           flush();
 406         }
 407         if (byte === delimiters[0][0] || byte === delimiters[1][0]) {
 408           delimiter = byte === delimiters[0][0] ? delimiters[0] : delimiters[1];
 409           held = 1;
 410         } else {
 411           compare(byte === 1 ? pipe : byte);
 412         }
 413       }
 414     },
 415     end() {
 416       flush();
 417       if (field) compare(pipe);
 418       return matched === pattern.length;
 419     },
 420   };
 421 }
 422 
 423 /** Select a view before reading any details for its visible cards. */
 424 export function prepareView(result, view, fileContext, pasteText, searchNumbers) {
 425   if (!result.ok) return { records: [], present: () => ({ refused: true, warning: result.limit.warning }) };
 426   const shared = sharedData(result);
 427   const { groups, byNumber } = shared;
 428   const group = view?.orderId == null ? null : findOrder(groups, view.orderId, view.orderMessage);
 429   const orders = result.orders ?? [];
 430   const entry = group ? orders.find(order => order.numbers[0] === group.numbers[0]) ?? null : null;
 431   const { reader, has, filters } = result;
 432   const chosen = selectedFilters(filters, has, view?.filters ?? {});
 433   const fileNames = fileContext?.names;
 434   const fileIndex = fileNames?.indexOf(view?.filters?.file) ?? -1;
 435   const inFile = ({ number }) => fileContext.locations.get(number).owner === fileIndex;
 436   const hasOtherFilters = Object.keys(chosen).length > 0;
 437   const query = typeof pasteText === 'string' && reader.id === 'fix' && view?.search != null
 438     ? parseQuery(view.search) : null;
 439   const isFiltered = hasOtherFilters || fileIndex !== -1 || query !== null || searchNumbers !== undefined;
 440   const total = result.decoded.length + result.errors.length;
 441   const narrowed = Boolean(group) || isFiltered;
 442   let passing = hasOtherFilters ? applyFilters(result.decoded, chosen) : result.decoded;
 443   if (fileIndex !== -1) passing = passing.filter(inFile);
 444   if (searchNumbers !== undefined) passing = passing.filter(({ number }) => searchNumbers.has(number));
 445   if (query !== null) {
 446     const candidates = new Map(result.messages.map(candidate => [candidate.number, candidate]));
 447     passing = passing.filter(({ number }) => {
 448       const { start, end } = candidates.get(number);
 449       return matches(query, pasteText.slice(start, end), number);
 450     });
 451   }
 452   let decoded = passing;
 453   let errors = result.errors;
 454   let events = result.timeline;
 455   const passingNumbers = isFiltered ? new Set(passing.map(message => message.number))
 456     : (shared.shown ??= new Set(byNumber.keys()));
 457   let shown = passingNumbers;
 458   let story = null;
 459   if (group) {
 460     const numbers = new Set(group.numbers);
 461     decoded = passing.filter(message => numbers.has(message.number));
 462     shown = new Set(decoded.map(message => message.number));
 463     const wholeOrder = result.decoded
 464       .filter(({ number, repeats }) => numbers.has(number) && typeof repeats !== 'number')
 465       .map(({ order }) => order);
 466     story = orderStoryOf(group, wholeOrder, entry);
 467   }
 468   if (narrowed) {
 469     errors = [];
 470     events = result.timeline.filter(event => shown.has(event.number));
 471   }
 472 
 473   const tradeScope = narrowed ? shown : undefined;
 474   const entries = narrowed ? messageEntries(decoded, errors) : (shared.entries ??= messageEntries(decoded, errors));
 475   const info = pageOf(entries, view?.page);
 476   const records = info.items.flatMap(({ message }) => message ? [message] : []);
 477   const ordersByNumber = new Map(records.map(({ number, order }) => [number, order]));
 478   const nouns = reader.noun[1];
 479   const summaries = () => ({
 480     stats: statsOf({ reader, has, decoded, errors, events, groups, shown, total, narrowed }),
 481     trades: tradesOf(tradeSummary(result.decoded, tradeScope), leftOutFills(result.decoded, tradeScope)),
 482   });
 483   const cacheSummaries = () => {
 484     const snapshot = summaries();
 485     shared.summaries.set(language(), snapshot);
 486     return snapshot;
 487   };
 488   const project = details => {
 489     const { stats, trades } = narrowed ? summaries() : ((shared.summaries ??= new Map()).get(language()) ?? cacheSummaries());
 490     // Page the already aggregated symbols, never the messages contributing to their totals.
 491     const tradeInfo = pageOf(trades.rows, view?.tradePage);
 492     const listed = isFiltered ? matchingOrders(orders, passingNumbers)
 493       : (shared.listed ??= matchingOrders(orders, passingNumbers));
 494     const options = (shared.options ??= filterOptions(result.decoded));
 495     const controls = filtersOf(result, options, chosen, isFiltered);
 496     if (fileNames) controls.file = { key: 'file', label: t('present.file'), values: [...fileNames], selectedIndex: fileIndex + 1 };
 497     return {
 498       story,
 499       stats: narrowed ? stats : stats.map(stat => ({ ...stat })),
 500       trades: { ...trades, rows: tradeInfo.items.map(row => [...row]), pager: pagerOf(tradeInfo, narrowed, 'symbols', panelPageLabel) },
 501       orderList: orders.length ? orderListOf(listed, byNumber, view, group?.numbers[0], isFiltered) : null,
 502       filters: controls,
 503       pager: pagerOf(info, narrowed, nouns),
 504       timeline: timelineOf(events.filter(event => ordersByNumber.has(event.number)), ordersByNumber, byNumber),
 505       cards: info.items.map(item => {
 506         const card = cardOf(item, has.groups, byNumber, details?.get(item.number));
 507         if (fileContext) {
 508           const { owner, line } = fileContext.locations.get(item.number);
 509           card.place = t('present.place', { file: fileNames[owner], line: line.toLocaleString('en-US') });
 510         }
 511         return card;
 512       }),
 513       empty: info.items.length ? null : total === 0 ? reader.empty : t('present.noMatch', { nouns }),
 514       sessions: has.sessions && result.sessions?.length
 515         ? sessionsOf(result.sessions, result.pairs ?? [], chosen.session, view?.sessionPage) : null,
 516     };
 517   };
 518   return { records, present: project };
 519 }
 520 
 521 /** Project a pasted view into detached display data. */
 522 export function present(result, view, pasteText) {
 523   return prepareView(result, view, undefined, pasteText).present();
 524 }

===== src/pieces.js =====
   1 import { t } from './i18n/index.js';
   2 import { checkMessage, splitMessages } from './framing.js';
   3 
   4 export const PIECE_BYTES = 4_194_304;
   5 export const FILE_LIMITS = { bytes: 1_073_741_824, messages: 500_000 };
   6 
   7 const LF = 0x0a;
   8 const CR = 0x0d;
   9 const CONVERSION_BYTES = 8192;
  10 
  11 // A push can be larger than PIECE_BYTES. Frame complete lines in separate
  12 // strings rather than joining the entire push (or splitting a CR LF).
  13 function* framingTexts(parts) {
  14   let chunks = [];
  15   let length = 0;
  16   for (const part of parts) {
  17     for (let i = 0; i < part.length; i += CONVERSION_BYTES) {
  18       let text = String.fromCharCode(...part.subarray(i, i + CONVERSION_BYTES));
  19       if (length >= PIECE_BYTES) {
  20         if (chunks.at(-1).endsWith('\r') && !text.startsWith('\n')) {
  21           yield chunks.join('');
  22           chunks = [];
  23           length = 0;
  24         } else {
  25           const lf = text.lastIndexOf('\n');
  26           const cr = text.length > 1 ? text.lastIndexOf('\r', text.length - 2) : -1;
  27           const cut = (lf >= 0 ? lf : cr) + 1;
  28           if (cut) {
  29             chunks.push(text.slice(0, cut));
  30             yield chunks.join('');
  31             chunks = [];
  32             length = 0;
  33             text = text.slice(cut);
  34           }
  35         }
  36       }
  37       if (text.length) {
  38         chunks.push(text);
  39         length += text.length;
  40       }
  41     }
  42   }
  43   if (length) yield chunks.join('');
  44 }
  45 
  46 /** Read line-aligned FIX candidates from consecutive pieces of a byte log. */
  47 export function createPieceReader(limits = FILE_LIMITS) {
  48   const { bytes: maxBytes, messages: maxMessages } = limits;
  49   let pending = new Uint8Array(0);
  50   let pendingLength = 0;
  51   // The pending window has no LF, but LF precedence can leave a lone CR in it.
  52   let pendingCR = -1;
  53   let offset = 0;
  54   let line = 1;
  55   let bytes = 0;
  56   let messages = 0;
  57   let refusal = null;
  58 
  59   function refuse() {
  60     pending = new Uint8Array(0);
  61     pendingLength = 0;
  62     pendingCR = -1;
  63     const warning = t('pieces.tooLarge', { bytes, messages });
  64     refusal = { candidates: [], refused: { bytes, messages, warning } };
  65     return refusal;
  66   }
  67 
  68   function retain(suffix) {
  69     const size = pendingLength + suffix.length;
  70     if (size > pending.length) {
  71       const grown = new Uint8Array(Math.max(size, Math.min(maxBytes, pending.length * 2)));
  72       grown.set(pending.subarray(0, pendingLength));
  73       pending = grown;
  74     }
  75     pending.set(suffix, pendingLength);
  76     pendingLength = size;
  77   }
  78 
  79   function frame(parts) {
  80     const candidates = [];
  81     for (const text of framingTexts(parts)) {
  82       const framed = splitMessages(text);
  83       const firstNumber = messages + 1;
  84       messages += framed.length;
  85       // Still count every candidate in this call, but don't keep a refused batch.
  86       if (messages > maxMessages) {
  87         candidates.length = 0;
  88         continue;
  89       }
  90 
  91       let cursor = 0;
  92       let lineStart = 0;
  93       function advanceLine(to) {
  94         while (cursor < to) {
  95           const code = text.charCodeAt(cursor++);
  96           if (code === CR) {
  97             if (text.charCodeAt(cursor) === LF) cursor++;
  98             line++;
  99             lineStart = cursor;
 100           } else if (code === LF) {
 101             line++;
 102             lineStart = cursor;
 103           }
 104         }
 105       }
 106 
 107       for (const candidate of framed) {
 108         const { start, end, fields } = candidate;
 109         advanceLine(start);
 110         const number = firstNumber + candidate.number - 1;
 111         const error = checkMessage({ ...candidate, number }, text, { bytes: true, offset });
 112         for (const field of fields) field.position += offset;
 113         const framedCandidate = { number, offset: offset + start, length: end - start, line, fields, error };
 114         // Make the new coordinate readable without changing the existing enumerable shape.
 115         Object.defineProperty(framedCandidate, 'column', { value: start - lineStart + 1 });
 116         candidates.push(framedCandidate);
 117       }
 118       advanceLine(text.length);
 119       offset += text.length;
 120     }
 121     return candidates;
 122   }
 123 
 124   function push(piece) {
 125     if (refusal) return refusal;
 126     bytes += piece.length;
 127     if (bytes > maxBytes) return refuse();
 128 
 129     const lf = piece.lastIndexOf(LF);
 130     const cr = piece.length > 1 ? piece.lastIndexOf(CR, piece.length - 2) : -1;
 131     let lastCR = pendingCR;
 132     if (cr >= 0) lastCR = pendingLength + cr;
 133     else if (piece.length && pending[pendingLength - 1] === CR) lastCR = pendingLength - 1;
 134     const cut = (lf >= 0 ? pendingLength + lf : lastCR) + 1;
 135     pendingCR = lastCR >= cut ? lastCR - cut : -1;
 136 
 137     let candidates = [];
 138     if (cut) {
 139       const used = Math.min(cut, pendingLength);
 140       const fromPiece = cut - used;
 141       candidates = frame([pending.subarray(0, used), piece.subarray(0, fromPiece)]);
 142       if (messages > maxMessages) return refuse();
 143       pending = pending.slice(used, pendingLength);
 144       pendingLength -= used;
 145       piece = piece.subarray(fromPiece);
 146     }
 147     retain(piece);
 148     return { candidates, refused: null };
 149   }
 150 
 151   function end() {
 152     if (refusal) return refusal;
 153     const part = pending.subarray(0, pendingLength);
 154     pending = new Uint8Array(0);
 155     pendingLength = 0;
 156     pendingCR = -1;
 157     const candidates = frame([part]);
 158     if (messages > maxMessages) return refuse();
 159     return { candidates, refused: null };
 160   }
 161 
 162   return { push, end };
 163 }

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
  29 export function chooseLanguage(hash, preferred) {
  30   if (hash === '#lang=en') return 'en';
  31   if (hash === '#lang=es') return 'es';
  32   const first = preferred?.[0]?.toLowerCase();
  33   return first === 'es' || first?.startsWith('es-') ? 'es' : 'en';
  34 }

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
