+++
key = "FXL-60"
title = "Orders on the page: the banner, the order list, notes and links"
rank = 60
blocked_by = ["FXL-54", "FXL-59"]
labels = []
+++
The order book of FXL-57 to FXL-59 is computed and not yet shown. This ticket puts it on the page (PRD
v2.0 AC-089 to AC-092, AC-094 and AC-096; technical design v2.0 section 49). `index.html` does not change,
and nothing in `src/orderbook.js` or `src/analyse.js` changes.

`src/render.js`
- **The banner.** `span.order-state` is no longer read from the last report. It is built from the entry of
  `result.orders` for the picked order (the entry whose first message number is the group's). Its parts,
  joined by ` · `, each only when present:
  - the state's `shown`;
  - `reason: <rejReason>`, then the state's `text` in double quotes, as two parts;
  - when `filled` is above zero, `<filled> filled @ <avgPx>`, or `<filled> filled` when `avgPx` is null.
    `filled` is drawn as a quantity of the trading summary is, and `avgPx` with `≈` before it when its
    `rounded` is true;
  - `ended`;
  - `as of message <asOf>`.
  An order without a state has no `span.order-state`, and a result without `orders` is read as one with
  none. When the entry's `base` is not null, a `span.order-base` follows the state, before the button:
  `fills counted from message <base>`.
- **The order list.** When `result.orders` is not empty, `div.order-list` stands in `#summary` after
  `div.trades` and before `div.filters`. It lists the orders that have a message passing the filters; the
  picked order does not narrow it.
  - `table.order-table`; its header cells are `Order`, `Session`, `Terms`, `State`, `Filled`, `Avg px`,
    `Findings`; its body has one row per order of the page.
  - `Order`: a `button.order-pick` of type `button`, its text the order's `ids` joined by ` · `. A click
    calls `handlers.pick(<first id>, <first message number>)`. The row of the picked order has the class
    `selected`.
  - `Session`: the order's `sessions` joined by `, `; empty without sessions.
  - `Terms`: what `span.order-terms` of the banner says for that order.
  - `State`: the state's `shown` and `ended`, joined by ` · `, each when present.
  - `Filled`: `filled` drawn as in the banner, or `–` when null. `Avg px`: `avgPx` drawn as in the
    banner, or `–` when null.
  - `Findings`: the order's `findings`; the cell has the class `flagged` when it is above zero.
  - The list is paged on its own, `PAGE_SIZE` orders a page, by `view.orderPage` (1 when missing, held
    within the pages as `view.page` is). With more than one page a `nav` with the classes `pager` and
    `order-pager` follows the table inside `div.order-list`: the line `Orders <from> to <to> of <total>`,
    with ` shown` after it when a filter is set, in `span.page-info`, and the four buttons of the message
    pager, which call `handlers.setOrderPage(<page>)`.
- **Card.** After `ul.findings` (or where it would be) and before `table.fields`: one `p.check-note` per
  note of the record, in order; then, for a record with `also`, one `p.also`: `The same execution is in
  message #4 (to DROP).` for one other message, `The same execution is in messages #4 (to DROP) and #9 (to
  AUDIT).` for two, and `#2 (to A), #4 (to B) and #9 (to C)` for more. The name is the other record's
  `head.to`; without one the brackets are left out.
- **Timeline.** The row of a record that has an `answer` gains a `span.answer` after its other parts:
  `answered by #N`, or `not answered` when it is null, and then the row also has the class `warn`. The row
  of a record that has `answers` gains a `span.answer`: `answers #N`.
- `render.js` takes nothing from the log into a class or an attribute.

`src/main.js`
- `view.orderPage` starts at 1. `handlers.setOrderPage(page)` sets it and draws again; it does not change
  `view.page` and does not scroll. `setFilter` and Decode set it to 1. `pick`, `clear` and `setPage` leave
  it.

`styles.css`
- Rules for the new parts, with the variables already there: the table reads like the session table, the
  picked row like the picked session, a `flagged` cell in the warning colour, and the notes, `p.also` and
  `span.order-base` in the muted colour.

Acceptance criteria
- AC0: A rejected order with OrdRejReason and Text shows `<state> · reason: <reason> · "<text>" · as of
  message <n>`; without both it shows `<state> · as of message <n>`.
- AC1: An IOC order filled 1 at 1 and 2 at 2 and then cancelled shows `<state> · 3 filled @ ≈1.66666667 ·
  filled in part, the rest cancelled · as of message 4`.
- AC2: An order whose `base` is 1 shows `fills counted from message 1` in `span.order-base` between the
  state and the button; an order without a report shows neither span.
- AC3: The order list has the seven header cells and one row per order; the cells are as written above; a
  log without orders has no `div.order-list`.
- AC4: A click on `button.order-pick` calls `pick` with the first id and the first message number; with
  an order picked the list is not narrowed and that order's row is `selected`.
- AC5: With a filter set the list holds only the orders with a message that passes it, and stays, empty
  or not, while the log has orders.
- AC6: 401 orders give `Orders 1 to 200 of 401` and a pager whose Next calls `setOrderPage(2)`; 200 orders
  or fewer give no pager; with a filter the line ends in ` shown`.
- AC7: On the page, Next of the order pager moves the list and not the messages; picking an order and
  `Show all messages` keep the page of the list; a filter and Decode go back to its first page.
- AC8: A card shows its notes as `p.check-note` after the findings and the `p.also` sentence in the
  singular and the plural.
- AC9: The timeline shows `answered by #3`, `answers #2` and `not answered`, the last with `warn` on its
  row.
- AC10: An order id or a reject text made of markup is drawn as text; no class in the order list comes
  from the log.

Files expected to change: `src/render.js`, `src/main.js`, `styles.css`, and the tests named below.

Existing tests that are expected to change, and only in this way:
- tests of the banner's state: the text gains ` · as of message <n>`, and the fill is the one the order
  book counted;
- tests that list the children of `#summary` gain `div.order-list` after `div.trades` when the log has
  orders;
- tests that draw a result made by hand, with records its `orders` do not know, pass it `orders` that
  match (`[]`, or the order book of those records).
No test is deleted without a replacement, and no other test changes.
