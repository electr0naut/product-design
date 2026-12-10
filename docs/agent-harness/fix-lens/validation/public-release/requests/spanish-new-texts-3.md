You are reviewing a Spanish translation. Do not use any tool, do not read or write any file, do not run anything. Answer with text only.

The texts below belong to FIX Lens, a web page used by support technicians at trading firms to decode FIX protocol logs. Each line has an entry name, the English text and the Spanish text, separated by " ||| ". Places like {count} or {label} are filled in by the program and must appear, with the same names, in both languages.

Rules the translation follows on purpose (do not report these):
- FIX names stay in English: field names (ClOrdID, CumQty, LeavesQty, OrdStatus, SendingTime...), message names (Logon, Logout, Heartbeat, ExecutionReport...), value names (Filled, PartiallyFilled...), and the product name FIX Lens.
- "tag" and "log" are kept as the technicians say them. "order" is "orden" (feminine), a fill is "ejecución".
- Formal neutral Spanish (usted), understood in Spain and Latin America.
- Many entries are fragments joined by the program with "; " or ", " and start in lower case on purpose.
- Entries ending .one / .other are the singular and plural of the same text.

Check every line for: a meaning that differs from the English; a grammar, gender, number or spelling mistake (accents included); wording a Spanish-speaking trading support technician would find unnatural or ambiguous; a place name missing or changed; inconsistent terms between entries.

Answer in this form and nothing else:
1. One line per entry with a problem: the entry name, what is wrong in a few words, and the Spanish text you propose. Only real problems; no praise, no style preferences without a reason.
2. A last line: "Checked N entries, M with problems."

Notes: {bytes}, {limit}, {count} and {number} are numbers; {name} is a file name; {names} is a list of file names. "trade cancel" and "trade correction" (FIX ExecType values that cancel or correct an earlier execution) are "cancelación de ejecución" and "corrección de ejecución" throughout the page. A "run" is an unbroken range of sequence numbers. The two timeline entries are fragments that follow "asked 5 to 12; " and start in lower case on purpose; "respondida" agrees with "solicitud" (the resend request). "framing.tooManyFields" is a fragment placed inside "Mensaje 2: ... en la posición 61". A gzip "member" is one compressed stream inside a .gz file.

limits.tooManyBytes ||| Pasted text has {bytes} bytes; the limit is {limit} bytes. Split it into smaller parts. ||| El texto pegado tiene {bytes} bytes; el límite es de {limit} bytes. Divídalo en partes más pequeñas.
timeline.tooManyRuns ||| answered in {count} separate runs, too many to list; every number was answered ||| respondida en {count} tramos separados, demasiados para listarlos; todos los números tuvieron respuesta
timeline.tooManyRunsGaps ||| answered in {count} separate runs, too many to list; some numbers were not answered ||| respondida en {count} tramos separados, demasiados para listarlos; algunos números no tuvieron respuesta
orderbook.cancelledAhead ||| Not counted: the trade cancel in message #{number}, which stands before it in the log, removes this execution. ||| No se cuenta: la cancelación de ejecución del mensaje #{number}, que aparece antes en el log, anula esta ejecución.
orderbook.correctedAhead ||| Counted with the quantity and price of the trade correction in message #{number}, which stands before it in the log; its CumQty and AvgPx are not checked. ||| Se cuenta con la cantidad y el precio de la corrección de ejecución del mensaje #{number}, que aparece antes en el log; su CumQty y su AvgPx no se comprueban.
filework.tooManyMembers ||| {name} has more than {limit} gzip members; FIX Lens does not read gzip files with that many. ||| {name} tiene más de {limit} miembros gzip; FIX Lens no lee archivos gzip con tantos miembros.
pieces.tooManyFields ||| Log has more than {limit} fields; split the log into smaller chunks. ||| El log tiene más de {limit} campos; divídalo en partes más pequeñas.
limits.tooManyFields ||| Pasted log has more than {limit} fields; split the log into smaller chunks. ||| El log pegado tiene más de {limit} campos; divídalo en partes más pequeñas.
framing.tooManyFields ||| more than {limit} fields ||| más de {limit} campos
delimited.tooManyCells ||| Text has more than {limit} cells; split it into smaller parts. ||| El texto tiene más de {limit} celdas; divídalo en partes más pequeñas.
main.repeatsLeftOut ||| Left out because the same file was chosen more than once: {names} ||| No se han leído por haberse elegido el mismo archivo más de una vez: {names}
