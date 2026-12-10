# Qwen review: supply chain, the build and the headers

- Model: qwen3.7-plus, Hermes profile `triage`, run by Ubay Gonzalez on the VM on 2026-12-10.
- Request: `requests/landed-fxl-86/qwen-build-headers.md` (the landed code of FXL-86 and its release folder).
- Raw answer: `/tmp/gate/qwen-build-headers.out` on the VM, lines 1425 to the end, pasted into the review
  session in full. This file is the triage, not a copy.

The answer is the model's working notes, file by file, and ends at its point 54 without the list of findings
in the format asked for. It gives no way to reproduce anything and names nothing above a note. It went
through `tools/build-release.mjs`, `tools/audit-source.mjs`, `tools/build-dictionary.mjs`, `index.html`, the
release's `index.html`, `_headers`, `404.html` and `SHA256SUMS`, and found each header and each directive of
the policy correct.

| # | Point | Triage |
|---|---|---|
| Q1 | The policy of the `meta` tag (`default-src 'self'`) is looser than that of `_headers` (`default-src 'none'`) | note; both apply and the stricter governs; the `meta` one is what is left if the page is served without `_headers` |
| Q2 | `src/worker.js` and the modules it imports carry no integrity value: a worker cannot have one | note, known; they are in `SHA256SUMS`, compared after upload |
| Q3 | `SHA256SUMS` is not signed: whoever can change the release folder can change it | note, known; the comparison is against the copy kept in the repository, not the uploaded one |
| Q4 | `tools/build-dictionary.mjs` does not check the vendor files against the commit named in `SOURCE.md` | note; the generated files are in the reviewed tree and in `SHA256SUMS` |
| Q5 | `stripComments` of `tools/audit-source.mjs` works by regular expression and can drop code that follows `//` inside a string or a regular expression literal | note; the audit is an aid to review, and hiding code from it needs a commit to the repository. To be looked at with the re-checks |
| Q6 | `404.html` has no `meta` policy of its own | note; the `/*` rule of `_headers` covers it; to be confirmed on staging |
| Q7 | File names carry no content hash, so an old module could be served from a cache next to a new page | note; to be confirmed on staging with the cache headers Cloudflare Pages sends |
| Q8 | The Cloudflare account is the single point of failure of the hosting | known; the owner's account, direct upload only |

Nothing here changes the code. Q6 and Q7 are added to what the staging scans check.
