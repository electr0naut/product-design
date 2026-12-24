# FXL-64: BLOCKED for a human

## FXL-64 · reviewer (t_98c567f4) is blocked (transient)

Reason: reviewer runner failed: Command '['docker', 'exec', '-u', 'hermes', 'hermes', 'hermes', '-p', 'reviewer', 'chat', '-q', 'Review this diff against the acceptance criteria.\n\nAC0: Opening a small file posts, in this order, `Reading` (0 bytes), `Reading` (all bytes), `Sessions`, `Orders`, `Preparing the page`, `ready`, each with exactly the values named above.\nAC1: For generated logs (orders, fills, replaces, cancels, rejects, repeats, gaps, two sessions, malformed lines, noise, findings, groups, custom fields, unsupported versions) and for each of: no view, pages of messages and of orders, each filter, the findings filter, orders picked with and without `orderMessage`, an order that is not there: the page drawn with `draw` from the `presented` of the file is the page `render` draws for the same text pasted (markup, chosen options, checked boxes, disabled buttons), apart from the place in the text of a malformed message.\nAC2: The same for UTF-8 text outside ASCII; and a message with one UTF-8 value and one single-byte value shows both as text, with BodyLength and CheckSum checked on the bytes.\nAC3: The place of a malformed message as line and column in bytes, with CR LF, CR and LF line ends and with text before the message on its line; no `at position` for a file. `column` of every candidate of `createPieceReader` is right at any piece size.\nAC4: The reads of a file of two pieces and a bit are exactly: the first look, then each piece once in order. A view reads the bytes of

Head the latest gates ran on (full sha): `1f47c5816180de17585727e4b85e46b1f08c3973`

Host records for this load: gates x1, review x0, approval x0.

Fix passes: no fix pass

Latest gates: passed True; missing ACs []
