# FXL-65: BLOCKED for a human

## FXL-65 · gatekeeper (fix 1) (t_f5253e61) is blocked (needs_input)

Reason: FXL-65: the fix pass edited or deleted tests that exist on base (test/static-checks.test.js); a person must decide

Head the latest gates ran on (full sha): `247a115f729cd6f2a10a7922e04a96a88827cc69`

Host records for this load: gates x2, review x1, approval x0.

Fix passes: pass 1 (review)

Latest gates: passed True; missing ACs []

## Latest review (cost $4.231, decision {'blocking': ['F1'], 'blocking_unproven': [], 'notes': ['F2']})
- F1 [high, conf 75] tools/audit-source.mjs:28 The worker exception is only skipped when the caller passes the path 'src/main.js' as a new second argument. The existing one-argument call `auditSource(source)` now fails on the delivered src/main.js because of the new `/\bWorker\b/` pattern. To get the suite to pass, the change edited several exis
- F2 [medium, conf 60] src/main.js:254 Close file calls endWorker(), which terminates the worker. The design keeps the worker until the page itself is closed or Cancel is pressed. The ticket gives Close file only the empty state and the dropping of late answers; it does not end the worker.
- F1: proven=True (AssertionError: assertion failed) test `test/audit-source-one-arg.test.js > delivered src/main.js passes the one-argument source audit`

## To decide this block

base `1f47c5816180de17585727e4b85e46b1f08c3973`, first head `850e2fe389cc084d15061a7870a4b76dff82aef4`, head now `247a115f729cd6f2a10a7922e04a96a88827cc69`. Base test files the fix pass changed: `test/static-checks.test.js`.

### 1. Failing items of the first gates run
- none recorded (the fix pass came from the review)

### 2. The fix pass's diff of those files
```diff
diff --git a/test/static-checks.test.js b/test/static-checks.test.js
index 9016281..2fd581c 100644
--- a/test/static-checks.test.js
+++ b/test/static-checks.test.js
@@ -31,14 +31,14 @@ test('test_static_checks_ignore_comments_and_pass_delivered_sources', () => {
   expect(auditSource(readFileSync('index.html', 'utf8'))).toHaveLength(0);
   const files = sources('src');
   expect(files.length).toBeGreaterThan(0);
-  for (const file of files) expect(auditSource(readFileSync(file, 'utf8'), file), file).toHaveLength(0);
+  for (const file of files) expect(auditSource(readFileSync(file, 'utf8')), file).toHaveLength(0);
 });
 
 test('test_static_checks_src_json_imports_rejected', () => {
   expect(auditSource(`import data from './dictionary/fix42.json' with { type: 'json' };`)).not.toHaveLength(0);
   expect(auditSource(`const data = import("./dictionary/fix44.json")`)).not.toHaveLength(0);
   expect(auditSource(`// import data from './dictionary/fix42.json'\n/* import('./x.json') */`)).toHaveLength(0);
-  for (const file of sources('src')) expect(auditSource(readFileSync(file, 'utf8'), file), file).toHaveLength(0);
+  for (const file of sources('src')) expect(auditSource(readFileSync(file, 'utf8')), file).toHaveLength(0);
 });
 
 test('test_static_checks_forbidden_js_imports_and_assignments_are_rejected', () => {
@@ -51,7 +51,7 @@ test('test_static_checks_forbidden_js_imports_and_assignments_are_rejected', ()
   for (const snippet of [`import data from './data.js'`, 'node.title === input', 'node.src == input', 'node.id => input']) {
     expect(auditSource(snippet), snippet).toHaveLength(0);
   }
-  for (const file of sources('src')) expect(auditSource(readFileSync(file, 'utf8'), file), file).toHaveLength(0);
+  for (const file of sources('src')) expect(auditSource(readFileSync(file, 'utf8')), file).toHaveLength(0);
 });
 
 test('test_static_checks_inline_html_code_and_attributes_are_rejected', () => {
@@ -84,7 +84,7 @@ test('test_static_checks_render_uses_only_safe_element_writes', () => {
   const source = readFileSync('src/render.js', 'utf8');
   // Also run the unchanged FXL-9 audit on the presentation entry point and renderer.
   expect(auditSource(source)).toEqual([]);
-  expect(auditSource(readFileSync('src/main.js', 'utf8'), 'src/main.js')).toEqual([]);
+  expect(auditSource(readFileSync('src/main.js', 'utf8'))).toEqual([]);
   expect(auditPage(readFileSync('index.html', 'utf8'))).toBe(true);
   expect(source).not.toMatch(/\bsetAttribute\b/);
   const writes = [...source.matchAll(/\.\s*(\w+)\s*=(?!=|>)/g)].map(match => match[1]);
@@ -239,7 +239,7 @@ test('test_static_checks_fix_modules_do_not_import_reader_core_or_page', () => {
 test('test_static_checks_source_discovery_includes_readers', () => {
   const files = sources('src');
   expect(files).toEqual(expect.arrayContaining(['src/readers/fix.js', 'src/readers/index.js']));
-  for (const file of files) expect(auditSource(readFileSync(file, 'utf8'), file), file).toHaveLength(0);
+  for (const file of files) expect(auditSource(readFileSync(file, 'utf8')), file).toHaveLength(0);
 });
 
 
@@ -254,6 +254,12 @@ const fileWorker = "new Worker(new URL('./worker.js', import.meta.url), { type:
 test('test_static_checks_worker_exception_is_single_and_main_only', () => {
   const allowed = `const worker = ${fileWorker};`;
   expect(auditSource(allowed, 'src/main.js')).toEqual([]);
+  for (const file of sources('src')) {
+    expect(auditSource(readFileSync(file, 'utf8'), file), file).toEqual([]);
+  }
+  const mainSource = readFileSync('src/main.js', 'utf8');
+  expect(mainSource).toContain(fileWorker);
+  expect(auditSource(mainSource, 'src/readers/main.js')).not.toEqual([]);
   for (const [source, path] of [
     [allowed, undefined], [allowed, 'src/worker.js'], [allowed, 'src/nested/main.js'],
     [allowed, 'main.js'], [allowed, 'src/readers/../main.js'],
```

### 3. The whole ticket's diff of those files
```diff
diff --git a/test/static-checks.test.js b/test/static-checks.test.js
index b347691..2fd581c 100644
--- a/test/static-checks.test.js
+++ b/test/static-checks.test.js
@@ -247,3 +247,44 @@ test('test_static_checks_worker_and_filework_respect_import_boundaries', () => {
   expect(moduleSpecifiers('src/worker.js')).toEqual(['./filework.js']);
   expect(moduleSpecifiers('src/filework.js').sort()).toEqual(['./analyse.js', './core.js', './pieces.js', './present.js']);
 });
+
+
+const fileWorker = "new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })";
+
+test('test_static_checks_worker_exception_is_single_and_main_only', () => {
+  const allowed = `const worker = ${fileWorker};`;
+  expect(auditSource(allowed, 'src/main.js')).toEqual([]);
+  for (const file of sources('src')) {
+    expect(auditSource(readFileSync(file, 'utf8'), file), file).toEqual([]);
+  }
+  const mainSource = readFileSync('src/main.js', 'utf8');
+  expect(mainSource).toContain(fileWorker);
+  expect(auditSource(mainSource, 'src/readers/main.js')).not.toEqual([]);
+  for (const [source, path] of [
+    [allowed, undefined], [allowed, 'src/worker.js'], [allowed, 'src/nested/main.js'],
+    [allowed, 'main.js'], [allowed, 'src/readers/../main.js'],
+    [`${allowed}\n${fileWorker};`, 'src/main.js'],
+    [allowed.replace('./worker.js', './another.js'), 'src/main.js'],
+    [allowed.replace("'module'", "'classic'"), 'src/main.js'],
+    ['new Worker(source)', 'src/main.js'], ['new window.Worker(source)', 'src/main.js'],
+    ['new (Worker)(source)', 'src/main.js'],
+  ]) expect(auditSource(source, path), `${path}: ${source}`).not.toEqual([]);
+  const html = readFileSync('index.html', 'utf8');
+  expect(html.split('\n')[3]).toBe(`  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; form-action 'none'">`);
+  expect(auditPage(html)).toBe(true);
+});
+
+test('test_static_checks_file_policy_rejects_forbidden_apis_in_all_source_paths', () => {
+  for (const path of ['src/main.js', 'src/worker.js', 'src/readers/fix.js']) {
+    for (const snippet of [
+      'new SharedWorker(url)', 'navigator.serviceWorker.register(url)', 'importScripts(url)',
+      'fetch(url)', 'new XMLHttpRequest()', 'new WebSocket(url)', 'new EventSource(url)',
+      'navigator.sendBeacon(url)', 'new FileReader()', 'URL.createObjectURL(blob)',
+      'localStorage', 'sessionStorage', 'indexedDB', 'document.cookie', 'cookieStore',
+      'caches', 'openDatabase', 'navigator.storage', 'node.style = a', 'node.value = a',
+    ]) {
+      const source = path === 'src/main.js' ? `${fileWorker};\n${snippet}` : snippet;
+      expect(auditSource(source, path), `${path}: ${snippet}`).not.toEqual([]);
+    }
+  }
+});
```

### 4. Files the fix pass touched
```
 test/static-checks.test.js | 16 +++++++++++-----
 tools/audit-source.mjs     |  9 ++++++++-
 2 files changed, 19 insertions(+), 6 deletions(-)
```

### 5. Latest gates record
passed **True**; missing ACs []; new tests 16, valid 16; lint True; pass_to_pass True.
Mutation: no counts; error: stryker wrote no report (exit 1): Item.execute (file:///srv/lab/agent-harness/deps/fix-lens/node_modules/@stryker-mutator/core/dist/src/concurrent/pool.js:34:28) at async file:///srv/lab/agent-harness/deps/fix-lens/node_modules/@stryker-mutator/core/dist/src/concurrent/pool.js:71:13 { innerError: un
