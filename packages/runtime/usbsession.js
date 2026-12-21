/* @ts-self-types="./usbsession.d.ts" */
/**
 * # runtime/usbsession.js — USB device and worker lifecycle
 *
 * A page owns permissions and worker lifetime. A transport may provide a native
 * device channel. Browser callers can continue to pass WebUSB filters directly.
 * A granted session is released once on failure, cancellation or disconnect.
 * Late messages belong to the retired worker and cannot affect a new connection.
 *
 * ![The usbsession module map: connect → requestDevice → onOpen → spawn worker → start message; messages routed to onMessage, an error tearing the session down; disconnect → stop, grace, terminate, reset](https://cdn.jsdelivr.net/gh/damanoreshkan-beep/microspec@main/docs/art/module-usbsession.svg)
 *
 * ## Import
 * ```js
 * import { createUsbSession } from "/_rt/usbsession.js";                    // an app's page: the import map resolves /_rt/
 * import { createUsbSession } from "@microspec/core/runtime/usbsession.js";  // a product rt/ module or a Deno test
 * ```
 *
 * ## What it exports
 * - {@link createUsbSession} exposes `$connected`, `$usbOk` and `$status`. `connect()` resolves true when the device was granted and the worker spawned. An optional native transport binds a channel before the first message. `restart()` replaces the worker while keeping the grant. `flush()` finishes pending worker cleanup immediately.
 * - {@link TERMINATE_GRACE_MS} — `400`, the delay between telling the worker to stop and calling `terminate()` on it.
 *
 * ## In practice
 * ```js
 * import { atom } from "nanostores";
 * import { createUsbSession } from "/_rt/usbsession.js";
 *
 * // `onOpen` is where the AudioContext is built: after the device is granted (so a cancelled picker costs
 * // nothing) and before the worker spawns (so its first audio chunk has somewhere to land).
 * const rf = createUsbSession({
 *   atom,
 *   spawn: () => new Worker(new URL("./dsp.worker.js", import.meta.url), { type: "module" }),
 *   supported: usbSupported,
 *   filters: USB_FILTERS,
 *   onOpen: () => { const c = ensureAudio(); c?.resume?.(); },
 *   start: () => ({ type: "start", freq: $freq.get(), lna: $lna.get(), vga: $vga.get(), amp: $amp.get(), tcUs: $tc.get() }),
 *   reset: () => { $rds.set({ ...EMPTY_RDS }); $signal.set(0); $scan.set({ active: false, frac: 0 }); },
 *   onMessage: (m) => {
 *     if (m.type === "audio") pushAudio(new Float32Array(m.buf));
 *     else if (m.type === "signal") { $signal.set(rssiLevel(m.rssi)); $stereo.set(!!m.stereo); }
 *   },
 * });
 * const $connected = rf.$connected, $usbOk = rf.$usbOk;                       // apps/fmradio/view.js
 * ```
 *
 * A native worker that receives a start message confirms readiness with
 * `{ type: "started" }`. The teardown handshake is stop, stopped, then release.
 * The grace timer also covers a worker that cannot acknowledge shutdown.
 * @module
 */

/** Delay in ms between telling the DSP worker to stop and calling terminate() on it. */
export const TERMINATE_GRACE_MS = 400;

/**
 * createUsbSession — one connect/disconnect/worker lifecycle.
 *
 * @param {object} [opts]
 * @param [opts.atom]          the store's atom constructor (nanostores `atom`), so this module owns no store copy
 * @param [opts.spawn]         () => Worker. Stays the APP's job: `new URL("./dsp.worker.js", import.meta.url)`
 *                             must resolve against the app's own module, never this file's.
 * @param [opts.onMessage]     (msg, session) => void. App-specific routing. `{type:"error"}` is handled here.
 * @param [opts.start]         () => object | null. The message posted right after the worker spawns.
 * @param [opts.reset]         () => void. Clears the app's own atoms when the link drops. Optional.
 * @param [opts.onOpen]        () => void. Runs after the device is granted and BEFORE the worker spawns. This
 *                             window is not cosmetic: fmradio builds its AudioContext here, and doing it any
 *                             later would drop the worker's first audio chunks into a context that does not
 *                             exist yet; doing it any earlier would build one for a picker the user cancelled.
 * @param [opts.requestDevice] () => Promise<device>. Defaults to WebUSB; injected in tests.
 * @param [opts.transport]     Optional device adapter with native, supported(), request(), attach(worker) returning a disposer, and close().
 * @param [opts.supported]     () => boolean. Defaults to WebUSB feature detection.
 * @param [opts.filters]       WebUSB device filters for the picker (`[{ vendorId, productId }]`)
 * @param [opts.setTimer]      injected so a test need not wait 400ms of real time (default setTimeout)
 * @param [opts.clearTimer]    the matching clear (default clearTimeout)
 */
export function createUsbSession({
  atom,
  spawn,
  onMessage = () => {},
  start = () => null,
  reset = () => {},
  onOpen = () => {},
  requestDevice,
  transport,
  supported,
  filters,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
} = {}) {
  const $connected = atom(false);
  const $usbOk = atom(true);
  const $status = atom("idle");
  const native = !!transport?.native;
  const retiring = new Map();
  let worker = null;
  let detach = null;
  let pending = false;
  let generation = 0;

  const canUse = transport ? () => transport.supported() : supported ?? (() => typeof navigator !== "undefined" && !!navigator.usb);
  const ask = transport ? () => transport.request() : requestDevice ?? (() => navigator.usb.requestDevice({ filters }));
  const release = () => { if (native) Promise.resolve(transport.close()).catch(() => {}); };

  function stopWorker(restart = false) {
    if (!worker) return;
    const w = worker, dispose = detach;
    worker = null;
    detach = null;
    const finish = () => {
      if (!retiring.has(w)) return;
      clearTimer(retiring.get(w).timer);
      retiring.delete(w);
      dispose?.();
      try { w.terminate(); } catch { }
      if (!restart) release();
    };
    retiring.set(w, { finish, timer: setTimer(finish, TERMINATE_GRACE_MS) });
    try { w.postMessage({ type: "stop" }); } catch { finish(); }
    if (native && restart) finish();
  }

  function flush() {
    for (const { finish } of retiring.values()) finish();
  }

  function startWorker() {
    stopWorker(true);
    const w = worker = spawn();
    const fault = () => {
      if (worker !== w) return;
      $usbOk.set(false);
      disconnect();
      $status.set("failed");
    };
    w.onerror = fault;
    w.onmessageerror = fault;
    w.onmessage = (e) => {
      const m = e?.data;
      if (!m) return;
      if (w !== worker) {
        if (m.type === "stopped") retiring.get(w)?.finish();
        return;
      }
      if (m.type === "error" || m.type === "stopped") { fault(); return; }
      if (m.type === "started") { $connected.set(true); $status.set("connected"); }
      onMessage(m, session);
    };
    if (native) detach = transport.attach(w);
    const first = start();
    if (first) w.postMessage(first);
    if (!native || !first) { $connected.set(true); $status.set("connected"); }
  }

  async function connect() {
    if (pending || worker) return false;
    if (!canUse()) { $usbOk.set(false); $status.set(native ? "update" : "unsupported"); return false; }
    flush();
    const ticket = ++generation;
    pending = true;
    $status.set("opening");
    let granted = false;
    try {
      granted = !!(await ask());
      if (ticket !== generation) { if (granted) release(); return false; }
      if (!granted) { $status.set("idle"); return false; }
      $usbOk.set(true);
      onOpen();
      startWorker();
      return true;
    } catch (e) {
      if (ticket !== generation) return false;
      if (granted) {
        if (!worker) release();
        disconnect();
      }
      $status.set(native ? (e?.code || "failed") : granted ? "failed" : "idle");
      return false;
    } finally { pending = false; }
  }

  function disconnect() {
    generation++;
    stopWorker();
    $connected.set(false);
    $status.set("idle");
    reset();
  }

  function post(msg) {
    if (!worker) return false;
    try { worker.postMessage(msg); return true; } catch { return false; }
  }

  function restart() {
    if (!worker) return false;
    try { startWorker(); return true; }
    catch {
      if (!worker) release();
      disconnect();
      $status.set("failed");
      return false;
    }
  }

  const session = {
    $connected, $usbOk, $status, connect, disconnect, post, restart, flush,
    running: () => worker !== null,
  };
  return session;
}
