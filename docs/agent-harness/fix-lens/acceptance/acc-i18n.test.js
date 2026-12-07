// FXL-76: the catalogue of texts and its runtime (`src/i18n/index.js`, `src/i18n/en.js`, `src/i18n/es.js`).
// The runtime keeps one language for the whole module graph; English is the language unless Spanish is asked
// for by its exact code. The two catalogues hold the same keys in the same order, and their content is the
// content of the ticket, byte for byte. Runs from the repo root.
import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { createHash } from "node:crypto";

const load = () => import("../src/i18n/index.js");
const catalogues = async () => ({ en: (await import("../src/i18n/en.js")).default, es: (await import("../src/i18n/es.js")).default });
const english = async () => { (await load()).setLanguage("en"); };
// the language is English before and after every test, whatever a test did; before FXL-76 there is no module
beforeEach(() => english().catch(() => {}));
afterEach(() => english().catch(() => {}));

const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("the runtime", () => {
  test("the module exports LANGUAGES, setLanguage, language, t, tn and chooseLanguage", async () => {
    const i18n = await load();
    expect(i18n.LANGUAGES).toEqual(["en", "es"]);
    for (const name of ["setLanguage", "language", "t", "tn", "chooseLanguage"]) expect(typeof i18n[name]).toBe("function");
  });

  test("the language is English until Spanish is set", async () => {
    const { language, setLanguage, t } = await load();
    expect(language()).toBe("en");
    expect(t("page.decode")).toBe("Decode");
    setLanguage("es");
    expect(language()).toBe("es");
    expect(t("page.decode")).toBe("Decodificar");
    setLanguage("en");
    expect(language()).toBe("en");
    expect(t("page.decode")).toBe("Decode");
  });

  test("a code that is not exactly en or es gives English", async () => {
    const { language, setLanguage, t } = await load();
    for (const code of ["__proto__", "constructor", "toString", "ES", "Es", "es-ES", " es", "fr", "", undefined, null]) {
      setLanguage("es");
      expect(language()).toBe("es");
      setLanguage(code);
      expect(language()).toBe("en");
      expect(t("page.cancel")).toBe("Cancel");
    }
  });

  test("t puts the values in the places of the text", async () => {
    const { setLanguage, t } = await load();
    expect(t("framing.error", { number: 3, problem: "CheckSum mismatch", position: 120 })).toBe("Message 3: CheckSum mismatch at position 120");
    expect(t("framing.badTag", { tag: "07" })).toBe("bad tag '07'");
    // a value the text has no place for is left out, and a text without places needs no values
    expect(t("framing.badTag", { tag: "1x", other: "no" })).toBe("bad tag '1x'");
    expect(t("page.cancel")).toBe("Cancel");
    expect(t("page.cancel", { count: 1 })).toBe("Cancel");
    setLanguage("es");
    expect(t("framing.error", { number: 3, problem: "CheckSum no coincide", position: 120 })).toBe("Mensaje 3: CheckSum no coincide en la posición 120");
    expect(t("framing.badTag", { tag: "07" })).toBe("tag incorrecto '07'");
  });

  test("t replaces in one pass: a value that looks like a place is left as it is", async () => {
    const { t } = await load();
    expect(t("main.fileLabel", { name: "{size}", size: "{name}" })).toBe("{size}, {name}");
    expect(t("timeline.reason", { reason: "{reason} {x}" })).toBe("reason: {reason} {x}");
    expect(t("framing.error", { number: "{problem}", problem: "{position}", position: "{number}" })).toBe("Message {problem}: {position} at position {number}");
    // "$&" and the like mean nothing either
    expect(t("timeline.reason", { reason: "$& $1 $$" })).toBe("reason: $& $1 $$");
  });

  test("t writes every value as a string", async () => {
    const { t } = await load();
    expect(t("timeline.tag", { tag: 0 })).toBe("tag 0");
    expect(t("timeline.tag", { tag: 10n })).toBe("tag 10");
    expect(t("timeline.tag", { tag: "" })).toBe("tag ");
  });

  test("t throws for a key the catalogue does not have, and never gives what an object inherits", async () => {
    const { setLanguage, t } = await load();
    for (const language of ["en", "es"]) {
      setLanguage(language);
      for (const key of ["no.such.key", "", "constructor", "toString", "hasOwnProperty", "__proto__", "valueOf", "page", "page.", "Page.decode"]) {
        expect(() => t(key), key).toThrow();
      }
      expect(() => t(undefined)).toThrow();
    }
  });

  test("t throws when a place has no value, also when only an inherited one", async () => {
    const { setLanguage, t } = await load();
    for (const language of ["en", "es"]) {
      setLanguage(language);
      expect(() => t("framing.badTag")).toThrow();
      expect(() => t("framing.badTag", {})).toThrow();
      expect(() => t("framing.badTag", null)).toThrow();
      expect(() => t("framing.error", { number: 1, problem: "x" })).toThrow();
      expect(() => t("decode.label", { number: 1, toString: "x" })).toThrow();
      expect(() => t("main.fileLabel", { name: "a", size: "b" })).not.toThrow();
    }
  });

  test("tn takes the text for one or for another count and gives the count as a value", async () => {
    const { setLanguage, tn } = await load();
    expect(tn("main.bytes", 1)).toBe("1 byte");
    expect(tn("main.bytes", 2)).toBe("2 bytes");
    expect(tn("main.bytes", 0)).toBe("0 bytes");
    expect(tn("main.bytes", 1023)).toBe("1023 bytes");
    expect(tn("groups.count", 1, { label: "NoPartyIDs (453)", value: "2" })).toBe("NoPartyIDs (453) says 2, 1 entry found");
    expect(tn("groups.count", 3, { label: "NoPartyIDs (453)", value: "2" })).toBe("NoPartyIDs (453) says 2, 3 entries found");
    setLanguage("es");
    expect(tn("main.messages", 1)).toBe("1 mensaje");
    expect(tn("main.messages", 0)).toBe("0 mensajes");
    expect(tn("main.messages", 5)).toBe("5 mensajes");
    expect(tn("groups.count", 1, { label: "NoPartyIDs (453)", value: "2" })).toBe("NoPartyIDs (453) indica 2, se encontró 1 entrada");
    expect(tn("groups.count", 0, { label: "NoPartyIDs (453)", value: "2" })).toBe("NoPartyIDs (453) indica 2, se encontraron 0 entradas");
    expect(tn("sessions.breaksSub", 1)).toBe("separado por SubID y LocationID, 1 vez.");
    expect(tn("sessions.breaksSub", 2)).toBe("separado por SubID y LocationID, 2 veces.");
  });

  test("tn: a count among the values is the one that is written", async () => {
    const { tn } = await load();
    expect(tn("main.messages", 1234, { count: "1,234" })).toBe("1,234 messages");
    expect(tn("main.messages", 1, { count: "one" })).toBe("one message");
  });

  test("tn throws for a key without the two forms", async () => {
    const { tn } = await load();
    expect(() => tn("page.cancel", 1)).toThrow();
    expect(() => tn("page.cancel", 2)).toThrow();
    expect(() => tn("no.such", 2)).toThrow();
  });

  test("chooseLanguage: the hash decides when it is exactly #lang=en or #lang=es", async () => {
    const { chooseLanguage } = await load();
    expect(chooseLanguage("#lang=es", ["en-US", "en"])).toBe("es");
    expect(chooseLanguage("#lang=es", [])).toBe("es");
    expect(chooseLanguage("#lang=es", undefined)).toBe("es");
    expect(chooseLanguage("#lang=en", ["es-ES", "es"])).toBe("en");
    expect(chooseLanguage("#lang=en", ["es"])).toBe("en");
  });

  test("chooseLanguage: any other hash leaves it to the first preferred language", async () => {
    const { chooseLanguage } = await load();
    for (const hash of ["#lang=ES", "#lang=es&x", "#lang=es ", "#x", "", "#", "lang=es", "#lang=", "#lang=fr", "#lang=es-ES", "#LANG=es"]) {
      expect(chooseLanguage(hash, ["en"]), hash).toBe("en");
      expect(chooseLanguage(hash, ["es"]), hash).toBe("es");
    }
  });

  test("chooseLanguage: Spanish when the first preferred language is es or begins with es-, in any case", async () => {
    const { chooseLanguage } = await load();
    for (const preferred of [["es"], ["es-MX"], ["ES-ar"], ["Es"], ["es-419"], ["es", "en"], ["es-ES", "en-GB", "en"]]) {
      expect(chooseLanguage("", preferred), preferred.join()).toBe("es");
    }
    for (const preferred of [["en", "es"], ["en-US", "es-ES"], ["pt"], ["est"], ["eso-x"], ["e"], ["fr", "es"], [], undefined]) {
      expect(chooseLanguage("", preferred), String(preferred)).toBe("en");
    }
  });

  test("chooseLanguage changes nothing: the language stays what it was", async () => {
    const { chooseLanguage, language } = await load();
    expect(chooseLanguage("#lang=es", ["es"])).toBe("es");
    expect(language()).toBe("en");
  });
});

describe("the catalogues", () => {
  test("each is a frozen object of non-empty strings", async () => {
    const { en, es } = await catalogues();
    for (const catalogue of [en, es]) {
      expect(Object.isFrozen(catalogue)).toBe(true);
      expect(Array.isArray(catalogue)).toBe(false);
      const values = Object.values(catalogue);
      expect(values.length).toBeGreaterThan(200);
      expect(values.filter((value) => typeof value !== "string" || value.length === 0)).toEqual([]);
    }
  });

  test("the two have the same keys in the same order", async () => {
    const { en, es } = await catalogues();
    expect(Object.keys(es)).toEqual(Object.keys(en));
    expect(Object.keys(en).length).toBe(253);
  });

  test("every key names its part and its text: lower-case part, a dot, then the name", async () => {
    const { en } = await catalogues();
    expect(Object.keys(en).filter((key) => !/^[a-z]+(\.[A-Za-z0-9]+)+$/.test(key))).toEqual([]);
  });

  test("a text has the same places in both languages", async () => {
    const { en, es } = await catalogues();
    const different = Object.keys(en).filter((key) => placeholders(en[key]).join() !== placeholders(es[key] ?? "").join());
    expect(different).toEqual([]);
  });

  test("no text holds markup", async () => {
    const { en, es } = await catalogues();
    for (const catalogue of [en, es]) {
      expect(Object.entries(catalogue).filter(([, value]) => /[<>]/.test(value)).map(([key]) => key)).toEqual([]);
    }
  });

  test("every text for one has a text for another count, and the other way round", async () => {
    const { en, es } = await catalogues();
    for (const catalogue of [en, es]) {
      const keys = Object.keys(catalogue);
      const one = keys.filter((key) => key.endsWith(".one")).map((key) => key.slice(0, -4));
      const other = keys.filter((key) => key.endsWith(".other")).map((key) => key.slice(0, -6));
      expect(one.length).toBeGreaterThan(10);
      expect(other).toEqual(one);
      // the two forms have the same places, so that tn can fill either
      for (const stem of one) expect(placeholders(catalogue[`${stem}.one`]), stem).toEqual(placeholders(catalogue[`${stem}.other`]));
    }
  });

  test("the runtime reads every key of both catalogues", async () => {
    const { en, es } = await catalogues();
    const { setLanguage, t } = await load();
    for (const [code, catalogue] of [["en", en], ["es", es]]) {
      setLanguage(code);
      for (const [key, text] of Object.entries(catalogue)) {
        const filled = Object.fromEntries(placeholders(text).map((name) => [name, `<${name}>`]));
        expect(t(key, filled), key).toBe(text.replace(/\{(\w+)\}/g, "<$1>"));
      }
    }
  });

  test("the English catalogue is the one of the ticket, byte for byte", async () => {
    const { en } = await catalogues();
    expect(createHash("sha256").update(JSON.stringify(Object.entries(en))).digest("hex"))
      .toBe("02bca1b826aad79bce5fad028041c49be2ec3cf24b1adc6731d076b91e8975bf");
  });

  test("the Spanish catalogue is the one of the ticket, byte for byte", async () => {
    const { es } = await catalogues();
    expect(createHash("sha256").update(JSON.stringify(Object.entries(es))).digest("hex"))
      .toBe("6dcac47ca6fe2255a9519e524ca438fa81ec35e9496ce92f5ba1c8d8ff5bb988");
  });
});
