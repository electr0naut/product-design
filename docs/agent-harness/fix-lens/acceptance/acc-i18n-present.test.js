// @vitest-environment jsdom
// FXL-78: the texts of the view come from the catalogue. With Spanish set, what `present` gives and what
// `render` and `draw` put on the page is Spanish; with English set it is the English of before. The file
// work takes its language from the `open` message, and without one it answers in English; the names of its
// steps are the same in every language. Every expected text is written out here from the catalogue of the
// ticket. Runs from the repo root.
import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { analyse, reanalyse } from "../src/analyse.js";
import { present } from "../src/present.js";
import { render, draw } from "../src/render.js";
import { pageLabel } from "../src/paging.js";
import { createFileWork } from "../src/filework.js";

vi.setConfig({ testTimeout: 120_000 });

const i18n = () => import("../src/i18n/index.js");
const setLanguage = async (code) => { (await i18n()).setLanguage(code); };
const language = async () => (await i18n()).language();
beforeEach(() => setLanguage("en"));
afterEach(() => setLanguage("en"));
async function both(fn) {
  await setLanguage("en");
  const en = await fn();
  await setLanguage("es");
  const es = await fn();
  await setLanguage("en");
  return { en, es };
}

const S = "\x01";
const utf8 = (text) => new TextEncoder().encode(text);
function fixmsg(fields, begin = "FIX.4.4") {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${utf8(body).length}${S}`;
  let sum = 0;
  for (const b of utf8(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
const AT = "20240102-10:00:00";
let seqs = {};
// the header of the next message of `from` to `to`
const head = (type, from, to) => [[35, type], [49, from], [56, to], [34, (seqs[from + to] = (seqs[from + to] ?? 0) + 1)], [52, AT]];
const broken = (line) => line.replace(/10=\d{3}\|$/, "10=999|");

const HTML = readFileSync("index.html", "utf8");
const page = () => { document.documentElement.innerHTML = HTML.replace(/^[\s\S]*?<html[^>]*>/i, "").replace(/<\/html>[\s\S]*$/i, ""); };
const all = (sel) => [...document.querySelectorAll(sel)];
const texts = (sel) => all(sel).map((n) => n.textContent.trim());

// A log with a little of everything: three orders, a fill twice, a status request, a test request, a gap,
// a trade cancel of an execution that is not there, a fill without a quantity, and a malformed message.
function mixed() {
  seqs = {};
  const report = (id, order, execType, status, symbol, side, ...extra) => fixmsg([...head("8", "BRK", "CLI"), [37, `O${order}`], [11, `C${order}`], [17, id],
    [150, execType], [39, status], [55, symbol], [54, side], ...extra]);
  const lines = [
    fixmsg([...head("A", "CLI", "BRK"), [98, 0], [108, 30]]),
    fixmsg([...head("A", "BRK", "CLI"), [98, 0], [108, 30]]),
    fixmsg([...head("D", "CLI", "BRK"), [11, "C1"], [1, "ACC1"], [55, "AAA"], [54, "1"], [60, AT], [38, "100"], [40, "2"], [44, "10"], [59, "3"]]),
    report("E1", 1, "F", "1", "AAA", "1", [32, "40"], [31, "10"], [151, "60"], [14, "40"], [6, "10"]),
  ];
  // the same fill again, as it stands: the sequence number goes back for it
  seqs.BRKCLI -= 1;
  lines.push(
    report("E1", 1, "F", "1", "AAA", "1", [32, "40"], [31, "10"], [151, "60"], [14, "40"], [6, "10"]),
    report("E2", 1, "4", "4", "AAA", "1", [151, "0"], [14, "40"], [6, "10"], [58, "done"]),
    fixmsg([...head("1", "CLI", "BRK"), [112, "T1"]]),
    fixmsg([...head("0", "BRK", "CLI"), [112, "T1"]]),
    report("E9", 9, "H", "1", "BBB", "2", [19, "E0"], [151, "60"], [14, "40"], [6, "10"]),
    report("E8", 8, "F", "1", "BBB", "2", [32, "x"], [31, "10"], [151, "60"], [14, "40"], [6, "10"]),
    fixmsg([...head("H", "CLI", "BRK"), [11, "C1"], [790, "R1"], [55, "AAA"], [54, "1"]]),
    fixmsg([...head("8", "BRK", "CLI"), [37, "O1"], [11, "C1"], [17, "E6"], [790, "R1"], [150, "I"], [39, "4"], [55, "AAA"], [54, "1"], [151, "0"], [14, "40"], [6, "10"]]),
    fixmsg([...head("H", "CLI", "BRK"), [11, "C1"], [790, "R2"], [55, "AAA"], [54, "1"]]),
  );
  seqs.CLIBRK += 2;
  lines.push(fixmsg(head("0", "CLI", "BRK")), "8=FIX.4.4|9=5|35=0|10=000|");
  return lines.join("\n");
}

describe("what present gives", () => {
  test("the strip of figures: the reader, the messages, valid, malformed, gaps, orders and findings", async () => {
    const text = mixed();
    const one = fixmsg([[35, "0"], [49, "A"], [56, "B"], [34, 1], [52, AT]]);
    const stats = (log, view) => present(analyse(log), view, log).stats.map((s) => s.text);
    const { en, es } = await both(() => [stats(text, {}), stats(text, { filters: { account: "ACC1" } }), stats(one, {}), stats(`${one}\n${broken(one)}\n${broken(one)}`, {})]);
    expect(en).toEqual([
      ["FIX log", "15 messages", "14 valid", "1 malformed", "1 sequence gap", "3 orders", "1 with findings"],
      ["FIX log", "7 of 15 messages", "0 sequence gaps", "1 order", "0 with findings"],
      ["FIX log", "1 message", "1 valid", "0 malformed", "0 sequence gaps", "0 orders", "0 with findings"],
      ["FIX log", "3 messages", "1 valid", "2 malformed", "0 sequence gaps", "0 orders", "0 with findings"],
    ]);
    expect(es).toEqual([
      ["Log FIX", "15 mensajes", "14 válidos", "1 mal formado", "1 salto de secuencia", "3 órdenes", "1 con incidencias"],
      ["Log FIX", "7 de 15 mensajes", "0 saltos de secuencia", "1 orden", "0 con incidencias"],
      ["Log FIX", "1 mensaje", "1 válido", "0 mal formados", "0 saltos de secuencia", "0 órdenes", "0 con incidencias"],
      ["Log FIX", "3 mensajes", "1 válido", "2 mal formados", "0 saltos de secuencia", "0 órdenes", "0 con incidencias"],
    ]);
  });

  test("the strip of a delimited text counts rows", async () => {
    const rows = "symbol,side,clordid,qty\nVOD.L,buy,K1,10\nBP.L,sell,K2,5\n";
    const row = "symbol,side,clordid\nA,buy,K\n";
    const stats = (text) => present(analyse(text), {}, text).stats.map((s) => s.text);
    const { en, es } = await both(() => [stats(rows), stats(row), present(analyse("symbol,side,clordid\n"), {}, "").empty]);
    expect(en).toEqual([
      ["Order history (delimited)", "2 rows", "2 valid", "0 malformed", "2 orders", "0 with findings"],
      ["Order history (delimited)", "1 row", "1 valid", "0 malformed", "1 order", "0 with findings"],
      "No rows found in the pasted text.",
    ]);
    expect(es).toEqual([
      ["Historial de órdenes (formato delimitado)", "2 filas", "2 válidos", "0 mal formados", "2 órdenes", "0 con incidencias"],
      ["Historial de órdenes (formato delimitado)", "1 fila", "1 válido", "0 mal formados", "1 orden", "0 con incidencias"],
      "No se han encontrado filas en el texto pegado.",
    ]);
  });

  test("the trading summary: its note, what was left out and what was not matched, for one and for more", async () => {
    const text = mixed();
    seqs = {};
    const fill = (n, qty, extra = []) => fixmsg([...head("8", "BRK", "CLI"), [37, `O${n}`], [11, `C${n}`], [17, `E${n}`], [150, "F"], [39, "1"], [55, "AAA"], [54, "1"], [32, qty], [31, "10"], ...extra]);
    const cancel = (n) => fixmsg([...head("8", "BRK", "CLI"), [37, `O${n}`], [11, `C${n}`], [17, `X${n}`], [150, "H"], [19, `E0${n}`], [39, "1"], [55, "AAA"], [54, "1"]]);
    const more = [fill(1, "10"), fill(2, "x"), fill(3, "y"), cancel(4), cancel(5)].join("\n");
    const trades = (log) => { const { note, empty, unmatched, leftOut } = present(analyse(log), {}, log).trades; return { note, empty, unmatched, leftOut }; };
    const { en, es } = await both(() => [trades(text), trades(more)]);
    const NOTE = "Bought and sold are filled quantities from execution reports in this log, counted once per ExecID, after trade cancels and corrections.";
    const NOTA = "Comprado y vendido son las cantidades ejecutadas según los ExecutionReport de este log, contadas una vez por ExecID, tras aplicar las cancelaciones y correcciones de ejecución.";
    expect(en).toEqual([
      { note: NOTE, empty: null, unmatched: "1 trade cancel or correction refers to an execution that is not in this log.", leftOut: "1 fill was left out because its quantity or price is not a number." },
      { note: NOTE, empty: null, unmatched: "2 trade cancels or corrections refer to an execution that is not in this log.", leftOut: "2 fills were left out because their quantity or price is not a number." },
    ]);
    expect(es).toEqual([
      { note: NOTA, empty: null, unmatched: "1 cancelación o corrección de ejecución se refiere a una ejecución que no está en este log.", leftOut: "Se dejó fuera 1 ejecución porque su cantidad o su precio no es un número." },
      { note: NOTA, empty: null, unmatched: "2 cancelaciones o correcciones de ejecución se refieren a una ejecución que no está en este log.", leftOut: "Se dejaron fuera 2 ejecuciones porque su cantidad o su precio no es un número." },
    ]);
  });

  test("nothing to show: no trades, no events, and no message that matches the filters", async () => {
    const text = mixed();
    const nothing = () => { const p = present(analyse(text), { search: "zzzz" }, text); return [p.empty, p.trades.empty, p.timeline.empty, p.cards.length]; };
    const { en, es } = await both(nothing);
    expect(en).toEqual(["No messages match the current filters.", "No orders or fills in the messages shown.", "No timeline events found.", 0]);
    expect(es).toEqual(["No hay mensajes que coincidan con los filtros actuales.", "No hay órdenes ni ejecuciones en los mensajes mostrados.", "No se han encontrado eventos en la cronología.", 0]);
  });

  test("no row of a delimited text matches: the noun is the reader's", async () => {
    const rows = "symbol,side,clordid,account\nVOD.L,buy,K1,A1\nBP.L,sell,K2,A2\n";
    const { en, es } = await both(() => present(analyse(rows), { filters: { account: "nobody" } }, rows).empty);
    expect(en).toBe("No rows match the current filters.");
    expect(es).toBe("No hay filas que coincidan con los filtros actuales.");
  });

  test("the timeline: the sequence number, an answer, a repeat, and the texts of the events", async () => {
    const text = mixed();
    const rows = () => present(analyse(text), {}, text).timeline.rows.map((r) => [r.badge, r.seq, r.detail, r.answer, r.repeat]);
    const { en, es } = await both(rows);
    expect(en).toEqual([
      ["Logon", "seq 1", null, null, null],
      ["Logon", "seq 1", null, null, null],
      ["NewOrder", "seq 2", null, null, null],
      ["Fill", "seq 2", null, null, null],
      ["Fill", "seq 2", null, null, "repeats #4"],
      ["Cancelled", "seq 3", null, null, null],
      ["TestRequest", "seq 3", "answered by #8", null, null],
      ["Heartbeat", "seq 4", "answers #7", null, null],
      ["TradeCancel", "seq 5", null, null, null],
      ["Fill", "seq 6", null, null, null],
      ["OrderStatusRequest", "seq 4", null, "answered by #12", null],
      ["OrderStatus", "seq 7", null, "answers #11", null],
      ["OrderStatusRequest", "seq 5", null, "not answered", null],
      ["SequenceGap", "seq 8", "expected 6, received 8", null, null],
      ["Heartbeat", "seq 8", null, null, null],
    ]);
    expect(es).toEqual([
      ["Logon", "sec. 1", null, null, null],
      ["Logon", "sec. 1", null, null, null],
      ["NewOrder", "sec. 2", null, null, null],
      ["Fill", "sec. 2", null, null, null],
      ["Fill", "sec. 2", null, null, "repite #4"],
      ["Cancelled", "sec. 3", null, null, null],
      ["TestRequest", "sec. 3", "respondido por #8", null, null],
      ["Heartbeat", "sec. 4", "responde a #7", null, null],
      ["TradeCancel", "sec. 5", null, null, null],
      ["Fill", "sec. 6", null, null, null],
      ["OrderStatusRequest", "sec. 4", null, "respondido por #12", null],
      ["OrderStatus", "sec. 7", null, "responde a #11", null],
      ["OrderStatusRequest", "sec. 5", null, "sin respuesta", null],
      ["SequenceGap", "sec. 8", "se esperaba 6, se recibió 8", null, null],
      ["Heartbeat", "sec. 8", null, null, null],
    ]);
  });

  test("the cards: the title of a malformed message, its error, a repeat, the notes and the sequence number", async () => {
    const text = mixed();
    const cards = () => present(analyse(text), {}, text).cards.map((c) => [c.number, c.title, c.seq ?? null, c.repeat ?? null, c.error ?? null, c.notes?.length ? c.notes : null])
      .filter(([number]) => ["#1", "#5", "#9", "#15"].includes(number));
    const { en, es } = await both(cards);
    expect(en).toEqual([
      ["#1", "Logon", "seq 1", null, null, null],
      ["#5", "ExecutionReport", "seq 2", "Repeats message #4.", null, null],
      ["#9", "ExecutionReport", "seq 5", null, null, ["Not checked: it cancels or corrects an execution that is not in the log before it."]],
      ["#15", "Malformed message", null, null, expect.stringMatching(/^Message 15: CheckSum mismatch at position \d+$/), null],
    ]);
    expect(es).toEqual([
      ["#1", "Logon", "sec. 1", null, null, null],
      ["#5", "ExecutionReport", "sec. 2", "Repite el mensaje #4.", null, null],
      ["#9", "ExecutionReport", "sec. 5", null, null, ["No comprobado: cancela o corrige una ejecución que no aparece antes en el log."]],
      ["#15", "Mensaje mal formado", null, null, expect.stringMatching(/^Mensaje 15: CheckSum no coincide en la posición \d+$/), null],
    ]);
  });

  test("the same execution in other messages: in one, and in several with the session it went to", async () => {
    seqs = {};
    const fill = (to, execId) => fixmsg([...head("8", "BRK", to), [37, "O1"], [11, "C1"], [17, execId], [150, "F"], [39, "1"], [55, "AAA"], [54, "1"], [32, "40"], [31, "10"]]);
    const text = [fill("CLI", "E1"), fill("CLI", "E1"), fill("CLI", "E1"), fill("DROP", "E1"), fill("CLI", "E2"), fill("CLI", "E2")].join("\n");
    const also = () => present(analyse(text), {}, text).cards.map((c) => c.also);
    const { en, es } = await both(also);
    expect(en).toEqual([
      "The same execution is in messages #2 (to CLI), #3 (to CLI) and #4 (to DROP).",
      "The same execution is in messages #1 (to CLI), #3 (to CLI) and #4 (to DROP).",
      "The same execution is in messages #1 (to CLI), #2 (to CLI) and #4 (to DROP).",
      "The same execution is in messages #1 (to CLI), #2 (to CLI) and #3 (to CLI).",
      "The same execution is in message #6 (to CLI).",
      "The same execution is in message #5 (to CLI).",
    ]);
    expect(es).toEqual([
      "La misma ejecución está en los mensajes #2 (a CLI), #3 (a CLI) y #4 (a DROP).",
      "La misma ejecución está en los mensajes #1 (a CLI), #3 (a CLI) y #4 (a DROP).",
      "La misma ejecución está en los mensajes #1 (a CLI), #2 (a CLI) y #4 (a DROP).",
      "La misma ejecución está en los mensajes #1 (a CLI), #2 (a CLI) y #3 (a CLI).",
      "La misma ejecución está en el mensaje #6 (a CLI).",
      "La misma ejecución está en el mensaje #5 (a CLI).",
    ]);
  });

  test("the banner of an order: its state with the fills, how it ended, the reason of a reject, and where its fills are counted from", async () => {
    seqs = {};
    const report = (id, order, execType, status, ...extra) => fixmsg([...head("8", "BRK", "CLI"), [37, `O${order}`], [11, `C${order}`], [17, id], [150, execType], [39, status], [55, "AAA"], [54, "1"], ...extra]);
    const text = [
      fixmsg([...head("D", "CLI", "BRK"), [11, "C1"], [55, "AAA"], [54, "1"], [60, AT], [38, "100"], [40, "2"], [44, "10"], [59, "3"]]),
      report("E1", 1, "F", "1", [32, "40"], [31, "10"], [151, "60"], [14, "40"], [6, "10"]),
      report("E2", 1, "4", "4", [151, "0"], [14, "40"], [6, "10"]),
      fixmsg([...head("D", "CLI", "BRK"), [11, "C2"], [55, "AAA"], [54, "1"], [60, AT], [38, "100"], [40, "1"]]),
      report("E3", 2, "8", "8", [103, "1"], [151, "0"], [14, "0"], [6, "0"], [58, "no such symbol"]),
      report("E4", 3, "F", "1", [32, "5"], [31, "2"], [151, "5"], [14, "50"], [6, "9"]),
      report("E5", 3, "F", "1", [32, "5"], [31, "2"], [151, "5"], [14, "55"], [6, "8"]),
      report("E6", 4, "F", "1", [32, "40"], [151, "60"], [14, "40"]),
    ].join("\n");
    const seen = () => {
      const r = analyse(text);
      return { stories: ["C1", "C2", "C3", "C4"].map((id) => present(r, { orderId: id }, text).story), states: present(r, {}, text).orderList.rows.map((row) => row.cells[2]) };
    };
    const { en, es } = await both(seen);
    expect(en).toEqual({
      stories: [
        { ids: "C1 · O1", terms: "Buy 100 AAA @ 10 Limit", state: "Canceled · 40 filled @ 10 · filled in part, the rest cancelled · as of message 3", base: null },
        { ids: "C2 · O2", terms: "Buy 100 AAA Market", state: 'Rejected · reason: UnknownSymbol · "no such symbol" · as of message 5', base: null },
        { ids: "C3 · O3", terms: "Buy AAA", state: "PartiallyFilled · 55 filled @ ≈8.36363636 · as of message 7", base: "fills counted from message 6" },
        { ids: "C4 · O4", terms: "Buy AAA", state: "PartiallyFilled · 40 filled · as of message 8", base: "fills counted from message 8" },
      ],
      states: ["Canceled · filled in part, the rest cancelled", "Rejected", "PartiallyFilled", "PartiallyFilled"],
    });
    expect(es).toEqual({
      stories: [
        { ids: "C1 · O1", terms: "Buy 100 AAA @ 10 Limit", state: "Canceled · 40 ejecutado @ 10 · ejecutada en parte, el resto cancelado · hasta el mensaje 3", base: null },
        { ids: "C2 · O2", terms: "Buy 100 AAA Market", state: 'Rejected · motivo: UnknownSymbol · "no such symbol" · hasta el mensaje 5', base: null },
        { ids: "C3 · O3", terms: "Buy AAA", state: "PartiallyFilled · 55 ejecutado @ ≈8.36363636 · hasta el mensaje 7", base: "ejecuciones contadas desde el mensaje 6" },
        { ids: "C4 · O4", terms: "Buy AAA", state: "PartiallyFilled · 40 ejecutado · hasta el mensaje 8", base: "ejecuciones contadas desde el mensaje 8" },
      ],
      states: ["Canceled · ejecutada en parte, el resto cancelado", "Rejected", "PartiallyFilled", "PartiallyFilled"],
    });
  });

  test("the sessions: the notes, the rule of a pair and the button that changes it", async () => {
    const sub = (seq, id) => fixmsg([[35, "0"], [49, "BUY"], [50, id], [56, "SELL"], [34, seq], [52, AT]]);
    const text = [sub(1, "D1"), sub(2, "D2"), sub(3, "D1"), sub(4, "D2")].join("\n");
    const seen = () => {
      const r = analyse(text);
      const first = present(r, {}, text).sessions;
      const second = present(reanalyse(r, { [first.rules[0].key]: "sub" }), {}, text).sessions;
      return [first.notes, first.rules.map((rule) => [rule.text, rule.next, rule.label]), second.rules.map((rule) => [rule.text, rule.next, rule.label])];
    };
    const { en, es } = await both(seen);
    expect(en).toEqual([
      ["BUY ↔ SELL: No Logon in the log, so late heartbeats are not checked."],
      [["BUY ↔ SELL: No Logon for this pair. Read as one session its sequence numbers break 0 times; read by SubID and LocationID, 2 times. So it is one session.", "sub", "Separate by SubID and LocationID"]],
      [["BUY ↔ SELL: You chose to separate this pair by SubID and LocationID.", "comp", "Read as one session"]],
    ]);
    expect(es).toEqual([
      ["BUY ↔ SELL: No hay Logon en el log, así que no se comprueba si hay retrasos en los Heartbeat."],
      [["BUY ↔ SELL: No hay Logon para este par. Leído como una sola sesión, la secuencia se interrumpe 0 veces; separado por SubID y LocationID, 2 veces. Así que es una sola sesión.", "sub", "Separar por SubID y LocationID"]],
      [["BUY ↔ SELL: Ha elegido separar este par por SubID y LocationID.", "comp", "Leer como una sola sesión"]],
    ]);
  });

  test("the labels of the filters are the reader's, and a log that is too large is refused in the language set", async () => {
    const text = mixed();
    const rows = "symbol,side,clordid,account,client,executor\nVOD.L,buy,K1,A1,C1,X1\n";
    const labels = (log) => present(analyse(log), {}, log).filters.selects.map((s) => s.label);
    const big = "x".repeat(10_485_761);
    const { en, es } = await both(() => [labels(text), labels(rows), present(analyse(big), {}, big)]);
    expect(en).toEqual([
      ["Account", "SenderCompID", "SenderSubID", "TargetCompID", "TargetSubID"],
      ["Account", "Client", "Executor"],
      { refused: true, warning: "Log has 10485761 bytes and 0 message candidates; split the log into smaller chunks." },
    ]);
    expect(es).toEqual([
      ["Account", "SenderCompID", "SenderSubID", "TargetCompID", "TargetSubID"],
      ["Account", "Cliente", "Ejecutor"],
      { refused: true, warning: "El log tiene 10485761 bytes y 0 posibles mensajes; divídalo en partes más pequeñas." },
    ]);
  });
});

// 201 orders of 201 clients in 201 symbols, each filled: more than a page of messages, orders, sessions and symbols
function many() {
  seqs = {};
  const lines = [];
  for (let i = 1; i <= 201; i += 1) {
    lines.push(fixmsg([...head("D", `CLI${i}`, "BRK"), [11, `C${i}`], [1, "ACC"], [55, `S${i}`], [54, "1"], [60, AT], [38, "10"], [40, "1"]]));
    lines.push(fixmsg([...head("8", "BRK", `CLI${i}`), [37, `O${i}`], [11, `C${i}`], [17, `E${i}`], [150, "F"], [39, "2"], [1, "ACC"], [55, `S${i}`], [54, "1"],
      [32, "10"], [31, "5"], [151, "0"], [14, "10"], [6, "5"]]));
  }
  return lines.join("\n");
}

describe("the lines of the pages", () => {
  test("messages, orders, sessions and symbols, all of them and those shown", async () => {
    const text = many();
    const lines = (view) => { const p = present(analyse(text), view, text); return [p.pager.label, p.orderList.pager.label, p.sessions.pager.label, p.trades.pager.label]; };
    const { en, es } = await both(() => [lines({}), lines({ filters: { account: "ACC" } }), lines({ page: 3, orderPage: 2, sessionPage: 2, tradePage: 2 })]);
    expect(en).toEqual([
      ["Messages 1 to 200 of 402", "Orders 1 to 200 of 201", "Sessions 1 to 200 of 201", "Symbols 1 to 200 of 201"],
      ["Messages 1 to 200 of 402 shown", "Orders 1 to 200 of 201 shown", "Sessions 1 to 200 of 201", "Symbols 1 to 200 of 201 shown"],
      ["Messages 401 to 402 of 402", "Orders 201 to 201 of 201", "Sessions 201 to 201 of 201", "Symbols 201 to 201 of 201"],
    ]);
    expect(es).toEqual([
      ["Mensajes 1 a 200 de 402", "Órdenes 1 a 200 de 201", "Sesiones 1 a 200 de 201", "Símbolos 1 a 200 de 201"],
      ["Mensajes 1 a 200 de 402 en pantalla", "Órdenes 1 a 200 de 201 en pantalla", "Sesiones 1 a 200 de 201", "Símbolos 1 a 200 de 201 en pantalla"],
      ["Mensajes 401 a 402 de 402", "Órdenes 201 a 201 de 201", "Sesiones 201 a 201 de 201", "Símbolos 201 a 201 de 201"],
    ]);
  });

  test("pageLabel: the general sentence takes the reader's noun, and the page's own lists have their sentences", async () => {
    const info = { from: 201, to: 400, total: 12345 };
    const labels = () => [
      pageLabel(info), pageLabel(info, true), pageLabel(info, false, "rows"), pageLabel(info, true, "filas"),
      pageLabel(info, false, "sessions"), pageLabel(info, true, "sessions"), pageLabel(info, false, "orders"), pageLabel(info, true, "orders"),
      pageLabel(info, false, "symbols"), pageLabel(info, true, "symbols"),
    ];
    const { en, es } = await both(labels);
    expect(en).toEqual([
      "Messages 201 to 400 of 12,345", "Messages 201 to 400 of 12,345 shown", "Rows 201 to 400 of 12,345", "Filas 201 to 400 of 12,345 shown",
      "Sessions 201 to 400 of 12,345", "Sessions 201 to 400 of 12,345 shown", "Orders 201 to 400 of 12,345", "Orders 201 to 400 of 12,345 shown",
      "Symbols 201 to 400 of 12,345", "Symbols 201 to 400 of 12,345 shown",
    ]);
    expect(es).toEqual([
      "Mensajes 201 a 400 de 12,345", "Mensajes 201 a 400 de 12,345 en pantalla", "Rows 201 a 400 de 12,345", "Filas 201 a 400 de 12,345 en pantalla",
      "Sesiones 201 a 400 de 12,345", "Sesiones 201 a 400 de 12,345 en pantalla", "Órdenes 201 a 400 de 12,345", "Órdenes 201 a 400 de 12,345 en pantalla",
      "Símbolos 201 a 400 de 12,345", "Símbolos 201 a 400 de 12,345 en pantalla",
    ]);
  });
});

describe("what render and draw put on the page", () => {
  const heads = (sel) => texts(`${sel} thead th`);
  function seen() {
    return {
      trades: heads("#summary table.trade-table"),
      orders: heads("#summary table.order-table"),
      sessions: heads("#summary table.session-table"),
      fields: [...new Set(texts("#decode article.card thead th"))],
      pagers: all("nav.pager").map((nav) => [...nav.querySelectorAll("button")].map((b) => b.textContent)),
      pageInfo: texts("nav.pager span.page-info"),
      firstOptions: [...new Set(all("#summary label.filter select").map((s) => s.options[0].textContent))],
      filterLabels: texts("#summary label.filter span"),
      findingsOnly: texts("#summary div.filters label:not(.filter) span"),
      clear: texts("#summary button.clear-filters"),
      stats: texts("#summary .stats .stat"),
      reader: texts("#summary .stats .reader"),
    };
  }
  const EN = {
    trades: ["Symbol", "Buy orders", "Bought", "Avg buy", "Sell orders", "Sold", "Avg sell", "Net"],
    orders: ["Order", "Session", "Terms", "State", "Filled", "Avg px", "Findings"],
    sessions: ["Session", "Messages", "First", "Last", "Gaps", "Too low", "Resends", "Rejects", "Restarts", "Late"],
    fields: ["Tag", "Field", "Value", "Meaning"],
    button: ["First", "Previous", "Next", "Last"],
  };
  const ES = {
    trades: ["Símbolo", "Órdenes de compra", "Comprado", "Precio medio de compra", "Órdenes de venta", "Vendido", "Precio medio de venta", "Neto"],
    orders: ["Orden", "Sesión", "Condiciones", "Estado", "Ejecutado", "Precio medio", "Incidencias"],
    sessions: ["Sesión", "Mensajes", "Primero", "Último", "Saltos", "Demasiado bajos", "Reenvíos", "Rechazos", "Reinicios", "Tardíos"],
    fields: ["Tag", "Campo", "Valor", "Significado"],
    button: ["Primera", "Anterior", "Siguiente", "Última"],
  };

  test("render: the heads of the tables, the buttons of the pagers and the controls of the filters", async () => {
    const text = many();
    const drawn = () => { page(); render(analyse(text), { filters: { account: "ACC" } }, {}, text); return seen(); };
    const { en, es } = await both(drawn);
    expect(en).toMatchObject({ trades: EN.trades, orders: EN.orders, sessions: EN.sessions, fields: EN.fields });
    expect(es).toMatchObject({ trades: ES.trades, orders: ES.orders, sessions: ES.sessions, fields: ES.fields });
    expect(en.pagers.length).toBeGreaterThanOrEqual(4);
    expect(es.pagers.length).toBe(en.pagers.length);
    for (const buttons of en.pagers) expect(buttons).toEqual(EN.button);
    for (const buttons of es.pagers) expect(buttons).toEqual(ES.button);
    expect([...new Set(en.pageInfo)].sort()).toEqual(["Messages 1 to 200 of 402 shown", "Orders 1 to 200 of 201 shown", "Sessions 1 to 200 of 201", "Symbols 1 to 200 of 201 shown"]);
    expect([...new Set(es.pageInfo)].sort()).toEqual(["Mensajes 1 a 200 de 402 en pantalla", "Sesiones 1 a 200 de 201", "Símbolos 1 a 200 de 201 en pantalla", "Órdenes 1 a 200 de 201 en pantalla"].sort());
    expect([en.firstOptions, en.findingsOnly, en.clear]).toEqual([["All"], ["Only messages with findings"], ["Clear filters"]]);
    expect([es.firstOptions, es.findingsOnly, es.clear]).toEqual([["Todos"], ["Solo mensajes con incidencias"], ["Quitar filtros"]]);
    expect(es.filterLabels).toEqual(en.filterLabels);
    expect(en.reader).toEqual(["FIX log"]);
    expect(es.reader).toEqual(["Log FIX"]);
    expect(es.stats[0]).toBe("402 de 402 mensajes");
  });

  test("render: an order that is picked has its banner and the button back to all messages; a session that ended cleanly says so", async () => {
    seqs = {};
    const text = [
      fixmsg([...head("A", "CLI", "BRK"), [98, 0], [108, 30]]), fixmsg([...head("A", "BRK", "CLI"), [98, 0], [108, 30]]),
      fixmsg([...head("D", "CLI", "BRK"), [11, "C1"], [55, "AAA"], [54, "1"], [60, AT], [38, "100"], [40, "2"], [44, "10"], [59, "3"]]),
      fixmsg([...head("8", "BRK", "CLI"), [37, "O1"], [11, "C1"], [17, "E1"], [150, "F"], [39, "1"], [55, "AAA"], [54, "1"], [32, "40"], [31, "10"], [151, "60"], [14, "40"], [6, "10"]]),
      fixmsg([...head("8", "BRK", "CLI"), [37, "O1"], [11, "C1"], [17, "E2"], [150, "4"], [39, "4"], [55, "AAA"], [54, "1"], [151, "0"], [14, "40"], [6, "10"]]),
      fixmsg(head("5", "CLI", "BRK")), fixmsg(head("5", "BRK", "CLI")),
    ].join("\n");
    const drawn = () => {
      page();
      render(analyse(text), { orderId: "C1" }, {}, text);
      return { showAll: texts("#summary button.show-all"), clean: texts("#summary .session-end"), summary: document.querySelector("#summary").textContent, timeline: texts("#timeline li.event").join(" | ") };
    };
    const { en, es } = await both(drawn);
    expect([en.showAll, en.clean]).toEqual([["Show all messages"], ["clean"]]);
    expect([es.showAll, es.clean]).toEqual([["Mostrar todos los mensajes"], ["sin incidencias"]]);
    expect(en.summary).toContain("Canceled · 40 filled @ 10 · filled in part, the rest cancelled · as of message 5");
    expect(es.summary).toContain("Canceled · 40 ejecutado @ 10 · ejecutada en parte, el resto cancelado · hasta el mensaje 5");
    expect(en.summary).toContain("3 of 7 messages");
    expect(es.summary).toContain("3 de 7 mensajes");
    expect(en.timeline).toContain("seq 2");
    expect(es.timeline).toContain("sec. 2");
    expect(es.timeline).not.toContain("seq 2");
  });

  test("draw: what present gave in Spanish is drawn in Spanish, with the texts of the drawing in the language set then", async () => {
    const text = mixed();
    await setLanguage("es");
    const presented = structuredClone(present(analyse(text), {}, text));
    page();
    draw(presented, {});
    const spanish = { ...seen(), decode: document.querySelector("#decode").textContent, summary: document.querySelector("#summary").textContent, timeline: document.querySelector("#timeline").textContent };
    await setLanguage("en");
    expect(spanish).toMatchObject({ trades: ES.trades, orders: ES.orders, sessions: ES.sessions, fields: ES.fields, firstOptions: ["Todos"], findingsOnly: ["Solo mensajes con incidencias"], clear: [] });
    expect(spanish.stats).toEqual(["15 mensajes", "14 válidos", "1 mal formado", "1 salto de secuencia", "3 órdenes"]);
    expect(spanish.decode).toContain("Mensaje mal formado");
    expect(spanish.decode).toContain("Repite el mensaje #4.");
    expect(spanish.decode).toContain("No comprobado: a esta ejecución le falta una cantidad o un precio utilizable.");
    expect(spanish.summary).toContain("Comprado y vendido son las cantidades ejecutadas según los ExecutionReport de este log");
    expect(spanish.summary).toContain("Se dejó fuera 1 ejecución porque su cantidad o su precio no es un número.");
    expect(spanish.summary).toContain("1 con incidencias");
    expect(spanish.timeline).toContain("respondido por #12");
    expect(spanish.timeline).toContain("sin respuesta");
    // nothing of the English of the same page is left
    for (const english of ["Malformed message", "Repeats message", "The same execution", "Not checked", "Bought and sold", "was left out", "answered by", "Bought", "Findings", "Meaning"]) {
      expect(spanish.summary + spanish.timeline + spanish.decode).not.toContain(english);
    }
  });
});

// ---- the file work ----
function fileOf(bytes, name = "session.log") {
  return { name, size: bytes.length, slice: (start = 0, end = bytes.length) => ({ arrayBuffer: async () => bytes.slice(start, end).buffer }) };
}
function worker() {
  const posts = [];
  const work = createFileWork((message) => posts.push(structuredClone(message)));
  return { posts, work, of: (type) => posts.filter((p) => p.type === type), last: (type) => posts.filter((p) => p.type === type).at(-1) };
}
const beat = (seq, from = "A") => fixmsg([[35, "0"], [49, from], [56, "B"], [34, seq], [52, AT]]);
const CAPTURE = Uint8Array.from([0xd4, 0xc3, 0xb2, 0xa1, 2, 0, 4, 0, 0, 0, 0, 0]);
const BINARY = Uint8Array.from([0, 1, 2, 3, 0, 0, 0, 255, 254, 0, 0, 0, 0, 0]);
const DAMAGED = Uint8Array.from([0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 3, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
// an `open` message as the page sends it: with a language only when it is not English
const open = (files, code) => ({ type: "open", files, ...(code ? { language: code } : {}) });

describe("the file work", () => {
  test("a file that cannot be read is refused in the language of the open message", async () => {
    const reasons = async (code) => {
      const list = [];
      for (const [bytes, name] of [[CAPTURE, "cap.pcap"], [BINARY, "a.bin"], [DAMAGED, "a.gz"]]) {
        const w = worker();
        await w.work.handle(open([fileOf(bytes, name)], code));
        list.push(w.last("refused").reason);
      }
      const w = worker();
      await w.work.handle(open([], code));
      list.push(w.last("failed").text);
      return list;
    };
    expect(await reasons("es")).toEqual([
      "cap.pcap es una captura de red. FIX Lens aún no puede leerla.",
      "a.bin no es un archivo de texto.",
      "a.gz está dañado y no se puede leer",
      "Abra al menos un archivo.",
    ]);
    expect(await reasons()).toEqual([
      "cap.pcap is a network capture. FIX Lens cannot read it yet.",
      "a.bin is not a text file.",
      "a.gz is damaged and cannot be read",
      "Open at least one file.",
    ]);
  });

  test("a file opened in Spanish is presented in Spanish, with the error of a message at its line and column", async () => {
    const text = [beat(1), beat(2), broken(beat(3)), beat(5)].join("\n");
    const presented = async (code) => {
      const w = worker();
      await w.work.handle(open([fileOf(utf8(text))], code));
      await w.work.handle({ type: "view", view: {}, id: 1, includeFileContext: true });
      const p = w.last("presented").presented;
      return { stats: p.stats.map((s) => s.text), cards: p.cards.map((c) => [c.title, c.seq ?? null, c.error ?? null]), gap: p.timeline.rows.map((r) => r.detail).filter(Boolean) };
    };
    expect(await presented("es")).toEqual({
      stats: ["Log FIX", "4 mensajes", "3 válidos", "1 mal formado", "1 salto de secuencia", "0 órdenes", "0 con incidencias"],
      cards: [["Heartbeat", "sec. 1", null], ["Heartbeat", "sec. 2", null], ["Mensaje mal formado", null, "Mensaje 3: CheckSum no coincide en la línea 3, columna 57"], ["Heartbeat", "sec. 5", null]],
      gap: ["se esperaba 3, se recibió 5"],
    });
    expect(await presented()).toEqual({
      stats: ["FIX log", "4 messages", "3 valid", "1 malformed", "1 sequence gap", "0 orders", "0 with findings"],
      cards: [["Heartbeat", "seq 1", null], ["Heartbeat", "seq 2", null], ["Malformed message", null, "Message 3: CheckSum mismatch at line 3, column 57"], ["Heartbeat", "seq 5", null]],
      gap: ["expected 3, received 5"],
    });
  });

  test("several files: the name of the set, the File filter, the place of a card and an error with its file", async () => {
    const one = `${beat(1)}\n${broken(beat(2))}\n`;
    const two = `${beat(2)}\n${broken(beat(3))}`;
    const presented = async (code) => {
      const w = worker();
      await w.work.handle(open([fileOf(utf8(one), "one.log"), fileOf(utf8(two), "two.log")], code));
      await w.work.handle({ type: "view", view: {}, id: 1, includeFileContext: true });
      const p = w.last("presented").presented;
      return { name: w.last("ready").file, file: p.filters.file.label, cards: p.cards.map((c) => [c.title, c.place, c.error ?? null]) };
    };
    expect(await presented("es")).toEqual({
      name: "2 archivos",
      file: "Archivo",
      cards: [
        ["Heartbeat", "one.log, línea 1", null],
        ["Mensaje mal formado", "one.log, línea 2", "Mensaje 2: CheckSum no coincide en one.log, línea 2, columna 57"],
        ["Heartbeat", "two.log, línea 1", null],
        ["Mensaje mal formado", "two.log, línea 2", "Mensaje 4: CheckSum no coincide en two.log, línea 2, columna 57"],
      ],
    });
    expect(await presented()).toEqual({
      name: "2 files",
      file: "File",
      cards: [
        ["Heartbeat", "one.log, line 1", null],
        ["Malformed message", "one.log, line 2", "Message 2: CheckSum mismatch at one.log, line 2, column 57"],
        ["Heartbeat", "two.log, line 1", null],
        ["Malformed message", "two.log, line 2", "Message 4: CheckSum mismatch at two.log, line 2, column 57"],
      ],
    });
  });

  test("a file without a FIX message says so in the language of the open message", async () => {
    const empty = async (code) => {
      const w = worker();
      await w.work.handle(open([fileOf(utf8("hello\n"))], code));
      await w.work.handle({ type: "view", view: {}, id: 1, includeFileContext: true });
      return w.last("presented").presented.empty;
    };
    expect(await empty("es")).toBe("No se han encontrado mensajes FIX en el archivo.");
    expect(await empty()).toBe("No FIX messages found in the file.");
  });

  test("the same work answers in English again when the next open message names no language", async () => {
    const text = [beat(1), broken(beat(2))].join("\n");
    const w = worker();
    const cards = async () => {
      await w.work.handle({ type: "view", view: {}, id: 1, includeFileContext: true });
      return w.last("presented").presented.cards.map((c) => [c.title, c.error ?? null]);
    };
    await w.work.handle(open([fileOf(utf8(text))], "es"));
    expect(await cards()).toEqual([["Heartbeat", null], ["Mensaje mal formado", "Mensaje 2: CheckSum no coincide en la línea 2, columna 57"]]);
    await w.work.handle(open([fileOf(utf8(text))]));
    expect(await cards()).toEqual([["Heartbeat", null], ["Malformed message", "Message 2: CheckSum mismatch at line 2, column 57"]]);
    await w.work.handle(open([fileOf(CAPTURE, "cap.pcap")]));
    expect(w.last("refused").reason).toBe("cap.pcap is a network capture. FIX Lens cannot read it yet.");
    await w.work.handle(open([fileOf(CAPTURE, "cap.pcap")], "es"));
    expect(w.last("refused").reason).toBe("cap.pcap es una captura de red. FIX Lens aún no puede leerla.");
    // a language the catalogue does not have is English
    await w.work.handle(open([fileOf(CAPTURE, "cap.pcap")], "fr"));
    expect(w.last("refused").reason).toBe("cap.pcap is a network capture. FIX Lens cannot read it yet.");
  });

  test("a message before any file is ready, and one of an unknown type, fail in the language of the last open message", async () => {
    const w = worker();
    await w.work.handle(open([fileOf(CAPTURE, "cap.pcap")], "es"));
    await w.work.handle({ type: "view", view: {}, id: 7 });
    expect(w.last("failed").text).toBe("No hay ningún archivo listo.");
    await w.work.handle({ type: "dance" });
    expect(w.last("failed").text).toBe("Tipo de mensaje desconocido: dance");
    await w.work.handle(open([fileOf(CAPTURE, "cap.pcap")]));
    await w.work.handle({ type: "view", view: {}, id: 8 });
    expect(w.last("failed").text).toBe("No file is ready.");
    await w.work.handle({ type: "dance" });
    expect(w.last("failed").text).toBe("Unknown message type: dance");
  });

  test("an order of the files that is no order is refused in the language of the open message", async () => {
    const refused = async (code) => {
      const w = worker();
      await w.work.handle(open([fileOf(utf8(`${beat(1)}\n`), "one.log"), fileOf(utf8(`${beat(2)}\n`), "two.log")], code));
      await w.work.handle({ type: "order", order: [0, 0] });
      return w.last("failed").text;
    };
    expect(await refused("es")).toBe("El orden debe incluir cada índice de archivo exactamente una vez.");
    expect(await refused()).toBe("Order must list every file index once.");
  });

  test("the names of the steps are the same in every language", async () => {
    const steps = async (code) => {
      const w = worker();
      await w.work.handle(open([fileOf(utf8(`${beat(1)}\n`), "one.log"), fileOf(utf8(`${beat(2)}\n`), "two.log")], code));
      const single = worker();
      await single.work.handle(open([fileOf(utf8(`${beat(1)}\n`))], code));
      return [[...new Set(w.of("progress").map((p) => p.step))], [...new Set(single.of("progress").map((p) => p.step))], w.last("ready").file];
    };
    const spanish = await steps("es");
    const english = await steps();
    expect(spanish.slice(0, 2)).toEqual([
      ["Reading one.log", "Reading two.log", "Sessions", "Orders", "Preparing the page"],
      ["Reading", "Sessions", "Orders", "Preparing the page"],
    ]);
    expect(english.slice(0, 2)).toEqual(spanish.slice(0, 2));
    expect([spanish[2], english[2]]).toEqual(["2 archivos", "2 files"]);
  });

  test("the file work sets the language of its own module graph and the test's language is English afterwards", async () => {
    const w = worker();
    await w.work.handle(open([fileOf(CAPTURE, "cap.pcap")], "es"));
    expect(await language()).toBe("es");
    await w.work.handle(open([fileOf(CAPTURE, "cap.pcap")]));
    expect(await language()).toBe("en");
  });
});
