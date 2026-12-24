# The OpenAI review, tried finding by finding (2026-12-08)

By a verifying session of the reviewer (Claude), on the reviewed tree (FXL-80) and on the reference build of
the fix round as it stood (FXL-81 to FXL-85, first version). Headless Chromium on the release served with
its headers, and Node on the modules; 4 cores, 16 GB. Scripts and raw output: `verify-openai/` in the
session scratchpad. Condensed from its report by the reviewing session. Not tested: Firefox, Safari, a
machine with less memory, the crash files as gzip, Cloudflare Pages itself.

| # | Reviewed tree | Known or new | Reference build (first version) | Severity | Smallest fix |
|---|---|---|---|---|---|
| O1.1 | reproduced: a 10.3 MB paste of 10,000 ordinary messages holds the page 1.1 to 1.5 s; a language change decodes it again (2.3 s) | cause of G2 to G5 on a paste | same | low by itself | none here; bound the slow paths |
| O1.2 | reproduced. Growing line: G7. New: all candidates of a line are made before the count is checked: a 500 MiB line of smallest messages (1.27 MB gzip) crashes the tab after 44 s; a 256 MiB line makes 10,324,441 candidates, 24 s, 3.7 GB, then is refused | G7 and new | lines over 256 MiB refused in 2 s; the 256 MiB line unchanged (24 s, 3.7 GB) | medium, low after the line limit | `splitMessages` stops one past the budget left |
| O1.3 | reproduced: session notes and pair rules are built and drawn for all sessions: a 35.8 MB file of 500,000 messages draws 500,000 notes and 250,000 rules (1,266,149 elements); the page stops 29 to 31 s on opening and on every page change, 8.5 GB | G3, G2, and new | not fixed. And G2 only partly: 200 messages of 2,000 fields (2.8 MB pasted) draw 400,000 rows, 16.9 s, 6.3 GB | medium | notes and rules for the shown page of sessions only; one budget of field rows per page |
| O1.4 | reproduced: the worker lives on after Close file, still holds the analysis and finishes work in progress; Cancel does end it | new | same | low | end the worker in the Close handler |
| O1.5 | **refuted**: two files of one name are listed as `fix.log` and `fix.log (2)` and each entry shows its own file | - | - | none | none |
| O1.6 | reproduced: opening the first file makes 30 requests for the worker's modules (3 reach the server with a cold cache); a language change with a file open 30 more; with a host that makes browsers revalidate, all 30 reach it each time. No body, nothing of the log | new | same | note | start the worker when the page loads and keep it over a language change |
| O1.7, O3.3 | true: a changed `src/render.js` or `src/worker.js` runs with no error; a changed `src/main.js` is blocked | process | same | note | compare the served bytes with the `SHA256SUMS` kept in the repository after each upload (already the plan) |
| O1.8 | true: G13, and no referrer meta | G13 and new | partly | note | `<meta name="referrer" content="no-referrer">` |
| O2.1 | reproduced: an over-limit paste is refused only after the copy and the split: 50 MiB 2.4 to 4.4 s in the handler, 200 MiB 8 to 15 s; then the tab draws again after 8 to 34 s, or not in 900 s, or crashes (200 MiB with no line ends) | new, next to G11 | same | low: the reader has to paste 50 to 200 MB himself | refuse on the byte count without counting candidates |
| O2.2 | partly: one limit holds across the files (1 GiB, 500,000 messages). Not bounded: 4 MiB kept of every gzip file before the scan: 1,000 files 4.4 GB, 2,000 files 8.4 GB | new | same | low | refuse when the probed bytes pass the byte limit |
| O2.3 | reproduced: 10 MB pasted give 10,000,000 cells (0.6 GB, 1.5 s); the reviewed tree is asked to draw up to 10,000,000 rows (no answer in 300 s) | G2 by the other reader | 400,000 rows a page, 9 s | medium, low after the caps | the page budget of O1.3 |
| O2.4 | reproduced: the first physical line is shown as a valid row with Note `first line` | new | same | low, correctness | join physical lines while a quote is open |
| O2.5 | reproduced: the second file is left out and the page says nothing (the worker sends the names, the page never reads them) | new | same | low, correctness | say which files were left out as repeats |
| O3.1 | reproduced. First half is G4. Second half: 10,000 fills with a wrong AvgPx keep 49,995,000 source numbers (515 MB); a 5.8 MB file of 40,000 such fills crashes the tab in 18 s. With a right AvgPx the time is still quadratic (160,000 fills 118 s in the worker) | G4 and new | first half fixed; second half not (crash in 16 s) | medium | keep the ten numbers a finding names and a count; build them only when a finding is written |
| O3.2 | reproduced and worse than G6 says: with requests of differing ranges 10,000 pasted messages hold the page 6.3 s; a 3.5 MB file of 40,000 crashes the tab after 157 s | G6 | only equal ranges fixed; differing ranges not (7.3 s; crash after 158 s) | medium | keep the answers of a stream once, as merged runs; no entry per answer per request |
| O3.4 | reproduced: stray files under `src` are published and listed; no test notices | new | same | low | the builder compares `src` with a written list and fails on a difference |
| O3.5 | reproduced: `asked 5 to 7; not answered 5-7` | new | same | low, correctness | clip the GapFill to the request |
| O3.6 | reproduced: two orders become one row `A · B`; a News message does it too | new | same | low, integrity | a message that is not an order message joins an order but does not join two |
| O3.7 | reproduced: the trade summary shows 0 bought, the order list 1 filled at 5 | new | same | low, correctness | one pass in log order |
| O3.8 | reproduced: order row `Filled`, filled 1 of 10, no finding on the row; both cards say the execution is repeated | new | same | low, integrity | a report the walk leaves out does not give the state |
| O3.9 | reproduced: both Logouts counted one way, the session not marked clean, no rule offered | new | same | note, correctness | where both CompIDs are equal, tell the direction by the whole sender end |
