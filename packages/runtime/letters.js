/* @ts-self-types="./letters.d.ts" */
/**
 * # runtime/letters.js — the search of a comb as a micro keyboard of forms in the header's corner
 *
 * A set of like things is a comb, and a comb is found by its letters, not by a text field. Every mounted comb
 * (comb.js) publishes its names here; the header's corner shows the keyboard of the locale in three rows, one
 * organic form per key, black and white. A key is lit only when its letter continues the start of some word of
 * some name, so every tap narrows the comb and never empties it; the typed letters stand in the wordmark's place
 * until they are cleared.
 *
 * ## Import
 * ```js
 * import { Letters, $prefix } from "/_rt/letters.js";
 * import { fold, nextOf, layoutOf } from "@microspec/core/runtime/letters.js";
 * ```
 *
 * ## What it exports
 * - {@link fold} — `(s) → string`: lower case, Latin diacritics dropped, Cyrillic kept as written.
 * - {@link starts} — `(name) → { key, heads }`: the name's letters and digits run together, and where each word begins.
 * - {@link nextOf} — `(names, prefix) → { hits, lit }`: the names whose word starts carry the prefix, and the
 *   characters that may follow it.
 * - {@link layoutOf} — `(script, lit) → { rows, extra }`: the keyboard rows of a script and the lit characters no
 *   row carries.
 * - {@link scriptOf} — `(c) → "cyr" | "lat" | ""`.
 * - {@link $letterNames}, {@link $prefix} — the names the mounted comb shows, and the typed letters.
 * - {@link Letters} — the keyboard: one button at rest, three rows of keys once grown.
 *
 * ## The contract
 * - The keyboard appears when the names offer at least two first letters; `Comb letters={false}` keeps a comb out.
 * - Matching starts at any word of a name and runs on across spaces and punctuation: "nevergo" finds "Never Gonna".
 * - A tap outside the grown keyboard, or Escape, folds it back; the letters stay. A tap on the typed letters in the
 *   title clears them. Keys typed on a hardware keyboard outside a text field go to the same prefix.
 * @module
 */
import { html } from "htm/preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { atom } from "nanostores";
import { useStore } from "@nanostores/preact";
import { pathOf, shapeOf } from "./shape.js";
import { sys } from "./i18n.js";
import { useBackLayer } from "./overlay.js";

/** The names the mounted comb shows, in its order. */
export const $letterNames = atom([]);
/** The letters typed so far, folded. */
export const $prefix = atom("");
/** Whether the header keyboard is expanded over the current view. */
export const $lettersOpen = atom(false);
/** True while the letters go to a server search: every key of the alphabet is lit and the server decides. */
export const $letterFree = atom(false);

/**
 * Publish a set of names to the header's keyboard while the calling component is mounted.
 * @param {readonly string[]} names the names shown, in order
 * @param {boolean} [free] every key lit — the typed letters go to a server search, not to these names
 */
export function useLetters(names, free = false) {
  const key = names.join("\n");
  useEffect(() => { $letterNames.set(names); $letterFree.set(free); }, [key, free]);
  useEffect(() => () => { $letterNames.set([]); $letterFree.set(false); }, []);
}

const LATIN = /\p{Script=Latin}/u, CYRILLIC = /\p{Script=Cyrillic}/u, WORD = /[\p{L}\p{N}]/u, JOIN = /['’ʼ]/u;

/**
 * The script of one character.
 * @param {string} c one character
 * @returns {"cyr" | "lat" | ""} Cyrillic, Latin, or neither
 */
export function scriptOf(c) { return CYRILLIC.test(c) ? "cyr" : LATIN.test(c) ? "lat" : ""; }

/**
 * Lower case, Latin diacritics dropped (é → e), Cyrillic kept as written (й, ї, ґ stay letters of their own).
 * @param {string} s any text
 * @returns {string} the folded text, one character for one character
 */
export function fold(s) {
  let out = "";
  for (const ch of String(s || "").toLowerCase()) out += LATIN.test(ch) ? ch.normalize("NFD")[0] : ch;
  return out;
}

/**
 * The name's letters and digits run together, and the positions in that run where a word begins.
 * @param {string} name a name as shown
 * @returns {{ key: string, heads: number[] }} the run and its word starts
 */
export function starts(name) {
  let key = "", gap = true;
  const heads = [];
  for (const ch of fold(name)) {
    if (!WORD.test(ch)) { if (!JOIN.test(ch)) gap = true; continue; }
    if (gap) heads.push(key.length);
    key += ch; gap = false;
  }
  return { key, heads };
}

/**
 * The names that carry the prefix at the start of a word, and every character that may come next.
 * @param {readonly string[]} names the names in order
 * @param {string} prefix the typed letters
 * @returns {{ hits: number[], lit: Set<string> }} indices into `names`, and the next characters
 */
export function nextOf(names, prefix) {
  const p = fold(prefix), hits = [], lit = new Set();
  names.forEach((name, i) => {
    const { key, heads } = starts(name);
    let hit = false;
    for (const h of heads) {
      if (!key.startsWith(p, h)) continue;
      hit = true;
      const c = key[h + p.length];
      if (c) lit.add(c);
    }
    if (hit) hits.push(i);
  });
  return { hits, lit };
}

const ROWS = {
  cyr: ["йцукенгшщзхї", "фівапролджє", "ґячсмитьбю"],
  lat: ["qwertyuiop", "asdfghjkl", "zxcvbnm"],
};

/**
 * The keyboard rows of a script, and the lit characters that no row carries and the other alphabet's switch does
 * not reach (digits, letters such as ё or ß) — those join the last row so nothing that can be typed is missing.
 * @param {"cyr" | "lat"} script the alphabet shown
 * @param {Iterable<string>} lit the characters that may come next
 * @returns {{ rows: string[][], extra: string[] }} three rows of keys, and the extra keys
 */
export function layoutOf(script, lit) {
  const rows = ROWS[script].map((r) => [...r]);
  const other = script === "cyr" ? ROWS.lat.join("") : ROWS.cyr.join("");
  const extra = [...lit].filter((c) => !ROWS[script].some((r) => r.includes(c)) && !other.includes(c)).sort();
  return { rows, extra };
}

const ERASE = "⌫", SWITCH = "⇄";
const ERASE_PATH = "M10 5a2 2 0 0 0-1.34.52l-6.33 5.74a1 1 0 0 0 0 1.48l6.33 5.74A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zM12 9l6 6M18 9l-6 6";
const typing = (el) => !!el && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName || ""));

/**
 * The keyboard in the header's corner: at rest one button of micro keys, grown three rows over the comb's top.
 * @param {{ locale?: string }} props the page locale (picks the first alphabet and the labels)
 * @returns the keyboard, or nothing when the comb offers fewer than two first letters
 */
export function Letters({ locale = "en" }) {
  const names = useStore($letterNames), prefix = useStore($prefix), free = useStore($letterFree);
  const open = useStore($lettersOpen), setOpen = (value) => $lettersOpen.set(value);
  const [pick, setPick] = useState("");
  const root = useRef(null);
  const first = useMemo(() => nextOf(names, ""), [names]);
  const now = useMemo(() => (prefix ? nextOf(names, prefix) : first), [names, prefix, first]);
  const scripts = useMemo(() => (free ? new Set(["cyr", "lat"]) : new Set([...first.lit].map(scriptOf).filter(Boolean))), [first, free]);
  const home = locale === "uk" || locale === "ru" ? "cyr" : "lat";
  const tail = prefix ? scriptOf(prefix[prefix.length - 1]) : "";
  const script = tail || (pick && scripts.has(pick) ? pick : scripts.has(home) || !scripts.size ? home : [...scripts][0]);
  const both = !prefix && scripts.has("cyr") && scripts.has("lat");
  const { rows, extra } = layoutOf(script, free ? [] : now.lit);
  const keys = [rows[0], rows[1], [...rows[2], ...extra, ERASE, ...(both ? [SWITCH] : [])]];
  const cols = Math.max(...keys.map((r) => r.length));
  const show = free || first.lit.size >= 2;
  const can = (c) => (free ? WORD.test(c) : now.lit.has(c));

  useBackLayer(open && show, () => setOpen(false));
  useEffect(() => { if (!show) setOpen(false); }, [show]);
  useEffect(() => () => $lettersOpen.set(false), []);
  useEffect(() => { if (!free && names.length && prefix && !now.hits.length) $prefix.set(""); }, [names, now, prefix, free]);
  useEffect(() => {
    if (!show) return;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
      if (e.key === "Escape") { if (open) { setOpen(false); e.preventDefault(); } return; }
      if (e.key === "Backspace") { const p = $prefix.get(); if (p) { $prefix.set(p.slice(0, -1)); e.preventDefault(); } return; }
      if (e.key.length !== 1) return;
      const c = fold(e.key), p = $prefix.get();
      if ($letterFree.get() ? WORD.test(c) : nextOf($letterNames.get(), p).lit.has(c)) { $prefix.set(p + c); e.preventDefault(); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [show, open]);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (root.current && !root.current.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", away, true);
    return () => document.removeEventListener("pointerdown", away, true);
  }, [open]);

  if (!show) return null;
  const tap = (k) => {
    if (k === ERASE) { if (prefix) $prefix.set(prefix.slice(0, -1)); return; }
    if (k === SWITCH) { setPick(script === "cyr" ? "lat" : "cyr"); return; }
    if (can(k)) $prefix.set(prefix + k);
  };
  const grow = (e) => {
    setOpen(true);
    if (e.detail === 0) requestAnimationFrame(() => root.current?.querySelector(".ms-lk[data-lit]")?.focus());
  };
  const formOf = (k) => shapeOf(`lk:${k}`);
  const forms = [...new Set(keys.flat().map(formOf))];
  const label = (k) => (k === ERASE ? sys("lettersErase", locale) : k === SWITCH ? sys("lettersSwitch", locale) : k.toUpperCase());
  const Key = (k) => {
    const lit = k === ERASE ? !!prefix : k === SWITCH ? true : can(k);
    const face = k === ERASE
      ? html`<svg class="ms-lk-g" viewBox="0 0 24 24" aria-hidden="true"><path d=${ERASE_PATH} /></svg>`
      : html`<span class="ms-lk-c" aria-hidden="true">${k === SWITCH ? (script === "cyr" ? "ab" : "аб") : k}</span>`;
    return html`<button key=${k} type="button" class="ms-lk" data-k=${k} data-lit=${lit ? "1" : null} aria-label=${label(k)} aria-disabled=${lit ? null : "true"}
      tabindex=${open && lit ? 0 : -1} onClick=${() => tap(k)}>
      <svg class="ms-lk-f" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><use href=${`#ms-lf-${formOf(k)}`} /></svg>${face}
    </button>`;
  };
  return html`<div ref=${root} class="ms-letters" data-letters data-open=${open ? "1" : null} data-script=${script} style=${`--cols:${cols}`}>
    <svg width="0" height="0" class="absolute" aria-hidden="true"><defs>${forms.map((n) => html`<path key=${n} id=${`ms-lf-${n}`} d=${pathOf(n)} vector-effect="non-scaling-stroke" />`)}</defs></svg>
    <div class="ms-letters-keys" inert=${open ? null : true}>${keys.map((r, i) => html`<div key=${i} class="ms-letters-row">${r.map(Key)}</div>`)}</div>
    ${open ? null : html`<button type="button" class="ms-letters-hit" aria-label=${sys("letters", locale)} aria-expanded="false" onClick=${grow}></button>`}
    <span class="sr-only" role="status">${prefix ? (free ? prefix.toUpperCase() : `${prefix.toUpperCase()} · ${now.hits.length}`) : ""}</span>
  </div>`;
}
