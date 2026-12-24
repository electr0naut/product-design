+++
key = "FXL-61"
title = "Reading a log in pieces of bytes"
rank = 61
blocked_by = []
labels = []
+++
A file of up to 1,073,741,824 bytes cannot be held as one string and framed in one go. This ticket adds the
module that is given a log as pieces of bytes and gives the same message candidates as the whole log would
(PRD v3.0 AC-108 and AC-111; technical design sections 53 and 54). Nothing on the page changes and nothing
uses the module yet: FXL-63 and FXL-64 build on it. The paste path (`analyse`, `checkLimits`) stays as it is.

**`checkMessage` in `src/framing.js`** takes a third argument, `{ bytes }`, `false` when left out. With
`bytes: true` the text has one character per byte: BodyLength and CheckSum are counted with one per
character (the character's code is the byte) and the UTF-8 count is not tried. A message is then valid only
when both figures fit that count, and a `body_length` error gives that count as `actual`. Without the
option, or with `bytes: false`, nothing changes.

**New module `src/pieces.js`**, without DOM and without file access:

- `PIECE_BYTES` is `4_194_304`: the size in which FXL-64 will read a file. The reader itself takes pieces of
  any size, also empty ones.
- `FILE_LIMITS` is `{ bytes: 1_073_741_824, messages: 500_000 }`.
- `createPieceReader(limits = FILE_LIMITS)` gives a reader with `push(piece)` and `end()`. `piece` is a
  `Uint8Array`. Both give `{ candidates, refused }`. Readers share nothing.

**The window and the cut.** The reader keeps a window: the bytes left from before, followed by the new
piece. Framing never carries a message over a line break, so at each `push` the window is cut after its last
line feed (0x0A); when it has none, after its last carriage return (0x0D) that is not its last byte (a
carriage return at the very end may be half of a CR LF). What is before the cut is framed now and its
candidates are given; what is after it stays in the window. A window without such a place gives no
candidates and grows by the next piece. `end()` frames the whole window. Each candidate is given once.

**Bytes to text.** The bytes are framed with `splitMessages` as a string with one character per byte, the
character's code being the byte, for all 256 values. (`TextDecoder` with the label `latin1` is windows-1252
and changes the bytes 0x80 to 0x9F; it does not do this.)

**A candidate** is `{ number, offset, length, line, fields, error }`:
- `number`: its number in the whole log, from 1.
- `offset`: the byte offset of its first byte in the whole log, from 0; `length`: its length in bytes (the
  `end` minus the `start` that `splitMessages` gives).
- `line`: the line its first byte is on, from 1. A line ends at LF, at CR LF (one end, also when a piece
  ends between the two) or at a CR alone.
- `fields`: as `splitMessages` gives them, each `position` being the byte offset in the whole log. Values
  are the bytes as they are, one character per byte; decoding them for the screen is FXL-64.
- `error`: `null`, or what `checkMessage(candidate, text, { bytes: true })` gives for the whole log:
  `{ number, position, rule, text }` with the number and the position (from 1) in the whole log, in the
  object and in its text.

**Equivalence.** For any log and any way of cutting it into pieces, from one byte up, the candidates of all
results together (number, offset, length, fields, error) are the same as `splitMessages` and
`checkMessage` with `bytes: true` give on the whole log as one string.

**The limit.** The reader counts the bytes pushed and the candidates framed. A `push` that brings the bytes
over `limits.bytes` is refused before anything of it is framed. A `push` or `end` after whose framing the
candidates are more than `limits.messages` is refused, and gives none of its candidates. A refusal is
`{ candidates: [], refused: { bytes, messages, warning } }` with the bytes pushed so far, the candidates
framed so far, and the warning
`Log has <bytes> bytes and <messages> message candidates; split the log into smaller chunks.`
Exactly at a limit the log is read. After a refusal every `push` and `end` gives that same result, and the
reader holds on to nothing of the log. A result that is not refused has `refused: null`.

A piece of `PIECE_BYTES` with over 20,000 messages must be framed in well under ten seconds; the line count
and the offsets must not be found by going back over the log for each candidate.

Acceptance criteria
- AC0: `checkMessage` with `{ bytes: true }` on `8=FIX.4.4|9=16|35=0|34=1|58=é|10=<sum>|`, the sum made for
  UTF-8, gives `Message 1: BodyLength (9) says 16, actual 15 at position 11`; without the option it gives
  `null` as before. With `9=15` and the sum made for single bytes it gives `null` both ways.
- AC1: A log of messages in the four delimiter forms, with malformed messages, noise lines, lines without a
  BeginString and LF, CR LF and CR line ends, pushed in pieces of 1 byte, and in pieces of other sizes,
  gives the candidates of the whole log, each once.
- AC2: For `header line\r\n<message>\r\n\r\nlog: <message> <message>\rtail` the three candidates have the
  lines 2, 4 and 4, the offsets of their first bytes, and field positions that point at `tag=value` in the
  whole log, whatever the piece size.
- AC3: A piece that ends with a carriage return gives nothing of that line until the next piece shows what
  follows it; a CR LF cut in two counts as one line end.
- AC4: A log without any line break gives nothing on `push` and all its candidates on `end`; a last message
  without a line break after it comes with `end`; an empty log gives `{ candidates: [], refused: null }`.
- AC5: A value holding every byte value except 0x01, 0x0A and 0x0D comes through with one character per
  byte, each code the byte, and the message is valid.
- AC6: The third message of a log, with a wrong CheckSum, has
  `{ number: 3, position, rule: "checksum", text: "Message 3: CheckSum mismatch at position <position>" }`,
  the position being that of its CheckSum field in the whole log, whatever the piece size.
- AC7: With `{ bytes: 1_000_000, messages: 5 }`, five messages are read; a push of three more is refused
  with `messages` 8, the bytes pushed, the warning and no candidates, and every later call gives the same.
- AC8: With `{ bytes: 100, messages: 5 }`, 100 bytes without a line break are taken and one byte more is
  refused with `Log has 101 bytes and 0 message candidates; split the log into smaller chunks.`

Files expected to change: `src/framing.js`, `src/pieces.js` (new), and their tests
(`test/framing.test.js`, `test/pieces.test.js` new). Nothing else: no page, no `analyse`, no `limits.js`.
