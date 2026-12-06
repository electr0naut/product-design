+++
key = "FXL-71"
title = "Search a pasted log by text, tag=value or message number"
rank = 71
blocked_by = ["FXL-70"]
labels = []
+++
Technical design sections 68 and 69, the paste path. PRD AC-120 and AC-061.

`src/filters.js` gains two exports, `parseQuery(text)` and `matches(query, text, number)`, as section 68 says
(no DOM, no file access, no new module). `prepareView` in `src/present.js` takes `view.search` and
keeps only the valid messages that match, after the other filters. The search is then a filter like the
others. It narrows the timeline, the cards, the order list, the trading summary and the counts. While it is
set, malformed messages are not shown. On the paste path the text of a message is the pasted text from the
candidate's start to its end. Every SOH byte, `^A` and `<SOH>` in it reads as `|`.

On the page itself (`index.html`, just before `#summary`; `render` does not draw it): a `form#search-form`
with a label `Search`, the input `#search` (type `search`, `maxlength` 200, placeholder
`text, tag=value or #number`) and a button `#find` with the text `Find`. Submitting the form (Enter or `Find`)
sets the search; an empty box removes it. `Clear filters` and a new log remove the search and empty the box.
The box is disabled while no log is shown. `view.search` is absent until a search is set. Setting or clearing
a search goes back to the first page.

Acceptance criteria
- AC1: `parseQuery` gives null for empty or blank text; `{kind: 'number', number: 12}` for `#12`;
  `{kind: 'field', tag: 55, value: 'VOD.L'}` for `55=VOD.L`; `{kind: 'text', text}` for anything else,
  including `#12a`, `=5`, `55=` and `12`. Text is trimmed.
- AC2: A text search finds a message whose text holds it, without ASCII case: `vod.l` finds `55=VOD.L`.
  `|35=d|55=vod.l|` (a text query) finds a message whose two fields are adjacent, whether it is delimited by
  SOH, `|`, `^A` or `<SOH>`; `35=D|55=VOD.L` (a field query) finds the same message, case included.
- AC3: `55=VOD` does not find `55=VOD.L`, `155=VOD` or `55=vod`; `55=VOD.L` finds the field anywhere in the
  message, inside a repeating group too.
- AC4: `#7` finds message 7 and nothing else; a number past the end finds nothing and the page says
  `No messages match the current filters.`
- AC5: With a search set, the summary strip says `N of M messages`. The pages count only the messages found,
  and malformed messages are not shown. The order list and the trading summary cover only the messages
  found. Combined with another filter, both apply.
- AC6: `Clear filters` removes the search and empties the box; every message, malformed ones included, is shown
  again at its place.
- AC7: Every existing test passes unchanged.

Files expected to change: `src/filters.js`, `src/present.js`, `src/render.js`, `src/main.js`, `index.html`, and tests.
