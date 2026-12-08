# The Spanish text checked by another laboratory (AC-163), 2026-12-07

The 253 entries of `src/i18n/es.js`, written by the reviewer (Claude), were checked against the English by
OpenAI's `gpt-6.2-sol` through the `planner` profile on the VM, run by Ubay Gonzalez, with the request in
`spanish-check-request.md`. It answered "Checked 253 entries, 31 with problems." Each point was settled:

| Entry | Its point | Settled |
|---|---|---|
| `filework.badOrder` | "nombrar" does not say exactly once | Changed: `El orden debe incluir cada índice de archivo exactamente una vez.` |
| `framing.bodyLengthMismatch` | "real" does not say what was measured | Changed: `BodyLength (9) indica {expected}, la longitud real es {actual}` |
| `validate.badFormat` | "tener la forma de" is not natural | Changed: `{label} no se ajusta al formato de {type}` |
| `groups.count.one`, `.other` | "dice" is imprecise | Changed to "indica"; the comma stays as in English |
| `sessions.breaksComp.*`, `sessions.breaksSub.*` | numbers do not "break"; "leído por" unclear | Changed: `Leído como una sola sesión, la secuencia se interrumpe {count} vez;` and `separado por SubID y LocationID, {count} vez.` (and plurals) |
| `sessions.noLogonInLog`, `sessions.noInterval` | what is skipped is the detection of delays | Changed: `... así que no se comprueba si hay retrasos en los Heartbeat.` |
| `sessions.unreadable.*` | "se comprueba para" does not say which check | Changed: `... y queda fuera de la comprobación de retrasos en los Heartbeat.` (and plural) |
| `timeline.rejectsMissing` | a message is rejected, not its number | Changed: `rechaza el mensaje número {number}, que no está en este log` |
| `timeline.badRange` | "rango pedido" | Changed: `no se puede leer el rango solicitado` |
| `timeline.late` | "nada de" does not say what is missing | Changed: `ningún mensaje de {sender} entre {from} y {to}; el intervalo es de {interval} s` |
| `timeline.notBefore` | "antes" of what | Changed: `el número {seq} no aparece en este log antes de este mensaje` |
| `orderbook.notCheckedFill` | the negation is ambiguous | Changed: `No comprobado: a esta ejecución le falta una cantidad o un precio utilizable.` |
| `orderbook.notCheckedReference` | "antes" of what | Changed: `No comprobado: cancela o corrige una ejecución que no aparece antes en el log.` |
| `orderbook.replaceNote` | which field changed | Changed: `LeavesQty y OrdStatus no se comprueban con OrderQty: un reemplazo cambió OrderQty.` |
| `orderbook.leavesTerminal` | "está {status}" with an English state name | Changed: `... para una orden con estado {status}.` |
| `orderbook.filledCumQty` | "no es" | Changed: `... CumQty {cumQty} no coincide con OrderQty {orderQty}.` |
| `present.tradeNote` | "después de" reads as a point in time | Changed: `... tras aplicar las cancelaciones y correcciones de ejecución.` |
| `present.asOf` | "según" attributes the figure to the message | Changed: `hasta el mensaje {number}` |
| `delimited.name` | "delimitado" reads as the scope | Changed: `Historial de órdenes (formato delimitado)` |
| `delimited.rowError` | "donde" | Changed: `Fila {number}: {count} valores, pero la cabecera tiene {expected}` |
| `present.seq` | "sec." is not clearly a sequence number | Kept: it stands beside the message number in a narrow column, and the English is the equally short "seq" |
| `present.filledAt`, `present.filled` | "{quantity} ejecutado" | Kept: it is a cell under the heading "Ejecutado"; a longer text does not fit the list |
| `delimited.account` | left in English | Kept: the same word as the FIX reader's filter, where it is the FIX field name |
| `delimited.executor` | "Ejecutor" | Kept: a short filter label; the proposal is a sentence |

26 entries changed, 5 kept with the reason given. The changed file is the one in ticket FXL-76, and the hidden
test `acc-i18n.test.js` pins it by its SHA-256.

## The ten new texts of the fix round (2026-12-08)

Request: `public-release/requests/spanish-new-texts.md` (the ten entries FXL-81 adds, with the same rules).
Run by Ubay Gonzalez on the VM with the planner profile (OpenAI gpt-6.2-sol), session "Review FIX Lens
Spanish translation #3", 14 s, no tool calls. Answer, whole: "Checked 10 entries, 0 with problems."
Nothing changed; the hashes in FXL-81 stand.
