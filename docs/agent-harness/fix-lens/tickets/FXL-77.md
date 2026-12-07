+++
key = "FXL-77"
title = "The logic modules take their texts from the two sets"
rank = 77
blocked_by = ["FXL-76"]
labels = []
+++
Technical design section 74. PRD AC-158, AC-160.

Every text these modules make for a person comes from `t` or `tn` of `src/i18n/index.js` (FXL-76), so that
after `setLanguage('es')` they give Spanish and otherwise exactly today's English. Change neither
`src/i18n/en.js` nor `src/i18n/es.js`: every text needed is already there.

| Module | Uses the entries named |
|---|---|
| `src/framing.js` | `framing.*` |
| `src/pieces.js` | `pieces.*` |
| `src/limits.js` | `limits.*` |
| `src/decode.js` (and `src/core.js` for the compare below) | `decode.*` |
| `src/validate.js` | `validate.*` |
| `src/groups.js` | `groups.*` |
| `src/execution.js` | `execution.*` |
| `src/sessions.js` | `sessions.*` |
| `src/timeline.js` | `timeline.*` |
| `src/orderbook.js` | `orderbook.*` |
| `src/readers/fix.js` | `fix.*` |
| `src/readers/delimited.js` | `delimited.*` |

Rules:

- A text is asked for when it is made, never when the module is loaded: the language is set after loading.
  A module-level constant that holds a text becomes a lookup at the place of use. The `name`, `noun` and
  `empty` of the two readers answer in the language of the moment they are read (for example as getters);
  `fixReader` and `delimitedReader` stay the same objects with the same other properties.
- Use each entry whole, with its places filled; do not cut an entry up or build a text from words of your
  own. Where today's English is several sentences or parts joined, the set has one entry per part and the
  code joins them as today: a framing error is `framing.error` with one of the `framing.*` problems as
  `{problem}`; the "No Logon for this pair" note is `sessions.noLogon`, `sessions.breaksComp` (with `tn`),
  `sessions.breaksSub` (with `tn`) and `sessions.eachOwn` or `sessions.oneSession`, joined by one space;
  the parts of a timeline detail keep their `; ` and the list of an order check its `, `. Every join, space
  and punctuation mark between entries stays the one of today's English; a reject's own text and other text
  quoted from the log are appended as they are.
- What is not translated stays as it is: FIX field, message type and value names, everything under
  `src/dictionary/`, the names of timeline events (`SequenceGap`, `HeartbeatLate`, `Fill`, ...), rule ids,
  and the words `src/readers/delimited.js` recognises in its input. Numbers are written as today.
- Code that compares or rewrites a finished English text must not depend on the language:
  `src/core.js` compares a meaning with `'unknown value'`; `src/pieces.js` rewrites ` at position N` at the
  end of a framing error. After this ticket both work in Spanish too (a message whose error is placed again
  by `pieces.js` reads `Mensaje 3: CheckSum no coincide en la posición 240`, with the new position).
  The enumerable properties of the objects these modules return stay as they are today.
- `src/present.js`, `src/filework.js` and the page are not changed by this ticket; in English they work as
  today.

Acceptance criteria
- AC1: With no language set, and again after `setLanguage('en')`, every text of these modules is exactly
  today's.
- AC2: After `setLanguage('es')` the texts of a framing error, of the refusal of a log that is too large,
  of a decoded message's label, unknown tag and unknown value, of each validation and group finding, of the
  session notes, of the timeline details, of the order checks and state phrases, and of both readers
  (name, nouns, empty text, filter labels, the row error) are the Spanish entries with their places filled.
- AC3: FIX names and timeline event names are the same in both languages.
- AC4: The language is read when the text is made: analysing the same log in English, then in Spanish, then
  in English again in one run gives English, Spanish, English.
- AC5: In Spanish a value outside its code set is still told from a real meaning (the order facts and the
  records built by `src/core.js` are the same as in English), and a framing error placed again by
  `src/pieces.js` carries the new position.
- AC6: Every existing test passes unchanged.

Files expected to change: the modules of the table, `src/core.js`, and tests.
