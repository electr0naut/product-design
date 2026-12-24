# FIX Lens phase 3 step 1: measured in a real browser (2026-12-03)

Landed code at FXL-65 (trusted main `247a115`), served locally; headless Chromium in a throwaway container,
4 cores. A generated log of 500,000 messages (83.3 MB: orders, each with its acknowledgement and fill).
Scripts: `check.cjs` and `split.cjs` in the reviewer's scratch folder (not kept).

| Figure | Limit | Measured |
|---|---|---|
| First page on screen after choosing the file (AC-123) | 60 s | 25.2 s |
| Theme switch while reading (AC-110) | 200 ms | 1 to 11 ms |
| Longest gap between frames while reading (AC-110) | 200 ms | under 100 ms |
| Next page (AC-123) | 2 s | 1.93 s, 2.14 s |
| Picking an order (AC-123) | 2 s | 1.94 s |
| Cancel while reading back to the empty page (AC-109) | 1 s | 0.04 s |
| Close file | empty page | empty page, paste enabled |
| Requests to any other origin (AC-107) | none | none (84 requests, all the page's own) |
| Page errors | none | none |

Where a later page's time goes: the worker answers in 1.3 to 1.8 s, the page draws in 270 to 330 ms. In
the worker, `prepareView` works out the order groups, a map of every message, the summary figures and the
trading summary from the whole log for every question. A reference build that keeps those per result
answers a later page in about 0.37 s in Node (2.5 s today) with every existing test passing. That is
FXL-66, with the worker kept until Cancel as section 57 says (FXL-65 ends it on Close file).

Not measured: a log with many findings, logs with long messages, other browsers, memory (the page's own heap
is 5 MB; the worker's cannot be read).

Drawing a page holds the page for 270 to 330 ms. AC-110 asks for 200 ms while a log is being read, which
holds; while a page is drawn it does not. That is for step 3 (paged lists) to weigh.
