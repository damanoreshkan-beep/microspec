/* @ts-self-types="./overlay.d.ts" */
/**
 * # runtime/overlay.js — Back navigation for app screens and temporary layers
 *
 * Each active layer gets one history entry. Drill-down stacks get one per level.
 * The most recently opened layer closes first, with clean mode beneath all views.
 * State inside a layer, including
 * search text, remains with its owner and never goes into browser history.
 *
 * ## In practice
 * ```js
 * import { useBackLayer } from "/_rt/overlay.js";
 * useBackLayer(searching, closeSearch);
 * ```
 * Use this hook for a view outside the built-in routing atoms. A sheet already
 * controlled by **S.screen** or **S.sheet** has its own entry.
 * @module
 */
import { useLayoutEffect, useRef } from "preact/hooks";
import { atom } from "nanostores";

const layers = atom([]);

/**
 * Count one history entry per stack level or one for an open layer.
 * @param v a layer's open state or a drill-down array
 * @returns the number of open levels
 */
export const overlayDepth = (v) => (Array.isArray(v) ? v.length : v ? 1 : 0);

/**
 * Register a temporary view outside the built-in routing atoms.
 * @param {() => void} dismiss close this view using its usual cancellation path
 * @returns a function to unregister when the view closes or unmounts
 */
export function registerBackLayer(dismiss) {
  const layer = { dismiss };
  layers.set([...layers.get(), layer]);
  return () => {
    const current = layers.get();
    if (current.includes(layer)) layers.set(current.filter((v) => v !== layer));
  };
}

/**
 * Give a mounted view one Back step for as long as it is open.
 * @param {boolean} active whether the layer is currently open
 * @param {() => void} dismiss close only this layer
 * @returns nothing
 */
export function useBackLayer(active, dismiss) {
  const handler = useRef(dismiss);
  handler.current = dismiss;
  useLayoutEffect(() => {
    if (active) return registerBackLayer(() => handler.current());
  }, [!!active]);
}

/**
 * Keep browser history in sync with open views in creation order.
 * @param S the app state from createApp
 * @param host window with History and the root element
 * @param {() => void} onRoot prompt for a second Back at the app root
 * @param {() => void} onDismiss acknowledge a user-initiated Back
 * @returns a function to remove listeners when the app is disposed
 */
export function installNavigation(S, host, onRoot, onDismiss) {
  const { history, document } = host;
  const data = document.documentElement.dataset;
  const frames = [];
  const subscriptions = [];
  let depth = 0, pending = false, queued = false, disposed = false, exitUntil = 0;
  const report = () => {
    data.msOverlays = String(frames.length);
    data.msOverlayPending = pending ? "1" : "0";
  };
  const sync = () => {
    queued = false;
    if (disposed || pending) return;
    if (frames.length < depth) {
      pending = true;
      history.go(frames.length - depth);
    }
    while (depth < frames.length) {
      history.pushState({ msOverlay: 1, msDepth: depth + 1 }, "");
      depth++;
    }
    report();
  };
  const changed = () => {
    exitUntil = 0;
    report();
    if (!queued) {
      queued = true;
      queueMicrotask(sync);
    }
  };
  const watch = (source, close, count = overlayDepth) => {
    const layer = { source, dismiss: close };
    let n = 0;
    subscriptions.push(source.subscribe((value) => {
      const next = count(value);
      if (n === next) return;
      while (n > next) {
        const at = frames.lastIndexOf(layer);
        if (source === S.detail && frames.slice(at + 1).some((item) => item.source === S.screen)) S.screen.set(null);
        frames.splice(at, 1);
        n--;
      }
      while (n < next) {
        if (source === S.clean) frames.unshift(layer);
        else frames.push(layer);
        n++;
      }
      changed();
    }));
  };
  const pop = (e) => {
    const target = e.state?.msDepth || 0;
    const wasPending = pending;
    pending = false;
    const forward = target > depth;
    depth = target;
    if (wasPending || forward) { sync(); return; }
    const top = frames.at(-1);
    if (top) {
      top.dismiss();
      onDismiss();
      changed();
      return;
    }
    if (Date.now() < exitUntil) { exitUntil = 0; history.back(); return; }
    exitUntil = Date.now() + 2000;
    history.pushState({ msRoot: 1 }, "");
    onRoot();
  };
  if (!history.state?.msRoot) history.pushState({ msRoot: 1 }, "");
  host.addEventListener("popstate", pop);
  watch(S.clean, () => S.clean.set(false));
  watch(S.stack, () => S.stack.set(S.stack.get().slice(0, -1)));
  for (const source of [S.sheet, S.installOpen, S.qrOpen]) watch(source, () => source.set(false));
  for (const source of [S.detail, S.screen, S.player, S.confirm]) watch(source, () => source.set(null), (v) => Number(v != null));
  subscriptions.push(layers.subscribe((current, previous = []) => {
    for (const layer of previous) {
      if (!current.includes(layer)) frames.splice(frames.indexOf(layer), 1);
    }
    for (const layer of current) if (!previous.includes(layer)) frames.push(layer);
    changed();
  }));
  return () => {
    disposed = true;
    host.removeEventListener("popstate", pop);
    for (const stop of subscriptions) stop();
  };
}
