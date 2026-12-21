import { useEffect, useState } from "preact/hooks";
import { html } from "htm/preact";
import { useStore } from "@nanostores/preact";
import { shell } from "./shell.js";
import { T, sys, appLocales, LOCALE_LABEL } from "./i18n.js";
import { CORE, BUILD, appVersion } from "./version.js";
import { refreshNow } from "./update.js";
import { permLabels } from "./permissions.js";
import { $displayMode, $perf, togglePerf } from "./perf.js";
import { inTelegram, payStars, celebrate } from "./tma.js";
import * as backend from "./backend.js";

const BOT = backend.BOT;
const APK_ROW = backend.APK ?? true, STARS_CARD = backend.STARS ?? true;
import { A, Icon } from "./render-ctx.js";
import { Effect } from "./fx.js";
import { PROFILE } from "./profile.config.js";
const tried = (fx) => Effect.tryPromise({ try: async () => fx(), catch: (e) => e });
const offer = (when, fx, done) => Effect.suspend(() => when() ? tried(fx).pipe(Effect.as(true), Effect.catch((e) => Effect.succeed(done(e)))) : Effect.succeed(false));

function AccountSlot({ github, loc }) {
  const [Comp, setComp] = useState(null);
  useEffect(() => {
    let live = true;
    import("./account.js").then((m) => { if (live) setComp(() => m.Account); }).catch(() => {});
    return () => { live = false; };
  }, []);
  return Comp ? html`<${Comp} github=${github} loc=${loc} onChange=${() => A.load?.()} />` : null;
}

const LEGAL = [["privacy", "/store/privacy.html"], ["terms", "/store/terms.html"]];
function VersionRow({ loc }) {
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    if ((await refreshNow(A.spec.id)) === "offline") { setBusy(false); A.toast(sys("refreshOffline", loc)); }
  };
  return html`<div class="flex flex-col items-center pt-1">
    <div class="flex items-center justify-center gap-1">
      <span data-version class="text-[11px] text-base-content/70 tabular-nums">v${appVersion(A.spec)} · core ${CORE}${BUILD && BUILD !== "dev" ? ` · ${BUILD}` : ""}</span>
      <button id="p-refresh" type="button" disabled=${busy} aria-label=${sys("refresh", loc)} title=${sys("refresh", loc)} onClick=${go}
        class="btn btn-ghost btn-circle w-[var(--ms-ctl)] h-[var(--ms-ctl)] min-h-0 text-base-content/70">${Icon("lucide:refresh-cw", "text-base")}</button>
    </div>
    <nav data-legal class="flex items-center gap-2 text-[11px] text-base-content/70">
      ${LEGAL.map(([k, href], i) => html`${i ? html`<span aria-hidden="true">·</span>` : null}<a key=${k} href=${loc === "en" ? `${href}#en` : href} target="_blank" rel="noopener" class="link link-hover py-2">${sys(k, loc)}</a>`)}
    </nav>
  </div>`;
}

const AndroidMark = () => html`<svg width="26" height="16" viewBox="0 0 256 150" aria-hidden="true"><path fill="#34A853" d="M255.285 143.47c-.084-.524-.164-1.042-.251-1.56a128.119 128.119 0 0 0-12.794-38.288 128.778 128.778 0 0 0-23.45-31.86 129.166 129.166 0 0 0-22.713-18.005c.049-.08.09-.168.14-.25 2.582-4.461 5.172-8.917 7.755-13.38l7.576-13.068c1.818-3.126 3.632-6.26 5.438-9.386a11.776 11.776 0 0 0 .662-10.484 11.668 11.668 0 0 0-4.823-5.536 11.85 11.85 0 0 0-5.004-1.61 11.963 11.963 0 0 0-2.218.018 11.738 11.738 0 0 0-8.968 5.798c-1.814 3.127-3.628 6.26-5.438 9.386l-7.576 13.069c-2.583 4.462-5.173 8.918-7.755 13.38-.282.487-.567.973-.848 1.467-.392-.157-.78-.313-1.172-.462-14.24-5.43-29.688-8.4-45.836-8.4-.442 0-.879 0-1.324.006-14.357.143-28.152 2.64-41.022 7.12a119.434 119.434 0 0 0-4.42 1.642c-.262-.455-.532-.911-.79-1.367-2.583-4.462-5.173-8.918-7.755-13.38L65.123 15.25c-1.818-3.126-3.632-6.259-5.439-9.386A11.736 11.736 0 0 0 48.5.048 11.71 11.71 0 0 0 43.49 1.66a11.716 11.716 0 0 0-4.077 4.063c-.281.474-.532.967-.742 1.473a11.808 11.808 0 0 0-.365 8.188c.259.786.594 1.554 1.023 2.296a3973.32 3973.32 0 0 1 5.439 9.386c2.53 4.357 5.054 8.713 7.58 13.069 2.582 4.462 5.168 8.918 7.75 13.38.02.038.046.075.065.112A129.184 129.184 0 0 0 45.32 64.38a129.693 129.693 0 0 0-22.2 24.015 127.737 127.737 0 0 0-9.34 15.24 128.238 128.238 0 0 0-10.843 28.764 130.743 130.743 0 0 0-1.951 9.524c-.087.518-.167 1.042-.247 1.56A124.978 124.978 0 0 0 0 149.118h256c-.205-1.891-.449-3.77-.734-5.636l.019-.012Z"/><path fill="#202124" d="M194.59 113.712c5.122-3.41 5.867-11.3 1.661-17.62-4.203-6.323-11.763-8.682-16.883-5.273-5.122 3.41-5.868 11.3-1.662 17.621 4.203 6.322 11.764 8.682 16.883 5.272ZM78.518 108.462c4.206-6.321 3.46-14.21-1.662-17.62-5.123-3.41-12.68-1.05-16.886 5.27-4.203 6.323-3.458 14.212 1.662 17.622 5.122 3.41 12.683 1.05 16.886-5.272Z"/></svg>`;

const artOf = (k) => {
  try { const v = getComputedStyle(document.documentElement).getPropertyValue(`--ds-art-${k}`).trim(); return !!v && v !== "none"; }
  catch { return false; }
};
function DisplayMode({ loc }) {
  const saved = useStore($displayMode);
  const current = saved === "full" || saved === "lite" ? saved : "auto";
  return html`<fieldset id="p-display" class="min-w-0">
    <legend class="sr-only">${sys("displayMode", loc)}</legend>
    <div class="pf-choice">
      <span aria-hidden="true">${sys("displayMode", loc)}</span>
      <div class="pf-switch">
        ${[["auto", "displayAuto"], ["full", "displayFull"], ["lite", "displayLite"]].map(([value, key]) => html`
          <label key=${value} data-display=${value}>
            <input type="radio" name="display" value=${value} class="sr-only" checked=${current === value} onChange=${() => $displayMode.set(value)} />
            <span>${sys(key, loc)}</span>
          </label>`)}
      </div>
    </div>
  </fieldset>`;
}

function moveChoice(e) {
  const buttons = Array.from(e.currentTarget.querySelectorAll('[role="radio"]'));
  const i = buttons.indexOf(e.target);
  const n = buttons.length;
  const next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 }[e.key];
  if (i < 0 || next == null) return;
  e.preventDefault();
  const button = buttons[(next + n) % n];
  button.focus();
  button.click();
}

const PETALS = ["Flower", "Cookie6Sided", "Clover8Leaf", "SoftBurst", "Cookie7Sided", "Clover4Leaf", "Sunny", "PuffyDiamond"];

function Swatch({ shape, form, id, bg, thumb, on, material }) {
  const path = shape?.pathOf(form);
  return html`<span aria-hidden="true" class="pf-swatch" data-form=${form} data-thumb=${material ? "" : null}>
    <span class="pf-sample" style=${{ background: bg, clipPath: path ? `url(#pf-${id})` : undefined }}>
      ${thumb ? html`<img src=${`/_rt/${thumb}`} alt="" loading="lazy" decoding="async" />` : null}
    </span>
    ${path ? html`<svg class="pf-contour" viewBox="0 0 1 1">
      <defs>
        <path id=${`pf-path-${id}`} d=${path} vector-effect="non-scaling-stroke" />
        <clipPath id=${`pf-${id}`} clipPathUnits="objectBoundingBox"><use href=${`#pf-path-${id}`} /></clipPath>
      </defs>
      <use href=${`#pf-path-${id}`} fill="none" />
    </svg>` : null}
    ${on ? html`<svg class="pf-tick" viewBox="0 0 20 20" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4 10l4 4 8-8" stroke="#111" stroke-width="5"/><path d="M4 10l4 4 8-8" stroke="#fff" stroke-width="2.5"/>
    </svg>` : null}
  </span>`;
}

function ThemeWidget({ t, loc, theme, modeToggle, materials, current, tone = "", shape }) {
  const applied = typeof document !== "undefined" ? document.documentElement.getAttribute("data-theme") : null;
  const mode = (applied || theme) === "signal-light" ? "light" : "dark";
  const name = (m) => m?.name?.[loc] || m?.name?.en || m?.id || "";
  const chosen = materials.find((m) => m.id === current);
  return html`<div id="p-material" data-materials data-appearance class="card sf-raised sf-e2 rounded-[var(--ms-r)]"><div class="card-body p-4 gap-3">
    <div class="pf-appearance">
      <div class="flex-1 min-w-0">
        <h2 class="font-medium leading-tight">${sys("appearance", loc)}</h2>
        <div class="text-xs text-muted truncate">${[chosen ? name(chosen) : null, modeToggle ? sys(mode === "dark" ? "modeNight" : "modeDay", loc) : null].filter(Boolean).join(" · ")}</div>
      </div>
      ${modeToggle ? html`<div id="p-theme" role="radiogroup" aria-label=${T(t, "profTheme")} class="pf-switch" onKeyDown=${moveChoice}>
        ${[["light", "day", "lucide:sun"], ["dark", "night", "lucide:moon"]].map(([m, k, glyph]) => {
          const on = mode === m;
          return html`<button key=${k} type="button" role="radio" aria-checked=${on} aria-label=${sys(k === "day" ? "modeDay" : "modeNight", loc)} data-mode=${k}
            tabindex=${on ? 0 : -1}
            onClick=${() => A.S.theme.set(m === "dark" ? "signal" : "signal-light")}>
            <span>${artOf(k) ? html`<span data-theme-art=${k} aria-hidden="true"></span>` : Icon(glyph, "text-lg")}</span>
          </button>`;
        })}
      </div>` : null}
    </div>
    <div class="pf-choice">
      <span aria-hidden="true">${sys("tone", loc)}</span>
      <div id="p-tone" role="radiogroup" aria-label=${sys("tone", loc)} onKeyDown=${moveChoice}>
        ${[
          ["", "toneNormal", "Flower", mode === "dark" ? "linear-gradient(135deg,#ECEDEF 0 50%,#111114 50%)" : "linear-gradient(135deg,#15171A 0 50%,#FAFAFA 50%)"],
          ["noir", "toneNoir", "Cookie6Sided", "linear-gradient(135deg,#FFFFFF,#6E6E6E 55%,#000000)"],
          ["green", "toneGreen", "Clover8Leaf", "radial-gradient(circle at 40% 36%,#D6FFA6 0 18%,#8CFF26 20% 60%,#1E4A00 100%)"],
          ["amber", "toneAmber", "Sunny", "radial-gradient(circle at 40% 36%,#FFC28A 0 18%,#FF5900 20% 60%,#4A1A00 100%)"],
        ].map(([id, k, form, bg]) => {
          const on = tone === id;
          return html`<button key=${id || "normal"} type="button" role="radio" aria-checked=${on} aria-label=${sys(k, loc)} data-tone-id=${id}
            tabindex=${on ? 0 : -1} onClick=${() => A.S.tone.set(id)}>
            <${Swatch} shape=${shape} form=${form} id=${`tone-${id || "normal"}`} bg=${bg} on=${on} />
          </button>`;
        })}
      </div>
    </div>
    ${materials.length > 1 ? html`<div class="pf-materials" role="group" aria-label=${sys("material", loc)}>
      ${materials.map((m, i) => {
        const on = m.id === current, sw = m.swatch?.[mode] || m.swatch?.dark;
        return html`<button key=${m.id} type="button" data-material-id=${m.id} aria-pressed=${on} aria-label=${name(m)}
          onClick=${() => A.S.material.set(m.id)}>
          <${Swatch} material shape=${shape} form=${PETALS[i % PETALS.length]} id=${`mat-${i}`} thumb=${m.thumb}
            bg=${sw ? `radial-gradient(circle at 34% 32%, ${sw[1]} 0 24%, ${sw[0]} 27%)` : null} on=${on} />
          <span>${name(m)}</span>
        </button>`;
      })}
    </div>` : null}
    <${DisplayMode} loc=${loc} />
  </div></div>`;
}

function useShape() {
  const [m, setM] = useState(null);
  useEffect(() => { let live = true; import("./shape.js").then((x) => { if (live) setM(x); }).catch(() => {}); return () => { live = false; }; }, []);
  return m;
}
function FormGlyph({ shape, seed, cls, children }) {
  const name = shape ? shape.shapeOf(seed) : null;
  return html`<div data-form=${name} class=${`pf-form relative shrink-0 grid place-items-center ${cls}`}>
    ${name ? html`<svg aria-hidden="true" viewBox="0 0 1 1" class="absolute inset-0 w-full h-full"><path d=${shape.pathOf(name)} /></svg>` : null}
    <span class="relative grid place-items-center">${children}</span>
  </div>`;
}
function ActKey({ a, shape }) {
  const inner = html`<${FormGlyph} shape=${shape} seed=${a.id} cls="w-14 h-14 text-primary">${a.mark ? html`<${a.mark} />` : Icon(a.icon, "text-2xl")}<//>
    <span class="max-w-full text-[0.72rem] leading-tight text-center line-clamp-2 text-base-content/85">${a.label}</span>`;
  const cls = "flex flex-col items-center gap-1.5 min-w-0 ms-press";
  return a.href
    ? html`<a id=${a.id} href=${a.href} target="_blank" rel="noopener" class=${cls}>${inner}</a>`
    : html`<button id=${a.id} type="button" class=${cls} onClick=${a.onClick}>${inner}</button>`;
}
const SetRow = ({ id, icon, label, end, onClick, href, tone = "" }) => {
  const body = html`${Icon(icon, `text-xl shrink-0 ${tone}`)}<span class="flex-1 min-w-0 truncate font-medium text-left">${label}</span>${end}`;
  const cls = "flex items-center gap-3 px-4 min-h-[3.25rem] w-full";
  const own = (() => { try { return new URL(href, location.href).origin === location.origin; } catch { return false; } })();
  return href ? html`<a id=${id} href=${href} target=${own ? undefined : "_blank"} rel=${own ? undefined : "noopener"} class=${`${cls} ms-press`}>${body}</a>`
    : onClick ? html`<button id=${id} type="button" class=${`${cls} ms-press`} onClick=${onClick}>${body}</button>`
    : html`<div id=${id} class=${cls}>${body}</div>`;
};

export function Profile({ tab }) {
  const t = useStore(A.S.t), theme = useStore(A.S.theme), loc = useStore(A.S.locale), fav = useStore(A.S.fav);
  const materials = useStore(A.S.materials), materialId = useStore(A.S.material);
  const tone = useStore(A.S.tone);
  const material = materials.find((m) => m.id === materialId) || materials[0];
  const p = A.spec.profile || {};
  const account = p.account === false || (p.account === "telegram" && inTelegram()) ? null
    : p.account === "telegram" ? "any"
    : p.account || (A.spec.tabs.some((x) => (x.needs || []).includes("auth")) ? "any" : null);
  const [adminHref, setAdminHref] = useState(null);
  const perfOn = useStore($perf) === "1";
  useEffect(() => {
    if (!account) return;
    let live = true;
    import("./auth.js").then((m) => m.adminPanel()).then((u) => { if (live) setAdminHref(u || null); }).catch(() => {});
    return () => { live = false; };
  }, [account]);
  const savedTab = A.spec.tabs.find((x) => x.source === "fav");
  const install = !!p.install;
  const shareApp = async () => {
    const url = location.href.split("#")[0];
    const title = T(t, "title");
    const S = PROFILE.share;
    const viaShell = offer(() => shell.has(S.capability), () => shell.call(S.capability, { title, url }), () => false);
    const viaSheet = offer(() => navigator.share, () => navigator.share({ title, url }), (e) => e?.name === S.cancelled);
    const viaClipboard = tried(async () => {
      await navigator.clipboard.writeText(url);
      A.toast(sys(S.copied, loc));
    }).pipe(Effect.catch(() => Effect.void));
    return await Effect.runPromise(viaShell.pipe(
      Effect.flatMap((sent) => sent ? Effect.succeed(true) : viaSheet),
      Effect.flatMap((sent) => sent ? Effect.void : viaClipboard),
    ));
  };
  const shape = useShape();
  const acts = [
    install ? { id: "p-install", icon: p.icon || "lucide:box", label: T(t, "install"), onClick: () => A.S.installOpen.set(true) } : null,
    APK_ROW ? { id: "p-apk", mark: AndroidMark, label: sys("apkRow", loc), onClick: () => A.S.screen.set("apk") } : null,
    { id: "p-share", icon: "lucide:share-2", label: sys("share", loc), onClick: shareApp },
    !inTelegram() ? { id: "p-tg", icon: "lucide:send", label: sys("openTelegram", loc), href: `https://t.me/${BOT}?startapp=${A.spec.id}` } : null,
  ].filter(Boolean);
  const arrow = Icon("lucide:arrow-up-right", "opacity-60 shrink-0"), chevron = Icon("lucide:chevron-right", "opacity-60 shrink-0");
  const rows = [
    p.lang ? html`<${SetRow} icon="lucide:languages" label=${T(t, "profLang")} end=${html`<div class="flex gap-1 p-1 rounded-full sf-inset shrink-0" id="p-lang">${appLocales(A.spec.i18n).map((c) => [c, LOCALE_LABEL[c] || c.toUpperCase()]).map(([c, l]) => html`<button key=${c} type="button" data-loc=${c} aria-pressed=${loc === c}
      class=${`h-8 min-w-11 px-3 rounded-full text-sm font-semibold transition ${loc === c ? "sf-lift2 bg-base-100" : "text-base-content/70"}`} onClick=${() => A.S.locale.set(c)}>${l}</button>`)}</div>`} />` : null,
    savedTab ? html`<${SetRow} icon="lucide:bookmark" label=${T(t, savedTab.titleKey || savedTab.label)} onClick=${() => A.S.tab.set(savedTab.id)} end=${html`<span class="badge badge-primary">${Object.keys(fav).length}</span>`} />` : null,
    p.permissions?.length ? html`<${SetRow} id="p-perms" icon="lucide:shield-check" label=${permLabels(loc).row} onClick=${() => A.S.screen.set("perms")} end=${chevron} />` : null,
    adminHref ? html`<${SetRow} id="p-admin" icon="lucide:shield" tone="text-primary" label=${t?.adminRow || sys("adminRow", loc)} href=${adminHref} end=${arrow} />` : null,
    adminHref ? html`<${SetRow} id="p-perf" icon="lucide:activity" label=${sys("perfRow", loc)} onClick=${togglePerf} end=${html`<span class=${`badge ${perfOn ? "badge-primary" : "badge-ghost"}`}>${perfOn ? "ON" : "OFF"}</span>`} />` : null,
    p.source ? html`<${SetRow} icon=${p.source.icon || "lucide:database"} label=${T(t, p.source.label)} href=${p.source.url} end=${arrow} />` : null,
    ...(p.links || []).map((l, i) => html`<${SetRow} key=${"link" + i} id=${"p-link-" + i} icon=${l.icon || "lucide:link"} label=${T(t, l.label)} href=${l.url} end=${arrow} />`),
  ].filter(Boolean);
  return html`<div data-profile class="flex flex-col gap-[var(--ms-gap)] pt-1">
    ${account ? html`<${AccountSlot} github=${account === "github" ? "primary" : "quiet"} loc=${loc} />` : null}
    <section data-app-card aria-label=${T(t, "title")} class="card sf-raised sf-e2 rounded-[var(--ms-r)]"><div class="card-body p-4 gap-4">
      <div class="flex items-center gap-3.5">
        <${FormGlyph} shape=${shape} seed=${A.spec.id} cls="w-16 h-16 text-primary pf-hero">${Icon(p.icon || "lucide:box", "text-3xl")}<//>
        <div class="min-w-0 flex-1">
          <div class="font-bold text-lg leading-tight truncate">${T(t, "title")}</div>
          <div class="text-sm text-base-content/70 leading-snug line-clamp-3 mt-0.5">${T(t, "profTagline")}</div>
        </div>
      </div>
      <div class=${`pf-acts grid gap-1 pt-3 border-t border-base-content/10 ${["grid-cols-1", "grid-cols-1", "grid-cols-2", "grid-cols-3", "grid-cols-4"][acts.length]}`}>${acts.map((a) => html`<${ActKey} key=${a.id} a=${a} shape=${shape} />`)}</div>
    </div></section>
    ${inTelegram() && STARS_CARD ? html`<div id="p-support" class="card sf-raised sf-e2 rounded-[var(--ms-r)]"><div class="card-body p-4 gap-3">
      <div class="flex items-center gap-3">
        <div class="size-11 rounded-xl grid place-items-center bg-primary/10 text-primary shrink-0">${Icon("lucide:heart", "text-2xl")}</div>
        <div class="flex-1 min-w-0"><div class="font-semibold leading-tight truncate">${sys("support", loc)}</div><div class="text-xs text-muted truncate">${sys("supportSub", loc)}</div></div>
      </div>
      <div class="grid grid-cols-4 gap-2">${[1, 25, 100, 500].map((n) => html`<button key=${n} type="button" data-stars=${n} aria-label=${`${n} ★`}
        class="btn btn-sm rounded-full font-semibold tabular-nums px-0 gap-0.5 active:scale-95 transition"
        onClick=${async () => { const s = await payStars(n); if (s === "paid") { celebrate(); A.toast(sys("supportThanks", loc)); } else if (s === "error" || s === "failed") A.toast(sys("supportFailed", loc)); }}>
        ${Icon("lucide:star", "text-[0.9em] opacity-80")}${n}</button>`)}</div>
    </div></div>` : null}
    ${p.theme || materials.length > 1 ? html`<${ThemeWidget} t=${t} loc=${loc} theme=${theme} modeToggle=${!!p.theme} materials=${materials} current=${material?.id} tone=${tone} shape=${shape} />` : null}
    ${rows.length ? html`<div data-settings class="card sf-raised sf-e2 rounded-[var(--ms-r)] overflow-hidden flex flex-col pf-list">${rows}</div>` : null}
    <${VersionRow} loc=${loc} />
  </div>`;
}
