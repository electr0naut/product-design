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

Notes for these ten: "finding" (a problem the page found in a message) is "incidencia" throughout the page. {count}, {shown}, {limit} are numbers; {list} is a list of message numbers; {start} is the beginning of a long text that was cut.

main.unexpected ||| FIX Lens could not read the log because of an unexpected error. ||| FIX Lens no ha podido leer el log por un error inesperado.
filework.unexpected ||| FIX Lens could not read the log because of an unexpected error. ||| FIX Lens no ha podido leer el log por un error inesperado.
pieces.lineTooLong ||| A line of the log is longer than {limit} bytes; FIX Lens does not read lines that long. ||| Una línea del log tiene más de {limit} bytes; FIX Lens no lee líneas tan largas.
present.alsoMany ||| The same execution is in {count} other messages. The first {shown} are {list}. ||| La misma ejecución está en otros {count} mensajes. Los primeros {shown} son {list}.
present.moreFields.one ||| {count} more field is not shown. ||| No se muestra {count} campo más.
present.moreFields.other ||| {count} more fields are not shown. ||| No se muestran {count} campos más.
present.moreFindings.one ||| {count} more finding is not shown. ||| No se muestra {count} incidencia más.
present.moreFindings.other ||| {count} more findings are not shown. ||| No se muestran {count} incidencias más.
present.filterMore ||| The first {shown} of {count} values are listed. ||| Se listan los primeros {shown} de {count} valores.
shown.cut ||| {start}… ({count} characters in all) ||| {start}… ({count} caracteres en total)
