+++
key = "FXL-85"
title = "The page's own policy"
rank = 85
blocked_by = ["FXL-84"]
labels = []
+++
Technical design section 84. PRD AC-187.

One small thing the security review left. It does not change what the page does.

**The policy in the page.** `index.html` carries a policy of its own for the case that the page is served
without the headers of the release. It gets the two directives the header policy already has. Line 4 of
`index.html` becomes:

```
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">
```

It stays the first element of the head, once. `cspValue` in `tools/audit-source.mjs` becomes the same value,
so that the audit accepts this policy and no other:

```
default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'
```

Nothing else in `index.html` changes. `tools/build-release.mjs` does not change: the release's page carries
the new policy because it is made from `index.html`, and the nine headers are as they are.

**Existing tests.** Two existing tests hold the old value. This ticket changes exactly these two lines, and
no other line of an existing test. This is the owner's written permission for them.

In `test/page.test.js`:

```
-  expect(csp[0].getAttribute('content')).toBe("default-src 'self'; connect-src 'none'; form-action 'none'");
+  expect(csp[0].getAttribute('content')).toBe("default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
```

In `test/static-checks.test.js`:

```
-  expect(html.split('\n')[3]).toBe(`  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; form-action 'none'">`);
+  expect(html.split('\n')[3]).toBe(`  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">`);
```

Acceptance criteria
- AC1: The policy of `index.html` is the value above, in the one `meta` that is the first element of the
  head; `auditPage` accepts the page, and refuses it with the old value, without `object-src 'none'`, or
  without `base-uri 'none'`; `node tools/audit-source.mjs` exits 0.
- AC2: The page of a built release carries the same policy, and `_headers` is, byte for byte, the block of
  the nine headers as before.
- AC3: `test/build-release.test.js` is not changed, and it still fails when any one of the nine header
  values is changed in `tools/build-release.mjs` (it does today; this is only a guard).
- AC4: Every existing test passes; the only changes to existing tests are the two lines above.

Files expected to change: `index.html`, `tools/audit-source.mjs`; `test/page.test.js` and
`test/static-checks.test.js` (one line each).
