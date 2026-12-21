import { assert } from "jsr:@std/assert@1.0.19";
import { pkgRoot } from "../pkgroot.js";

const src = await Deno.readTextFile(new URL("packages/runtime/list.js", pkgRoot(import.meta.url, 3)));

Deno.test("a list that paginates asks for the next page near the end of its comb", () => {
  const line = src.split("\n").find((l) => l.includes("const onFocus ="));
  assert(line, "the focus handler exists");
  assert(/paginate && i >= items\.length - \d+ && d\.next != null/.test(line), "focus near the end of a paginated list asks for more");
  assert(line.includes("A.loadMore()"), "it asks for the next page");
  assert(src.includes("all.length < FILL && data.next != null"), "a short paginated list fills itself");
});

Deno.test("a feed card shows its whole body when the spec asks for it", () => {
  const line = src.split("\n").find((l) => l.includes("fieldNode(it, card.body, loc)") && l.includes("<p"));
  assert(line, "the body paragraph exists");
  assert(line.includes('card.bodyFull ? "" : "line-clamp-2 "'), "bodyFull drops the 2-line clamp");
});
