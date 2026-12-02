+++
key = "FXL-62"
title = "The view split from the drawing"
rank = 62
blocked_by = ["FXL-61"]
labels = []
+++
Today `render(result, view, handlers)` in `src/render.js` filters, pages and draws from the whole result in
one go. For a file the result will live in a worker and only what is to be drawn can cross to the page
(technical design section 56). This ticket splits the two. **Nothing on the page changes**: the same
elements, classes, text, order and behaviour of every control, for every log and view.

**New module `src/present.js`**, without DOM (it must load and run where there is no `document`):

- `present(result, view)` gives everything one view of a result shows, and nothing else: the warning of a
  log over the limit; the order banner; the summary strip; the trading summary; the current page of the order
  list and its page line; the filter choices and what is chosen; the page line; the timeline rows and the
  cards of the current page; the text shown when nothing matches; the sessions panel with its notes and
  rules.
- `view` is what `render` takes today (`{ orderId, orderMessage, filters, page, orderPage }`, any of it
  missing, or no view at all), with the same meaning.
- What it gives is **plain data**: objects, arrays, strings, numbers, booleans, `null` and `undefined` only.
  No functions, no `Map`, no `Set`, no class instances, and no references into the result that a later
  change of the result would show through. It can be copied with `structuredClone` and the copy is equal.
- It holds **one page, not the log**: its size does not grow with the number of messages or orders in the
  result (texts already worked out for the drawing, not the records they were worked out from).
- It changes neither the result nor the view, and gives the same for the same input.
- All the deciding moves here: filtering, the picked order, paging, the figures and sentences. The shape of
  the data is yours to choose; keep it close to what is drawn.

**`src/render.js`** keeps only the drawing:

- `draw(presented, handlers)` draws what `present` gave. It reads nothing else: not the result, not the
  view. It replaces what was drawn before and keeps the headings, as `render` does today. `handlers` is as
  today and may be left out.
- `render(result, view, handlers)` stays, and is exactly `draw(present(result, view), handlers)`. `main.js`
  and every test that calls `render` keep working unchanged.

The technical design names the drawing function `render(presented, handlers)`; it is `draw` here because
the same design says the page tests do not change, and they call `render(result, view, handlers)`.

`src/render.js` imports `./present.js` and nothing else; `src/present.js` imports what `render.js` imports
today (`orders`, `summary`, `decimal`, `filters`, `paging`) and looks up no FIX field itself, like the rest
of the page's layer. Do not leave the old code beside the new: one place decides, one place draws.

Presenting one page of a log of 9,000 messages must stay well under a second.

Acceptance criteria
- AC0: For a FIX log with orders, fills, a reject, a repeating group, findings, a malformed message, a
  sequence gap and two sessions, and for each of: no view, an order picked (with and without
  `orderMessage`), an order that is not there, each filter value, the findings filter, a session picked,
  two filters at once, a filter that matches nothing: `draw(structuredClone(present(result, view)),
  handlers)` gives the same page as `render(result, view, handlers)` (markup, chosen options, checked boxes,
  disabled buttons), and using every control calls the same handlers with the same arguments.
- AC1: The same for a log of 900 messages and 450 orders on pages 1, 3, 5 and 99 of the messages and pages
  1, 2, 3 and 99 of the orders; for an order export; for a log over the limit; for an empty paste.
- AC2: `present` runs without a `document`, and what it gives is plain data as defined above.
- AC3: `present` for page 1 of a log of 9,000 messages is no more than a tenth larger (as JSON) than for
  page 1 of a log of 500 messages of the same kind.
- AC4: After the result has been emptied, a copy of what `present` gave before still draws the same page.
- AC5: Every existing test passes without being changed, except the import checks of `test/static-checks.test.js`, which
  change only as far as needed to name `present.js` (a module `render.js` may import, and held to the rules
  of the modules that read a result, as `render.js` is); no check is removed, and none is loosened for
  any other module.

Files expected to change: `src/present.js` (new), `src/render.js`, and their tests (`test/present.test.js`
new; `test/render.test.js` only by additions; `test/static-checks.test.js` as AC5 says). Not `src/main.js`, `index.html` or `styles.css`.
