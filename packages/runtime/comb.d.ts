/**
 * # runtime/comb.js — the honeycomb DISPLAY: a set of like things laid from the centre outward, on the GPU
 *
 * "мене задовбав скролл вниз … я хочу соти реальні, продумані. від центру наружу,
 * канвас … рівень канвасу. 60 fps" — and the next day: "ні одной фічі не втратити … більші картки, кластери,
 * слогани апок, зумування … якість преміум 4к". A page that scrolls down is a document; a set of apps or songs is
 * not a document, it is a FIELD. This module lays that field as a honeycomb that grows from the centre — ring
 * after ring, the first item in the middle, the next around it, every GROUP a contiguous territory — on one
 * full-screen canvas with no element per cell: the lattice, the camera, the inertia, the snap, the pinch and every
 * touch live in `comb.wasm` (a machine on {@link MachineStage}, ABI 1), the pixels in `comb.frag`, and this file is
 * the glue neither of them can be — it rasterises each item's form into ONE icon atlas and its name and line into
 * ONE text atlas at the density the screen asks for, hands them to the stage as `cam` and `tex2`, feeds the theme's
 * colours and the groups to the machine's memory, and turns the machine's HUD (the tap, the cell under the lens, the
 * cell the lens SETTLED on) back into calls on the app — and the app's own current item back into the lens.
 *
 * ![The comb: items → atlases (cam, tex2) + colours (buf) → the machine lays, moves, zooms, snaps → the shader draws](https://cdn.jsdelivr.net/gh/damanoreshkan-beep/microspec@main/docs/art/module-comb.svg)
 *
 * ## Import
 * ```js
 * import { Comb, MARK } from "/_rt/comb.js";                                       // an app's page
 * import { spiral, atlasPlan, COMB_MAX, LEVELS } from "@microspec/core/runtime/comb.js";   // a Deno test, a product rt/ module
 * ```
 *
 * ## What it exports
 * - {@link Comb} — the display: `{ items, groups, cell, focus, zoom, letters = true, onOpen, onFocus, onSettle, onReady,
 *   top = 0, bottom = 0, zClass = "z-0" }`. `letters` publishes the names to the header's keyboard (letters.js) and
 *   shows only the items whose word starts carry the typed letters, the first of them at the centre. `items` is the ordered set, GROUP-MAJOR, index 0 at the centre:
 *   `{ id, name, subtitle?, icon?, window?, color?, mark?, form?, group? }` — `window` a picture URL (or
 *   `{ dark, light }`) that fills the open cell's form when the lens rests on it; `subtitle` the card's line (a slogan, a first
 *   sentence), `icon` a same-origin picture URL (null = the theme's material fills the form), `color` the halo's and
 *   the lit rim's — a palette name (`"accent"` · `"secondary"` · `"ink"`, resolved from the live theme) or a
 *   `#rrggbb` (default: the accent), `mark` from {@link MARK}, `form` a shape.js name (default `shapeOf(id)`),
 *   `group` an index into `groups` (`{ id, name, color }`, at most 28, colours the same way). `cell(item, i, mode)`
 *   renders ONE cell as DOM: the accessible twin behind the canvas (visually hidden, so a screen reader, the keyboard
 *   and the gate's e2e reach every item) and the visible fallback on the core's `.ms-comb` lattice wherever WebGL2 is
 *   not. `focus` is the app's CURRENT item id: when it changes, the lens eases to that cell (the host → the field);
 *   `loading` (boolean) draws the skeleton lattice while the host has no items yet; the icons and names fade in
 *   from the skeleton as their atlases bind.
 *   `onBloom(item, { x, y, pitch, r })` fires when the resting cell has grown past half its large state — `x, y` the
 *   lens in CSS px, `pitch` the lattice pitch, `r` the open form's radius in CSS px ({@link OPEN_R} × pitch × zoom) — and
 *   `onBloom(null)` when it shrinks back or a finger lands; the host lays its controls on the open form's rim.
 *   `onSettle(item, i)` fires when the lens comes to rest on a cell after a finger has moved the field (the field →
 *   the host: fonoteka plays that song); `onFocus(item, i)` follows the lens live; `onOpen(item, i)` is a tap inside
 *   a form. `zoom` asks a level (there is one — the cards). `onReady(api)` hands the machine's api up for values the
 *   app drives every frame without a render: fonoteka sets `PARAM.pulse` (0..1, the bass envelope at the audio clock —
 *   the lit cell breathes) and `PARAM.band + b` (twelve bands of the song's spectrum, core breath.js `listen`).
 *   THE BLOOM — a cell's two states: once the field rests on a cell (no finger, 450 ms) it OPENS — grows 3.4×, its
 *   name and line move INSIDE the form over a darkened lower half, every other cell is pushed away along its line
 *   from the focus (a translation, never a squeeze), and the cell that plays wears its spectrum as a corona of light
 *   around its form; any touch closes it (110 ms).
 *   THE FEEL — while a finger or its fling moves the field, every cell that passes under the lens is a detent on the
 *   vibration motor ({@link FEEL}: 8 ms, at most one per 45 ms), and the settle on a cell is a landing (6 · 34 · 14 ms).
 * - {@link spiral} — `(n) → [[q, r], …]`, the one-group lattice, the machine's own walk (the JS twin the tests hold it to).
 * - {@link atlasPlan} — `(n, size, aspect, want) → { cols, rows, tileW, tileH, size }` the tile grid for `n` tiles.
 * - {@link OPEN_R} (the open form's radius over the pitch), {@link FEEL} (the detent and the landing, ms).
 * - {@link MARK}, {@link COMB_MAX} (217 — eight rings), {@link LEVELS} (one level, 1.35 — the cards;
 *   2026-11-08: the field is always at its largest, there is no smaller zoom), {@link PARAM} (the `set` indices).
 *
 * ## The contract
 * - The lattice is pointy-top hexagonal, stretched 1.3× vertically so a name fits under a form; the pitch is
 *   `clamp(min(W, H) / 4.2, 84, 120)` CSS px × the zoom — the machine decides, the shader obeys. Index 0 sits under
 *   the LENS (between the header, the app's `top`, the dock and the app's `bottom` — an island's `--island-h` is
 *   read too); a lens of +15% grows the centre. One finger drags the world; a release flings it and it settles on
 *   the nearest cell exactly; past the field's edge a rubber band. Two fingers zoom about their midpoint; on release
 *   the zoom eases to the nearest level — at the cards level the rows unfold so every cell shows its line.
 * - Groups are territories: a group's first cell anchors at the first free site of the spiral, its others take the
 *   nearest free site to that anchor; every cell's hexagon is tinted with its group's colour, faintly, so the
 *   borders between groups read; at the overview the group's name lies across its territory.
 * - Colours come from the THEME, never from here: `--app-accent`, `--color-secondary`, `--color-base-content`,
 *   `--color-base-200` are resolved to sRGB on every theme change and written to the machine's palette, and a form
 *   with no picture takes the theme's material (`--ds-fill`). Text is set in the page's font.
 * - Two atlases: icons at the source's own 256 px (512 for a small set), so the form at the centre is never
 *   magnified; names and lines on a separate atlas sized by the screen (`0.9 × pitch × 1.15 × dpr`, 4096² where the
 *   GPU allows) with mipmaps, so the type is crisp at every zoom. Both atlases are TILE SHEETS
 *   ({@link iconPainter}, {@link textPainter}): no atlas-sized canvas exists, the stage pulls one tile at a time
 *   inside a 3 ms frame budget, centre first, and a changed cover or name re-sends only its own tile. A cell whose
 *   form tile has not landed yet keeps its skeleton, so the field scrolls from the first frame while it fills.
 * - `data-comb` on the wrapper: `gl` or `dom`; `data-comb-focus` the item under the lens, `data-comb-group` its
 *   group's id, `data-comb-zoom` the level, `data-comb-open` while a cell is in its large state, `data-comb-ready`
 *   once the machine runs.
 *
 * ## Why
 * Every set of like things in the farm wanted the same thing — the comb — and a CSS lattice could only ever be a
 * grid wearing a costume: it scrolls, it reflows, it has no centre and no zoom. Here the comb is a display in its
 * own right, written once; an app brings items, groups and a cell, and gets the field — with nothing it had lost.
 *
 * @module
 */
// GENERATED by tools/dts.mjs from packages/runtime/comb.js — edit the JSDoc there, never this file.
/**
 * The axial coordinates of the first `n` cells of ONE group, the way the machine lays them: the centre, then every
 * ring clockwise from its top-left cell.
 * @param n how many cells
 * @returns `[[q, r], …]` of length `min(n, COMB_MAX)`
 */
export function spiral(n: any): number[][];
/**
 * A tile grid for `n` tiles of aspect `aspect` (height / width) in a square atlas: as many columns as the square
 * root asks, widened until the rows fit; a tile is never wider than `want` (the screen's need) nor than the atlas allows.
 * @param n how many tiles
 * @param size the atlas side in device px
 * @param aspect tile height / width
 * @param want the widest tile wanted
 * @returns `{ cols, rows, tileW, tileH, size }`
 */
export function atlasPlan(n: any, size?: number, aspect?: number, want?: number): {
    cols: number;
    rows: number;
    tileW: number;
    tileH: number;
    size: number;
};
/** `#rrggbb` → the packed integer the machine's tables take. */
export function rgbOf(hex: any): number;
/**
 * The ICON atlas as a tile sheet for the stage: `update(items)` queues only the tiles whose id, picture or form
 * changed, keeps decoded pictures, and `sheet.next()` paints ONE tile when the stage asks for it — a shelf of
 * hundreds of songs streams in cell by cell inside the frame budget, a cover that lands costs one tile.
 * @param plan `{ cols, tileW, tileH, size }` (square tiles)
 * @param fill the theme's material URL for a form without a picture, or ""
 * @returns `{ sheet, update(items), stop() }`
 */
export function iconPainter(plan: any, fill?: string): {
    sheet: {
        w: any;
        h: any;
        pending: () => boolean;
        next: () => any;
    };
    update: () => void;
    stop: () => void;
} | {
    sheet: {
        w: any;
        h: any;
        pending: () => boolean;
        next(): {
            x: number;
            y: number;
            src: any;
        };
    };
    update: (items: any) => Promise<void>;
    stop: () => void;
};
/**
 * The TEXT atlas as a tile sheet for the stage: every item's name (two lines) and line (three), and every group's
 * caption, white on transparent, in the page's font at the density the screen asks for. `update(items, groups)`
 * queues only the tiles whose words changed; `sheet.next()` sets ONE tile when the stage asks (the stage mipmaps it).
 * @param plan from {@link atlasPlan} with the text aspect
 * @returns `{ sheet, update(items, groups), stop() }`
 */
export function textPainter(plan: any): {
    sheet: {
        w: any;
        h: any;
        pending: () => boolean;
        next: () => any;
    };
    update: () => void;
    stop: () => void;
} | {
    sheet: {
        w: any;
        h: any;
        pending: () => boolean;
        next(): {
            x: number;
            y: number;
            src: any;
        };
    };
    update: (items: any, groups: any) => Promise<void>;
    stop: () => void;
};
/**
 * The honeycomb display: the items from the centre outward on the GPU, their accessible twin behind it, the core's
 * CSS lattice where WebGL2 is not.
 * @param props see the module note
 * @returns the stage, the twin (or the fallback lattice)
 */
export function Comb({ items: all, groups, cell, focus, zoom, loading, letters, onOpen, onFocus, onSettle, onBloom, onReady: onApi, top, bottom, zClass }: {
    items?: any[];
    groups?: any[];
    cell: any;
    focus: any;
    zoom: any;
    loading?: boolean;
    letters?: boolean;
    onOpen: any;
    onFocus: any;
    onSettle: any;
    onBloom: any;
    onReady: any;
    top?: number;
    bottom?: number;
    zClass?: string;
}): any;
/** Eight rings — 1 + 6 + 12 + … + 48 cells; the machine's site map is 17 × 17. */
export const COMB_MAX: 217;
/** The zoom levels a pinch snaps to: overview · default · cards. */
export const LEVELS: readonly number[];
/** The machine's `set(i, v)` indices; a cell's colour is `colour + i` (0xRRGGBB), its mark `mark + i`, its group `group + i`; a group's colour `groupColour + g`. */
export const PARAM: Readonly<{
    count: 0;
    top: 1;
    bottom: 2;
    width: 3;
    height: 4;
    still: 5;
    iconCols: 6;
    iconTile: 7;
    textCols: 8;
    textTileW: 9;
    textTileH: 10;
    pulse: 11;
    iconAtlas: 12;
    textAtlas: 13;
    zoom: 14;
    goal: 15;
    colour: 16;
    mark: 256;
    group: 512;
    groupColour: 768;
    band: 1024;
}>;
/** A cell's mark bits: a dot for new/updated, `lit` for the one that plays. */
export const MARK: Readonly<{
    none: 0;
    new: 1;
    updated: 2;
    lit: 4;
}>;
/** The open cell's form radius over the zoomed pitch: comb.frag's FORM × (1 + LENS) × (1 + BLOOM). */
export const OPEN_R: number;
/** The touch of the field: a detent as the lens passes each cell under a finger or a fling, and a landing when it settles. */
export const FEEL: Readonly<{
    detent: 8;
    gap: 45;
    land: number[];
}>;
