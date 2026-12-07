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

YOUR ANGLE: supply chain, the build and the headers: can the release differ from the reviewed files, are the integrity values and SHA256SUMS right and useful, is every header and every directive of the policy correct for Cloudflare Pages and for a page that starts a module worker, and what is missing.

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
  16 export const cspValue = "default-src 'self'; connect-src 'none'; form-action 'none'";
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
   1 import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'fs';
   2 import { join, dirname } from 'path';
   3 import { fileURLToPath } from 'url';
   4 
   5 const __filename = fileURLToPath(import.meta.url);
   6 const __dirname = dirname(__filename);
   7 const root = join(__dirname, '..');
   8 
   9 // Read the commit hash from SOURCE.md
  10 const sourceMd = readFileSync(join(root, 'vendor/orchestra/SOURCE.md'), 'utf-8');
  11 const commitMatch = sourceMd.match(/Commit:\s*([a-f0-9]{40})/);
  12 if (!commitMatch) {
  13   throw new Error('Could not find commit hash in vendor/orchestra/SOURCE.md');
  14 }
  15 const commit = commitMatch[1];
  16 
  17 // Read the small subset of Orchestra XML needed for dictionary generation.
  18 // Attribute values can contain XML entities and either kind of quote.
  19 function attributes(tag) {
  20   const result = {};
  21   for (const match of tag.matchAll(/([\w:-]+)\s*=\s*("[^"]*"|'[^']*')/g)) {
  22     result[match[1]] = match[2].slice(1, -1).replace(/&(#x[0-9a-f]+|#[0-9]+|amp|lt|gt|quot|apos);/gi, (entity, key) => {
  23       if (key[0] === '#') return String.fromCodePoint(key[1].toLowerCase() === 'x' ? parseInt(key.slice(2), 16) : parseInt(key.slice(1), 10));
  24       return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[key.toLowerCase()];
  25     });
  26   }
  27   return result;
  28 }
  29 
  30 // Tokenize only elements and attributes in the pinned XML. Keep direct children
  31 // so structure references in annotations or other repository sections are ignored.
  32 function parseElements(xml) {
  33   const root = { children: [] };
  34   const stack = [root];
  35   const tokens = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<(\/)?(?:[\w-]+:)?([\w-]+)\b((?:"[^"]*"|'[^']*'|[^'"<>])*)>/g;
  36   for (const [, closing, name, attrs] of xml.matchAll(tokens)) {
  37     if (!name) continue;
  38     if (closing) {
  39       if (stack.pop()?.name !== name) throw new Error(`Unexpected XML closing tag: ${name}`);
  40       continue;
  41     }
  42     const element = { name, attrs: attributes(attrs), children: [] };
  43     stack.at(-1).children.push(element);
  44     if (!attrs.endsWith('/')) stack.push(element);
  45   }
  46   if (stack.length !== 1) throw new Error('Unclosed Orchestra XML element');
  47   return child(root, 'repository');
  48 }
  49 
  50 function child(element, name) {
  51   return element.children.find((entry) => entry.name === name);
  52 }
  53 
  54 function entries(element, name) {
  55   return element.children.filter((entry) => entry.name === name);
  56 }
  57 
  58 function sortedObject(entries, compare) {
  59   return Object.fromEntries([...entries.keys()].sort(compare).map((key) => [key, entries.get(key)]));
  60 }
  61 
  62 const numeric = (a, b) => Number(a) - Number(b);
  63 
  64 function fieldDictionary(repository) {
  65   const codeSets = new Map(entries(child(repository, 'codeSets'), 'codeSet').map((codeSet) => {
  66     const { name, type: base } = codeSet.attrs;
  67     const codes = new Map();
  68     for (const { attrs: { value, name: codeName } } of entries(codeSet, 'code')) {
  69       if (value && codeName) codes.set(value, codeName);
  70     }
  71     return [name, { base, enumValues: sortedObject(codes) }];
  72   }));
  73   const fields = new Map();
  74   for (const { attrs: { id, name, type } } of entries(child(repository, 'fields'), 'field')) {
  75     if (id && name && type) fields.set(id, { name, type, ...codeSets.get(type) });
  76   }
  77   return sortedObject(fields, numeric);
  78 }
  79 
  80 function structureDictionary(repository) {
  81   const componentList = entries(child(repository, 'components'), 'component');
  82   const components = new Map(componentList.map((entry) => [entry.attrs.id, entry]));
  83   const groupList = entries(child(repository, 'groups'), 'group');
  84   const groupDefinitions = new Map(groupList.map((entry) => [entry.attrs.id, {
  85     entry, count: Number(child(entry, 'numInGroup').attrs.id)
  86   }]));
  87   const standardHeader = componentList.find((entry) => entry.attrs.name === 'StandardHeader');
  88   const standardTrailer = componentList.find((entry) => entry.attrs.name === 'StandardTrailer');
  89 
  90   function expand(level, omitStandard = false) {
  91     const fields = [];
  92     const required = [];
  93     const groups = {};
  94 
  95     function append(element, requiredPath) {
  96       for (const ref of element.children) {
  97         const { id, presence } = ref.attrs;
  98         const isRequired = requiredPath && presence === 'required';
  99         let tag;
 100         if (ref.name === 'componentRef') {
 101           const component = components.get(id);
 102           if (!component) throw new Error(`Unknown Orchestra component: ${id}`);
 103           if (!omitStandard || (component !== standardHeader && component !== standardTrailer)) {
 104             append(component, isRequired);
 105           }
 106           continue;
 107         }
 108         if (ref.name === 'groupRef') {
 109           const group = groupDefinitions.get(id);
 110           if (!group) throw new Error(`Unknown Orchestra group: ${id}`);
 111           tag = group.count;
 112           groups[tag] = id;
 113         } else if (ref.name === 'fieldRef') {
 114           tag = Number(id);
 115         } else {
 116           continue;
 117         }
 118         fields.push(tag);
 119         if (isRequired) required.push(tag);
 120       }
 121     }
 122 
 123     append(level, true);
 124     return { fields, required, groups };
 125   }
 126 
 127   const header = expand(standardHeader);
 128   const trailer = expand(standardTrailer);
 129   const messages = new Map();
 130   for (const message of entries(child(repository, 'messages'), 'message')) {
 131     const { msgType, name } = message.attrs;
 132     messages.set(msgType, { name, ...expand(child(message, 'structure'), true) });
 133   }
 134 
 135   // Start at the header and message bodies, then follow nested group references.
 136   const reachable = new Set();
 137   const addRefs = (level) => {
 138     for (const id of Object.values(level.groups)) reachable.add(id);
 139   };
 140   addRefs(header);
 141   for (const message of messages.values()) addRefs(message);
 142   const groups = new Map();
 143   for (const id of reachable) {
 144     const { entry, count } = groupDefinitions.get(id);
 145     const members = expand(entry);
 146     groups.set(id, { count, first: members.fields[0], ...members });
 147     addRefs(members);
 148   }
 149   return { header, trailer, messages: sortedObject(messages), groups: sortedObject(groups, numeric) };
 150 }
 151 
 152 function parseOrchestra(xmlPath) {
 153   const repository = parseElements(readFileSync(xmlPath, 'utf-8'));
 154   return { fields: fieldDictionary(repository), ...structureDictionary(repository), commit };
 155 }
 156 
 157 const output42 = parseOrchestra(join(root, 'vendor/orchestra/OrchestraFIX42.xml'));
 158 const output44 = parseOrchestra(join(root, 'vendor/orchestra/OrchestraFIX44.xml'));
 159 
 160 // Create output directory
 161 const dictDir = process.argv[2] || join(root, 'src/dictionary');
 162 mkdirSync(dictDir, { recursive: true });
 163 
 164 // Write native JavaScript modules with deterministic formatting
 165 writeFileSync(join(dictDir, 'fix42.js'), 'export default ' + JSON.stringify(output42) + ';\n');
 166 writeFileSync(join(dictDir, 'fix44.js'), 'export default ' + JSON.stringify(output44) + ';\n');
 167 
 168 // Copy LICENSE
 169 copyFileSync(join(root, 'vendor/orchestra/LICENSE'), join(dictDir, 'LICENSE'));
 170 
 171 // Create SOURCE.md
 172 const sourceContent = `# Dictionary Source
 173 
 174 Generated from FIX Orchestra files.
 175 
 176 - Commit: ${commit}
 177 - Source: vendor/orchestra/SOURCE.md
 178 `;
 179 writeFileSync(join(dictDir, 'SOURCE.md'), sourceContent);
 180 
 181 console.log('Dictionary build complete');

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

===== release folder: index.html =====
   1 <!doctype html>
   2 <html lang="en">
   3 <head>
   4   <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; form-action 'none'">
   5   <meta charset="utf-8">
   6   <meta name="viewport" content="width=device-width, initial-scale=1">
   7   <title>FIX Lens</title>
   8   <link rel="stylesheet" href="styles.css" integrity="sha384-g2BJy6nAMEg/oKvFzkNhVFlphQxx5/c/b1xAj/M1S9cTISExGiB9tT20T9D4KQVw">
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
  74   <script type="module" src="src/main.js" integrity="sha384-B8EvX1Xjz/D7Ri0ErDDEsH9ukHFWEUuaDRLZ4VQiqjS2aJ0Kwm/nABE4SO2cSvq9"></script>
  75 </body>
  76 </html>

===== release folder: 404.html =====
   1 <!doctype html>
   2 <html lang="en"><head><meta charset="utf-8"><title>Not found</title></head><body>Not found.</body></html>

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

===== release folder: SHA256SUMS =====
   1 a1eca93cd50ec4b190d132d03a7f69c0252d4a26a159288e99de3de5e567142f  404.html
   2 ebd5419705544ab72a64f998911d0d222b66f99730029574e4e169424bfc5ae8  _headers
   3 d9db95ce94ed12784602403d971d6868d99d206bd36d4598ef25692e621d4d9c  index.html
   4 e2145acdcea11c4bf82471bef12417c8e2c247dce1eac31013e0f4dc3158ac80  src/analyse.js
   5 ad11ea8add1373a73ca9e2e8e60b1980d147d688778c0e6495d1524a6ea0ba4b  src/core.js
   6 a8401c21e4903587a573d191f43c2c18ed49d0bc96bd4b0525771a09bd81e74b  src/decimal.js
   7 098edcf9935fde0a65d5925b7f208404e173b22c1819a0fd598a72faf21d79f0  src/decode.js
   8 f1e2c1de7bb01a4b07e26e0c3e9123e0c0e9ce2abe44183c7c65ff49f668784f  src/dictionary.js
   9 b40930bbcf80744c86c46a12bc9da056641d722716c378f5659b9e555ef833e1  src/dictionary/LICENSE
  10 445bf0eb73c1564b52d4e0ff26316b8b94a60e6dd1e39c5ae7568727f9a1abe2  src/dictionary/SOURCE.md
  11 e929df0ca5943948229ee3826b335a986c918f71a434b527bd8bb5468cf6442b  src/dictionary/fix42.js
  12 fe47ceadd37eeb0a9049ee37a23cc1faf1199f27ec9bd2e2068ec7fa4ca29bce  src/dictionary/fix44.js
  13 819ec610cf920e5c82e775c0197c67804b5a397ad5cd761c37005451b6e5c598  src/execution.js
  14 d08d6ff7a5331820f7d33f7208172ed977b11973179d664ee50787648c19a776  src/facts.js
  15 37a15bcf7e2cc4e93f1fccf81a8a8f547a1ab2cbd837654092f80adee631484f  src/filework.js
  16 da33fefdeb7eda3504e4117013648207371200d285b6e1e277e59017fd918b53  src/filters.js
  17 1d329346bc18c4c56f1480155ad09db62afab68b4f702af052af348ca83f75b0  src/framing.js
  18 d7e9a21fb3c64a877297b938f23be2b728e0ac921cd0f293ebc15925aeff4fef  src/groups.js
  19 75e30c3614daa81153991f2cdb71dc8095ac869df0fa2507c47585df4b0659d1  src/i18n/en.js
  20 751881bfef3840a5b8a869421e15bba8d2fd2cd8ce1f9d49ed925b1d0b313774  src/i18n/es.js
  21 3f15b41e322b8cc73fdd9251e2ce9cdaf9338bfc0a75bef316a75b06d0f65442  src/i18n/index.js
  22 bb308601a9ed77558bb8a2a85aacf553e55442f92d404393d9e4e39576b36ab8  src/limits.js
  23 d3ce9d08b917bb8e0c0531096a53e88a352289577e52c9b1657f2537189d99c3  src/main.js
  24 bbc23d7328456a17ebf048abda3d4843fc7cc96c2e4242a3516c839b3f8ed5e4  src/orderbook.js
  25 6ae3cb234db321bd513a2478aba533f83f99e6d800413c0b54349678d5e1dbd1  src/orders.js
  26 71d8bd8b5669ea5073c864586a9de9745d5d806a87c94f76c2291a2e39179f3e  src/paging.js
  27 214e01cddf0f6deed6ca775ca71008e144bfd6de6c826a60eb9072c1e0d5c7c4  src/pieces.js
  28 7d8baeebb3701e1ff4202cf31fb9b696140c1f524b685fd49202de6a2c4791a9  src/present.js
  29 7c019165590b32bdac78c0257aa191650c012f41f86c79ddacecb750674fdf09  src/readers/delimited.js
  30 55377c9aeca26b2d6b4fc649a331ebaf76e1e478b9d7c4acca8953f1e4698ea4  src/readers/fix.js
  31 f3a07e7c39616c55c19419ec4bd08a2985f19a689e5850f6ce60c8759bfcc1b3  src/readers/index.js
  32 b6f4a5452b35f9d370b1f27828ca296a7afd6112653976c2934aea53a2d8a463  src/render.js
  33 d707a0c82819882c8c2a0c1837dcccfa806b8d70f31903b504112f361cb4d8ef  src/sessions.js
  34 92b6e204be201f9ae00fce3231de68f0cab4906ee9daea4299bd390e002ede7d  src/summary.js
  35 c9876f3c6cc9d49d4ba1b32246a73d9ca406d5d7f3bfdbd205fea33c9d28d6af  src/timeline.js
  36 df3dff46d1c0ef1f3e45b25892bec5ce66c5b35515b24c6b8d3131f1bdc797ea  src/validate.js
  37 878387a19f3a1612a8b5a7c095b6df72419482b33de007db10e68c49998e13be  src/worker.js
  38 f29ceb5d18e5be51dbda2a0f2791b56aa9ed87d6c95990dda821d12f725fc6ec  styles.css

===== styles.css =====
   1 :root {
   2   --bg: #f3f6f8;
   3   --panel: #ffffff;
   4   --ink: #16263c;
   5   --muted: #4c5d70;
   6   --line: #aab8c6;
   7   --soft: #e8eef5;
   8   --accent: #164f78;
   9   --accent-ink: #ffffff;
  10   --ok: #176247;
  11   --warn: #704600;
  12   --warn-bg: #fff0ca;
  13   --bad: #862537;
  14   --bad-bg: #fbe8eb;
  15   --order: #154d78;
  16   --order-bg: #dfedfa;
  17   --session-bg: #e4eaf1;
  18 }
  19 
  20 @media (prefers-color-scheme: dark) {
  21   :root:not(.theme-light) {
  22     --bg: #111a26;
  23     --panel: #1a2636;
  24     --ink: #eff5fc;
  25     --muted: #aebdd0;
  26     --line: #53657b;
  27     --soft: #27374a;
  28     --accent: #a4d5ff;
  29     --accent-ink: #122c43;
  30     --ok: #92e2bc;
  31     --warn: #ffdb87;
  32     --warn-bg: #422f15;
  33     --bad: #ffbdcb;
  34     --bad-bg: #4a2330;
  35     --order: #b0d9ff;
  36     --order-bg: #203f5c;
  37     --session-bg: #314154;
  38   }
  39 }
  40 
  41 :root.theme-dark {
  42   --bg: #111a26;
  43   --panel: #1a2636;
  44   --ink: #eff5fc;
  45   --muted: #aebdd0;
  46   --line: #53657b;
  47   --soft: #27374a;
  48   --accent: #a4d5ff;
  49   --accent-ink: #122c43;
  50   --ok: #92e2bc;
  51   --warn: #ffdb87;
  52   --warn-bg: #422f15;
  53   --bad: #ffbdcb;
  54   --bad-bg: #4a2330;
  55   --order: #b0d9ff;
  56   --order-bg: #203f5c;
  57   --session-bg: #314154;
  58 }
  59 
  60 body {
  61   max-width: 88rem;
  62   margin: 0 auto;
  63   padding: clamp(1rem, 3vw, 2.5rem);
  64   background: var(--bg);
  65   color: var(--ink);
  66   font: 1rem/1.5 system-ui, sans-serif;
  67 }
  68 
  69 body.dragging::after {
  70   content: '';
  71   position: fixed;
  72   inset: .5rem;
  73   z-index: 1;
  74   border: .2rem dashed var(--accent);
  75   border-radius: .65rem;
  76   pointer-events: none;
  77 }
  78 
  79 h1, h2, h3, p { margin: 0; }
  80 h1 { font-size: clamp(1.9rem, 4vw, 2.75rem); line-height: 1.12; }
  81 h2 { margin-bottom: .85rem; font-size: 1.2rem; }
  82 h3 { font-size: 1rem; }
  83 
  84 .masthead {
  85   display: flex;
  86   flex-wrap: wrap;
  87   justify-content: space-between;
  88   align-items: center;
  89   gap: 1rem;
  90   margin-bottom: 1.5rem;
  91 }
  92 .masthead p { margin-top: .45rem; color: var(--muted); }
  93 #language { display: flex; gap: .75rem; }
  94 #language a { color: var(--accent); }
  95 #language a[aria-current="true"] { font-weight: bold; text-decoration: none; }
  96 #about { margin-top: 1.5rem; color: var(--muted); font-size: .85rem; }
  97 
  98 .input-panel, .card, .event, .empty, .stats {
  99   background: var(--panel);
 100   border: 1px solid var(--line);
 101   border-radius: .65rem;
 102 }
 103 .input-panel { padding: clamp(1rem, 2vw, 1.5rem); }
 104 .drop-hint { margin-inline-start: .5rem; color: var(--muted); }
 105 #file-line, #files, #progress, #file-note { margin-top: .75rem; overflow-wrap: anywhere; }
 106 #file-note { color: var(--warn); }
 107 #files li + li { margin-top: .35rem; }
 108 .card-place { overflow-wrap: anywhere; }
 109 #file-line button, #files button, #progress button { margin-inline-start: .5rem; }
 110 #progress-bar { display: grid; grid-template-columns: repeat(20, minmax(0, 1fr)); gap: .15rem; margin-bottom: .45rem; }
 111 #progress-bar .segment { height: .55rem; background: var(--soft); border-radius: .1rem; }
 112 #progress-bar .done { background: var(--accent); }
 113 label[for="paste"] { margin-top: 1rem; }
 114 label { display: block; font-weight: 650; }
 115 textarea {
 116   display: block;
 117   box-sizing: border-box;
 118   width: 100%;
 119   min-height: 12rem;
 120   resize: vertical;
 121   margin: .65rem 0 .85rem;
 122   padding: .75rem;
 123   border: 1px solid var(--line);
 124   border-radius: .35rem;
 125   background: var(--bg);
 126   color: var(--ink);
 127   font: .9rem/1.5 ui-monospace, monospace;
 128 }
 129 button {
 130   padding: .6rem 1rem;
 131   border: 1px solid var(--accent);
 132   border-radius: .35rem;
 133   background: var(--accent);
 134   color: var(--accent-ink);
 135   font: inherit;
 136   font-weight: 650;
 137   cursor: pointer;
 138 }
 139 #theme-button { background: var(--panel); color: var(--ink); }
 140 :focus-visible { outline: .15rem solid var(--accent); outline-offset: .2rem; }
 141 
 142 .stats {
 143   display: flex;
 144   flex-wrap: wrap;
 145   gap: .5rem 1.3rem;
 146   margin-top: 1rem;
 147   padding: .75rem 1rem;
 148   font-size: .9rem;
 149   font-variant-numeric: tabular-nums;
 150 }
 151 span.reader, .stat, .findings-stat { font-weight: 600; }
 152 .valid-stat { color: var(--ok); }
 153 
 154 .results {
 155   display: grid;
 156   grid-template-columns: minmax(0, 1fr);
 157   align-items: start;
 158   gap: 1.25rem;
 159   margin-top: 1.5rem;
 160 }
 161 @media (min-width: 900px) {
 162   .results { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); }
 163   #timeline {
 164     position: sticky;
 165     top: 1rem;
 166     max-height: calc(100vh - 2rem);
 167     overflow-y: auto;
 168   }
 169 }
 170 
 171 .events { list-style: none; margin: 0; padding: 0; }
 172 .event, .card-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: .3rem .75rem; }
 173 .event, .card, .empty, .warning { overflow-wrap: anywhere; }
 174 .event { padding: .65rem .75rem; margin-bottom: .5rem; font-size: .875rem; }
 175 .event span:empty, .card-head span:empty { display: none; }
 176 .num, .time, .dir, .seq, .id, .ref { color: var(--muted); }
 177 .num, .time, .seq { font-variant-numeric: tabular-nums; }
 178 .badge { padding: .125rem .45rem; border-radius: .25rem; font-weight: 650; }
 179 .session .badge { background: var(--session-bg); color: var(--ink); }
 180 .order .badge { background: var(--order-bg); color: var(--order); }
 181 .gap .badge, .warn .badge, .warning { background: var(--warn-bg); color: var(--warn); }
 182 .reject .badge, .error-text, #not-started { background: var(--bad-bg); color: var(--bad); }
 183 .detail { font-weight: 600; }
 184 
 185 .card { padding: .85rem; margin-bottom: .75rem; }
 186 .findings {
 187   margin: .65rem 0 0;
 188   padding: .4rem .65rem .4rem 1.75rem;
 189   border-radius: .35rem;
 190   background: var(--warn-bg);
 191   color: var(--warn);
 192   font-size: .875rem;
 193 }
 194 .finding + .finding { margin-top: .2rem; }
 195 .fields tr.flagged { background: var(--warn-bg); color: var(--warn); }
 196 .fields { width: 100%; table-layout: fixed; border-collapse: collapse; margin-top: .7rem; font-size: .875rem; }
 197 .fields th, .fields td { padding: .4rem; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; }
 198 .fields tr.depth-1 > td:first-child { padding-left: .75rem; }
 199 .fields tr.depth-2 > td:first-child { padding-left: 1.1rem; }
 200 .fields tr.depth-3 > td:first-child { padding-left: 1.45rem; }
 201 .fields tr.depth-4 > td:first-child { padding-left: 1.8rem; }
 202 .entry-num {
 203   display: inline-block;
 204   margin-inline-end: .3rem;
 205   padding: 0 .25rem;
 206   border-radius: .25rem;
 207   background: var(--accent);
 208   color: var(--accent-ink);
 209   font-size: .75rem;
 210 }
 211 .fields th { background: var(--soft); }
 212 .fields th:first-child { width: 12%; }
 213 .fields th:nth-child(3) { width: 35%; }
 214 .fields td:nth-child(3) { white-space: pre-wrap; font-family: ui-monospace, monospace; }
 215 .empty { color: var(--muted); }
 216 .error-text, .empty, .warning, #not-started { padding: .7rem .85rem; border-radius: .35rem; }
 217 .error-text { margin-top: .65rem; }
 218 
 219 .order-story, .trades, .filters {
 220   margin-top: 1rem;
 221   padding: .75rem 1rem;
 222   border: 1px solid var(--line);
 223   border-radius: .65rem;
 224   background: var(--panel);
 225 }
 226 .order-story, .filters { display: flex; flex-wrap: wrap; gap: .5rem 1rem; }
 227 .order-story {
 228   align-items: baseline;
 229   border-color: var(--order);
 230   background: var(--order-bg);
 231   overflow-wrap: anywhere;
 232 }
 233 .order-story strong, .order-link, .trade-table td, .filter select { font-family: ui-monospace, monospace; }
 234 .order-state { font-weight: 650; }
 235 .show-all, .clear-filters {
 236   margin-left: auto;
 237   padding: .3rem .8rem;
 238   border-color: var(--line);
 239   background: var(--panel);
 240   color: var(--ink);
 241 }
 242 .order-link {
 243   padding: 0 .15rem;
 244   border: 0;
 245   border-bottom: 1px dashed var(--accent);
 246   border-radius: 0;
 247   background: none;
 248   color: var(--accent);
 249   font-size: inherit;
 250   text-align: left;
 251   overflow-wrap: anywhere;
 252 }
 253 .order-link:hover { background: var(--order-bg); color: var(--order); }
 254 
 255 .trades { overflow-x: auto; }
 256 .trade-table { width: 100%; border-collapse: collapse; font-size: .875rem; font-variant-numeric: tabular-nums; }
 257 .trade-table th, .trade-table td { padding: .35rem .6rem; text-align: right; white-space: nowrap; }
 258 .trade-table th { border-bottom: 1px solid var(--line); color: var(--muted); font-size: .8rem; }
 259 .trade-table td { border-top: 1px solid var(--soft); }
 260 .trade-table th:first-child, .trade-table td:first-child { min-width: 8rem; text-align: left; white-space: normal; overflow-wrap: anywhere; }
 261 .trade-table td:first-child, .trade-table td:last-child { font-weight: 650; }
 262 .note { margin-top: .5rem; color: var(--muted); font-size: .8rem; }
 263 .note.unmatched, .note.left-out { color: var(--warn); background: var(--warn-bg); padding: .3rem .6rem; border-radius: .35rem; font-weight: 600; }
 264 .trades .empty { padding: 0; border: 0; }
 265 
 266 .filters { align-items: end; }
 267 .filter { display: grid; gap: .2rem; min-width: 0; color: var(--muted); font-size: .8rem; }
 268 .filter select {
 269   min-width: 9.5rem;
 270   max-width: 100%;
 271   padding: .3rem .4rem;
 272   border: 1px solid var(--line);
 273   border-radius: .35rem;
 274   background: var(--bg);
 275   color: var(--ink);
 276   font-size: .85rem;
 277 }
 278 .filter select:disabled { border-style: dashed; color: var(--muted); }
 279 .findings-filter {
 280   display: flex;
 281   align-items: center;
 282   gap: .4rem;
 283   min-width: 0;
 284   padding: .3rem 0;
 285   color: var(--ink);
 286   cursor: pointer;
 287   font-size: .85rem;
 288 }
 289 .findings-filter input { margin: 0; accent-color: var(--accent); }
 290 
 291 
 292 .pager {
 293   display: flex;
 294   flex-wrap: wrap;
 295   align-items: center;
 296   gap: .5rem;
 297   margin-top: .75rem;
 298 }
 299 .pager button {
 300   padding: .3rem .8rem;
 301   border-color: var(--line);
 302   background: var(--panel);
 303   color: var(--ink);
 304 }
 305 .pager button:disabled { color: var(--muted); cursor: default; }
 306 
 307 .sessions {
 308   margin-top: 1rem;
 309   overflow-x: auto;
 310 }
 311 .session-table {
 312   width: 100%;
 313   border-collapse: collapse;
 314   background: var(--panel);
 315   font-size: .875rem;
 316   font-variant-numeric: tabular-nums;
 317 }
 318 .session-table th, .session-table td {
 319   padding: .4rem .6rem;
 320   border-bottom: 1px solid var(--line);
 321   text-align: left;
 322 }
 323 .session-table th { background: var(--soft); }
 324 .session-table td:not(:first-child) { white-space: nowrap; }
 325 .session-table tr.selected { background: var(--order-bg); }
 326 .session-pick, .pair-switch {
 327   padding: .2rem .45rem;
 328   background: var(--panel);
 329   color: var(--accent);
 330   overflow-wrap: anywhere;
 331 }
 332 .session-version {
 333   display: block;
 334   color: var(--muted);
 335 }
 336 .session-end {
 337   display: inline-block;
 338   padding: .125rem .45rem;
 339   border-radius: .25rem;
 340   background: var(--soft);
 341   color: var(--ok);
 342 }
 343 .session-note { color: var(--muted); overflow-wrap: anywhere; }
 344 .pair-rule {
 345   display: flex;
 346   flex-wrap: wrap;
 347   align-items: baseline;
 348   gap: .3rem .75rem;
 349   margin-top: .5rem;
 350   color: var(--muted);
 351   font-size: .875rem;
 352   overflow-wrap: anywhere;
 353 }
 354 .repeat, .repeats {
 355   color: var(--muted);
 356   font-size: .875rem;
 357 }
 358 .repeat {
 359   background: var(--soft);
 360   border-radius: .25rem;
 361   padding: .125rem .45rem;
 362 }
 363 .repeats { margin-top: .4rem; }
 364 
 365 
 366 /* FXL-60: the order list, its picked row and the order-book annotations. */
 367 .order-list {
 368   margin-top: 1rem;
 369   padding: .75rem 1rem;
 370   border: 1px solid var(--line);
 371   border-radius: .65rem;
 372   background: var(--panel);
 373   overflow-x: auto;
 374 }
 375 .order-table { width: 100%; border-collapse: collapse; font-size: .875rem; font-variant-numeric: tabular-nums; }
 376 .order-table th, .order-table td { padding: .35rem .6rem; text-align: right; white-space: nowrap; }
 377 .order-table th { border-bottom: 1px solid var(--line); color: var(--muted); font-size: .8rem; }
 378 .order-table td { border-top: 1px solid var(--soft); }
 379 .order-table th:first-child, .order-table td:first-child { text-align: left; white-space: normal; overflow-wrap: anywhere; }
 380 .order-table tr.selected { background: var(--order-bg); }
 381 .order-pick {
 382   padding: 0 .15rem;
 383   border: 0;
 384   border-bottom: 1px dashed var(--accent);
 385   border-radius: 0;
 386   background: none;
 387   color: var(--accent);
 388   font-size: inherit;
 389   text-align: left;
 390   overflow-wrap: anywhere;
 391 }
 392 .order-pick:hover { background: var(--order-bg); color: var(--order); }
 393 .order-table td.flagged { color: var(--warn); font-weight: 650; }
 394 .check-note, .also, .order-base { color: var(--muted); font-size: .8rem; }
 395 span.answer { color: var(--muted); }

===== src/worker.js =====
   1 import { createFileWork } from './filework.js';
   2 
   3 const work = createFileWork(message => self.postMessage(message));
   4 self.onmessage = event => work.handle(event.data);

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

===== src/dictionary/SOURCE.md =====
   1 # Dictionary Source
   2 
   3 Generated from FIX Orchestra files.
   4 
   5 - Commit: ed111f1bd84bb4e7209e52f939aefe83b86cbc7f
   6 - Source: vendor/orchestra/SOURCE.md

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
