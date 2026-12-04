# Agent Delivery Harness - Update 4 December 2026: FIX Lens phase 3, opening log files

## Summary

Since the pilot results of 1 December, the harness has built phase 3 of FIX Lens: the tool now opens log
files as well as a paste, up to 500,000 messages or 1 GB, one file or several, plain or gzip. That was
ten tickets (FXL-61 to FXL-70), one at a time and in order, each designed and approved before its
tickets were cut. Nine were planned; the tenth (FXL-70) was cut when the hidden tests caught one miss in FXL-69. All 942 hidden tests now pass on the built code, and no ticket needed a person to change product code.

The tickets were bigger than in the pilot: a file reader in pieces, a background worker, a page that drives
it, then several files and gzip. Each one was checked against hidden acceptance tests the implementing
agents never see, which now number 942, and in a real browser on a 500,000-message log.

## Results

| Ticket | What | Time | Fix pass | Stopped for a person | Claude review at list price | Hidden tests on main after it |
|---|---|---|---|---|---|---|
| FXL-61 | Read a log in 4 MB pieces | 48 min | no | yes: the review runner failed and was retried | $1.14 | 823 of 823 |
| FXL-62 | Messages as compact core records | 88 min | no | yes: the ticket conflicted with an existing test; the narrow change was allowed by a recorded decision | $1.30 | 838 of 900 (rest not built yet) |
| FXL-63 | A view worked out without the whole page | 36 min | no | no | $1.34 | 853 of 900 (rest not built yet) |
| FXL-64 | The file work in a worker | 72 min | no | yes: the review runner failed and was retried | $1.29 | 877 of 900 (rest not built yet) |
| FXL-65 | Files on the page | 74 min | yes, after the review | yes: the fix pass changed an existing test; approved by a recorded decision | $8.46 | 895 of 900, then 900 of 900 after five hidden tests were made steady |
| FXL-66 | Later pages in good time; the worker kept | 31 min | no | no | $1.25 | 905 of 906, then 906 of 906 after one timing test was made steady |
| FXL-67 | Several files as one log | 55 min | no | yes: one timing test held the queue (see below) | $1.41 | 921 of 942 (rest not built yet) |
| FXL-68 | Gzip | 88 min | no | yes: a test I had retired was not on the retired list (see below) | $1.16 | 933 of 942 (rest not built yet) |
| FXL-69 | Several files on the page | 42 min | no | no | $4.06 | 941 of 942 |
| FXL-70 | The File filter hides malformed messages, as every filter does | 21 min | no | no | $1.74 | 942 of 942 |

Billed model spend for FXL-61 to FXL-66 was about $1.19 (planning and implementation ran on the Codex plan;
triage, review finding and the scribe on Qwen and DeepSeek). For FXL-67 to FXL-70 it was about $0.45, and the Claude reviews came to $8.37 at list price.

## In a real browser

Measured in headless Chromium on 4 cores with a generated log of 500,000 messages (83 MB):

| Measure | Step 1 (one file) | Step 2 |
|---|---|---|
| First page on screen | 25.2 s | 20.8 s |
| Next page, a picked order | 1.9 to 2.1 s | 0.34 to 0.41 s; 0.91 s |
| The page answers while a file is read | theme switch in 1 to 11 ms | longest frame 17 ms, none over 100 ms |
| Cancel | 0.04 s | 0.02 s |
| Requests to any other site | none | none |

## What went wrong and how it was caught

| What happened | How it was caught | What changed |
|---|---|---|
| The review runner failed twice for reasons outside the ticket (FXL-61, FXL-64) | The queue stopped instead of guessing | Retried by a recorded decision; an automatic retry is recommended |
| A ticket asked for something an existing test forbade (FXL-62) | The implementer stopped and asked | The narrow change was allowed by a recorded decision |
| Hidden tests failed on the build machine but not elsewhere (FXL-65, FXL-66) | The queue held on the regression | Five timing-sensitive hidden tests, and one of mine that was wrong, were made steady; nothing in the product was at fault |
| Mutation testing crashed on five tickets (FXL-64, FXL-65, FXL-67, FXL-68, FXL-69) | The evidence shows no mutation result | Report-only for now; making a crash fail the gate is recommended |
| A hidden test that draws 450 messages ran past five seconds on a busy build machine (FXL-67) | The queue held on the regression | Reproduced elsewhere, where it passed; given 60 seconds by a recorded decision |
| A hidden test I retired on purpose was missing from the retired list (FXL-67, FXL-68) | The queue held on it as a regression | My mistake; recorded as retired by a decision |
| With only the File filter set, malformed messages still showed (FXL-69) | One hidden test failed; the reviewer had noted it as not blocking | FXL-70, a one-line fix, 942 of 942 |
| Later pages of a large file were slow (about 2 s) | The real-browser check after step 1 | FXL-66 keeps what does not change between pages: a next page now takes 0.34 to 0.41 s |

Step 2 in the same browser on the built code: one gzip file of the same log (8.3 MB) shows its first page in 21.2 s; the log split into three files, one of them gzip, given out of order, is put in time order and shows its first page in 22.8 s; the File filter answers in 0.64 s; moving a file with Later reads the set again in 21.8 s.

## Limits and open items

- Still one product, one supervisor.
- Hidden tests that measure time are sensitive to the build machine's load; they now take the best of
  several runs.
- Drawing a page of 200 messages blocks the page for about 0.3 s; that is for a later step.
- FIX Lens has not yet been tried on real FIX logs from support, and it is not deployed.
- Network captures (`.pcap`) are not read.
- Two minor review notes on FXL-69 are left as they are: which files Read the other files drops when two files share a name and size, and how a repeated name is numbered when a file is already called `name (2)`.
