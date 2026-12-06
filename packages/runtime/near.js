/* @ts-self-types="./near.d.ts" */
/**
 * # runtime/near.js — the order of a comb: what this person can hold on to sits at the centre
 *
 * A comb has no sort buttons. Its order is one score, the centre first, and the score is everything a thing
 * offers to hold on to:
 * - **opened** — when this person last opened it here, and how often (an open halves its pull every
 *   {@link OPEN_HALF_DAYS} days; a habit holds longer than one look);
 * - **fresh** — its own moment (a story's time, a release's date); a moment ahead of now counts by how near it
 *   is, so the next launch sits before the one after it;
 * - **weight** — its importance in its own set (points, stars, volume, a market's size);
 * - **saved** — it is in this person's saved things;
 * - **source** — the rank the source gave it.
 *
 * Every signal but the opens is a rank inside the set, 0..1, so a story's points and a coin's market size weigh
 * the same; a thing without a signal scores 0 on it. Ties keep the source order.
 *
 * The opens never leave the device: one localStorage map per app, capped, nothing written under the gate.
 *
 * ## Import
 * ```js
 * import { nearOrder, noteOpen, openedAt, timeOf } from "/_rt/near.js";
 * ```
 *
 * ## What it exports
 * - {@link nearOrder} — `(items, { key, time?, weight?, saved? }, opened?, now?) → items`: the centre first.
 * - {@link noteOpen} — `(key)`: this person opened the thing now.
 * - {@link openedAt} — `() → Map<key, { at, n }>`: the app's own record of opens.
 * - {@link timeOf} — `(v) → ms | 0`: a number (seconds or ms), a Date or a date string as epoch ms.
 * - {@link NEAR_WEIGHTS}, {@link OPEN_HALF_DAYS}.
 * @module
 */
import { gate } from "./gate.js";

/** How much each signal moves a thing toward the centre; they sum to 1. */
export const NEAR_WEIGHTS = Object.freeze({ opened: 0.45, fresh: 0.25, weight: 0.15, saved: 0.1, source: 0.05 });
/** Days for an open to lose half its pull. */
export const OPEN_HALF_DAYS = 3;

const CAP = 400;
const DAY = 864e5;
const scope = () => (typeof location === "undefined" ? "" : location.pathname.split("/").filter(Boolean)[0] || "");
const keyName = () => `ms:near:${scope()}`;

/**
 * A moment as epoch milliseconds.
 * @param {unknown} v a number in seconds or milliseconds, a Date, or a date string
 * @returns {number} epoch ms, or 0 when `v` is not a moment
 */
export function timeOf(v) {
  if (v == null || v === "" || typeof v === "boolean") return 0;
  if (v instanceof Date) return v.getTime() || 0;
  if (typeof v === "number") return !Number.isFinite(v) || v <= 0 ? 0 : v < 1e11 ? v * 1000 : v;
  if (typeof v !== "string" || !/\d{4}|\d{1,2}[./-]\d{1,2}/.test(v)) return 0;
  const t = Date.parse(v);
  return Number.isFinite(t) ? t : 0;
}

/**
 * The app's own record of opens.
 * @returns {Map<string, { at: number, n: number }>} empty when there is no storage
 */
export function openedAt() {
  try {
    const o = JSON.parse(localStorage.getItem(keyName()) || "{}");
    return new Map(Object.entries(o).filter(([, v]) => Array.isArray(v)).map(([k, [at, n]]) => [k, { at: +at || 0, n: +n || 1 }]));
  } catch { return new Map(); }
}

/**
 * Note that this person opened a thing now; the oldest notes fall off past the cap.
 * @param {string} key the thing's stable key
 */
export function noteOpen(key) {
  if (gate || key == null || key === "") return;
  try {
    const m = openedAt(), k = String(key), was = m.get(k);
    m.delete(k); m.set(k, { at: Date.now(), n: (was?.n || 0) + 1 });
    const keep = [...m.entries()].sort((a, b) => b[1].at - a[1].at).slice(0, CAP).map(([k, v]) => [k, [v.at, v.n]]);
    localStorage.setItem(keyName(), JSON.stringify(Object.fromEntries(keep)));
  } catch { }
}

const ranks = (vals) => {
  const idx = vals.map((v, i) => [v, i]).filter(([v]) => v != null && Number.isFinite(v)).sort((a, b) => a[0] - b[0]);
  const out = new Array(vals.length).fill(0);
  if (idx.length < 2) { for (const [, i] of idx) out[i] = idx.length ? 1 : 0; return out; }
  for (let s = 0; s < idx.length;) {
    let e = s; while (e + 1 < idx.length && idx[e + 1][0] === idx[s][0]) e++;
    const r = (s + e) / 2 / (idx.length - 1);
    for (let k = s; k <= e; k++) out[idx[k][1]] = r;
    s = e + 1;
  }
  return out;
};

/**
 * The comb's order: the highest score first, the score being the weighted signals in {@link NEAR_WEIGHTS}.
 * @template T
 * @param {readonly T[]} items the things in their source order
 * @param {{ key: (it: T) => string, time?: (it: T) => number, weight?: (it: T) => number | null, saved?: (it: T) => boolean }} by
 *   the thing's stable key, its own moment as epoch ms (0 = none), its importance (null = none), whether it is saved
 * @param {Map<string, { at: number, n: number }>} [opened] the opens to weigh (default: this app's record)
 * @param {number} [now] the present as epoch ms
 * @returns {T[]} a new array
 */
export function nearOrder(items, by, opened = openedAt(), now = Date.now()) {
  const n = items.length;
  if (n < 2) return items.slice();
  const dated = items.map((it) => { const t = by.time ? by.time(it) || 0 : 0; return t > 0 ? now - Math.abs(now - t) : null; });
  const fresh = ranks(dated).map((r, i) => (dated[i] == null ? 0 : 0.25 + 0.75 * r));
  const weight = ranks(items.map((it) => { const w = by.weight ? by.weight(it) : null; return w == null || w === "" ? null : Number(w); }));
  const W = NEAR_WEIGHTS;
  return items
    .map((it, i) => {
      const o = opened.get(String(by.key(it)));
      const pull = o ? Math.pow(0.5, Math.max(0, now - o.at) / (OPEN_HALF_DAYS * DAY)) * (0.6 + 0.4 * Math.min(1, Math.log2(o.n) / 3)) : 0;
      const score = W.opened * pull + W.fresh * fresh[i] + W.weight * weight[i] + W.saved * (by.saved?.(it) ? 1 : 0) + W.source * (1 - i / (n - 1));
      return { it, i, score };
    })
    .sort((a, b) => (b.score - a.score) || (a.i - b.i))
    .map((x) => x.it);
}
