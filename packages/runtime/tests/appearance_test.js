import { assert, assertEquals } from "jsr:@std/assert@1.0.19";
import { liteDisplay } from "../perf.js";
import { SYS } from "../i18n.js";

Deno.test("appearance: Full and Lite override automatic layout selection", () => {
  for (const compact of [false, true]) {
    for (const memory of [0, 1, 2, 4, 8]) {
      assertEquals(liteDisplay("lite", compact, memory), true);
      assertEquals(liteDisplay("full", compact, memory), false);
      assertEquals(liteDisplay("auto", compact, memory), compact || memory === 1 || memory === 2);
    }
  }
  assertEquals(liteDisplay("", false, 0), false);
  assertEquals(liteDisplay("", true, 8), true);
});

Deno.test("appearance: the display setting has a name and all three choices in each locale", () => {
  for (const key of ["appearance", "displayMode", "displayAuto", "displayFull", "displayLite"]) {
    for (const locale of Object.keys(SYS.material)) assert(SYS[key][locale]);
  }
});
