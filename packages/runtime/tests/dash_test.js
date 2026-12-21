import { assert, assertEquals } from "jsr:@std/assert@1.0.19";
import { parseHTML } from "linkedom";
import { atom } from "nanostores";
import { h, render } from "preact";
import { A, VIEWS, setApp } from "../render-ctx.js";
import { ConverterView, DashboardView } from "../dash.js";

function fixture(run) {
  const prior = { app: A, views: VIEWS, document: globalThis.document };
  const { document } = parseHTML("<html><body></body></html>");
  globalThis.document = document;
  const host = document.createElement("main");
  const S = {
    t: atom({ title: "Test", statusLoading: "Loading", perUnit2: "{a} = {rate} {b}" }),
    data: atom({ items: [], meta: {}, loading: true }), locale: atom("en"),
    amount: atom("100"), from: atom("USD"), to: atom("EUR"),
  };
  try {
    setApp({ S, spec: { filters: {} } });
    run(host, S);
  } finally {
    render(null, host);
    setApp(prior.app, prior.views);
    if (prior.document) globalThis.document = prior.document;
    else delete globalThis.document;
  }
}

function loading(host) {
  assertEquals(host.querySelectorAll('[data-skel][role="status"][aria-busy="true"][aria-label="Loading"]').length, 1);
  assertEquals(host.querySelectorAll("button, textarea, select, [tabindex], [data-live], canvas, [data-curve]").length, 0);
  assert(!/\d/.test(host.textContent));
}

Deno.test("converter holds two currency slots and renders available rates immediately", () => fixture((host, S) => {
  const tab = { base: "USD", codeField: "id", rateField: "price", quick: ["10", "20", "30"] };
  const pairs = () => [...host.querySelectorAll("[data-conv-pair]")].map((n) => n.getAttribute("data-conv-pair"));
  const draw = () => render(h(ConverterView, { tab }), host);
  draw();
  loading(host);
  assertEquals(pairs(), ["from", "to"]);
  assertEquals(host.querySelectorAll("[data-conv-value]").length, 2);
  assertEquals(host.querySelectorAll("[data-conv-code]").length, 2);
  assertEquals(host.querySelectorAll("[data-conv-quick]").length, 3);
  assertEquals(host.querySelectorAll("[data-conv-swap]").length, 1);
  S.data.set({ items: [{ id: "EUR", price: 2 }], meta: {}, loading: false });
  draw();
  assertEquals(pairs(), ["from", "to"]);
  assertEquals(host.querySelector("[data-skel]"), null);
  assertEquals(host.querySelector("#conv-result").textContent, "50");
  const input = host.querySelector("#conv-amount");
  assert(input);
  S.data.set({ ...S.data.get(), loading: true });
  draw();
  assert(host.querySelector("#conv-amount") === input);
  assertEquals(host.querySelector("#conv-result").textContent, "50");
}));

Deno.test("dashboard reserves the configured headline, metrics, strip and days without invented readings", () => fixture((host, S) => {
  const tab = {
    hero: { value: "value", place: "place", live: true, caption: "condition", metrics: [{ field: "wind", label: "Wind" }] },
    strip: { from: "hours", label: "Hours", time: "hour", value: "v", curve: true },
    days: { day: "name", hi: "high", lo: "low", bar: true },
  };
  const draw = () => render(h(DashboardView, { tab }), host);
  draw();
  loading(host);
  assert(host.querySelector("[data-dash-place]"));
  assertEquals(host.querySelectorAll("[data-dash-day]").length, 5);
  assertEquals(host.querySelectorAll("[data-striptime]").length, 12);
  S.data.set({ items: [{ name: "Sun", high: 12, low: 7 }], meta: { value: 0, place: "Kyiv" }, loading: false });
  draw();
  assertEquals(host.querySelector("[data-skel], [data-dash-blank]"), null);
  assert(host.querySelector("button[data-live]"));
  assertEquals(host.querySelectorAll("[data-dash-day]").length, 1);
  assert(host.textContent.includes("Kyiv"));
  assert(host.textContent.includes("0"));
}));
