+++
key = "FXL-69"
title = "Several files on the page: the file list, its order, the file on each card, the File filter"
rank = 69
blocked_by = ["FXL-68"]
labels = []
+++
Technical design sections 63 and 65 (AC-113, AC-114, AC-117, AC-118), the page side of step 2. FXL-67 and
FXL-68 made the worker read a set of files, gzip files among them, and answer `order`. This ticket shows the
set on the page.

This ticket changes `index.html`, `styles.css`, `src/main.js`, `src/render.js`, `src/present.js`, and
`src/filework.js` only as far as it must give `present` each message's file, and their tests, below.

**Opening.** Every file chosen or dropped at once goes to the worker in one `open { files }`, in the order
given, each file as it is. The notice `FIX Lens reads one file at a time for now` goes. While the set is
read, `#file-label` says `<name>, <size>` for one file, as today, and `<n> files, <size of all>` for more
(`3 files, 3.5 MB`). On `ready`, `#file-label` says `<file>, <size>, <messages>` from `ready`, as today
(`3 files, 3.6 KB, 7 messages`).

**The list of files (`#files`).** A new `<ol id="files">` in the input panel, after `#file-line`. It is
shown only when the set that is ready has more than one file; with one file the page is as in step 1. One
`<li>` per entry of `ready.files`, in that order. Each holds a `<span>` with the text
`<name>, <size>, <messages>, <first> to <last>`, size and messages written as in the file line,
`first` and `last` as the worker gives them and `-` when there is none
(`a.log, 1.5 KB, 1 message, 20261202-09:00:05 to 20261202-09:00:05`), then a button `Earlier` (not on the
first row) and a button `Later` (not on the last row). Names are text, never markup.

**Changing the order.** Pressing `Earlier` or `Later` on a row of a set that is ready swaps that row with
the one before or after it and posts `{ type: 'order', order }`: the indexes of the rows of the last
`ready.files` in the new order (`Later` on the first of three rows posts `[1, 0, 2]`). Then, as for a file
opened: the results are cleared, progress and Cancel show, the list and Close file are hidden, and the
paste stays locked. Answers to pages asked before are not drawn. On `ready` the list is drawn again in the
new order and the first page of a new view (no filter, no picked order, page 1) is asked. Cancel while the
set is read again ends the worker and empties the page, as for a file. Session rules are dropped; when at
least one was set, `#file-note` says `Session rules were cleared because the order of the files changed`
until the page is next left or the order changed again; when none was set, nothing is said.

**A damaged gzip file.** On a `refused` with `damaged: true`, the page empties and shows the reason in
`#file-note`, as for any refusal. When `others` is more than 0, a new button `#read-others`
(`Read the other files`, after `#file-note`) shows; pressing it opens the files last chosen without the
damaged one (the file with that name and size), in the order they were chosen, as a new set. The button is
hidden by every other way the page changes (another file opened, Close file, Cancel, another refusal).

**The file on each card.** With more than one file, every card, valid or malformed, has right after its
header a `<p class="card-place">` with `<file>, line <line>`: the file the message's first byte is in and
its line in that file, the line written with thousands separators (`a.log, line 1,501`). With one file, and
for a paste, cards have no such element and the data `present` gives for a card is as today.

**The File filter.** With more than one file the filters have one more select, labelled `File`, after the
others. Its choices are `All` and then one per file in the order read. A name that is in the set more than
once is shown as `<name> (2)`, `<name> (3)` for its later files, in the filter and on the cards. Choosing a
file narrows the messages to those of that file and combines with the other filters as they combine with
each other (US-009); the view posted has `filters: { file: '<choice>' }`. With one file, and for a paste,
there is no `File` filter.

Acceptance criteria
- AC1: Several files chosen or dropped are posted together in one `open`, in the order given; the label
  names the set while it is read.
- AC2: With more than one file the list shows each file's name, size, messages and times, with `Earlier`
  and `Later` where a file can move; with one file there is no list.
- AC3: `Earlier` and `Later` post the new order and the page reads the set again from a new start; Cancel
  works as for a file.
- AC4: Session rules are cleared when the order changes, with the note only when a rule had been set.
- AC5: A damaged gzip file shows its reason and, when there are other files, `Read the other files`,
  which opens them without it.
- AC6: With more than one file each card names its file and line; the `File` filter narrows to one file,
  with names told apart when a name is there twice.
- AC7: With one file and for a paste, the page, the cards and the filters are exactly as in step 1.
- AC8: Every existing test passes without being changed, except tests that expect the notice
  `FIX Lens reads one file at a time for now`, which are removed, and tests that compare a whole `ready`
  message or a whole `open` message exactly, which change only as far as needed. No other test is changed
  or removed.
