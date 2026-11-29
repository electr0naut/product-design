# FIX Lens: draft of design section 41 (not approved)

**Status: draft of 2026-11-29, not approved.** Found while building theme F once by hand, after Ubay Gonzalez
approved sections 33 to 40 ("approved fhe readers draft", 2026-11-29). Tickets FXL-43 to FXL-46 and their hidden
tests are written to it. On approval it goes into the technical design as section 41; no ticket of theme F is
loaded before that.

## 41. Decisions the design left open in theme F

| Topic | Decision |
|---|---|
| What the order banner needs that the facts of section 34 lack | Order facts gain `report` (true for the executor's report on the order) and `shown { side, type, status }`, the words the banner shows |
| How the page knows a value is an order identifier | The reader marks the field: `link: true`. The page never goes by a tag or a name |
| The text when no record is found | A reader has `empty`, and `Reading.reader` carries it. For FIX it is today's text |
| Session rules switched without reading the text again | A reader may have `reread(reading, options)`. `reanalyse` uses it, and gives the reading back when the reader has none |
| How the core knows the filters | From the keys of the records' `filterValues`. The export `FILTERS` of `filters.js` is removed; `Reading.filters` gives the labels |
| The page line (`Messages 1 to 200 of 450`) | `pageLabel` takes the reader's noun |
| When the result gains `reader`, `has` and `filters` | With FXL-43, not FXL-46, so that FXL-45 can read them. FXL-46 moves them into the reader |
| The names in `readers/index` | `READERS`, an array, and `readerFor(text, id)`. On a tie the earlier reader wins |
| The order of a group's identifiers | ClOrdID, OrigClOrdID, OrderID within one message, whatever the order of its fields. Before, a message with 41 before 11 listed them in that order |
| An ExecutionReport with 37=NONE | Keyed like one without OrderID. Two reports of one executor with the same ExecID, one with 37=NONE and one without 37, become one execution |
| Timeline events | Stay the reader's own, as section 40 says. An identifier on a row is a button when it is one of its record's order facts |
| Texts of the page that name FIX things | The trading summary's note (`ExecID`, `execution reports`) and the sessions panel stay as they are; a reader without sessions never shows the panel |
| The delimited reader's page details | The tag column, the timeline and the note text for rows are decided with FXL-47 |
