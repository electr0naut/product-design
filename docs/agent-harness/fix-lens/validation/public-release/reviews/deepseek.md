# DeepSeek review: the parsers

- Model: deepseek-flash, Hermes profile `reviewer`, run by Ubay Gonzalez on the VM on 2026-12-10
  (session `local-0dbc821f...`, 4 min).
- Request: `requests/landed-fxl-86/deepseek-parsers.md` (the landed code of FXL-86).
- Raw answer: `/tmp/gate/deepseek-parsers.out` on the VM, pasted into the review session in full: 3 findings,
  4 questions, and a list of what it found sound (every regular expression linear; every loop advances;
  the gzip feed bounded). This file is the triage. All measurements below are on the landed code of FXL-86,
  in Node 22 unless said; none was made in a browser except D3.

| # | DeepSeek's finding and rating | Reproduced | Triage |
|---|---|---|---|
| D1 | Delimited text: bytes and rows are limited, cells are not. 9,000 rows of 1,000 empty cells, 9 MB (high) | yes: the reader alone takes 2.0 s and 652 MB; 1,000 rows take 0.3 s and 141 MB. On the pasted path this is the page's own thread | **medium**: inside both limits; a hold of seconds and a large heap, a crash on a small device. To fix: a limit on cells |
| D2 | One message of millions of tiny fields: the bytes are limited, the fields are not (high) | yes, and worse on the file path, which DeepSeek could not see. Pasted, 2,500,000 fields (10 MB): the reader alone 9.4 s and 1.4 GB. As a file: 10 MB gives 8.9 s and 2.4 GB; 40 MB in one message gives 42 s and 5.3 GB; a line may be 256 MiB. The same fields spread over messages of 250: 10 MB gives 4.3 s and 0.6 GB, 40 MB gives 21 s and 2.0 GB, so what is kept grows with the fields (about 200 bytes each), not only with the messages | **medium, close to high**: a file of 40 MB that passes every limit needs more memory than a worker has. The earlier report listed "one pasted message of 600,000 fields takes about 3 s" as known and left it; that was an under-rating. To fix: a limit on the fields of a message and on the fields of a log; the numbers are the owner's |
| D3 | A gzip file of many empty members builds one decompressor for each (medium) | yes in headless Chromium, on the release: 2,000 members 0.26 s; 20,000 2.2 s; 100,000 (2 MB) 14 s; linear, about 0.14 ms a member. In Node the engine reads the members in one stream (20,000 in 0.5 s). The read is in the worker, so the page answers and Cancel ends it, which DeepSeek could not see | **low**: a slow read that can be cancelled. To fix: a limit on members |
| DQ1 | Is the expanded size of gzip limited? | yes since FXL-84 (refused while it expands past the limit); tested | closed |
| DQ2 | A price with a fraction of millions of digits | yes: `31=0.` and 5,000,000 digits, a file of 5 MB: 4.0 s to read and 4.7 s more for every view; 1,000,000 digits 0.6 s and 0.6 s; linear | **low**. To fix: a limit on the length of a value read as a number |
| DQ3 | An over-limit paste is split before it is refused | known, G19; in the fix round to come (FXL-87) | open as G19 |
| DQ4 | Many files opened together are each read once before the total is checked | not measured | to be measured with the re-checks |

Two of the three reviews by other laboratories that looked at input (OpenAI and DeepSeek) found a limit
missing on a count that the byte limit does not bound. After D1, D2, D3 and DQ2 the counts with a limit are:
bytes, messages, line length, fields of a card, findings, rows of a page, filter entries; without one:
cells, fields of a message, fields of a log, gzip members, digits of a number.
