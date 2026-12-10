# Qwen review: supply chain, the build and the headers

- Model: qwen3.7-plus, Hermes profile `triage`, run twice by Ubay Gonzalez on the VM on 2026-12-10.
- Request: `requests/landed-fxl-86/qwen-build-headers.md` (the landed code of FXL-86 and its release folder).
- The first run gave working notes that stopped at their point 54 with no list of findings. The second run
  (session `local-2e977b17...`, 6 min 18 s) gave the answer in the format asked: 8 findings and 4 questions.
  Both were pasted into the review session in full; the raw output is `/tmp/gate/qwen-build-headers.out` on
  the VM. This file is the triage of the second run; the first added nothing to it.

| # | Qwen's finding and rating | Checked | Triage |
|---|---|---|---|
| Q1 | `SHA256SUMS` vouches for the folder it lies in: whoever can write the folder can write it again (medium) | True of the file alone. Design section 77 already has the anchor: the `SHA256SUMS` of the approved release is kept in this repository with the report, and after the upload every file of the public address is compared with that copy, not with the uploaded one | low, closed by the procedure; the report must name the commit that holds the copy. No signature is added |
| Q2 | Neither Node nor jsdom is pinned, and the build tool's own hash is recorded nowhere (medium) | True: the product repository has no `package.json`, lock file or `.nvmrc`. The release builder uses Node's own modules only and copies bytes, so its output does not depend on jsdom; the audit and the tests do | low; the report records the commit of the trusted main (which fixes `tools/`), the Node version the release was built with, and that a second build on another machine gave the same `SHA256SUMS` |
| Q3 | The builder has no mode that refuses sources differing from a published list (low) | True | note; the release is built from one named commit and compared afterwards |
| Q4 | `tools/build-dictionary.mjs` does not check the vendor files against the commit `SOURCE.md` names (low to medium) | True. A test rebuilds the dictionary and compares it with the committed one, so a vendor file changed without a rebuild fails; a vendor file changed and rebuilt shows in review only as a diff | low; to fix: the hashes of the vendor files are recorded and checked |
| Q5 | Integrity values cover the stylesheet and the entry module only (note) | Known, design section 77 row 5 | note |
| Q6 | The policy of the `meta` tag is weaker than that of `_headers`, and the audit pins the weaker one (low) | True; on Cloudflare Pages both apply. Served without `_headers` (a mirror, a local copy) the page has the weaker one | low; to fix: the `meta` policy names the same sources as the header (a `meta` policy cannot carry `frame-ancestors`) |
| Q7 | One rule for every path; nothing tighter for the worker (note) | Sound as it is | note |
| Q8 | `Cross-Origin-Embedder-Policy: require-corp` holds only while everything is same-origin (note) | Sound as it is | note |

Questions asked, and the answers:
- Can a stolen Cloudflare token replace a deployment? The account is the owner's, upload is by hand, no token
  is created for this project. To be confirmed when staging is set up.
- Is the `SHA256SUMS` published somewhere else? Yes, in this repository (Q1).
- Is the audit run on the release folder? Not today: on the source tree. The builder copies bytes and the
  folder is compared with the tree by hash; to be added to the gate's checks as one command.
- Is the vendor directory pinned? Only by the commit named in `SOURCE.md` (Q4).

To fix before the release: Q4 and Q6 (one small ticket). Q1 and Q2 are closed by what the report records.
