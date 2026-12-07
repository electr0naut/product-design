+++
key = "FXL-78"
title = "The presentation, the drawing and the file work take their texts from the two sets"
rank = 78
blocked_by = ["FXL-77"]
labels = []
+++
Technical design sections 74 and 75. PRD AC-158, AC-160.

As FXL-77, for the modules that prepare and draw the page and for the worker's side of reading files. Change
neither `src/i18n/en.js` nor `src/i18n/es.js`.

| Module | Uses the entries named |
|---|---|
| `src/present.js` | `present.*` |
| `src/paging.js` | `paging.*` |
| `src/render.js` | `render.*` |
| `src/filework.js` | `filework.*` |

Rules:

- The rules of FXL-77 hold: a text is asked for when it is made; each entry is used whole; FIX names, event
  names, ids, classes and rule ids are not translated; numbers and sizes are written as today.
- Each module imports `t` and `tn` from `./i18n/index.js` itself.
- The reader's nouns are data: `present.total`, `present.shownOf`, `present.noMatch` and `paging.items` take
  the reader's noun as a value, as today's code does. The page lines of the sessions, the orders and the
  symbols use `paging.sessions`, `paging.orders`, `paging.symbols` and their `Shown` forms. `pageLabel`
  writes the noun it is given with a capital first letter, as today, and its default noun is
  `paging.messages`.
- Two pairs of entries have the same English and different Spanish. The columns `First` and `Last` of the
  sessions table are `render.first` and `render.last`; the pager buttons `First` and `Last` are
  `render.pageFirst` and `render.pageLast`.
- Every join, space and punctuation mark between entries stays the one of today's English (`; `, ` · `,
  `, `, `<caption>: <note>`).
- `src/present.js` must not depend on the language where it reads a text made by another module: taking the
  title out of a message label (`Message 12: NewOrderSingle`), telling `not answered in this log`, telling
  an unknown value. In Spanish the card title of message 12 is `NewOrderSingle`, not `Mensaje 12: ...`.
- The order list sorted by state sorts by the state text shown, in the language shown.
- File work: an `open` message may carry `language`. `src/filework.js` calls `setLanguage(message.language)`
  for every `open` (a missing one means English) before it reads anything. Its refusals, its error places
  (`... at line 3, column 14`, `... at b.log, line 3, column 14`), its empty text and its other texts come
  from `filework.*`; an error is placed from its parts, not by rewriting the English words. The empty text
  of a file is `filework.empty` and the name of a set of files in `ready.file` is `filework.files`, as today.
- The `step` of a `progress` message is not a text: it stays exactly the value it is today in every language
  (`Reading`, `Reading <file name>`, `Sessions`, `Orders`, `Preparing the page`, `Searching`). The page
  turns it into text in FXL-79.
- `src/main.js` and `index.html` are not changed by this ticket.

Acceptance criteria
- AC1: With no language set, and after `setLanguage('en')`, `present`, the page lines, what `draw` and
  `render` put on the page, and every answer of the file work are exactly today's.
- AC2: After `setLanguage('es')`, `present` gives Spanish for the summary strip, the trading summary's
  notes, the filters, the session choices, the order banner and list, the card titles and notes, and the
  page lines; `draw` shows the Spanish column heads, pager buttons, `Todos`, `Solo mensajes con incidencias`,
  `Quitar filtros`, `Mostrar todos los mensajes` and `sin incidencias`.
- AC3: In Spanish the card title of a message is its message type name, and a test request not answered is
  still marked as such.
- AC4: An `open` with `language: 'es'` makes the file work answer in Spanish (a refused capture, a file that
  is not text, a damaged gzip, a log with no FIX message, an error with its line and column); a later `open`
  without `language` answers in English.
- AC5: The `step` values of `progress` messages are the same in both languages.
- AC6: Every existing test passes unchanged.

Files expected to change: `src/present.js`, `src/paging.js`, `src/render.js`, `src/filework.js`, and tests.
