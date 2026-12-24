+++
key = "FXL-79"
title = "The page in English or Spanish"
rank = 79
blocked_by = ["FXL-78"]
labels = []
+++
Technical design section 75. PRD AC-157 to AC-159, AC-169.

`index.html`:

- It keeps its English text. Every element whose text, placeholder or `aria-label` a person reads names its
  entry: `data-i18n="<entry>"` for the text, `data-i18n-placeholder="<entry>"`,
  `data-i18n-aria-label="<entry>"`. The entries are `page.*` (and `main.darkTheme` on the theme button); the
  English text of each entry equals the text in the HTML. Not the `<title>`, not the `<h1>`. The two `<h2>`
  headings keep their HTML exactly (`<h2>Timeline</h2>`, `<h2>Decode</h2>`) and are set by `main.js` from
  `page.timelineHeading` and `page.decodeHeading`. (`page.decode`, the button, and `page.decodeHeading`, the
  heading, have the same English and different Spanish.) The theme button carries
  `data-i18n="main.darkTheme"` in the HTML; its label is `main.darkTheme` or `main.lightTheme` as today.
- In the masthead, after the theme button:
  `<nav id="language" aria-label="Language" data-i18n-aria-label="page.language"><a href="#lang=en" lang="en" hreflang="en">English</a> <a href="#lang=es" lang="es" hreflang="es">Español</a></nav>`.
  The two names are never translated.
- After `</main>`:
  `<footer id="about"><p data-i18n="page.aboutPrivacy">...</p><p data-i18n="page.aboutDictionary">...</p><p data-i18n="page.aboutAffiliation">...</p></footer>`,
  each with its English entry as text.

`styles.css`: `#language` is a row with a gap; its links use the accent colour, the one with
`aria-current="true"` bold and not underlined; `#about` is small muted text with a margin above. Existing
custom properties only, no new colour.

`src/main.js` (every text of this module from `main.*` and `page.*`):

- At the start, right after the two statements that are first today, and before anything is labelled or
  drawn: `setLanguage(chooseLanguage(location.hash, navigator.languages))`; `document.documentElement.lang`
  is the language; every named element gets its text, placeholder or `aria-label`; the link of the current
  language has `aria-current="true"` and the other has none. `setAttribute` stays forbidden: use the
  properties (`ariaLabel`, `ariaCurrent`, `placeholder`, `textContent`).
- On `hashchange`: when `chooseLanguage` now gives another language than the current one, set it, label the
  page again (the theme button too), and do again what showed the log, with a new view as for a newly
  opened log (filters, search, page, chosen order, order sort and order find cleared): a pasted log that is shown is
  decoded again from the text that was decoded, and the textarea keeps its content; opened files are opened
  again (the worker is ended and the same files are opened in a new one), also when a reading is in
  progress. With no log shown (nothing decoded yet, or the file closed) nothing is drawn or opened. When the language
  is the same, also when the new hash is empty or not exactly `#lang=en` or `#lang=es`, nothing happens at
  all: the elements on the page stay the same elements.
- The `open` message to the worker carries `language: 'es'` in Spanish. In English it has no `language`
  property, so it is `{ type: 'open', files }` as today. The worker's constructor line and `src/worker.js`
  do not change.
- Progress: the `step` of a `progress` message is turned into text here: `Reading`, `Sessions`, `Orders`,
  `Preparing the page` and `Searching` through `main.stepReading`, `main.stepSessions`, `main.stepOrders`,
  `main.stepPreparing` and `main.stepSearching`; `Reading <file name>` through `main.stepReadingFile` with
  the name as its value; any other step is shown as it is. Where the code compares `step` with `Searching`
  it keeps comparing the value, not the text.
- Sizes, counts, the file label, the rows of the file list, `Earlier` and `Later`, and the notes come from
  `main.*`. Nothing is stored: no storage, no cookie; the language lives in the address and in memory.

Acceptance criteria
- AC1: `index.html` has the switch and the footer as given, and every readable text, placeholder and
  `aria-label` of the page except the title, the `h1`, the two `h2` and the two language names names an entry
  whose English equals it.
- AC2: Opened with `#lang=es`, or with no choice in the address in a browser whose first language is Spanish,
  the page is in Spanish: `<html lang="es">`, the static texts, placeholders, `aria-label`s, the two headings,
  the theme button, and `aria-current` on `Español`. `#lang=en` gives English in a Spanish browser.
- AC3: A log pasted and decoded on the Spanish page shows Spanish results. Changing the address to
  `#lang=en` shows the same log in English with a new view; the textarea keeps its text.
- AC4: With files open, the `open` message carries `language: 'es'` on the Spanish page and no `language` on
  the English one; changing the language ends the worker and opens the same files again; the progress line,
  the file label and the notes are in the page's language.
- AC5: A `hashchange` that does not change the language decodes nothing and starts no worker.
- AC6: In English the page is as today apart from the switch and the footer, and every existing test passes
  unchanged.

Files expected to change: `index.html`, `styles.css`, `src/main.js`, and tests.
