# FXL-61: BLOCKED for a human

## FXL-61 · reviewer (t_5ad2eaf4) is blocked (transient)

Reason: reviewer runner failed: Command '['docker', 'exec', '-u', 'hermes', 'hermes', 'hermes', '-p', 'reviewer', 'chat', '-q', 'Review this diff against the acceptance criteria.\n\nAC0: `checkMessage` with `{ bytes: true }` on `8=FIX.4.4|9=16|35=0|34=1|58=é|10=<sum>|`, the sum made for UTF-8, gives `Message 1: BodyLength (9) says 16, actual 15 at position 11`; without the option it gives `null` as before. With `9=15` and the sum made for single bytes it gives `null` both ways.\nAC1: A log of messages in the four delimiter forms, with malformed messages, noise lines, lines without a BeginString and LF, CR LF and CR line ends, pushed in pieces of 1 byte, and in pieces of other sizes, gives the candidates of the whole log, each once.\nAC2: For `header line\\r\\n<message>\\r\\n\\r\\nlog: <message> <message>\\rtail` the three candidates have the lines 2, 4 and 4, the offsets of their first bytes, and field positions that point at `tag=value` in the whole log, whatever the piece size.\nAC3: A piece that ends with a carriage return gives nothing of that line until the next piece shows what follows it; a CR LF cut in two counts as one line end.\nAC4: A log without any line break gives nothing on `push` and all its candidates on `end`; a last message without a line break after it comes with `end`; an empty log gives `{ candidates: [], refused: null }`.\nAC5: A value holding every byte value except 0x01, 0x0A and 0x0D comes through with one character per byte, each code the byte, and the mess

Head the latest gates ran on (full sha): `0858beee45c41373c2b67c56383234dc47c2d0dc`

Host records for this load: gates x1, review x0, approval x0.

Fix passes: no fix pass

Latest gates: passed True; missing ACs []
