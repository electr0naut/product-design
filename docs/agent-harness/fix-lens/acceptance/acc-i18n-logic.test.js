// FXL-77: the texts of the logic modules come from the catalogue. With Spanish set, what `analyse` and the
// readers give is the Spanish of the catalogue, with the same values in the same places; with English set it
// is the English of before, to the letter. Every expected text is written out here from the catalogue of
// the ticket. The names of FIX and of the events are no texts and are the same in both languages.
// Runs from the repo root.
import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { analyse, reanalyse } from "../src/interpret.js";
import { checkLimits } from "../src/limits.js";
import { createPieceReader } from "../src/pieces.js";
import { fixReader } from "../src/readers/fix.js";
import { delimitedReader } from "../src/readers/delimited.js";

const i18n = () => import("../src/i18n/index.js");
const setLanguage = async (code) => { (await i18n()).setLanguage(code); };
beforeEach(() => setLanguage("en"));
afterEach(() => setLanguage("en"));
// what `fn` gives in English, then in Spanish; English is set again afterwards
async function both(fn) {
  await setLanguage("en");
  const en = fn();
  await setLanguage("es");
  const es = fn();
  await setLanguage("en");
  return { en, es };
}

const S = "\x01";
const enc = new TextEncoder();
function fixmsg(fields, begin = "FIX.4.4") {
  const body = fields.map(([t, v]) => `${t}=${v}${S}`).join("");
  const head = `8=${begin}${S}9=${enc.encode(body).length}${S}`;
  let sum = 0;
  for (const b of enc.encode(head + body)) sum += b;
  return (head + body + `10=${String(sum % 256).padStart(3, "0")}${S}`).replaceAll(S, "|");
}
const at = (s) => `20240102-10:${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
// a message of BUY to SELL with its sequence number, sent `s` seconds after 10:00:00
const m = (type, seq, s, extra = [], from = "BUY", to = "SELL") => fixmsg([[35, type], [49, from], [56, to], [34, seq], [52, at(s)], ...extra]);
const back = (type, seq, s, extra = []) => m(type, seq, s, extra, "SELL", "BUY");
const LOGON = [[98, 0], [108, 30]];
const log = (...lines) => lines.join("\n");
const details = (r) => r.timeline.filter((e) => e.detail).map((e) => [e.number, e.name, e.detail]);

describe("framing and limits", () => {
  const heartbeat = m("0", 1, 0);
  const text = log(
    heartbeat,
    fixmsg([[35, 0], ["07", 2]]),
    heartbeat.replace(/\|9=\d+\|/, "|9=7|"),
    heartbeat.replace(/10=\d+\|$/, "10=000|"),
    "35=0|49=A|56=B|34=2|10=000|",
    "8=FIX.4.4|35=0|9=5|10=000|",
    "8=FIX.4.4|9=5|35=0|",
    "8=FIX.4.4|9=5|35=0|10=1x|",
    "8=FIX.4.4|9=x|35=0|10=000|",
  );

  test("the text of a malformed message names the problem and the position in the language set", async () => {
    const { en, es } = await both(() => analyse(text).errors.map((e) => [e.number, e.rule, e.position, e.text]));
    const places = en.map(([, , position]) => position);
    expect(en.map(([, , , t]) => t)).toEqual([
      `Message 2: bad tag '07' at position ${places[0]}`,
      `Message 3: BodyLength (9) says 7, actual 46 at position ${places[1]}`,
      `Message 4: CheckSum mismatch at position ${places[2]}`,
      `Message 5: no BeginString at position ${places[3]}`,
      `Message 6: header order wrong at position ${places[4]}`,
      `Message 7: missing CheckSum (tag 10) at position ${places[5]}`,
      `Message 8: CheckSum format wrong at position ${places[6]}`,
      `Message 9: BodyLength (9) not a number at position ${places[7]}`,
    ]);
    expect(es.map(([, , , t]) => t)).toEqual([
      `Mensaje 2: tag incorrecto '07' en la posición ${places[0]}`,
      `Mensaje 3: BodyLength (9) indica 7, la longitud real es 46 en la posición ${places[1]}`,
      `Mensaje 4: CheckSum no coincide en la posición ${places[2]}`,
      `Mensaje 5: sin BeginString en la posición ${places[3]}`,
      `Mensaje 6: orden de la cabecera incorrecto en la posición ${places[4]}`,
      `Mensaje 7: falta CheckSum (tag 10) en la posición ${places[5]}`,
      `Mensaje 8: formato de CheckSum incorrecto en la posición ${places[6]}`,
      `Mensaje 9: BodyLength (9) no es un número en la posición ${places[7]}`,
    ]);
    // the number, the rule and the position of an error are no texts
    expect(es.map(([number, rule, position]) => [number, rule, position])).toEqual(en.map(([number, rule, position]) => [number, rule, position]));
  });

  test("a log that is too large is refused in the language set, with its two numbers", async () => {
    const big = "x".repeat(10_485_761);
    const { en, es } = await both(() => [checkLimits(big).warning, analyse(`${heartbeat}\n${big}`).limit]);
    expect(en[0]).toBe("Pasted text has 10485761 bytes; the limit is 10485760 bytes. Split it into smaller parts.");
    expect(es[0]).toBe("El texto pegado tiene 10485761 bytes; el límite es de 10485760 bytes. Divídalo en partes más pequeñas.");
    const bytes = 10_485_762 + enc.encode(heartbeat).length;
    // since FXL-87 a text over the byte limit is refused for its bytes and is not split
    expect(en[1]).toEqual({ ok: false, bytes, messages: null, warning: `Pasted text has ${bytes} bytes; the limit is 10485760 bytes. Split it into smaller parts.` });
    expect(es[1]).toEqual({ ok: false, bytes, messages: null, warning: `El texto pegado tiene ${bytes} bytes; el límite es de 10485760 bytes. Divídalo en partes más pequeñas.` });
  });

  test("a file read in pieces that is too large is refused in the language set", async () => {
    const refusal = () => {
      const reader = createPieceReader({ bytes: 10, messages: 5 });
      const pushed = reader.push(enc.encode("8=FIX.4.4|9=5|35=0|10=000|\n8=FIX.4.4|"));
      return (pushed?.refused ?? reader.end().refused).warning;
    };
    const { en, es } = await both(refusal);
    expect(en).toBe("Log has 37 bytes and 0 message candidates; split the log into smaller chunks.");
    expect(es).toBe("El log tiene 37 bytes y 0 posibles mensajes; divídalo en partes más pequeñas.");
  });
});

describe("decoding and the findings of a message", () => {
  const order = (seq, extra) => m("D", seq, seq, [[11, `A${seq}`], [55, "IBM"], [54, "1"], [60, at(seq)], [38, "10"], [40, "1"], ...extra]);
  const labelled = (r) => r.decoded.map((d) => [d.label, ...d.findings.map((f) => `${f.rule}: ${f.text}`)]);

  test("the label of a message, an unknown value, an unknown tag and a version that is not supported", async () => {
    const text = log(
      m("A", 1, 0, LOGON),
      order(2, [[9999, "x"]]),
      m("ZZ", 3, 3),
      fixmsg([[35, "0"], [49, "BUY"], [56, "SELL"], [34, 4], [52, at(4)]], "FIX.9.9"),
    );
    const seen = (r) => r.decoded.map((d) => ({
      label: d.label,
      type: d.fields.find((f) => f.tag === 35)?.enumName ?? null,
      unknown: d.fields.filter((f) => f.tag === 9999 || f.tag === 49).map((f) => f.name),
    }));
    const { en, es } = await both(() => seen(analyse(text)));
    expect(en).toEqual([
      { label: "Message 1: Logon", type: "Logon", unknown: ["SenderCompID"] },
      { label: "Message 2: NewOrderSingle", type: "NewOrderSingle", unknown: ["SenderCompID", "Unknown tag 9999"] },
      { label: "Message 3: unknown value", type: "unknown value", unknown: ["SenderCompID"] },
      { label: "Message 4: unsupported version FIX.9.9", type: null, unknown: ["Unknown tag 49"] },
    ]);
    expect(es).toEqual([
      { label: "Mensaje 1: Logon", type: "Logon", unknown: ["SenderCompID"] },
      { label: "Mensaje 2: NewOrderSingle", type: "NewOrderSingle", unknown: ["SenderCompID", "Tag desconocido 9999"] },
      { label: "Mensaje 3: valor desconocido", type: "valor desconocido", unknown: ["SenderCompID"] },
      { label: "Mensaje 4: versión no admitida FIX.9.9", type: null, unknown: ["Tag desconocido 49"] },
    ]);
  });

  test("a finding of each kind of a field: missing, empty, wrong form, not in the code set, twice", async () => {
    const text = log(
      m("A", 1, 0, LOGON),
      fixmsg([[35, "0"], [49, "BUY"], [56, "SELL"], [34, 2]]),
      m("1", 3, 3, [[112, ""]]),
      m("D", 4, 4, [[11, "A4"], [55, "IBM"], [54, "1"], [60, at(4)], [38, "1e3"], [40, "Z"], [40, "1"]]),
      order(5, [[20001, ""]]),
    );
    const { en, es } = await both(() => labelled(analyse(text)));
    expect(en).toEqual([
      ["Message 1: Logon"],
      ["Message 2: Heartbeat", "required_missing: SendingTime (52) is required in Heartbeat and is missing"],
      ["Message 3: TestRequest", "empty_value: TestReqID (112) has no value"],
      ["Message 4: NewOrderSingle", "bad_format: OrderQty (38) does not have the form of Qty",
        "not_in_code_set: OrdType (40) has a value that is not in its code set", "duplicate_tag: OrdType (40) appears more than once"],
      ["Message 5: NewOrderSingle", "empty_value: Unknown tag 20001 has no value"],
    ]);
    expect(es).toEqual([
      ["Mensaje 1: Logon"],
      ["Mensaje 2: Heartbeat", "required_missing: SendingTime (52) es obligatorio en Heartbeat y falta"],
      ["Mensaje 3: TestRequest", "empty_value: TestReqID (112) no tiene valor"],
      ["Mensaje 4: NewOrderSingle", "bad_format: OrderQty (38) no se ajusta al formato de Qty",
        "not_in_code_set: OrdType (40) tiene un valor que no está en su conjunto de códigos", "duplicate_tag: OrdType (40) aparece más de una vez"],
      ["Mensaje 5: NewOrderSingle", "empty_value: Tag desconocido 20001 no tiene valor"],
    ]);
  });

  test("the findings of repeating groups: the count for one and for more, the first field, outside, not defined, missing in an entry", async () => {
    const text = log(
      m("A", 1, 0, LOGON),
      order(2, [[453, 2], [448, "P1"], [447, "D"], [452, 1]]),
      order(3, [[453, 1], [447, "D"], [448, "P"], [452, 1]]),
      order(4, [[447, "D"]]),
      m("0", 5, 5, [[448, "P1"]]),
      m("E", 6, 6, [[66, "L1"], [394, 1], [68, 2], [73, 2], [11, "C1"], [67, 1], [55, "X"], [54, 1], [38, 1], [11, "C2"], [55, "X"], [38, 1]]),
    );
    const groupRules = ["group_count", "group_first", "group_outside", "not_in_message", "required_missing"];
    const found = (r) => r.decoded.map((d) => d.findings.filter((f) => groupRules.includes(f.rule)).map((f) => f.text));
    const { en, es } = await both(() => found(analyse(text)));
    expect(en).toEqual([
      [],
      ["NoPartyIDs (453) says 2, 1 entry found"],
      ["NoPartyIDs (453) says 1, 2 entries found", "A NoPartyIDs entry must start with PartyID (448)"],
      ["PartyIDSource (447) belongs to the NoPartyIDs group and appears outside it"],
      ["PartyID (448) is not defined for Heartbeat in FIX.4.4"],
      ["ListSeqNo (67) is required in each NoOrders entry and is missing from entry 2", "Side (54) is required in each NoOrders entry and is missing from entry 2"],
    ]);
    expect(es).toEqual([
      [],
      ["NoPartyIDs (453) indica 2, se encontró 1 entrada"],
      ["NoPartyIDs (453) indica 1, se encontraron 2 entradas", "Una entrada de NoPartyIDs debe empezar por PartyID (448)"],
      ["PartyIDSource (447) pertenece al grupo NoPartyIDs y aparece fuera de él"],
      ["PartyID (448) no está definido para Heartbeat en FIX.4.4"],
      ["ListSeqNo (67) es obligatorio en cada entrada de NoOrders y falta en la entrada 2", "Side (54) es obligatorio en cada entrada de NoOrders y falta en la entrada 2"],
    ]);
  });
});

describe("sessions", () => {
  // a message of BUY with a SenderSubID
  const sub = (type, seq, s, id, extra = []) => fixmsg([[35, type], [49, "BUY"], [50, id], [56, "SELL"], [34, seq], [52, at(s)], ...extra]);
  const rules = (r) => r.pairs.map((p) => [p.rule, p.basis, p.text]);
  const notes = (r) => r.sessions.map((s) => s.heartbeat.note);

  test("a pair read by its Logons says so: different SubIDs, and the same ones", async () => {
    const split = log(sub("A", 1, 0, "D1", LOGON), sub("A", 1, 1, "D2", LOGON), sub("0", 2, 2, "D1"), sub("0", 2, 3, "D2"));
    const same = log(sub("A", 1, 0, "D1", LOGON), sub("0", 2, 2, "D1"), sub("0", 3, 3, "D2"));
    const { en, es } = await both(() => [rules(analyse(split)), rules(analyse(same))]);
    expect(en).toEqual([
      [["sub", "logons", "Logons of this pair carry different SubIDs or LocationIDs, so each is its own session."]],
      [["comp", "logons", "The Logons of this pair carry the same SubIDs and LocationIDs, so it is one session."]],
    ]);
    expect(es).toEqual([
      [["sub", "logons", "Los Logon de este par llevan SubID o LocationID distintos, así que cada uno es una sesión propia."]],
      [["comp", "logons", "Los Logon de este par llevan los mismos SubID y LocationID, así que es una sola sesión."]],
    ]);
  });

  test("a pair without a Logon counts its breaks, once and several times, and says what follows", async () => {
    const own = log(sub("0", 1, 0, "D1"), sub("0", 1, 1, "D2"), sub("0", 2, 2, "D1"), sub("0", 2, 3, "D2"), sub("0", 5, 4, "D1"));
    const one = log(sub("0", 1, 0, "D1"), sub("0", 2, 1, "D2"), sub("0", 3, 2, "D1"), sub("0", 4, 3, "D2"));
    const { en, es } = await both(() => [rules(analyse(own)), rules(analyse(one))]);
    expect(en).toEqual([
      [["sub", "sequence", "No Logon for this pair. Read as one session its sequence numbers break 3 times; read by SubID and LocationID, 1 time. So each is its own session."]],
      [["comp", "sequence", "No Logon for this pair. Read as one session its sequence numbers break 0 times; read by SubID and LocationID, 2 times. So it is one session."]],
    ]);
    expect(es).toEqual([
      [["sub", "sequence", "No hay Logon para este par. Leído como una sola sesión, la secuencia se interrumpe 3 veces; separado por SubID y LocationID, 1 vez. Así que cada uno es una sesión propia."]],
      [["comp", "sequence", "No hay Logon para este par. Leído como una sola sesión, la secuencia se interrumpe 0 veces; separado por SubID y LocationID, 2 veces. Así que es una sola sesión."]],
    ]);
  });

  test("a pair that breaks once when read as one session says it for one", async () => {
    // as one session 1, 2, 2, 3 breaks once at the second 2; by SubID each of the two counts on without a break
    const text = log(sub("0", 1, 0, "D1"), sub("0", 2, 1, "D1"), sub("0", 2, 2, "D2"), sub("0", 3, 3, "D2"));
    const { en, es } = await both(() => rules(analyse(text)));
    expect(en).toEqual([["sub", "sequence", "No Logon for this pair. Read as one session its sequence numbers break 1 time; read by SubID and LocationID, 0 times. So each is its own session."]]);
    expect(es).toEqual([["sub", "sequence", "No hay Logon para este par. Leído como una sola sesión, la secuencia se interrumpe 1 vez; separado por SubID y LocationID, 0 veces. Así que cada uno es una sesión propia."]]);
  });

  test("the rule the reader chose is said in the language set", async () => {
    const text = log(sub("0", 1, 0, "D1"), sub("0", 2, 1, "D2"), sub("0", 3, 2, "D1"), sub("0", 4, 3, "D2"));
    const chosen = () => {
      const r = analyse(text);
      const key = r.pairs[0].key;
      return [rules(reanalyse(r, { [key]: "sub" })), rules(reanalyse(r, { [key]: "comp" }))];
    };
    const { en, es } = await both(chosen);
    expect(en).toEqual([
      [["sub", "chosen", "You chose to separate this pair by SubID and LocationID."]],
      [["comp", "chosen", "You chose to read this pair as one session."]],
    ]);
    expect(es).toEqual([
      [["sub", "chosen", "Ha elegido separar este par por SubID y LocationID."]],
      [["comp", "chosen", "Ha elegido leer este par como una sola sesión."]],
    ]);
  });

  test("why late heartbeats are not checked: no Logon, no interval, one and two unreadable times", async () => {
    const unreadable = (seq) => fixmsg([[35, 0], [49, "BUY"], [56, "SELL"], [34, seq], [52, "bad"]]);
    const logs = [
      log(m("0", 1, 0), m("0", 2, 1)),
      log(m("A", 1, 0, [[98, 0]]), m("0", 2, 1)),
      log(m("A", 1, 0, LOGON), unreadable(2), m("0", 3, 3)),
      log(m("A", 1, 0, LOGON), unreadable(2), unreadable(3)),
    ];
    const { en, es } = await both(() => logs.map((text) => notes(analyse(text))));
    expect(en).toEqual([
      ["No Logon in the log, so late heartbeats are not checked."],
      ["The Logon has no usable HeartBtInt (108), so late heartbeats are not checked."],
      ["1 message has no readable SendingTime (52) and is not checked for late heartbeats."],
      ["2 messages have no readable SendingTime (52) and are not checked for late heartbeats."],
    ]);
    expect(es).toEqual([
      ["No hay Logon en el log, así que no se comprueba si hay retrasos en los Heartbeat."],
      ["El Logon no tiene un HeartBtInt (108) utilizable, así que no se comprueba si hay retrasos en los Heartbeat."],
      ["1 mensaje no tiene un SendingTime (52) legible y queda fuera de la comprobación de retrasos en los Heartbeat."],
      ["2 mensajes no tienen un SendingTime (52) legible y quedan fuera de la comprobación de retrasos en los Heartbeat."],
    ]);
  });
});

describe("the timeline", () => {
  test("rejects: the message rejected, the tag with and without its name, the message type, the reason and the text", async () => {
    const text = log(
      m("A", 1, 0, LOGON), back("A", 1, 1, LOGON),
      m("D", 2, 2, [[11, "A1"], [55, "IBM"], [54, "1"], [60, at(2)], [38, "10"], [40, "1"]]),
      back("3", 2, 3, [[45, 2], [371, 38], [372, "D"], [373, 5], [58, "bad qty"]]),
      back("3", 3, 4, [[45, 77], [371, 9999], [373, 99]]),
      back("j", 4, 5, [[45, 2], [372, "D"], [380, 3]]),
      back("3", 5, 6, [[45, 2]]),
    );
    const { en, es } = await both(() => details(analyse(text)));
    expect(en).toEqual([
      [4, "SessionReject", "rejects #3 (NewOrder); tag 38 OrderQty; reason: ValueIsIncorrect; bad qty"],
      [5, "SessionReject", "rejects number 77, which is not in this log; tag 9999; reason: Other"],
      [6, "BusinessReject", "rejects #3 (NewOrder); message type D; reason: UnsupportedMessageType"],
      [7, "SessionReject", "rejects #3 (NewOrder)"],
    ]);
    expect(es).toEqual([
      [4, "SessionReject", "rechaza #3 (NewOrder); tag 38 OrderQty; motivo: ValueIsIncorrect; bad qty"],
      [5, "SessionReject", "rechaza el mensaje número 77, que no está en este log; tag 9999; motivo: Other"],
      [6, "BusinessReject", "rechaza #3 (NewOrder); tipo de mensaje D; motivo: UnsupportedMessageType"],
      [7, "SessionReject", "rechaza #3 (NewOrder)"],
    ]);
  });

  test("resend requests and their answers, a gap fill that does not move, a number too low", async () => {
    const again = (type, seq, s, sent, extra = []) => fixmsg([[35, type], [49, "SELL"], [56, "BUY"], [34, seq], [43, "Y"], [52, at(s)], [122, at(sent)], ...extra]);
    const text = log(
      m("A", 1, 0, LOGON), back("A", 1, 1, LOGON),
      back("0", 2, 2), back("0", 3, 3), back("0", 4, 4), back("0", 5, 5), back("0", 6, 6),
      m("2", 2, 7, [[7, 2], [16, 5]]),
      again("0", 2, 8, 2),
      again("4", 3, 8, 8, [[123, "Y"], [36, 5]]),
      m("2", 3, 9, [[7, 6], [16, 0]]),
      m("2", 4, 10, [[7, 9], [16, 3]]),
      back("4", 7, 11, [[123, "Y"], [36, 3]]),
      again("0", 2, 12, 2),
      back("0", 1, 13),
    );
    const { en, es } = await both(() => details(analyse(text)));
    expect(en).toEqual([
      [8, "ResendRequest", "asked 2 to 5; resent 2; gap-filled 3-4; not answered 5"],
      [9, "Resent", "repeats #3"],
      [10, "Resent", "number 3 is not in this log before it"],
      [11, "ResendRequest", "asked 6 to the latest (6); not answered 6"],
      [12, "ResendRequest", "the range asked cannot be read"],
      [13, "GapFill", "NewSeqNo 3 is not above the expected 7; the expected number does not move"],
      [14, "Resent", "repeats #3"],
      [15, "SequenceTooLow", "expected 7, received 1"],
    ]);
    expect(es).toEqual([
      [8, "ResendRequest", "pidió de 2 a 5; reenviados 2; cubiertos con GapFill 3-4; sin respuesta 5"],
      [9, "Resent", "repite #3"],
      [10, "Resent", "el número 3 no aparece en este log antes de este mensaje"],
      [11, "ResendRequest", "pidió de 6 al último (6); sin respuesta 6"],
      [12, "ResendRequest", "no se puede leer el rango solicitado"],
      [13, "GapFill", "NewSeqNo 3 no es mayor que el esperado 7; el número esperado no cambia"],
      [14, "Resent", "repite #3"],
      [15, "SequenceTooLow", "se esperaba 7, se recibió 1"],
    ]);
  });

  test("test requests answered, not answered and without an id, and late heartbeats", async () => {
    const text = log(
      m("A", 1, 0, LOGON), back("A", 1, 1, LOGON),
      m("1", 2, 2, [[112, "T1"]]), back("0", 2, 3, [[112, "T1"]]),
      m("1", 3, 4, [[112, "T2"]]), m("1", 4, 5),
      m("0", 5, 100), back("0", 3, 101),
    );
    const { en, es } = await both(() => details(analyse(text)));
    expect(en).toEqual([
      [3, "TestRequest", "answered by #4"],
      [4, "Heartbeat", "answers #3"],
      [5, "TestRequest", "not answered in this log"],
      [6, "TestRequest", "no TestReqID (112)"],
      [7, "HeartbeatLate", "nothing from BUY between 10:00:05 and 10:01:40; the interval is 30 s"],
      [8, "HeartbeatLate", "nothing from SELL between 10:00:03 and 10:01:41; the interval is 30 s"],
    ]);
    expect(es).toEqual([
      [3, "TestRequest", "respondido por #4"],
      [4, "Heartbeat", "responde a #3"],
      [5, "TestRequest", "sin respuesta en este log"],
      [6, "TestRequest", "sin TestReqID (112)"],
      [7, "HeartbeatLate", "ningún mensaje de BUY entre 10:00:05 y 10:01:40; el intervalo es de 30 s"],
      [8, "HeartbeatLate", "ningún mensaje de SELL entre 10:00:03 y 10:01:41; el intervalo es de 30 s"],
    ]);
  });

  test("restarts: back to 1 with the flag, continued, gone elsewhere, the daily reset, and no Logout before", async () => {
    const nextDay = fixmsg([[35, "A"], [49, "BUY"], [56, "SELL"], [34, 1], [52, "20240103-10:00:12"], ...LOGON]);
    const text = log(
      m("A", 1, 0, LOGON), back("A", 1, 1, LOGON), m("0", 2, 2),
      m("A", 1, 3, [...LOGON, [141, "Y"]]), back("A", 1, 4, [...LOGON, [141, "Y"]]), m("0", 2, 5),
      m("5", 3, 6), back("5", 2, 7),
      m("A", 4, 8, LOGON), back("A", 3, 9, LOGON), m("0", 5, 10),
      m("A", 9, 11, LOGON),
      nextDay,
    );
    const { en, es } = await both(() => details(analyse(text)));
    expect(en).toEqual([
      [4, "RestartWithoutLogout", "the session's last message, #3, was not a Logout"],
      [4, "Logon", "restart; numbers back to 1; ResetSeqNumFlag set"],
      [9, "Logon", "restart; numbers continued"],
      [12, "SequenceGap", "expected 6, received 9"],
      [12, "RestartWithoutLogout", "the session's last message, #11, was not a Logout"],
      [12, "Logon", "restart; numbers went to 9, expected 6"],
      [13, "RestartWithoutLogout", "the session's last message, #12, was not a Logout"],
      [13, "Logon", "restart; numbers back to 1; daily reset"],
    ]);
    expect(es).toEqual([
      [4, "RestartWithoutLogout", "el último mensaje de la sesión, #3, no fue un Logout"],
      [4, "Logon", "reinicio; los números vuelven a 1; ResetSeqNumFlag activado"],
      [9, "Logon", "reinicio; los números continúan"],
      [12, "SequenceGap", "se esperaba 6, se recibió 9"],
      [12, "RestartWithoutLogout", "el último mensaje de la sesión, #11, no fue un Logout"],
      [12, "Logon", "reinicio; los números pasaron a 9, se esperaba 6"],
      [13, "RestartWithoutLogout", "el último mensaje de la sesión, #12, no fue un Logout"],
      [13, "Logon", "reinicio; los números vuelven a 1; reinicio diario"],
    ]);
  });
});

describe("orders", () => {
  const row = (type, from, to, ...extra) => [[35, type], [49, from], [56, to], ...extra];
  const read = (...rows) => analyse(rows.map((r) => fixmsg(r)).join("\n"));
  const order = (...extra) => row("D", "CLI", "BRK", [11, "C1"], [55, "AAA"], [54, "1"], [38, "100"], ...extra);
  const rep = (execId, execType, ...extra) => row("8", "BRK", "CLI", [11, "C1"], [37, "O1"], [17, execId], [150, execType], ...extra);
  const fill = (execId, qty, px, ...extra) => rep(execId, "F", [32, qty], [31, px], ...extra);
  const RULES = ["cum_qty", "avg_px", "cum_down", "leaves_qty", "status_qty", "fok_partial"];
  const found = (r) => r.decoded.flatMap((d) => d.findings.filter((f) => RULES.includes(f.rule)).map((f) => `${d.number} ${f.rule}: ${f.text}`));
  const noted = (r) => r.decoded.filter((d) => "notes" in d).flatMap((d) => d.notes.map((note) => `${d.number}: ${note}`));

  test("CumQty and AvgPx against the fills, with the fills named, none, and more than ten", async () => {
    const many = [order()];
    for (let i = 1; i <= 12; i += 1) many.push(fill(`E${i}`, "1", "1"));
    many.push(rep("E13", "0", [14, "13"]));
    const logs = () => [
      found(read(order(), fill("E1", "40", "10", [14, "40"]), fill("E2", "60", "10.5", [14, "90"]), rep("E3", "0", [14, "30"]))),
      found(read(order(), rep("E1", "0", [14, "5"], [6, "3"]))),
      found(read(order(), fill("E1", "1", "10"), fill("E2", "2", "11"), rep("E3", "0", [6, "10.68"]))),
      found(read(...many)),
    ];
    const { en, es } = await both(logs);
    expect(en).toEqual([
      ["3 cum_qty: CumQty is 90; the fills give 100 (#2, #3).", "4 cum_qty: CumQty is 30; the fills give 100 (#2, #3).",
        "4 cum_down: CumQty went down from 90 (#3) to 30 without a trade cancel or correction."],
      ["2 cum_qty: CumQty is 5; the fills give 0 (no fills).", "2 avg_px: AvgPx is 3; the fills give 0 (no fills)."],
      ["4 avg_px: AvgPx is 10.68; the fills give ≈10.66666667 (#2, #3)."],
      ["14 cum_qty: CumQty is 13; the fills give 12 (#2, #3, #4, #5, #6, #7, #8, #9, #10, #11 and 2 more)."],
    ]);
    expect(es).toEqual([
      ["3 cum_qty: CumQty es 90; las ejecuciones dan 100 (#2, #3).", "4 cum_qty: CumQty es 30; las ejecuciones dan 100 (#2, #3).",
        "4 cum_down: CumQty bajó de 90 (#3) a 30 sin una cancelación ni una corrección de ejecución."],
      ["2 cum_qty: CumQty es 5; las ejecuciones dan 0 (sin ejecuciones).", "2 avg_px: AvgPx es 3; las ejecuciones dan 0 (sin ejecuciones)."],
      ["4 avg_px: AvgPx es 10.68; las ejecuciones dan ≈10.66666667 (#2, #3)."],
      ["14 cum_qty: CumQty es 13; las ejecuciones dan 12 (#2, #3, #4, #5, #6, #7, #8, #9, #10, #11 y 2 más)."],
    ]);
  });

  test("LeavesQty and OrdStatus against the quantities, and a FOK order filled in part", async () => {
    const logs = () => [
      found(read(order(), fill("E1", "40", "10", [39, "1"], [14, "40"], [151, "50"]))),
      found(read(order(), rep("E1", "0", [39, "4"], [14, "0"], [151, "100"]))),
      found(read(order(), fill("E1", "90", "10", [39, "2"], [14, "90"]))),
      found(read(order(), fill("E1", "100", "10", [39, "2"], [14, "100"], [151, "10"]))),
      found(read(order(), rep("E1", "0", [39, "1"], [14, "0"]))),
      found(read(order([59, "4"]), fill("E1", "30", "10", [39, "1"]), fill("E2", "10", "10", [39, "1"]), rep("E3", "4", [39, "4"]))),
    ];
    const { en, es } = await both(logs);
    expect(en).toEqual([
      ["2 leaves_qty: LeavesQty is 50; OrderQty 100 minus CumQty 40 gives 60."],
      ["2 leaves_qty: LeavesQty is 100; it is 0 for an order that is Canceled."],
      ["2 status_qty: OrdStatus is Filled, but CumQty 90 is not OrderQty 100."],
      ["2 leaves_qty: LeavesQty is 10; OrderQty 100 minus CumQty 100 gives 0.", "2 status_qty: OrdStatus is Filled, but LeavesQty is 10."],
      ["2 status_qty: OrdStatus is PartiallyFilled, but CumQty is 0."],
      ["3 fok_partial: A FOK order was filled in part: 40 of 100."],
    ]);
    expect(es).toEqual([
      ["2 leaves_qty: LeavesQty es 50; OrderQty 100 menos CumQty 40 da 60."],
      ["2 leaves_qty: LeavesQty es 100; es 0 para una orden con estado Canceled."],
      ["2 status_qty: OrdStatus es Filled, pero CumQty 90 no coincide con OrderQty 100."],
      ["2 leaves_qty: LeavesQty es 10; OrderQty 100 menos CumQty 100 da 0.", "2 status_qty: OrdStatus es Filled, pero LeavesQty es 10."],
      ["2 status_qty: OrdStatus es PartiallyFilled, pero CumQty es 0."],
      ["3 fok_partial: Una orden FOK se ejecutó en parte: 40 de 100."],
    ]);
  });

  test("the notes of what is not checked, and the fills counted from a report", async () => {
    const replace = row("G", "CLI", "BRK", [11, "C2"], [41, "C1"], [55, "AAA"], [54, "1"], [38, "150"]);
    const based = () => read(order(), fill("E1", "40", "10"), rep("E2", "F", [14, "50"], [6, "99"]), fill("E3", "10", "13", [14, "70"], [6, "10.5"]));
    const logs = () => [
      noted(based()), found(based()),
      noted(read(order(), rep("E1", "H", [19, "E0"], [14, "30"], [6, "9"]))),
      noted(read(fill("E1", "10", "10", [14, "50"], [6, "9"]))),
      noted(read(order(), replace, rep("E1", "5", [39, "5"], [14, "0"], [151, "150"]))),
    ];
    const { en, es } = await both(logs);
    expect(en).toEqual([
      ["3: Not checked: this fill has no usable quantity or price."],
      ["4 cum_qty: CumQty is 70; the fills give 60 (#3 for 50, #4).", "4 avg_px: AvgPx is 10.5; the fills give ≈84.66666667 (#3 for 50, #4)."],
      ["2: Not checked: it cancels or corrects an execution that is not in the log before it."],
      ["1: Not checked: the order's first messages are not in the log."],
      ["3: LeavesQty and OrdStatus not checked against OrderQty: it changed by a replace."],
    ]);
    expect(es).toEqual([
      ["3: No comprobado: a esta ejecución le falta una cantidad o un precio utilizable."],
      ["4 cum_qty: CumQty es 70; las ejecuciones dan 60 (#3 por 50, #4).", "4 avg_px: AvgPx es 10.5; las ejecuciones dan ≈84.66666667 (#3 por 50, #4)."],
      ["2: No comprobado: cancela o corrige una ejecución que no aparece antes en el log."],
      ["1: No comprobado: los primeros mensajes de la orden no están en el log."],
      ["3: LeavesQty y OrdStatus no se comprueban con OrderQty: un reemplazo cambió OrderQty."],
    ]);
  });

  test("how an IOC or FOK order ended", async () => {
    const ended = (...rows) => read(...rows).orders[0].ended;
    const logs = () => [
      ended(order([59, "3"]), fill("E1", "100", "10", [39, "2"])),
      ended(order([59, "3"]), fill("E1", "40", "10", [39, "1"]), rep("E2", "4", [39, "4"])),
      ended(order([59, "4"]), rep("E1", "4", [39, "4"])),
      ended(order(), fill("E1", "100", "10", [39, "2"])),
    ];
    const { en, es } = await both(logs);
    expect(en).toEqual(["filled in full", "filled in part, the rest cancelled", "cancelled without a fill", null]);
    expect(es).toEqual(["ejecutada por completo", "ejecutada en parte, el resto cancelado", "cancelada sin ejecución", null]);
  });

  test("an execution report without an ExecType, or with one that has no event of its own", async () => {
    const names = () => read(order(), fill("E1", "1", "1"), row("8", "BRK", "CLI", [11, "C1"], [37, "O1"], [17, "E2"]), rep("E3", "Z")).timeline.map((e) => e.name);
    const { en, es } = await both(names);
    expect(en).toEqual(["NewOrder", "Fill", "ExecutionReport (no ExecType)", "ExecutionReport (ExecType Z)"]);
    // The name of a timeline event is an identifier, like the other event names: the same in both languages.
    expect(es).toEqual(en);
  });
});

describe("the readers", () => {
  test("the FIX reader: its name, its nouns, its empty text and the label of its Account filter", async () => {
    const seen = () => {
      const r = analyse(m("0", 1, 0));
      return { reader: [fixReader.id, fixReader.name, fixReader.noun, fixReader.empty], reading: r.reader, filters: r.filters, nothing: analyse("hello").reader.empty };
    };
    const { en, es } = await both(seen);
    const filters = (account) => [
      { key: "account", label: account }, { key: "senderCompId", label: "SenderCompID" }, { key: "senderSubId", label: "SenderSubID" },
      { key: "targetCompId", label: "TargetCompID" }, { key: "targetSubId", label: "TargetSubID" },
    ];
    expect(en).toEqual({
      reader: ["fix", "FIX log", ["message", "messages"], "No FIX messages found in the pasted text."],
      reading: { id: "fix", name: "FIX log", noun: ["message", "messages"], empty: "No FIX messages found in the pasted text." },
      filters: filters("Account"),
      nothing: "No FIX messages found in the pasted text.",
    });
    expect(es).toEqual({
      reader: ["fix", "Log FIX", ["mensaje", "mensajes"], "No se han encontrado mensajes FIX en el texto pegado."],
      reading: { id: "fix", name: "Log FIX", noun: ["mensaje", "mensajes"], empty: "No se han encontrado mensajes FIX en el texto pegado." },
      filters: filters("Account"),
      nothing: "No se han encontrado mensajes FIX en el texto pegado.",
    });
  });

  test("the delimited reader: its name, its nouns, its empty text, a row with the wrong number of values, its filters and the label of a row", async () => {
    const text = "time,kind,client,executor,account,clordid,side,symbol,qty,price\n10:00,new,C1,B1,ACC,O1,buy,IBM,10,5\n10:01,fill,C1,B1,ACC\n,,C1,B1,,O2,,,,\n";
    const seen = () => {
      const r = analyse(text);
      return {
        reader: [delimitedReader.id, delimitedReader.name, delimitedReader.noun, delimitedReader.empty],
        reading: r.reader, filters: r.filters, errors: r.errors, labels: r.decoded.map((d) => d.label),
      };
    };
    const { en, es } = await both(seen);
    expect(en).toEqual({
      reader: ["delimited", "Order history (delimited)", ["row", "rows"], "No rows found in the pasted text."],
      reading: { id: "delimited", name: "Order history (delimited)", noun: ["row", "rows"], empty: "No rows found in the pasted text." },
      filters: [{ key: "account", label: "Account" }, { key: "client", label: "Client" }, { key: "executor", label: "Executor" }],
      errors: [{ number: 2, position: null, rule: "columns", text: "Row 2: 5 values where the header has 10" }],
      labels: ["Row", "Row"],
    });
    expect(es).toEqual({
      reader: ["delimited", "Historial de órdenes (formato delimitado)", ["fila", "filas"], "No se han encontrado filas en el texto pegado."],
      reading: { id: "delimited", name: "Historial de órdenes (formato delimitado)", noun: ["fila", "filas"], empty: "No se han encontrado filas en el texto pegado." },
      filters: [{ key: "account", label: "Account" }, { key: "client", label: "Cliente" }, { key: "executor", label: "Ejecutor" }],
      errors: [{ number: 2, position: null, rule: "columns", text: "Fila 2: 5 valores, pero la cabecera tiene 10" }],
      labels: ["Fila", "Fila"],
    });
  });

  test("a delimited text with too many rows is refused in the language set", async () => {
    const text = ["symbol,side,clordid", ...Array.from({ length: 10_001 }, (_, i) => `VOD.L,buy,K${i}`)].join("\n");
    const bytes = enc.encode(text).length;
    const { en, es } = await both(() => analyse(text).limit.warning);
    expect(en).toBe(`Text has ${bytes} bytes and 10001 rows; split it into smaller parts.`);
    expect(es).toBe(`El texto tiene ${bytes} bytes y 10001 filas; divídalo en partes más pequeñas.`);
  });
});

describe("what is not a text, and when the language is read", () => {
  const text = log(
    m("A", 1, 0, LOGON), back("A", 1, 1, LOGON),
    m("D", 2, 2, [[11, "A1"], [1, "ACC"], [55, "IBM"], [54, "1"], [60, at(2)], [38, "10"], [40, "2"], [44, "5"]]),
    back("8", 2, 3, [[37, "O1"], [11, "A1"], [17, "E1"], [150, "F"], [39, "2"], [55, "IBM"], [54, "1"], [32, "10"], [31, "5"], [151, "0"], [14, "10"], [6, "5"]]),
    m("0", 5, 4), m("1", 6, 5, [[112, "T"]]), back("0", 3, 6, [[112, "T"]]), m("5", 7, 7), back("5", 4, 8),
  );

  test("the names of the events, of the fields and of their values are the same in both languages", async () => {
    const names = (r) => ({
      events: r.timeline.map((e) => e.name),
      fields: r.decoded.map((d) => d.fields.map((f) => [f.tag, f.name, f.enumName])),
      rules: r.decoded.map((d) => d.findings.map((f) => f.rule)),
      orders: r.orders.map((o) => [o.ids, o.state?.shown, o.state?.word, o.filled]),
      sessions: r.sessions.length,
    });
    const { en, es } = await both(() => names(analyse(text)));
    expect(es).toEqual(en);
    expect(en.events).toEqual(["Logon", "Logon", "NewOrder", "Fill", "SequenceGap", "Heartbeat", "TestRequest", "Heartbeat", "Logout", "Logout"]);
    // and the texts of the same reading are not
    const { en: english, es: spanish } = await both(() => analyse(text).timeline.map((e) => e.detail).filter(Boolean));
    expect(english).toEqual(["expected 3, received 5", "answered by #7", "answers #6"]);
    expect(spanish).toEqual(["se esperaba 3, se recibió 5", "respondido por #7", "responde a #6"]);
  });

  test("the language is read when a log is analysed, not when the module is loaded", async () => {
    const gap = () => analyse(text).timeline.find((e) => e.name === "SequenceGap").detail;
    const label = () => analyse(text).decoded[0].label;
    await setLanguage("en");
    expect([gap(), label()]).toEqual(["expected 3, received 5", "Message 1: Logon"]);
    await setLanguage("es");
    expect([gap(), label()]).toEqual(["se esperaba 3, se recibió 5", "Mensaje 1: Logon"]);
    await setLanguage("en");
    expect([gap(), label()]).toEqual(["expected 3, received 5", "Message 1: Logon"]);
  });
});
