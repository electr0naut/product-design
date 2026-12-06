+++
key = "FXL-74"
title = "Sort the orders and find one by its ids"
rank = 74
blocked_by = ["FXL-73"]
labels = []
+++
Technical design section 71. PRD AC-122.

In `index.html`, after the search form and before `#summary`, add a `div#order-tools` (not drawn by `render`;
disabled while no log is shown, hidden when the log has no orders) with a select `#order-sort` labelled `Sort orders by` with the choices `First message`
(the default and today's order), `Last message` and `State`, in that order. `Last message` sorts by the number
of the order's last message, highest first. `State` sorts by the state text shown in the list, A to Z, then by
first message. Also add an input `#order-find` (`maxlength` 100, placeholder `ClOrdID, OrderID or ExecID`) that
keeps the orders with an id containing its text, case included, among the ids of the order's caption. The view gains `orderSort` (`first`, `last` or `state`) and `orderFind`, each absent until set;
`#order-find` applies as it is typed, and under `State` an empty state text comes first. Both go back to the first page of the order list. They do not change the
messages shown or the selected order. The order list's page line counts the orders listed and says ` shown`
when `orderFind` or a filter narrows them.

Acceptance criteria
- AC1: The default order of the list is as today.
- AC2: `Last message` puts the order whose last message has the highest number first; `State` groups orders
  by their state text in A to Z order, each group by first message.
- AC3: `#order-find` with part of a ClOrdID keeps only the orders whose caption has an id containing it;
  `abc` does not find `ABC1`. The page line says `Orders 1 to N of N shown` when there is more than one page.
- AC4: Sorting or finding does not change the cards, the timeline, the page of messages or the selected
  order's story.
- AC5: Sorting and finding go back to page 1 of the order list; an empty `#order-find` lists every order again.
- AC6: Every existing test passes unchanged, except one: in `test/page.test.js`,
  `test_page_search_form_follows_paste_lifecycle` asserts `expect(form.nextElementSibling.id).toBe('summary')`,
  which this ticket's placement makes false. Replace that one assertion with
  `expect(form.nextElementSibling.id).toBe('order-tools')` followed by
  `expect(form.nextElementSibling.nextElementSibling.id).toBe('summary')`. This is the owner's written
  permission for that change (decision D-20261205-19) and for no other change to an existing test.

Files expected to change: `index.html`, `src/present.js`, `src/render.js`, `src/main.js`, and tests.
