+++
key = "FXL-50"
title = "Rejects name the message they reject, the tag or message type, and the reason"
rank = 50
blocked_by = ["FXL-49"]
labels = []
+++
A session reject or business reject says in the timeline which message it rejects and why (PRD v2.0 AC-087;
technical design v2.0 section 29). The logic stays inside the FIX reader (section 39); the page already shows
an event's detail. The message number in the text is the link; it is not a button (section 32).

Every SessionReject (35=3) and BusinessReject (35=j) event gains the key `refNumber`. No other event gains
it. A reject that is a repeat (FXL-40: its `repeats` is not null) has `refNumber: null` and keeps
`detail: null`; the rest is for rejects that are not repeats.

**The message it names.** When RefSeqNum (45) is digits only, the reject names the message that carries that
number in the other direction of its session, as the numbers carried stand when the reject is read: the
numbers FXL-39 keeps for that direction, which hold the first message that carried each number since that
direction's last return to 1, repeats left out. `refNumber` is that message's number, or null when there is
none or 45 is missing or not digits only.

**The detail** is these parts joined by `; `, in this order, or null when there is none:

1. when 45 is digits only: `rejects #N (<name>)`, N being `refNumber` and `<name>` the name of that
   message's own event (`NewOrder`, `Logon`, `GapFill`, the execution kind and so on; never a sequence
   event), or its MsgType (35) as written when it has no event of its own; or, when no message carries
   it, `rejects number M, which is not in this log`, M being 45 as an integer without leading zeros;
2. SessionReject only, when RefTagID (371) is present and not empty: `tag <371> <name>`, 371 written as it
   came and the name being the one the dictionary of the reject's BeginString gives that tag number
   (371=`038` gives `tag 038 OrderQty`); `tag <371>` alone when 371 is not digits
   only, the dictionary does not know it, or the version has no dictionary;
3. BusinessReject only, when RefMsgType (372) is present and not empty: `message type <372>`;
4. when the reason is present and not empty, SessionRejectReason (373) for a SessionReject and
   BusinessRejectReason (380) for a BusinessReject: `reason: <meaning>`, the meaning being the one the
   dictionary of the reject's BeginString gives that value of that tag, or the value as written when it
   gives none or the version has no dictionary;
5. when Text (58) is present and not empty: the text.

A SessionReject ignores 372 and 380; a BusinessReject ignores 371 and 373.

`session.rejects` is unchanged: it counts the SessionReject and BusinessReject events that are not repeats.

Acceptance criteria
- AC0: On FIX.4.4, a SessionReject with 45=3, 371=38, 373=5 and 58=`bad qty`, where the other direction's
  number 3 is a NewOrderSingle at message 4, has `refNumber: 4` and the detail
  `rejects #4 (NewOrder); tag 38 OrderQty; reason: ValueIsIncorrect; bad qty`.
- AC1: A BusinessReject with 45=3, 372=D, 380=3 and 58 names the same message and has the detail
  `rejects #4 (NewOrder); message type D; reason: UnsupportedMessageType; <the text>`.
- AC2: A reject whose 45 nobody carried has `refNumber: null` and starts
  `rejects number 9, which is not in this log`; 45=`009` is read as 9.
- AC3: The number is looked up in the other direction of the reject's own session only: the same number in
  the reject's own direction or in another session is not named.
- AC4: After the other direction's numbers went back to 1, a reject names the message that carries the
  number since then, not the one before; a number that only a later message carries is not in this log.
- AC5: A named message with no event of its own is written with its MsgType, as `rejects #2 (W)`; a named
  execution report is written with its execution kind.
- AC6: Each part is left out when its tag is missing or empty; a reject with none of the tags has
  `detail: null`; a reject with a 45 that is not digits only has no first part and `refNumber: null`.
- AC7: A tag the dictionary does not know gives `tag 9999`; a reason it does not know gives `reason: 77`;
  a reject of an unsupported version (`FIX.4.3`) gives the tag number and the reason value as written.
- AC8: The names and meanings are those of the reject's own version: the same reject on FIX.4.2 uses the
  FIX.4.2 dictionary.
- AC9: A SessionReject with 372 and 380 does not write them, and a BusinessReject with 371 and 373 does not
  write them.
- AC10: A reject that is a repeat has `refNumber: null` and `detail: null`; no event other than
  SessionReject and BusinessReject has the key `refNumber`.

`src/timeline.js` may read the dictionary for these names and meanings; its event names stay its own.

Files expected to change: `src/timeline.js` and `test/timeline.test.js`. Existing tests that compare a whole
SessionReject or BusinessReject event are expected to change only by `refNumber` and the detail; no other
existing test is expected to change.
