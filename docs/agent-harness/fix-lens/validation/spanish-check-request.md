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

page.tagline ||| Runs entirely in this page. Nothing you paste is sent, stored or logged. ||| Funciona por completo en esta página. Nada de lo que pegue se envía, se guarda ni se registra.
page.language ||| Language ||| Idioma
page.notStarted ||| FIX Lens did not start. Open it through a web server, not as a file from disk. ||| FIX Lens no se ha iniciado. Ábralo a través de un servidor web, no como un archivo del disco.
page.openFile ||| Open a log file ||| Abrir un archivo de log
page.dropHint ||| or drop a file anywhere on this page ||| o suelte un archivo en cualquier parte de esta página
page.closeFile ||| Close file ||| Cerrar archivo
page.cancel ||| Cancel ||| Cancelar
page.readOthers ||| Read the other files ||| Leer los demás archivos
page.pasteLabel ||| Paste FIX log ||| Pegar log FIX
page.decode ||| Decode ||| Decodificar
page.search ||| Search ||| Buscar
page.searchPlaceholder ||| text, tag=value or #number ||| texto, tag=valor o #número
page.find ||| Find ||| Buscar
page.sortOrders ||| Sort orders by ||| Ordenar las órdenes por
page.sortFirst ||| First message ||| Primer mensaje
page.sortLast ||| Last message ||| Último mensaje
page.sortState ||| State ||| Estado
page.findOrders ||| Find orders by ID ||| Buscar órdenes por ID
page.findOrdersPlaceholder ||| ClOrdID, OrderID or ExecID ||| ClOrdID, OrderID o ExecID
page.summary ||| Decode summary ||| Resumen de la decodificación
page.timelineHeading ||| Timeline ||| Cronología
page.decodeHeading ||| Decode ||| Decodificación
page.aboutPrivacy ||| Nothing leaves your browser: the page makes no request with your data and stores nothing. ||| Nada sale de su navegador: la página no hace ninguna petición con sus datos y no guarda nada.
page.aboutDictionary ||| FIX dictionary: FIX Trading Community Orchestra, Apache License 2.0. ||| Diccionario FIX: FIX Trading Community Orchestra, Apache License 2.0.
page.aboutAffiliation ||| FIX Lens is not affiliated with the FIX Trading Community. ||| FIX Lens no está afiliado a la FIX Trading Community.
main.darkTheme ||| Dark theme ||| Tema oscuro
main.lightTheme ||| Light theme ||| Tema claro
main.bytes.one ||| {count} byte ||| {count} byte
main.bytes.other ||| {count} bytes ||| {count} bytes
main.messages.one ||| {count} message ||| {count} mensaje
main.messages.other ||| {count} messages ||| {count} mensajes
main.progress ||| {step}: {read} of {total}, {messages} ||| {step}: {read} de {total}, {messages}
main.stepReading ||| Reading ||| Leyendo
main.stepReadingFile ||| Reading {name} ||| Leyendo {name}
main.stepSessions ||| Sessions ||| Sesiones
main.stepOrders ||| Orders ||| Órdenes
main.stepPreparing ||| Preparing the page ||| Preparando la página
main.stepSearching ||| Searching ||| Buscando
main.fileRow ||| {name}, {size}, {messages}, {first} to {last} ||| {name}, {size}, {messages}, {first} a {last}
main.earlier ||| Earlier ||| Antes
main.later ||| Later ||| Después
main.files ||| {count} files ||| {count} archivos
main.fileLabel ||| {name}, {size} ||| {name}, {size}
main.readyLabel ||| {name}, {size}, {messages} ||| {name}, {size}, {messages}
main.rulesCleared ||| Session rules were cleared because the order of the files changed ||| Las reglas de sesión se han borrado porque cambió el orden de los archivos
filework.capture ||| {name} is a network capture. FIX Lens cannot read it yet. ||| {name} es una captura de red. FIX Lens aún no puede leerla.
filework.notText ||| {name} is not a text file. ||| {name} no es un archivo de texto.
filework.damaged ||| {name} is damaged and cannot be read ||| {name} está dañado y no se puede leer
filework.openOne ||| Open at least one file. ||| Abra al menos un archivo.
filework.files ||| {count} files ||| {count} archivos
filework.empty ||| No FIX messages found in the file. ||| No se han encontrado mensajes FIX en el archivo.
filework.errorAt ||| Message {number}: {problem} at line {line}, column {column} ||| Mensaje {number}: {problem} en la línea {line}, columna {column}
filework.errorAtFile ||| Message {number}: {problem} at {file}, line {line}, column {column} ||| Mensaje {number}: {problem} en {file}, línea {line}, columna {column}
filework.unknownType ||| Unknown message type: {type} ||| Tipo de mensaje desconocido: {type}
filework.notReady ||| No file is ready. ||| No hay ningún archivo listo.
filework.badOrder ||| Order must list every file index once. ||| El orden debe nombrar una vez cada índice de archivo.
pieces.tooLarge ||| Log has {bytes} bytes and {messages} message candidates; split the log into smaller chunks. ||| El log tiene {bytes} bytes y {messages} posibles mensajes; divídalo en partes más pequeñas.
limits.tooLarge ||| Log has {bytes} bytes and {messages} message candidates; split the log into smaller chunks. ||| El log tiene {bytes} bytes y {messages} posibles mensajes; divídalo en partes más pequeñas.
framing.error ||| Message {number}: {problem} at position {position} ||| Mensaje {number}: {problem} en la posición {position}
framing.noBeginString ||| no BeginString ||| sin BeginString
framing.fieldWithoutEquals ||| field without '=' ||| campo sin '='
framing.badTag ||| bad tag '{tag}' ||| tag incorrecto '{tag}'
framing.headerOrder ||| header order wrong ||| orden de la cabecera incorrecto
framing.missingChecksum ||| missing CheckSum (tag 10) ||| falta CheckSum (tag 10)
framing.checksumFormat ||| CheckSum format wrong ||| formato de CheckSum incorrecto
framing.bodyLengthNotNumber ||| BodyLength (9) not a number ||| BodyLength (9) no es un número
framing.bodyLengthMismatch ||| BodyLength (9) says {expected}, actual {actual} ||| BodyLength (9) dice {expected}, real {actual}
framing.checksumMismatch ||| CheckSum mismatch ||| CheckSum no coincide
decode.unknownValue ||| unknown value ||| valor desconocido
decode.unknownTag ||| Unknown tag {tag} ||| Tag desconocido {tag}
decode.label ||| Message {number}: {title} ||| Mensaje {number}: {title}
decode.unsupported ||| unsupported version {version} ||| versión no admitida {version}
validate.unknownTag ||| Unknown tag {tag} ||| Tag desconocido {tag}
validate.required ||| {label} is required in {name} and is missing ||| {label} es obligatorio en {name} y falta
validate.duplicate ||| {label} appears more than once ||| {label} aparece más de una vez
validate.emptyValue ||| {label} has no value ||| {label} no tiene valor
validate.notInCodeSet ||| {label} has a value that is not in its code set ||| {label} tiene un valor que no está en su conjunto de códigos
validate.badFormat ||| {label} does not have the form of {type} ||| {label} no tiene la forma de {type}
groups.unknownTag ||| Unknown tag {tag} ||| Tag desconocido {tag}
groups.requiredInEntry ||| {label} is required in each {group} entry and is missing from entry {entry} ||| {label} es obligatorio en cada entrada de {group} y falta en la entrada {entry}
groups.count.one ||| {label} says {value}, {count} entry found ||| {label} dice {value}, se encontró {count} entrada
groups.count.other ||| {label} says {value}, {count} entries found ||| {label} dice {value}, se encontraron {count} entradas
groups.outside ||| {label} belongs to the {group} group and appears outside it ||| {label} pertenece al grupo {group} y aparece fuera de él
groups.notInMessage ||| {label} is not defined for {name} in {version} ||| {label} no está definido para {name} en {version}
groups.first ||| A {group} entry must start with {label} ||| Una entrada de {group} debe empezar por {label}
execution.noExecType ||| ExecutionReport (no ExecType) ||| ExecutionReport (sin ExecType)
execution.execType ||| ExecutionReport (ExecType {execType}) ||| ExecutionReport (ExecType {execType})
sessions.choseSub ||| You chose to separate this pair by SubID and LocationID. ||| Ha elegido separar este par por SubID y LocationID.
sessions.choseComp ||| You chose to read this pair as one session. ||| Ha elegido leer este par como una sola sesión.
sessions.logonsSplit ||| Logons of this pair carry different SubIDs or LocationIDs, so each is its own session. ||| Los Logon de este par llevan SubID o LocationID distintos, así que cada uno es una sesión propia.
sessions.logonsSame ||| The Logons of this pair carry the same SubIDs and LocationIDs, so it is one session. ||| Los Logon de este par llevan los mismos SubID y LocationID, así que es una sola sesión.
sessions.noLogon ||| No Logon for this pair. ||| No hay Logon para este par.
sessions.breaksComp.one ||| Read as one session its sequence numbers break {count} time; ||| Leído como una sola sesión, sus números de secuencia se rompen {count} vez;
sessions.breaksComp.other ||| Read as one session its sequence numbers break {count} times; ||| Leído como una sola sesión, sus números de secuencia se rompen {count} veces;
sessions.breaksSub.one ||| read by SubID and LocationID, {count} time. ||| leído por SubID y LocationID, {count} vez.
sessions.breaksSub.other ||| read by SubID and LocationID, {count} times. ||| leído por SubID y LocationID, {count} veces.
sessions.eachOwn ||| So each is its own session. ||| Así que cada uno es una sesión propia.
sessions.oneSession ||| So it is one session. ||| Así que es una sola sesión.
sessions.noLogonInLog ||| No Logon in the log, so late heartbeats are not checked. ||| No hay Logon en el log, así que no se comprueban los Heartbeat tardíos.
sessions.noInterval ||| The Logon has no usable HeartBtInt (108), so late heartbeats are not checked. ||| El Logon no tiene un HeartBtInt (108) utilizable, así que no se comprueban los Heartbeat tardíos.
sessions.unreadable.one ||| {count} message has no readable SendingTime (52) and is not checked for late heartbeats. ||| {count} mensaje no tiene un SendingTime (52) legible y no se comprueba para los Heartbeat tardíos.
sessions.unreadable.other ||| {count} messages have no readable SendingTime (52) and are not checked for late heartbeats. ||| {count} mensajes no tienen un SendingTime (52) legible y no se comprueban para los Heartbeat tardíos.
timeline.rejects ||| rejects #{number} ({name}) ||| rechaza #{number} ({name})
timeline.rejectsMissing ||| rejects number {number}, which is not in this log ||| rechaza el número {number}, que no está en este log
timeline.tagNamed ||| tag {tag} {name} ||| tag {tag} {name}
timeline.tag ||| tag {tag} ||| tag {tag}
timeline.messageType ||| message type {type} ||| tipo de mensaje {type}
timeline.reason ||| reason: {reason} ||| motivo: {reason}
timeline.badRange ||| the range asked cannot be read ||| el rango pedido no se puede leer
timeline.asked ||| asked {begin} to {end} ||| pidió de {begin} a {end}
timeline.askedLatest ||| asked {begin} to the latest ({end}) ||| pidió de {begin} al último ({end})
timeline.resent ||| resent {runs} ||| reenviados {runs}
timeline.gapFilled ||| gap-filled {runs} ||| cubiertos con GapFill {runs}
timeline.notAnswered ||| not answered {runs} ||| sin respuesta {runs}
timeline.late ||| nothing from {sender} between {from} and {to}; the interval is {interval} s ||| nada de {sender} entre {from} y {to}; el intervalo es de {interval} s
timeline.restart ||| restart ||| reinicio
timeline.backToOne ||| numbers back to 1 ||| los números vuelven a 1
timeline.continued ||| numbers continued ||| los números continúan
timeline.wentTo ||| numbers went to {seq}, expected {expected} ||| los números pasaron a {seq}, se esperaba {expected}
timeline.resetFlag ||| ResetSeqNumFlag set ||| ResetSeqNumFlag activado
timeline.dailyReset ||| daily reset ||| reinicio diario
timeline.noTestReqId ||| no TestReqID (112) ||| sin TestReqID (112)
timeline.testNotAnswered ||| not answered in this log ||| sin respuesta en este log
timeline.answers ||| answers #{number} ||| responde a #{number}
timeline.answeredBy ||| answered by #{number} ||| respondido por #{number}
timeline.notBefore ||| number {seq} is not in this log before it ||| el número {seq} no está antes en este log
timeline.repeats ||| repeats #{number} ||| repite #{number}
timeline.expected ||| expected {expected}, received {seq} ||| se esperaba {expected}, se recibió {seq}
timeline.newSeqNo ||| NewSeqNo {next} is not above the expected {expected}; the expected number does not move ||| NewSeqNo {next} no es mayor que el esperado {expected}; el número esperado no cambia
timeline.noLogout ||| the session's last message, #{number}, was not a Logout ||| el último mensaje de la sesión, #{number}, no fue un Logout
orderbook.notCheckedFill ||| Not checked: this fill has no usable quantity or price. ||| No comprobado: esta ejecución no tiene una cantidad o un precio utilizables.
orderbook.notCheckedReference ||| Not checked: it cancels or corrects an execution that is not in the log before it. ||| No comprobado: cancela o corrige una ejecución que no está antes en el log.
orderbook.notCheckedTruncated ||| Not checked: the order's first messages are not in the log. ||| No comprobado: los primeros mensajes de la orden no están en el log.
orderbook.replaceNote ||| LeavesQty and OrdStatus not checked against OrderQty: it changed by a replace. ||| LeavesQty y OrdStatus no se comprueban contra OrderQty: cambió por un reemplazo.
orderbook.sourceBase ||| #{number} for {quantity} ||| #{number} por {quantity}
orderbook.sourceMore ||| {list} and {count} more ||| {list} y {count} más
orderbook.noFills ||| no fills ||| sin ejecuciones
orderbook.cumQty ||| CumQty is {cumQty}; the fills give {total} ({source}). ||| CumQty es {cumQty}; las ejecuciones dan {total} ({source}).
orderbook.avgPxZero ||| AvgPx is {avgPx}; the fills give 0 ({source}). ||| AvgPx es {avgPx}; las ejecuciones dan 0 ({source}).
orderbook.avgPx ||| AvgPx is {avgPx}; the fills give {average} ({source}). ||| AvgPx es {avgPx}; las ejecuciones dan {average} ({source}).
orderbook.leavesTerminal ||| LeavesQty is {leavesQty}; it is 0 for an order that is {status}. ||| LeavesQty es {leavesQty}; es 0 para una orden que está {status}.
orderbook.leavesDifference ||| LeavesQty is {leavesQty}; OrderQty {orderQty} minus CumQty {cumQty} gives {difference}. ||| LeavesQty es {leavesQty}; OrderQty {orderQty} menos CumQty {cumQty} da {difference}.
orderbook.filledCumQty ||| OrdStatus is Filled, but CumQty {cumQty} is not OrderQty {orderQty}. ||| OrdStatus es Filled, pero CumQty {cumQty} no es OrderQty {orderQty}.
orderbook.filledLeaves ||| OrdStatus is Filled, but LeavesQty is {leavesQty}. ||| OrdStatus es Filled, pero LeavesQty es {leavesQty}.
orderbook.partiallyFilled ||| OrdStatus is PartiallyFilled, but CumQty is {cumQty}. ||| OrdStatus es PartiallyFilled, pero CumQty es {cumQty}.
orderbook.cumDown ||| CumQty went down from {previous} (#{number}) to {cumQty} without a trade cancel or correction. ||| CumQty bajó de {previous} (#{number}) a {cumQty} sin una cancelación ni una corrección de ejecución.
orderbook.fokPartial ||| A FOK order was filled in part: {filled} of {orderQty}. ||| Una orden FOK se ejecutó en parte: {filled} de {orderQty}.
orderbook.filledInFull ||| filled in full ||| ejecutada por completo
orderbook.filledInPart ||| filled in part, the rest cancelled ||| ejecutada en parte, el resto cancelado
orderbook.cancelledNoFill ||| cancelled without a fill ||| cancelada sin ejecución
present.seq ||| seq {number} ||| sec. {number}
present.tradeNote ||| Bought and sold are filled quantities from execution reports in this log, counted once per ExecID, after trade cancels and corrections. ||| Comprado y vendido son las cantidades ejecutadas según los ExecutionReport de este log, contadas una vez por ExecID, después de las cancelaciones y correcciones de ejecución.
present.noTrades ||| No orders or fills in the messages shown. ||| No hay órdenes ni ejecuciones en los mensajes mostrados.
present.noEvents ||| No timeline events found. ||| No se han encontrado eventos en la cronología.
present.unmatched.one ||| {count} trade cancel or correction refers to an execution that is not in this log. ||| {count} cancelación o corrección de ejecución se refiere a una ejecución que no está en este log.
present.unmatched.other ||| {count} trade cancels or corrections refer to an execution that is not in this log. ||| {count} cancelaciones o correcciones de ejecución se refieren a una ejecución que no está en este log.
present.leftOut.one ||| {count} fill was left out because its quantity or price is not a number. ||| Se dejó fuera {count} ejecución porque su cantidad o su precio no es un número.
present.leftOut.other ||| {count} fills were left out because their quantity or price is not a number. ||| Se dejaron fuera {count} ejecuciones porque su cantidad o su precio no es un número.
present.shownOf ||| {shown} of {total} {nouns} ||| {shown} de {total} {nouns}
present.total ||| {count} {noun} ||| {count} {noun}
present.valid.one ||| {count} valid ||| {count} válido
present.valid.other ||| {count} valid ||| {count} válidos
present.malformed.one ||| {count} malformed ||| {count} mal formado
present.malformed.other ||| {count} malformed ||| {count} mal formados
present.gaps.one ||| {count} sequence gap ||| {count} salto de secuencia
present.gaps.other ||| {count} sequence gaps ||| {count} saltos de secuencia
present.orders.one ||| {count} order ||| {count} orden
present.orders.other ||| {count} orders ||| {count} órdenes
present.withFindings.one ||| {count} with findings ||| {count} con incidencias
present.withFindings.other ||| {count} with findings ||| {count} con incidencias
present.separate ||| Separate by SubID and LocationID ||| Separar por SubID y LocationID
present.readAsOne ||| Read as one session ||| Leer como una sola sesión
present.reason ||| reason: {reason} ||| motivo: {reason}
present.filledAt ||| {quantity} filled @ {price} ||| {quantity} ejecutado @ {price}
present.filled ||| {quantity} filled ||| {quantity} ejecutado
present.asOf ||| as of message {number} ||| según el mensaje {number}
present.fillsCountedFrom ||| fills counted from message {number} ||| ejecuciones contadas desde el mensaje {number}
present.repeatsEvent ||| repeats #{number} ||| repite #{number}
present.alsoTo ||| #{number} (to {target}) ||| #{number} (a {target})
present.listAnd ||| {items} and {last} ||| {items} y {last}
present.also.one ||| The same execution is in message {list}. ||| La misma ejecución está en el mensaje {list}.
present.also.other ||| The same execution is in messages {list}. ||| La misma ejecución está en los mensajes {list}.
present.answers ||| answers #{number} ||| responde a #{number}
present.notAnswered ||| not answered ||| sin respuesta
present.answeredBy ||| answered by #{number} ||| respondido por #{number}
present.malformedTitle ||| Malformed message ||| Mensaje mal formado
present.repeatsMessage ||| Repeats message #{number}. ||| Repite el mensaje #{number}.
present.file ||| File ||| Archivo
present.place ||| {file}, line {line} ||| {file}, línea {line}
present.noMatch ||| No {nouns} match the current filters. ||| No hay {nouns} que coincidan con los filtros actuales.
paging.messages ||| messages ||| mensajes
paging.items ||| {label} {from} to {to} of {total} ||| {label} {from} a {to} de {total}
paging.itemsShown ||| {label} {from} to {to} of {total} shown ||| {label} {from} a {to} de {total} en pantalla
paging.sessions ||| Sessions {from} to {to} of {total} ||| Sesiones {from} a {to} de {total}
paging.sessionsShown ||| Sessions {from} to {to} of {total} shown ||| Sesiones {from} a {to} de {total} en pantalla
paging.orders ||| Orders {from} to {to} of {total} ||| Órdenes {from} a {to} de {total}
paging.ordersShown ||| Orders {from} to {to} of {total} shown ||| Órdenes {from} a {to} de {total} en pantalla
paging.symbols ||| Symbols {from} to {to} of {total} ||| Símbolos {from} a {to} de {total}
paging.symbolsShown ||| Symbols {from} to {to} of {total} shown ||| Símbolos {from} a {to} de {total} en pantalla
render.symbol ||| Symbol ||| Símbolo
render.buyOrders ||| Buy orders ||| Órdenes de compra
render.bought ||| Bought ||| Comprado
render.avgBuy ||| Avg buy ||| Precio medio de compra
render.sellOrders ||| Sell orders ||| Órdenes de venta
render.sold ||| Sold ||| Vendido
render.avgSell ||| Avg sell ||| Precio medio de venta
render.net ||| Net ||| Neto
render.all ||| All ||| Todos
render.onlyFindings ||| Only messages with findings ||| Solo mensajes con incidencias
render.clearFilters ||| Clear filters ||| Quitar filtros
render.session ||| Session ||| Sesión
render.messages ||| Messages ||| Mensajes
render.first ||| First ||| Primero
render.last ||| Last ||| Último
render.gaps ||| Gaps ||| Saltos
render.tooLow ||| Too low ||| Demasiado bajos
render.resends ||| Resends ||| Reenvíos
render.rejects ||| Rejects ||| Rechazos
render.restarts ||| Restarts ||| Reinicios
render.late ||| Late ||| Tardíos
render.clean ||| clean ||| sin incidencias
render.pageFirst ||| First ||| Primera
render.pagePrevious ||| Previous ||| Anterior
render.pageNext ||| Next ||| Siguiente
render.pageLast ||| Last ||| Última
render.showAll ||| Show all messages ||| Mostrar todos los mensajes
render.order ||| Order ||| Orden
render.orderSession ||| Session ||| Sesión
render.terms ||| Terms ||| Condiciones
render.state ||| State ||| Estado
render.filled ||| Filled ||| Ejecutado
render.avgPx ||| Avg px ||| Precio medio
render.findings ||| Findings ||| Incidencias
render.tag ||| Tag ||| Tag
render.field ||| Field ||| Campo
render.value ||| Value ||| Valor
render.meaning ||| Meaning ||| Significado
fix.name ||| FIX log ||| Log FIX
fix.noun.one ||| message ||| mensaje
fix.noun.other ||| messages ||| mensajes
fix.empty ||| No FIX messages found in the pasted text. ||| No se han encontrado mensajes FIX en el texto pegado.
fix.account ||| Account ||| Account
fix.reread ||| Could not reread the FIX message. ||| No se pudo volver a leer el mensaje FIX.
delimited.name ||| Order history (delimited) ||| Historial de órdenes (delimitado)
delimited.noun.one ||| row ||| fila
delimited.noun.other ||| rows ||| filas
delimited.empty ||| No rows found in the pasted text. ||| No se han encontrado filas en el texto pegado.
delimited.label ||| Row ||| Fila
delimited.account ||| Account ||| Account
delimited.client ||| Client ||| Cliente
delimited.executor ||| Executor ||| Ejecutor
delimited.rowError ||| Row {number}: {count} values where the header has {expected} ||| Fila {number}: {count} valores donde la cabecera tiene {expected}
delimited.tooLarge ||| Text has {bytes} bytes and {messages} rows; split it into smaller parts. ||| El texto tiene {bytes} bytes y {messages} filas; divídalo en partes más pequeñas.
