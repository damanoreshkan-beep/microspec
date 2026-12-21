import { assert, assertEquals } from "jsr:@std/assert@1.0.19";
import { installSealedFetch, sealedUrl, sealedFrameUrl } from "../sealedfetch.js";
import { VPS_PROXY } from "../feed.js";
import { b64u, unb64u, unseal } from "../sealed.js";

const pair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
const KEY = b64u(await crypto.subtle.exportKey("raw", pair.publicKey));

const tunnelInit = async (body, keepalive) => {
  let seen = null;
  const restore = installSealedFetch(async (_url, init) => { seen = init; return new Response("x"); }, KEY);
  try { await globalThis.fetch(`${VPS_PROXY}/log`, { method: "POST", body: JSON.stringify(body), keepalive }).catch(() => {}); }
  finally { restore(); }
  return seen;
};

Deno.test("sealedfetch: no key, no tunnel — a product without one keeps the plain fetch", async () => {
  const real = globalThis.fetch;
  const restore = installSealedFetch(async () => new Response("x"), "");
  try { assertEquals(globalThis.fetch, real); } finally { restore(); }
});

Deno.test("sealedfetch keeps keepalive for a small body, so a pagehide flush survives", async () => {
  assertEquals((await tunnelInit({ events: [{ event: "use" }] }, true)).keepalive, true);
});

Deno.test("sealedfetch drops keepalive past the browser's 64 KB cap instead of failing the send", async () => {
  assertEquals((await tunnelInit({ blob: "x".repeat(70000) }, true)).keepalive, false);
});

Deno.test("sealedfetch never adds keepalive the caller did not ask for", async () => {
  assertEquals((await tunnelInit({ events: [] }, undefined)).keepalive, false);
});

Deno.test("sealedfetch: a task's stream and files go plain — long-poll/SSE and Range cannot ride the tunnel", async () => {
  const hits = [];
  const restore = installSealedFetch(async (u, init) => { hits.push({ u: String(u), init }); return new Response("[]"); }, KEY);
  const id = "0123456789abcdef0123456789abcdef";
  try {
    await globalThis.fetch(`${VPS_PROXY}/task/${id}?offset=-1&live=long-poll`);
    await globalThis.fetch(`${VPS_PROXY}/task/${id}/slowed`, { headers: { range: "bytes=100-" } });
    await globalThis.fetch(`${VPS_PROXY}/music/task`, { method: "POST", body: JSON.stringify({ k: "x" }) }).catch(() => {});
  } finally { restore(); }
  assertEquals(hits[0].u, `${VPS_PROXY}/task/${id}?offset=-1&live=long-poll`);
  assertEquals(hits[1].u, `${VPS_PROXY}/task/${id}/slowed`);
  assertEquals(hits[1].init.headers.range, "bytes=100-", "the Range header reaches the network untouched");
  assertEquals(hits[2].u, `${VPS_PROXY}/f`, "the POST that starts a task stays sealed (it carries the session)");
});

Deno.test("sealedfetch: a library song is fetched plain on its sealed URL — Range intact; the shelf's JSON stays sealed", async () => {
  const hits = [];
  const restore = installSealedFetch(async (u, init) => { hits.push({ u: String(u), init }); return new Response("{}"); }, KEY);
  const song = await sealedUrl("/library/get", { id: "abcdef0123456789" }, KEY);
  try {
    await globalThis.fetch(song, { headers: { range: "bytes=4000000-" } });
    await globalThis.fetch(`${VPS_PROXY}/library/list`, { method: "POST", body: "{}" }).catch(() => {});
  } finally { restore(); }
  assertEquals(hits[0].u, song);
  assertEquals(hits[0].init.headers.range, "bytes=4000000-");
  assertEquals(hits[1].u, `${VPS_PROXY}/f`, "list carries the session in the tunnel");
});

Deno.test("sealedUrl: the route with the envelope in ?s= — and a raw (non-JSON) body POST to it passes through to that URL untouched", async () => {
  const url = await sealedUrl("/library/get", { id: "abc" }, KEY);
  assert(url.startsWith(`${VPS_PROXY}/library/get?s=`) && url.length > `${VPS_PROXY}/library/get?s=`.length + 60, url);
  let hit = null;
  const restore = installSealedFetch(async (u, init) => { hit = { u: String(typeof u === "string" ? u : u.url), body: init?.body }; return new Response("{}"); }, KEY);
  try { await globalThis.fetch(await sealedUrl("/library/put", { n: "x.mp3" }, KEY), { method: "POST", body: new Uint8Array([1, 2]) }); } finally { restore(); }
  assert(hit.u.startsWith(`${VPS_PROXY}/library/put?s=`), "a file body is never re-expressed through the tunnel");
  assert(hit.body instanceof Uint8Array);
});

Deno.test("sealedFrameUrl: the envelope names the frame route at version 2, and nothing else rides in the URL", async () => {
  const url = await sealedFrameUrl("https://cdn.example/a.m3u8", "https://site.example/", "reel", KEY);
  const q = new URL(url, "https://host.example").searchParams;
  assertEquals([...q.keys()], ["s"]);
  const a = (await unseal(pair.privateKey, KEY, unb64u(q.get("s")))).payload;
  assertEquals(a.p, "/feed/frame");
  assertEquals(a.fv, 2);
  assertEquals(a.u, "https://cdn.example/a.m3u8");
  assertEquals(a.e, "reel");
  assertEquals(Object.keys(a).filter((k) => !["p", "u", "r", "fv", "e", "ts"].includes(k)), []);
});
