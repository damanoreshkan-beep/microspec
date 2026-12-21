import { assertEquals } from "jsr:@std/assert@1.0.19";
import { atom } from "nanostores";
import { installNavigation, overlayDepth, registerBackLayer } from "../overlay.js";

Deno.test("overlayDepth: a stack is worth one history entry per level", () => {
  assertEquals(overlayDepth(true), 1, "a plain open overlay");
  assertEquals(overlayDepth({ id: 1 }), 1, "a detail object");
  assertEquals(overlayDepth(null), 0);
  assertEquals(overlayDepth(false), 0);
  assertEquals(overlayDepth([]), 0, "an empty stack is closed");
  assertEquals(overlayDepth(["a", "b", "c"]), 3, "three dives = three Backs");
});

const settle = async () => { await Promise.resolve(); await Promise.resolve(); };

function fixture() {
  const S = {
    clean: atom(false), stack: atom([]), sheet: atom(false), installOpen: atom(false), qrOpen: atom(false),
    detail: atom(null), screen: atom(null), player: atom(null), confirm: atom(null),
  };
  const host = new EventTarget(), data = {};
  const stack = [null], effects = [], queue = [];
  let pos = 0;
  const history = {
    get state() { return stack[pos]; },
    pushState(value) { stack.splice(pos + 1, Infinity, value); pos++; },
    go(delta) { queue.push(pos + delta); },
    back() { this.go(-1); },
  };
  const flush = async () => {
    await settle();
    while (queue.length) {
      pos = queue.shift();
      if (pos < 0 || pos >= stack.length) throw Error("history out of bounds");
      host.dispatchEvent(Object.assign(new Event("popstate"), { state: stack[pos] }));
      await settle();
    }
  };
  const back = async () => { history.back(); await flush(); };
  const stop = installNavigation(S, Object.assign(host, { history, document: { documentElement: { dataset: data } } }),
    () => effects.push("root"), () => effects.push("back"));
  return { S, data, stop, back, flush, effects, entries: () => stack.slice(0, pos + 1), pending: () => queue.length };
}

Deno.test("Back closes a newer editor before its underlying detail regardless of property order", async () => {
  const f = fixture();
  try {
    f.S.screen.set("wish");
    f.S.sheet.set(true);
    await f.flush();
    assertEquals(f.data.msOverlays, "2");
    await f.back();
    assertEquals(f.S.sheet.get(), false);
    assertEquals(f.S.screen.get(), "wish");
    await f.back();
    assertEquals(f.S.screen.get(), null);
    assertEquals(f.effects, ["back", "back"]);
    assertEquals(f.entries(), [null, { msRoot: 1 }]);
    assertEquals(f.data.msOverlayPending, "0");
  } finally { f.stop(); }
});

Deno.test("Back nests search, results, stacked levels and a custom action without exposing payloads", async () => {
  const f = fixture(), { S } = f;
  const closeSearch = registerBackLayer(() => closeSearch());
  let dismissed = 0;
  const more = () => { dismissed++; closeMore(); };
  let closeMore;
  try {
    S.detail.set({ id: "private" });
    S.stack.set(["first", "second"]);
    closeMore = registerBackLayer(more);
    await f.flush();
    assertEquals(f.data.msOverlays, "5");
    assertEquals(JSON.stringify(f.entries()).includes("private"), false);
    await f.back();
    assertEquals(dismissed, 1);
    await f.back();
    assertEquals(S.stack.get(), ["first"]);
    await f.back();
    assertEquals(S.detail.get(), { id: "private" });
    await f.back();
    assertEquals(S.detail.get(), null);
    assertEquals(f.data.msOverlays, "1");
    await f.back();
    assertEquals(f.effects, Array(5).fill("back"));
    assertEquals(f.entries().length, 2);
    await f.back();
    assertEquals(f.effects.at(-1), "root");
  } finally { closeSearch(); closeMore?.(); f.stop(); }
});

Deno.test("Closing and reopening before popstate leaves only the current route", async () => {
  const f = fixture(), { S } = f;
  try {
    S.screen.set("open");
    await f.flush();
    S.screen.set(null);
    await settle();
    assertEquals(f.pending(), 1);
    S.screen.set("new");
    await f.flush();
    assertEquals(f.entries().length, 3);
    assertEquals(S.screen.get(), "new");
    assertEquals(f.data.msOverlayPending, "0");
    S.screen.set(null);
    S.installOpen.set(true);
    await f.flush();
    assertEquals(f.entries().length, 3);
    await f.back();
    assertEquals(S.installOpen.get(), false);
    assertEquals(f.effects, ["back"]);
    assertEquals(f.entries().length, 2);
  } finally { f.stop(); }
});

Deno.test("Closing a background route keeps the foreground route and does not dismiss twice", async () => {
  const f = fixture(), { S } = f;
  const remove = registerBackLayer(() => { throw Error("unmounted layer called"); });
  try {
    S.stack.set(["one", "two"]);
    S.confirm.set({});
    await f.flush();
    remove();
    remove();
    S.stack.set([]);
    await f.flush();
    assertEquals(f.data.msOverlays, "1");
    assertEquals(f.entries().length, 3);
    await f.back();
    assertEquals(f.effects, ["back"]);
    assertEquals(S.confirm.get(), null);
  } finally { remove(); f.stop(); }
});

Deno.test("Clean mode stays underneath drill-down levels even when enabled after entering one", async () => {
  const f = fixture();
  try {
    f.S.stack.set(["item"]);
    f.S.clean.set(true);
    await f.flush();
    await f.back();
    assertEquals(f.S.stack.get(), []);
    assertEquals(f.S.clean.get(), true);
    await f.back();
    assertEquals(f.S.clean.get(), false);
    assertEquals(f.effects, ["back", "back"]);
    assertEquals(f.entries().length, 2);
  } finally { f.stop(); }
});

Deno.test("A detail closes its own child but preserves the screen it opened from", async () => {
  const f = fixture(), { S } = f;
  try {
    S.screen.set("search");
    S.detail.set({});
    await f.flush();
    await f.back();
    assertEquals(S.screen.get(), "search");
    await f.back();
    S.detail.set({});
    S.screen.set("translation");
    await f.flush();
    S.detail.set(null);
    await f.flush();
    assertEquals(S.screen.get(), null);
    assertEquals(f.data.msOverlays, "0");
    assertEquals(f.entries().length, 2);
  } finally { f.stop(); }
});
