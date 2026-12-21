import { assert, assertEquals } from "jsr:@std/assert@1.0.19";
import { createUsbSession, TERMINATE_GRACE_MS } from "../usbsession.js";

const testAtom = (v) => { let cur = v; return { get: () => cur, set: (n) => { cur = n; } }; };

function fakeWorker() {
  const w = {
    posted: [], terminated: false, onmessage: null,
    postMessage: (m) => w.posted.push(m),
    terminate: () => { w.terminated = true; },
  };
  return w;
}

function fakeClock() {
  const q = new Map();
  let id = 0;
  return {
    setTimer: (fn, ms) => { q.set(++id, { fn, ms }); return id; },
    clearTimer: (t) => q.delete(t),
    run: () => { for (const [k, v] of [...q]) { q.delete(k); v.fn(); } },
    pending: () => q.size,
  };
}

const harness = (opts = {}) => {
  const clock = fakeClock();
  const workers = [];
  const s = createUsbSession({
    atom: testAtom,
    spawn: () => { const w = fakeWorker(); workers.push(w); return w; },
    supported: () => true,
    requestDevice: () => Promise.resolve({ name: "hackrf" }),
    setTimer: clock.setTimer, clearTimer: clock.clearTimer,
    ...opts,
  });
  return { s, workers, clock };
};

Deno.test("connect: no WebUSB → usbOk false, no worker", async () => {
  const { s, workers } = harness({ supported: () => false });
  assertEquals(await s.connect(), false);
  assertEquals(s.$usbOk.get(), false);
  assertEquals(s.$connected.get(), false);
  assertEquals(workers.length, 0);
});

Deno.test("connect: a DISMISSED picker is not a fault", async () => {
  const { s, workers } = harness({ requestDevice: () => Promise.reject(new Error("cancelled")) });
  assertEquals(await s.connect(), false);
  assertEquals(s.$usbOk.get(), true, "a dismissed picker must not claim the browser is unsupported");
  assertEquals(s.$connected.get(), false);
  assertEquals(workers.length, 0);
});

Deno.test("connect: a null device is refused too", async () => {
  const { s, workers } = harness({ requestDevice: () => Promise.resolve(null) });
  assertEquals(await s.connect(), false);
  assertEquals(s.$connected.get(), false);
  assertEquals(workers.length, 0);
});

Deno.test("connect: spawns the worker and posts the app's start message", async () => {
  const { s, workers } = harness({ start: () => ({ type: "start", band: "gsm900" }) });
  assertEquals(await s.connect(), true);
  assertEquals(s.$connected.get(), true);
  assertEquals(s.$usbOk.get(), true);
  assertEquals(workers.length, 1);
  assertEquals(workers[0].posted, [{ type: "start", band: "gsm900" }]);
  assert(s.running());
});

Deno.test("onOpen runs after the grant and BEFORE the worker exists", async () => {
  const order = [];
  const { s } = harness({
    requestDevice: async () => { order.push("granted"); return { name: "hackrf" }; },
    onOpen: () => order.push("open"),
    spawn: () => { order.push("spawn"); return fakeWorker(); },
  });
  await s.connect();
  assertEquals(order, ["granted", "open", "spawn"]);
});

Deno.test("onOpen does NOT run when the picker is dismissed", async () => {
  let opened = 0;
  const { s } = harness({ requestDevice: () => Promise.reject(new Error("x")), onOpen: () => opened++ });
  await s.connect();
  assertEquals(opened, 0, "building an AudioContext for a cancelled picker is waste the user can hear");
});

Deno.test("a start() returning null posts nothing", async () => {
  const { s, workers } = harness({ start: () => null });
  await s.connect();
  assertEquals(workers[0].posted, []);
});

Deno.test("app messages route to onMessage; {type:'error'} does not", async () => {
  const seen = [];
  const { s, workers } = harness({ onMessage: (m) => seen.push(m) });
  await s.connect();
  workers[0].onmessage({ data: { type: "sweep", frac: 1 } });
  assertEquals(seen, [{ type: "sweep", frac: 1 }]);

  workers[0].onmessage({ data: { type: "error" } });
  assertEquals(seen.length, 1, "the error message is the runtime's, not the app's");
  assertEquals(s.$usbOk.get(), false);
  assertEquals(s.$connected.get(), false, "a worker fault disconnects");
});

Deno.test("a message with no data is ignored rather than thrown on", async () => {
  const { s, workers } = harness();
  await s.connect();
  workers[0].onmessage({});
  workers[0].onmessage({ data: null });
  assert(s.running());
});

Deno.test("disconnect: stops, resets, and terminates only after the grace period", async () => {
  let resets = 0;
  const { s, workers, clock } = harness({ reset: () => resets++ });
  await s.connect();
  const w = workers[0];

  s.disconnect();
  assertEquals(w.posted.at(-1), { type: "stop" }, "the worker is asked to close the interface itself");
  assertEquals(w.terminated, false, "terminating immediately leaves the device claimed");
  assertEquals(s.$connected.get(), false);
  assertEquals(resets, 1);
  assertEquals(s.running(), false);

  clock.run();
  assertEquals(w.terminated, true);
});

Deno.test("the worker handle is cleared BEFORE terminate, so a late message cannot re-enter", async () => {
  const seen = [];
  const { s, workers } = harness({ onMessage: (m) => seen.push(m) });
  await s.connect();
  const w = workers[0];
  s.disconnect();
  w.onmessage({ data: { type: "sweep" } });
  assertEquals(s.running(), false);
  assertEquals(seen, [], "a retired worker cannot update the next session");
});

function adapter(request = async () => true) {
  const calls = [];
  return {
    native: true, calls, supported: () => true, request,
    attach: (w) => {
      w.postMessage({ type: "usb-port" });
      return () => calls.push("detach");
    },
    close: async () => { calls.push("close"); },
  };
}

Deno.test("USB sessions bind before start, confirm readiness, and release exactly once", async () => {
  const transport = adapter();
  const { s, workers, clock } = harness({ transport, start: () => ({ type: "start" }) });
  assert(await s.connect());
  const [w] = workers;
  assertEquals(w.posted.map((m) => m.type), ["usb-port", "start"]);
  assertEquals(s.$connected.get(), false);
  assertEquals(s.$status.get(), "opening");
  w.onmessage({ data: { type: "started" } });
  assert(s.$connected.get());
  s.disconnect();
  assertEquals(transport.calls, []);
  w.onmessage({ data: { type: "stopped" } });
  clock.run();
  s.flush();
  assertEquals(transport.calls, ["detach", "close"]);
  assert(w.terminated);
});

Deno.test("a delayed USB grant is released when the caller leaves during permission", async () => {
  const grant = Promise.withResolvers();
  const transport = adapter(() => grant.promise);
  const { s, workers } = harness({ transport });
  const opening = s.connect();
  assertEquals(await s.connect(), false);
  s.disconnect();
  grant.resolve(true);
  assertEquals(await opening, false);
  assertEquals(workers, []);
  assertEquals(transport.calls, ["close"]);
});

Deno.test("native permission errors allow retry, and stale worker faults cannot close a new session", async () => {
  const transport = adapter(async () => { throw Object.assign(new Error(), { code: "denied" }); });
  const { s, workers, clock } = harness({ transport });
  assertEquals(await s.connect(), false);
  assertEquals(s.$status.get(), "denied");
  transport.request = async () => true;
  assert(await s.connect());
  assert(s.restart());
  workers[0].onmessage({ data: { type: "error" } });
  assert(s.running());
  assertEquals(transport.calls, ["detach"]);
  workers[1].onerror();
  clock.run();
  assertEquals(transport.calls, ["detach", "detach", "close"]);
  assertEquals(s.$status.get(), "failed");
  assertEquals(s.$connected.get(), false);
});

Deno.test("worker construction failure frees an acquired handle", async () => {
  const transport = adapter();
  const { s } = harness({ transport, spawn: () => { throw new Error("worker unavailable"); } });
  assertEquals(await s.connect(), false);
  assertEquals(transport.calls, ["close"]);
  assertEquals(s.$connected.get(), false);
});

Deno.test("post: no-op on a dead worker instead of throwing", async () => {
  const { s, workers } = harness();
  assertEquals(s.post({ type: "gain" }), false, "before connect");
  await s.connect();
  assertEquals(s.post({ type: "gain", lna: 24 }), true);
  assertEquals(workers[0].posted.at(-1), { type: "gain", lna: 24 });
  s.disconnect();
  assertEquals(s.post({ type: "gain" }), false, "after disconnect");
});

Deno.test("restart is gated on the WORKER, not on the connected atom", async () => {
  const { s, workers } = harness();
  s.$connected.set(true);
  assertEquals(s.restart(), false, "restart must not spawn a worker just because the atom says connected");
  assertEquals(workers.length, 0);
});

Deno.test("restart: new worker, same session; refused when not connected", async () => {
  let band = "gsm900";
  const { s, workers } = harness({ start: () => ({ type: "start", band }) });
  assertEquals(s.restart(), false, "nothing to restart before connect");
  await s.connect();
  band = "dcs1800";
  assertEquals(s.restart(), true);
  assertEquals(workers.length, 2);
  assertEquals(workers[1].posted, [{ type: "start", band: "dcs1800" }]);
  assertEquals(workers[0].posted.at(-1), { type: "stop" }, "the previous worker is stopped, not leaked");
  assertEquals(s.$connected.get(), true, "restart keeps the USB session");
});

Deno.test("the grace period is the farm-wide 400ms, not re-guessed per app", () => {
  assertEquals(TERMINATE_GRACE_MS, 400);
});
