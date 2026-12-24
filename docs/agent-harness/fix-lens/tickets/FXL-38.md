+++
key = "FXL-38"
title = "Sessions: tell the sessions of a log apart, and put them on the analysis"
rank = 38
blocked_by = ["FXL-37"]
labels = []
+++
A log can hold several FIX sessions. This ticket finds them (PRD v2.0 US-014, AC-075 and AC-076; technical
design v2.0 section 25). Sequence numbers still work as today until FXL-39; the page shows the sessions with
FXL-42.

New pure module `src/sessions.js` with one export, `sessions(messages, chosen = {})`. `messages` are the
valid messages of `analyse()` (`{ number, fields }`), of any version. It reads the first appearance of tags
8, 49, 50, 142, 56, 57, 143, 34, 35 and 43; a missing or empty one is the empty string.

- The **pair** of a message is its BeginString and its two CompIDs (49, 56) without regard to direction. Its
  `key` is `JSON.stringify([beginString, ...the two CompIDs sorted])`.
- An **end** is `{ compId, subId, locationId }`: the sender's is (49, 50, 142), the target's (56, 57, 143).
  The **full ends** of a message are its two ends without regard to direction.
- The **rule** of a pair is `comp` (the pair is one session) or `sub` (one session for each different full
  ends). It is settled in this order, and `basis` says which step settled it:
  1. `chosen`: `chosen[key]` is `"comp"` or `"sub"`.
  2. `single`: every message of the pair has the same full ends. Rule `comp`.
  3. `logons`: the pair has at least one Logon (35=A). `sub` when two of its Logons have different full
     ends, otherwise `comp`.
  4. `sequence`: count the breaks under each reading. Walk the pair's messages in log order and pass over
     those whose 34 is not all digits or that carry 43=Y. A break is a message whose number is not the
     number of the one before it in the same direction of the same session, plus one; the first message of
     a direction is never a break. Reading as one session, a direction is the sender's CompID; reading by
     full ends, it is the full ends and the sender's end. `sub` when that reading gives fewer breaks,
     otherwise `comp`.
- `text` of a pair:
  - `logons`, `sub`: `Logons of this pair carry different SubIDs or LocationIDs, so each is its own session.`
  - `logons`, `comp`: `The Logons of this pair carry the same SubIDs and LocationIDs, so it is one session.`
  - `sequence`: `No Logon for this pair. Read as one session its sequence numbers break N times; read by
    SubID and LocationID, M times.` then ` So each is its own session.` or ` So it is one session.` A count
    of 1 is written `1 time`.
  - `chosen`: `You chose to separate this pair by SubID and LocationID.` or `You chose to read this pair as
    one session.`
  - `single`: the empty string.
- A **session** is a pair under `comp`, or one full ends of a pair under `sub`. Sessions are numbered from 1
  in order of first appearance. `a` is the sender's end of the session's first message and `b` its target's
  end; under `comp` the `subId` and `locationId` of both are empty strings. A message's direction is `ab`
  when its sender's end is `a` (under `comp`: when its sender's CompID is `a.compId`), otherwise `ba`.

It returns `{ pairs, sessions, of }`:

- `pairs`, in order of first appearance: `{ key, beginString, compIds, rule, basis, breaks, text }`.
  `compIds` is `[49, 56]` of the pair's first message. `breaks` is `{ comp, sub }` for basis `sequence`,
  otherwise `null`.
- `sessions`: `{ id, pair, beginString, a, b, count: { ab, ba }, first, last, gaps: 0, tooLow: 0,
  resends: 0, rejects: 0, restarts: 0, late: 0, cleanEnd: false, heartbeat: null }`. `pair` is the pair's
  key. `first` and `last` are the first and the last non-empty SendingTime (52) of its messages in log
  order, or `null`.
- `of`: a `Map` from a message number to `{ session, direction }`.

`src/analyse.js`: `analyse(text, chosen)` takes the chosen rules as an optional second argument. Its result
gains `pairs` and `sessions`, and each decoded message gains `session` (the id) and `direction`. Over the
limit both lists are empty. New export `reanalyse(result, chosen)`: the analysis of the same log for other
chosen rules, worked from `result.messages` without the text; `result` is not changed, and a result that is
not `ok` comes back as it is.

Acceptance criteria
- AC0: `A` to `B` and `B` to `A` on one version are one pair and one session; `a` is the sender's end of
  the first message, and `count` gives the messages of each direction.
- AC1: The same CompIDs on FIX.4.2 and FIX.4.4 are two pairs and two sessions; two pairs are numbered in
  order of first appearance and `compIds` keeps the order of the pair's first message.
- AC2: Two Logons of a pair with different SubIDs (or LocationIDs, on either end) give rule `sub`, basis
  `logons`, and each message joins the session of its own full ends; a Logon reply that does not echo the
  SubID counts as different.
- AC3: When the Logons of a pair agree, the rule is `comp` whatever SubIDs its other messages carry, and
  the ends have empty `subId` and `locationId`.
- AC4: Without a Logon, numbers `1 1 2 2` from two desks of one CompID give basis `sequence`, rule `sub`
  and `breaks` `{ comp: 2, sub: 0 }`; when separating gives as many breaks or more, the rule is `comp`.
  Messages with 43=Y and numbers that are not digits are passed over, and breaks are counted per direction.
- AC5: A chosen rule wins over Logons and over the numbering, with basis `chosen`, `breaks` `null` and its
  text; a pair whose messages all have the same full ends has basis `single` when nothing is chosen.
- AC6: Each of the texts above is produced exactly, with `1 time` for a count of 1.
- AC7: A session object has exactly the keys listed above, with the starting values shown, and `first` and
  `last` are `null` when no message has a SendingTime.
- AC8: A missing CompID is the empty string; when both CompIDs are equal every message is `ab`; a FIX.4.1
  message has a session too.
- AC9: `sessions(messages)` without a second argument equals `sessions(messages, {})`, and `of` has one
  entry per message, keyed by its number.
- AC10: The keys of `analyse(text)` are `decoded`, `errors`, `limit`, `messages`, `ok`, `pairs`, `sessions`
  and `timeline`; each decoded message has `session` and `direction`; over the limit `pairs` and `sessions`
  are empty lists.
- AC11: `reanalyse(result, chosen)` deeply equals `analyse(text, chosen)`, keeps `errors` and `messages`,
  and leaves `result` unchanged; `reanalyse(reanalyse(result, chosen), {})` deeply equals `result`.

Files expected to change: `src/sessions.js` (new), `src/analyse.js`, `test/sessions.test.js` (new),
`test/analyse.test.js` and `test/framing.test.js`. Existing tests expected to change, because the keys of
the result grow: in `test/analyse.test.js`, `test_analyse_result_has_exact_public_keys`,
`test_analyse_over_limit_returns_warning_without_decoding` and
`test_analyse_over_candidate_limit_returns_empty_results`; in `test/framing.test.js`,
`test_analyse_single_byte_reference_preserves_text_and_contract`. No other existing test is expected to
change.
