import { Fragment } from "preact";
import { useRef, useEffect, useMemo, useState } from "preact/hooks";
import { html } from "htm/preact";
import { useStore } from "@nanostores/preact";
import { atom } from "nanostores";
import { T, ago, whenLabel, sinceLabel, sys } from "./i18n.js";
import { warm, trTick } from "./translate.js";
import { warmMeta, metaTick } from "./enrich.js";
import { A, Icon, field, fieldNode, safeHref, debouncedLoad, Empty } from "./render-ctx.js";
import { Comb, COMB_MAX } from "./comb.js";
import { $prefix, useLetters } from "./letters.js";
import { nearOrder, noteOpen, timeOf } from "./near.js";

let SHAPE = null, shapeWant = false;
const shapeTick = atom(0);
const formPaths = new Map();
function wantShapes() {
  if (shapeWant) return;
  shapeWant = true;
  import("./shape.js").then((m) => { SHAPE = m; shapeTick.set(1); }).catch(() => {});
}
const MEDIA_OUT = new Set(["Flower", "PuffyDiamond", "Puffy"]);
function formOf(seed, media = false) {
  if (!SHAPE || seed == null || seed === "" || seed === false) return null;
  const k = (media ? "m:" : "") + String(seed);
  let f = formPaths.get(k);
  if (!f) {
    const name = media ? SHAPE.shapeOf(String(seed), SHAPE.ORGANIC.filter((n) => !MEDIA_OUT.has(n))) : SHAPE.shapeOf(String(seed));
    const d = SHAPE.pathOf(name);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" preserveAspectRatio="none"><path d="${d}"/></svg>`;
    f = { name, d, mask: `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / 100% 100% no-repeat` };
    if (formPaths.size > 2000) formPaths.clear();
    formPaths.set(k, f);
  }
  return f;
}
function FormMark({ seed, cls, img, children }) {
  useStore(shapeTick);
  wantShapes();
  const f = formOf(seed, !!img);
  if (img) {
    return html`<div data-form=${f ? f.name : null} class=${`ms-form-media relative shrink-0 ${cls}`}>
      <div class="absolute inset-0 overflow-hidden bg-base-200" style=${f ? `-webkit-mask:${f.mask};mask:${f.mask}` : "border-radius:var(--ms-r-in)"}>
        <img src=${img} alt="" loading="lazy" class="w-full h-full object-cover" />
      </div>
      ${f ? html`<svg aria-hidden="true" viewBox="0 0 1 1" class="ms-form-rim absolute inset-0 w-full h-full overflow-visible"><path d=${f.d} /></svg>` : null}
    </div>`;
  }
  return html`<div data-form=${f ? f.name : null} class=${`relative shrink-0 grid place-items-center ${cls}`}>
    ${f ? html`<svg aria-hidden="true" viewBox="0 0 1 1" class="ms-form-mark absolute inset-0 w-full h-full"><path d=${f.d} /></svg>` : null}
    ${children}
  </div>`;
}
const initialsOf = (v) => {
  const words = String(v ?? "").trim().split(/\s+/).map((w) => w.match(/[\p{L}\p{N}]/u)?.[0]).filter(Boolean);
  return (words.length > 1 ? words[0] + words[1] : words[0] || "").toUpperCase();
};

function test(it, fav, expr) {
  if (!expr) return true;
  const neg = expr.startsWith("!");
  const key = neg ? expr.slice(1) : expr;
  const truthy = key === "fav" ? !!fav[A.favKey(it)] : !!it[key];
  return neg ? !truthy : truthy;
}

const metaText = (meta, it, dict, loc) => {
  if (!meta) return "";
  if (typeof meta === "string") return it[meta] ?? "";
  const v = it[meta.field];
  return v == null ? "" : (meta.format === "ago" ? ago(dict, v, loc) : meta.format === "when" ? whenLabel(dict, v, loc, true, meta.precision ? it[meta.precision] : undefined) : meta.format === "since" ? sinceLabel(dict, v, loc) : String(v));
};
const isTimeFmt = (fmt) => fmt === "ago" || fmt === "when" || fmt === "since";

const DATE_FMT = { ago, when: whenLabel, since: sinceLabel };
const fmtCell = (c, it, t, loc) => (c.format && DATE_FMT[c.format]) ? DATE_FMT[c.format](t, it[c.field], loc, true, c.precision ? it[c.precision] : undefined) : it[c.field];

function heatMap(items, field) {
  const v = items.map((it) => Math.max(0, Number(it[field]) || 0));
  const pos = v.filter((x) => x > 0);
  if (!pos.length) return new Map(items.map((it) => [it, 0]));
  const lo = Math.log(Math.min(...pos)), span = Math.log(Math.max(...pos)) - lo || 1;
  return new Map(items.map((it, i) => [it, v[i] > 0 ? Math.min(1, Math.max(0, (Math.log(v[i]) - lo) / span)) : 0]));
}
const heatBg = (x) => `rgba(240,169,59,${(0.16 + 0.84 * x).toFixed(3)})`;
const heatInk = (x) => (x >= 0.5 ? `light-dark(#7a4a00,rgba(240,169,59,${(0.55 + 0.45 * x).toFixed(3)}))` : "");

const Frag = (children) => html`<${Fragment}>${children}</${Fragment}>`;

function Badges({ item: it, badges, hide }) {
  const t = useStore(A.S.t), fav = useStore(A.S.fav);
  if (!badges) return null;
  return html`<div class="flex flex-wrap gap-1.5 mt-0.5">${badges.map((b) => {
    if (hide && b.key === hide) return null;
    const cls = `badge badge-sm ${b.variant === "primary" ? "badge-primary" : b.variant === "success" ? "badge-success badge-outline" : "badge-ghost"} @max-[240px]:hidden`;
    if (b.field) {
      const v = it[b.field];
      if (Array.isArray(v)) return v.map((x) => html`<span class=${cls} key=${x}>${x}</span>`);
      return v != null && v !== "" ? html`<span class=${`${cls} ${b.icon ? "gap-1" : ""}`}>${b.icon ? Icon(b.icon) : null}${v}</span>` : null;
    }
    if (b.when && test(it, fav, b.when)) return html`<span class=${`${b.variant === "primary" ? "badge badge-sm badge-primary" : "badge badge-sm badge-ghost"} gap-1`}>${b.icon ? Icon(b.icon) : null} ${T(t, b.label)}</span>`;
    return null;
  })}</div>`;
}

function Card({ item: it, card, hide }) {
  const t = useStore(A.S.t), fav = useStore(A.S.fav), loc = useStore(A.S.locale);
  useStore(trTick); useStore(metaTick);
  const on = !!fav[A.favKey(it)];
  const star = A.spec.fav ? html`<button data-fav=${A.favKey(it)} aria-label=${on ? T(t, "unfavAria") : T(t, "favAria")}
    onClick=${(e) => { e.preventDefault(); e.stopPropagation(); A.toggleFav(it); }}
    class=${`btn btn-ghost btn-xs btn-circle relative z-[2] ${on ? "text-primary" : "opacity-50"}`}>${Icon(card.layout === "row" ? "lucide:star" : `lucide:bookmark${on ? "-check" : ""}`, "text-lg")}</button>` : null;

  if (card.layout === "row") {
    return html`<div class="card @container sf-raised sf-e2 rounded-[var(--ms-r)]"><div class="card-body p-3 px-4 flex-row items-center gap-3 @max-[260px]:px-2.5 @max-[260px]:gap-2">
      ${card.form
        ? html`<${FormMark} seed=${it[card.form]} cls="w-11 h-11 @max-[260px]:w-8 @max-[260px]:h-8"><span class="relative max-w-full px-0.5 truncate font-bold text-primary text-[0.68rem] leading-none @max-[260px]:text-[0.58rem]">${it[card.lead] ?? "—"}</span><//>`
        : html`<div class="font-bold text-primary w-11 shrink-0 @max-[260px]:w-8 @max-[260px]:text-sm">${it[card.lead] ?? "—"}</div>`}
      <div class="flex-1 min-w-0 @max-[260px]:hidden"><div class="font-medium truncate text-sm">${fieldNode(it, card.title, loc)}</div></div>
      <div class="text-right @max-[260px]:text-sm"><div class="font-semibold tabular-nums">${it[card.trailing] == null ? "—" : card.unit ? it[card.trailing] + " " + card.unit : it[card.trailing]}</div>${card.trend && it[card.trend] != null ? html`<div class=${`text-xs font-medium tabular-nums ${Number(it[card.trend]) >= 0 ? "text-success" : "text-error"}`}>${Number(it[card.trend]) >= 0 ? "+" : ""}${it[card.trend]}%</div>` : null}</div>
      ${star}
    </div></div>`;
  }

  if (card.layout === "grid") {
    const href = card.href ? safeHref(it[card.href]) : null;
    const bg = card.bg ? it[card.bg] : null, fg = card.fg ? it[card.fg] : null;
    const tile = html`<div class="aspect-square w-full rounded-[24%] flex items-center justify-center overflow-hidden sf-e2" style=${bg ? `background-color:${bg}` : ""}>
      ${card.image && it[card.image]
        ? html`<img src=${it[card.image]} alt="" loading="lazy" class="w-full h-full object-cover"/>`
        : html`<iconify-icon icon=${(card.icon && it[card.icon]) || "lucide:box"} class="text-3xl" style=${fg ? `color:${fg}` : ""}></iconify-icon>`}
    </div>`;
    const inner = html`<div class="flex flex-col items-center gap-1.5 active:scale-90 transition-transform min-w-0 w-full">${tile}<div class="text-[0.72rem] leading-tight text-center line-clamp-2 break-words w-full text-base-content/90">${field(it, card.title, loc)}</div></div>`;
    return href ? html`<a href=${href} aria-label=${it[card.title] ?? ""} class="block min-w-0">${inner}</a>` : inner;
  }

  if (card.layout === "gallery") {
    const ratio = card.aspect === "portrait" ? "aspect-[2/3]" : "aspect-square";
    const art = card.form && ratio === "aspect-square" && card.image && it[card.image]
      ? html`<${FormMark} seed=${it[card.form]} img=${it[card.image]} cls="aspect-square w-full" />`
      : html`<div class=${`${ratio} w-full rounded-[var(--ms-r)] flex items-center justify-center overflow-hidden sf-raised sf-e2 shrink-0`}>
      ${card.image && it[card.image]
        ? html`<img src=${it[card.image]} alt="" loading="lazy" class=${`w-full h-full ${card.imageFit === "cover" ? "object-cover" : "object-contain p-3"}`}/>`
        : html`<iconify-icon icon=${(card.icon && it[card.icon]) || "lucide:package"} class="text-3xl opacity-60"></iconify-icon>`}
    </div>`;
    const gsub = card.subtitle ? field(it, card.subtitle, loc) : null;
    return html`<div class="relative flex flex-col gap-2 min-w-0 active:scale-[.97] transition-transform">
      ${art}
      ${
        star ? html`<div class="absolute top-1 right-1 z-[2]">${star}</div>` : null}
      <div class="min-w-0">
        <div class="text-sm font-semibold leading-tight line-clamp-2 break-words">${field(it, card.title, loc)}</div>
        ${gsub ? html`<div class="text-xs text-muted truncate mt-0.5">${gsub}</div>` : null}
        ${card.badges?.length ? html`<div class="flex flex-wrap gap-1 mt-1.5"><${Badges} item=${it} badges=${card.badges} /></div>` : null}
      </div>
      <button class="aw-tap absolute inset-0 z-[1] rounded-2xl" aria-label=${`${field(it, card.title, loc) ?? ""} — ${T(t, card.more || "title")}`} onClick=${() => A.S.detail.set(it)}></button>
    </div>`;
  }

  const sub = card.subtitle ? field(it, card.subtitle, loc) : null;
  const bodyTxt = card.body ? field(it, card.body, loc) : null;
  const pic = card.image && it[card.image] ? it[card.image] : null;
  const mark = card.form && it[card.form] != null && it[card.form] !== "" && it[card.form] !== false
    ? (pic
      ? html`<${FormMark} seed=${it[card.form]} img=${pic} cls="w-16 h-16 @max-[240px]:w-11 @max-[240px]:h-11" />`
      : html`<${FormMark} seed=${it[card.form]} cls="w-11 h-11 @max-[240px]:w-8 @max-[240px]:h-8"><span class="relative max-w-full px-0.5 truncate font-bold text-primary text-[0.8rem] leading-none @max-[240px]:text-[0.65rem]">${card.lead ? (it[card.lead] ?? "") : initialsOf(it[card.form])}</span><//>`)
    : null;
  const head = html`<div class="flex items-start justify-between gap-2"><h2 class="font-semibold leading-snug break-words min-w-0 @max-[240px]:text-sm">${fieldNode(it, card.title, loc) ?? "—"}</h2>${star}</div>`;
  const body = html`<div class="card-body p-4 gap-2 @max-[240px]:p-3 @max-[240px]:gap-1">
    ${mark ? html`<div class="flex items-center gap-3 @max-[240px]:gap-2">${mark}<div class="flex-1 min-w-0">${head}</div></div>` : head}
    ${sub ? html`<div class="text-sm text-base-content/70 @max-[240px]:hidden">${fieldNode(it, card.subtitle, loc)}</div>` : null}
    <${Badges} item=${it} badges=${card.badges} hide=${hide} />
    ${bodyTxt ? html`<p class=${`text-sm text-base-content/70 ${card.bodyFull ? "" : "line-clamp-2 "}@max-[240px]:hidden`}>${fieldNode(it, card.body, loc)}</p>` : null}
    <div class="flex items-center justify-between gap-2 mt-0.5 @max-[240px]:hidden">
      ${(() => { const mt = metaText(card.meta, it, t, loc); return mt ? html`<span class="text-xs text-base-content/80 flex items-center gap-1">${isTimeFmt(card.meta?.format) ? Icon("lucide:clock", "text-[0.9em] opacity-70") : null}${mt}</span>` : html`<span></span>`; })()}
      ${card.more ? html`<span class="text-xs text-primary font-medium flex items-center gap-0.5 ml-auto">${T(t, card.more)} ${Icon(A.spec.detail ? "lucide:chevron-right" : "lucide:arrow-up-right")}</span>` : null}
    </div></div>`;

  const img = pic && !mark ? html`<figure class="aspect-video bg-base-300 overflow-hidden @max-[240px]:hidden"><img src=${it[card.image]} alt="" loading="lazy" class=${`w-full h-full ${card.imageFit === "contain" ? "object-contain" : "object-cover"}`}/></figure>` : null;
  const cls = `card @container sf-raised sf-e2 rounded-[var(--ms-r)]${img ? " overflow-hidden" : ""}`;

  if (A.spec.detail) {
    return html`<div class=${cls + " relative active:scale-[.99] transition"}>${img}${body}
      <button class="aw-tap absolute inset-0 z-[1] rounded-2xl" aria-label=${`${field(it, card.title, loc) ?? ""} — ${T(t, card.more || "title")}`} onClick=${() => A.S.detail.set(it)}></button></div>`;
  }
  const href = card.href ? safeHref(it[card.href]) : null;
  return href
    ? html`<a href=${href} target="_blank" rel="noopener" class=${cls + " block active:scale-[.99] transition"}>${img}${body}</a>`
    : html`<div class=${cls}>${img}${body}</div>`;
}

function Banner({ banner }) {
  const t = useStore(A.S.t);
  return html`<div class="alert bg-primary/10 border border-primary/25 rounded-2xl text-sm py-2.5 px-3 flex items-start gap-2" role="note">
    ${Icon(banner.icon, "text-primary text-lg mt-0.5 shrink-0")}
    <div class="text-base-content"><span class="font-semibold">${T(t, banner.titleKey)}</span><span class="text-base-content/80">${T(t, banner.bodyKey)}</span></div>
  </div>`;
}


export function Chart({ tab }) {
  const t = useStore(A.S.t), data = useStore(A.S.data);
  const cfg = tab.chart, all = data.items || [];
  if (all.length < 2) return null;
  const plot = all.slice(0, cfg.max || 40);
  const heat = heatMap(all, cfg.field);
  const sorted = all.map((it) => Math.max(0, Number(it[cfg.field]) || 0)).sort((a, b) => a - b);
  const max = sorted[Math.floor(sorted.length * 0.92)] || sorted[sorted.length - 1] || 1;
  const W = 320, H = 56, bw = W / plot.length, seq = plot.slice().reverse();
  return html`<div class="px-4 pt-3 max-w-xl mx-auto w-full"><div class="card sf-raised sf-e2 rounded-[var(--ms-r)]"><div class="card-body p-3 gap-1.5">
    ${cfg.label ? html`<div class="text-xs text-muted px-1 font-medium">${T(t, cfg.label)}</div>` : null}
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="w-full" style="height:52px" role="img" aria-label=${T(t, cfg.label || "title")}>
      ${seq.map((it, i) => { const h = Math.max(1.5, Math.min(1, (Math.max(0, Number(it[cfg.field]) || 0)) / max) * (H - 3)); return html`<rect x=${(i * bw + bw * 0.14).toFixed(2)} y=${(H - h).toFixed(2)} width=${(bw * 0.72).toFixed(2)} height=${h.toFixed(2)} fill=${heatBg(heat.get(it))} key=${i}></rect>`; })}
    </svg>
  </div></div></div>`;
}


const TIME_FMT = new Set(["ago", "when", "since"]);
const FILL = Math.ceil(COMB_MAX / 2);
function signalsOf(tab) {
  const card = tab.card, cols = card.columns || [];
  const tf = card.meta && typeof card.meta === "object" && TIME_FMT.has(card.meta.format) ? card.meta.field : cols.find((c) => TIME_FMT.has(c.format))?.field;
  const hf = cols.find((c) => c.heat)?.heat || tab.chart?.field;
  const so = tab.sort?.[0], wf = hf || so?.by, sign = !hf && so?.dir === "asc" ? -1 : 1;
  return {
    key: keyOf(card),
    time: tf ? (it) => timeOf(it[tf]) : undefined,
    weight: wf ? (it) => { const v = Number(it[wf]); return it[wf] == null || it[wf] === "" || !Number.isFinite(v) ? null : sign * v; } : undefined,
    saved: (it) => !!A.S.fav.get()[A.favKey(it)],
  };
}
const keyOf = (card) => (it) => String(A.favKey(it) || it[card.title] || it[card.columns?.[0]?.field] || "");
const titleOf = (it, card, loc) => String(field(it, card.title || card.columns?.find((c) => c.grow)?.field || card.columns?.[0]?.field, loc) ?? "");
function lineOf(it, card, t, loc) {
  if (card.layout === "row") {
    const v = it[card.trailing], tr = card.trend && it[card.trend] != null ? `${Number(it[card.trend]) >= 0 ? "+" : ""}${it[card.trend]}%` : "";
    return [v == null ? "" : card.unit ? `${v} ${card.unit}` : String(v), tr].filter(Boolean).join(" · ");
  }
  if (card.layout === "table") {
    const lead = card.columns.find((c) => c.grow)?.field || card.columns[0].field;
    return card.columns.filter((c) => c.field !== lead).slice(0, 2).map((c) => fmtCell(c, it, t, loc)).filter((v) => v != null && v !== "").join(" · ");
  }
  return String((card.subtitle ? field(it, card.subtitle, loc) : null) ?? metaText(card.meta, it, t, loc) ?? "");
}
const picOf = (it, card) => { const u = card.image ? safeHref(it[card.image]) : null; return u && /^https?:|^\//.test(u) ? u : null; };
const openable = (it, card) => !!A.spec.detail || !!(card.href && safeHref(it[card.href]));
function openItem(it, card) {
  if (A.spec.detail) { A.S.detail.set(it); return; }
  noteOpen(keyOf(card)(it));
  const h = card.href ? safeHref(it[card.href]) : null;
  if (h) window.open(h, "_blank", "noopener");
}

function Row({ item: it, tab, heat, i }) {
  const t = useStore(A.S.t), loc = useStore(A.S.locale);
  const cols = tab.card.columns;
  const cls = (c) => `${c.grow ? "flex-1 min-w-0 truncate" : "shrink-0"}${c.align === "right" ? " text-right" : ""}${c.mono ? " tabular-nums" : ""}${c.muted ? " text-base-content/55" : ""}${c.lg ? " text-[0.95rem] font-semibold" : " font-medium"}`;
  return html`<button type="button" data-row=${i} class="flex items-center gap-3 pl-4 pr-3.5 py-3 text-sm text-left w-full relative" onClick=${() => openItem(it, tab.card)}>
    ${heat ? html`<span class="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full" style=${`background:${heatBg(heat.get(it))}`}></span>` : null}
    ${cols.map((c) => html`<div class=${cls(c) + " leading-tight"} style=${c.heat && heat ? `color:${heatInk(heat.get(it))}` : ""} key=${c.field}>${fmtCell(c, it, t, loc)}${c.sub && it[c.sub] != null && it[c.sub] !== "" ? html`<div class="text-[0.7rem] font-normal text-base-content/45 tabular-nums leading-tight mt-0.5">${it[c.sub]}</div>` : null}</div>`)}
  </button>`;
}

function FreeLetters({ names }) { useLetters(names, true); return null; }

function Caption({ item: it, tab, shelf }) {
  const t = useStore(A.S.t), fav = useStore(A.S.fav), loc = useStore(A.S.locale);
  const card = tab.card, on = !!fav[A.favKey(it)];
  const line = lineOf(it, card, t, loc);
  const when = card.subtitle && card.meta ? metaText(card.meta, it, t, loc) : null;
  const body = card.body ? field(it, card.body, loc) : null;
  return html`<div data-open-caption data-item=${keyOf(card)(it)} class="ms-stage z-10 pointer-events-none flex flex-col justify-end items-center px-6 pb-3">
    <div class="w-full max-w-[22rem] flex flex-col items-center text-center gap-1.5">
      ${shelf ? html`<span data-open-shelf class="font-mono uppercase tracking-wide text-[length:var(--ms-label)] text-muted">${shelf}</span>` : null}
      <h3 class="font-bold text-[1.35rem] leading-tight tracking-tight line-clamp-2 break-words">${titleOf(it, card, loc)}</h3>
      ${line ? html`<p class="text-[0.85rem] leading-snug text-muted line-clamp-2">${line}</p>` : null}
      ${when ? html`<p data-open-when class="text-[0.85rem] leading-snug tabular-nums">${when}</p>` : null}
      ${body ? html`<p data-open-body class="text-[0.85rem] leading-snug text-muted line-clamp-3">${body}</p>` : null}
      ${card.badges?.length ? html`<div class="flex flex-wrap justify-center gap-1"><${Badges} item=${it} badges=${card.badges} /></div>` : null}
      <div class="flex items-center gap-2 pointer-events-auto mt-0.5">
        ${A.spec.fav ? html`<button type="button" data-bloom-fav aria-pressed=${on} aria-label=${on ? T(t, "unfavAria") : T(t, "favAria")} class=${`btn btn-ghost btn-circle min-h-10 ms-press ${on ? "text-primary" : ""}`} onClick=${() => A.toggleFav(it)}>${Icon(`lucide:bookmark${on ? "-check" : ""}`, "text-xl")}</button>` : null}
        ${openable(it, card) ? html`<button type="button" data-card-open class="btn btn-primary rounded-full px-8 min-h-10 text-base font-bold ms-press" onClick=${() => openItem(it, card)}>${card.more ? T(t, card.more) : sys("openItem", loc)}</button>` : null}
      </div>
    </div>
  </div>`;
}

/**
 * A `type:"list"` tab as a comb: its items laid from the centre outward by what this person can hold on to
 * (near.js), sections as territories, the header's letters as its search.
 * @param {{ tab: object }} props the list tab of the spec
 * @returns the comb, or the empty, error or prompt state
 */
export function ListView({ tab }) {
  const t = useStore(A.S.t), data = useStore(A.S.data), fav = useStore(A.S.fav), filters = useStore(A.S.filters), loc = useStore(A.S.locale), segKey = useStore(A.S.seg), q = useStore(A.S.query).trim();
  const prefix = useStore($prefix);
  const mt = useStore(metaTick);
  useStore(trTick);
  const [bloom, setBloom] = useState(null);
  const [top, setTop] = useState(32);
  const host = useRef(null);
  const card = tab.card;
  useEffect(() => {
    const src = tab.source === "fav" ? Object.values(fav) : (data.items || []);
    if (A.spec.enrich) warmMeta(src.map((it) => it[A.spec.enrich.url]));
    const fields = A.spec.translate;
    if (fields?.length && loc !== "en") warm(src.flatMap((it) => fields.map((f) => field(it, f, "en"))), loc);
  }, [data.items, fav, loc, tab.source, mt]);
  useEffect(() => {
    if (!tab.searchFetch || A.S.query.get() === prefix) return;
    A.S.query.set(prefix); debouncedLoad();
  }, [prefix, tab.searchFetch]);
  useEffect(() => { setBloom(null); }, [tab]);
  useEffect(() => (card ? A.S.detail.listen((it) => { if (it) noteOpen(keyOf(card)(it)); }) : undefined), [card]);
  useEffect(() => {
    const el = host.current; if (!el) return;
    const measure = () => {
      const hdr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hdr-h")) || 0;
      setTop(Math.max(0, Math.round(el.getBoundingClientRect().top + (globalThis.scrollY || 0) - hdr)) + 16);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    let raf = 0;
    const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); }); ro.observe(document.body);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [tab, !!card, !!data.items?.length, !!data.error, !!q]);

  const all = useMemo(() => {
    if (!card) return [];
    let items = tab.source === "fav" ? Object.values(fav) : (data.items || []);
    if (tab.filter) items = items.filter((it) => test(it, fav, tab.filter));
    if (tab.segments) { const s = tab.segments.find((x) => x.key === segKey) || tab.segments[0]; if (s && s.filter) items = items.filter((it) => test(it, fav, s.filter)); }
    for (const cf of (tab.clientFilters || [])) if (filters[cf.key]) items = items.filter((it) => test(it, fav, cf.when));
    for (const c of (A.spec.filters?.controls || [])) if (c.type === "range" && filters[c.key]) {
      const r = filters[c.key];
      items = items.filter((it) => { const v = Number(it[c.field]); return !isNaN(v) && (r.from == null || r.from === "" || v >= +r.from) && (r.to == null || r.to === "" || v <= +r.to); });
    }
    for (const c of (A.spec.filters?.controls || [])) if (c.type === "multi" && c.field && Array.isArray(filters[c.key])) {
      const set = new Set(filters[c.key]);
      items = items.filter((it) => set.has(it[c.field]));
    }
    if (tab.sections) items = items.filter((it) => tab.sections.some((sec) => test(it, fav, sec.filter)));
    const ordered = nearOrder(items, signalsOf(tab));
    if (!tab.sections) return ordered;
    const groupOf = (it) => tab.sections.findIndex((sec) => test(it, fav, sec.filter));
    return tab.sections.flatMap((_, g) => ordered.filter((it) => groupOf(it) === g));
  }, [card, data.items, tab, segKey, filters, tab.source === "fav" ? fav : null]);

  const paginate = !!tab.paginate && tab.source !== "fav";
  useEffect(() => {
    if (paginate && all.length < FILL && data.next != null && !data.loading && !data.loadingMore && !data.moreError) A.loadMore();
  }, [paginate, all.length, data.next, data.loading, data.loadingMore, data.moreError]);
  const heat = useMemo(() => { const hc = card?.columns?.find((c) => c.heat); return hc ? heatMap(all, hc.heat) : null; }, [all]);
  const byKey = useMemo(() => new Map(all.map((it) => [keyOf(card)(it), it])), [all]);
  const items = useMemo(() => {
    if (!card) return [];
    const groupOf = tab.sections ? (it) => Math.max(0, tab.sections.findIndex((sec) => test(it, fav, sec.filter))) : () => 0;
    return all.map((it) => { const pic = picOf(it, card); return { id: keyOf(card)(it), name: titleOf(it, card, loc), subtitle: lineOf(it, card, t, loc), icon: pic, window: pic, group: groupOf(it) }; });
  }, [all, loc, t, mt]);
  const groups = useMemo(() => (tab.sections || []).map((sec) => ({ id: sec.filter, name: T(t, sec.label, sec.labelParams ? { cat: filters[sec.labelParams] } : null), color: sec.accent ? "accent" : "secondary" })), [tab, t, filters]);
  const names = useMemo(() => items.map((it) => it.name), [items]);
  const cellOf = (c, i, mode) => {
    const it = byKey.get(c.id); if (!it) return null;
    const one = card.layout === "table" ? html`<${Row} item=${it} tab=${tab} heat=${heat} i=${i} />` : html`<${Card} item=${it} card=${card} />`;
    return html`<div key=${c.id} data-cell=${mode} data-item=${c.id}>${one}</div>`;
  };

  const free = tab.searchFetch ? html`<${FreeLetters} names=${names} />` : null;
  if (!card) return Empty("lucide:alert-triangle", T(t, tab.empty?.text || "noResults"), null);
  if (data.error) return Frag([free, Empty("lucide:cloud-off", T(t, "statusError"), T(t, "errorHint"))]);
  if (tab.searchFetch && !q && !tab.browse) return Frag([free, Empty(tab.prompt?.icon || "lucide:search", T(t, tab.prompt?.text || "searchPrompt"), T(t, tab.prompt?.hint || "searchPromptHint"))]);
  if (!data.loading && !all.length) return Frag([free, Empty(tab.empty?.icon || "lucide:search-x", T(t, tab.empty?.text || "noResults"), T(t, tab.empty?.hint || "noResultsHint"))]);

  const onFocus = (_, i) => { const d = A.S.data.get(); if (paginate && i >= items.length - 12 && d.next != null && !d.loadingMore) A.loadMore(); };
  const open = bloom ? byKey.get(bloom) : null;
  return html`<div ref=${host} data-list-comb=${tab.id}>
    ${free}
    ${tab.banner ? html`<div class="relative z-10"><${Banner} banner=${tab.banner} /></div>` : null}
    <${Comb} items=${items} groups=${groups} cell=${cellOf} top=${top} loading=${!!data.loading && !items.length} letters=${!tab.searchFetch}
      onOpen=${(c) => { const it = byKey.get(c.id); if (it && openable(it, card)) openItem(it, card); }} onFocus=${onFocus}
      onBloom=${(c) => setBloom(c ? c.id : null)} />
    ${open ? html`<${Caption} item=${open} tab=${tab} shelf=${tab.sections ? groups[items.find((c) => c.id === bloom)?.group ?? -1]?.name : null} />` : null}
  </div>`;
}

export function SegmentBar({ tab }) {
  const t = useStore(A.S.t), cur = useStore(A.S.seg);
  const active = tab.segments.some((s) => s.key === cur) ? cur : tab.segments[0].key;
  return html`<div class="px-4 pt-3 max-w-xl mx-auto w-full"><div class="join w-full" id="segments" role="tablist" aria-label=${T(t, "segAria")}>
    ${tab.segments.map((s) => html`<button class=${`btn btn-sm join-item flex-1 gap-1.5 ${active === s.key ? "btn-active btn-primary" : ""}`} data-seg=${s.key} role="tab" aria-selected=${active === s.key} key=${s.key} onClick=${() => A.S.seg.set(s.key)}>${s.icon ? Icon(s.icon) : null}${T(t, s.label)}</button>`)}
  </div></div>`;
}


export function TogglesBar({ tab }) {
  const t = useStore(A.S.t), tog = useStore(A.S.toggles);
  const on = (k) => tog[k] !== false;
  return html`<div class="px-4 pt-2 max-w-xl mx-auto w-full"><div class="flex gap-1.5 overflow-x-auto" id="toggles" role="group" aria-label=${T(t, "scanAria")}>
    ${tab.toggles.map((o) => html`<button class=${`btn btn-xs gap-1 shrink-0 rounded-full ${on(o.key) ? "btn-primary" : "btn-ghost sf-inset text-base-content/70"}`} data-toggle=${o.key} aria-pressed=${on(o.key)} key=${o.key} onClick=${() => A.S.toggles.set({ ...A.S.toggles.get(), [o.key]: !on(o.key) })}>${o.icon ? Icon(o.icon, "text-sm") : null}${T(t, o.label)}</button>`)}
  </div></div>`;
}
