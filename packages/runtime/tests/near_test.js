import { assertEquals } from "jsr:@std/assert@1.0.19";
import { nearOrder, timeOf } from "../near.js";

const NOW = Date.UTC(2026, 11, 6, 12);
const DAY = 864e5;
const ids = (xs) => xs.map((x) => x.id);
const key = (x) => x.id;

Deno.test("near: timeOf reads seconds, milliseconds and dates, and refuses the rest", () => {
  assertEquals(timeOf(1_700_000_000), 1_700_000_000_000);
  assertEquals(timeOf(1_700_000_000_000), 1_700_000_000_000);
  assertEquals(timeOf("2026-12-06T12:00:00Z"), NOW);
  assertEquals([timeOf(null), timeOf(""), timeOf("abc"), timeOf(true), timeOf(-5)], [0, 0, 0, 0, 0]);
});

Deno.test("near: the fresh come first, a coming moment counts by how near it is, the undated keep their order", () => {
  const xs = [{ id: "u1" }, { id: "old", t: NOW - 30 * DAY }, { id: "u2" }, { id: "new", t: NOW - DAY }, { id: "soon", t: NOW + 2 * DAY }, { id: "far", t: NOW + 90 * DAY }];
  assertEquals(ids(nearOrder(xs, { key, time: (x) => x.t || 0 }, new Map(), NOW)), ["new", "soon", "old", "far", "u1", "u2"]);
});

Deno.test("near: a thing opened now outranks the freshest, a stale open fades", () => {
  const xs = [{ id: "a", t: NOW }, { id: "b", t: NOW - 10 * DAY }, { id: "c", t: NOW - 20 * DAY }];
  const time = (x) => x.t;
  assertEquals(ids(nearOrder(xs, { key, time }, new Map([["c", { at: NOW, n: 8 }]]), NOW))[0], "c");
  assertEquals(ids(nearOrder(xs, { key, time }, new Map([["c", { at: NOW - 60 * DAY, n: 1 }]]), NOW))[0], "a");
});

Deno.test("near: weight and saved lift a thing among equals; no signal keeps the source order", () => {
  const xs = [{ id: "a", w: 1 }, { id: "b", w: 50 }, { id: "c", w: 9 }];
  assertEquals(ids(nearOrder(xs, { key, weight: (x) => x.w }, new Map(), NOW)), ["b", "c", "a"]);
  assertEquals(ids(nearOrder(xs, { key, saved: (x) => x.id === "c" }, new Map(), NOW)), ["c", "a", "b"]);
  assertEquals(ids(nearOrder(xs, { key }, new Map(), NOW)), ["a", "b", "c"]);
});
