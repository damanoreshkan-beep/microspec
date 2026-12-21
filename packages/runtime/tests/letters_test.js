import { assert, assertEquals } from "jsr:@std/assert@1.0.19";
import { fold, starts, nextOf, layoutOf, scriptOf } from "../letters.js";

const sorted = (set) => [...set].sort();

Deno.test("letters fold: case, Latin diacritics, Cyrillic kept", () => {
  assertEquals(fold("Éclair Über"), "eclair uber");
  assertEquals(fold("Йога Їжак Ґанок"), "йога їжак ґанок");
  assertEquals(fold("ЁЖ"), "ёж");
});

Deno.test("letters starts: word heads over a run without spaces or punctuation", () => {
  assertEquals(starts("Never Gonna Give"), { key: "nevergonnagive", heads: [0, 5, 10] });
  assertEquals(starts("rock-n-roll"), { key: "rocknroll", heads: [0, 4, 5] });
  assertEquals(starts("Пам'ять"), { key: "память", heads: [0] });
  assertEquals(starts("  "), { key: "", heads: [] });
});

Deno.test("letters nextOf: empty prefix lights every word start", () => {
  const { hits, lit } = nextOf(["Never Gonna", "Польова пісня", "Rock"], "");
  assertEquals(hits, [0, 1, 2]);
  assertEquals(sorted(lit), ["g", "n", "r", "п"]);
});

Deno.test("letters nextOf: a prefix narrows and lights what follows, across a space", () => {
  const names = ["Never Gonna Give You Up", "Nebula", "Gold"];
  assertEquals(nextOf(names, "ne"), { hits: [0, 1], lit: new Set(["v", "b"]) });
  assertEquals(nextOf(names, "g"), { hits: [0, 2], lit: new Set(["o", "i"]) });
  assertEquals(nextOf(names, "never"), { hits: [0], lit: new Set(["g"]) });
  assertEquals(nextOf(names, "nevergo"), { hits: [0], lit: new Set(["n"]) });
  assertEquals(nextOf(names, "x"), { hits: [], lit: new Set() });
});

Deno.test("letters nextOf: a lit key never leads to an empty comb", () => {
  const names = ["Аванпости", "Вассаго", "Глобус", "Голос", "Store", "Studio 54", "4 Seasons", "Їжа"];
  const walk = (p, depth) => {
    const { hits, lit } = nextOf(names, p);
    assert(hits.length > 0, `no hits for "${p}"`);
    if (depth) for (const c of lit) walk(p + c, depth - 1);
  };
  walk("", 4);
});

Deno.test("letters scriptOf", () => {
  assertEquals(scriptOf("ї"), "cyr");
  assertEquals(scriptOf("q"), "lat");
  assertEquals(scriptOf("4"), "");
});

Deno.test("letters layoutOf: three rows, extras only for what no row and no switch reach", () => {
  const cyr = layoutOf("cyr", new Set(["а", "ё", "4", "q"]));
  assertEquals(cyr.rows.length, 3);
  assertEquals(cyr.rows[0].join(""), "йцукенгшщзхї");
  assertEquals(cyr.extra, ["4", "ё"]);
  const lat = layoutOf("lat", new Set(["a", "ß", "п"]));
  assertEquals(lat.rows.map((r) => r.length), [10, 9, 7]);
  assertEquals(lat.extra, ["ß"]);
});
