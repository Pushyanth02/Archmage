import * as THREE from "three";
import { assetPath } from "../lib/asset-path";
import { TERRAIN_IDS, SPELL_ORDER } from "./content";
import { preloadV31, V31_COMBAT_SHEETS } from "./v31sheets";
import { elementIcon, PREVIEW, ICON, RELIC, PORTRAIT, ENEMY_PREVIEW, BOSS_PREVIEW, CLASS_PREVIEW } from "./palette";

/* v3.4.1 "The Tidying" follow-up — the ONE boot preload (plan §4 "no
   loading in between"): everything a session can possibly ask for is
   fetched while the RiftLoader is on screen, so gameplay, act transitions,
   the Codex and every menu open from warm caches with zero network.
   GitHub Pages serves its own cache headers (next.config's day-long
   Cache-Control does NOT apply there), so memory + Image cache warming is
   the only guaranteed "already loaded" — that is what this module owns.

   Layers:
   1. THREE textures  — terrain floors + scenery atlas, parked in a
      module-level Map that buildGround()/grove-scenery draw from instead
      of creating their own TextureLoader (which would re-request them).
   2. v3.1 sheets     — the full combat set (mages + enemies + bosses),
      through the existing sheetCache in v31sheets.ts.
   3. UI bitmaps      — element icons, relics and every Codex preview,
      warmed through Image() so the React <img> tags hit a hot cache.

   The returned promise resolves when ALL of the above settled (success
   or fallback — a missing file never blocks the game). Progress is
   job-weighted (settled/total) and exposed for the loading bar. */

const IS_HEADLESS = typeof document === "undefined";

/* ---- layer 1: shared texture cache (arena floor + scenery) ------------ */
const textureCache = new Map<string, THREE.Texture>();

/** Load one texture into the shared cache; never rejects (null on failure). */
function cacheTexture(url: string): Promise<THREE.Texture | null> {
  const hit = textureCache.get(url);
  if (hit) return Promise.resolve(hit);
  if (IS_HEADLESS) return Promise.resolve(null);
  return new Promise(resolve => {
    new THREE.TextureLoader().load(
      url,
      t => {
        t.colorSpace = THREE.SRGBColorSpace;
        textureCache.set(url, t);
        resolve(t);
      },
      undefined,
      () => resolve(null), // a missing floor falls back to procedural cobble
    );
  });
}

/** Preloaded floor texture for a terrain, or null when it never arrived
 *  (caller keeps its procedural fallback). Exported for arena.ts. */
export function preloadedFloorTexture(terrain: string): THREE.Texture | null {
  return textureCache.get(floorUrl(terrain)) ?? null;
}

/** Preloaded scenery atlas, or null (grove-scenery keeps its fallback). */
export function preloadedSceneryTexture(): THREE.Texture | null {
  return textureCache.get(assetPath("/assets/v31/tilesets/scenery.png")) ?? null;
}

function floorUrl(terrain: string): string {
  return assetPath(`/assets/v31/tilesets/floor_${terrain}.webp`);
}

/* ---- layer 3: UI bitmap warming ---------------------------------------- */
/** Warm one bitmap URL through the Image cache (never rejects). */
function warmImage(url: string): Promise<void> {
  if (IS_HEADLESS) return Promise.resolve();
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = url;
  });
}

/* ---- the boot preload --------------------------------------------------- */
export interface PreloadProgress {
  /** 0..1 — settled jobs / total jobs. */
  progress: number;
  /** Human-readable phase for the loading-screen status line. */
  phase: string;
}

export interface PreloadHandle {
  /** True once every job has settled (success or fallback). */
  done: boolean;
  /** Latest progress snapshot (0..1) — cheap to poll from the boot gate. */
  progress: number;
}

/** Distinct UI bitmap URLs the menus can request — derived from the SAME
 *  resolver functions the UI renders with (elementIcon, ICON, RELIC,
 *  PORTRAIT, PREVIEW), so the warm list can never drift from what a screen
 *  actually asks for: the 13 element icons (renames included), the HUD
 *  currency icons, the relic set + six staves, the player/class/boss
 *  portraits, and the full Codex preview gallery. */
function uiBitmapUrls(): string[] {
  const urls = new Set<string>();
  // element icons — SPELL_ORDER covers every id a slot/badge can show
  for (const el of SPELL_ORDER) urls.add(elementIcon(el));
  // HUD / Vault / Runes currency icons
  for (const icon of [ICON.blink(), ICON.surge(), ICON.heart(), ICON.flask(), ICON.crystal(), ICON.coins(), ICON.chest()]) {
    urls.add(icon);
  }
  // relics — the tribute boons + relic cards
  for (const relic of [RELIC.amulet(), RELIC.chalice(), RELIC.crown(), RELIC.grimoire(), RELIC.ring(), RELIC.tome()]) {
    urls.add(relic);
  }
  for (const kind of ["aether", "chrono", "fire", "ice", "storm", "void"] as const) {
    urls.add(RELIC.staff(kind));
  }
  // portraits — the title mage, the six classes, the five tyrant busts
  urls.add(PORTRAIT.player());
  for (const c of ["stormcaller", "pyromancer", "cryomancer", "voidweaver", "aethermancer", "chronomancer"]) {
    urls.add(PORTRAIT.class(c));
  }
  for (const b of ["bone_regent", "pyre_behemoth", "void_seraph", "blight_colossus", "rift_leviathan", "tyrant_grave"]) {
    urls.add(PORTRAIT.boss(b));
  }
  // Codex previews — the SAME id maps the Codex renders from (ENEMY_PREVIEW
  // types → bare preview ids, BOSS_PREVIEW, CLASS_PREVIEW) so URLs match 1:1
  /* skip the "boss" row (ENEMY_ORDER excludes it — the bestiary renders
   * tyrants from BOSS_PREVIEW instead; the enemy_-prefixed file doesn't exist). */
  for (const [type, id] of Object.entries(ENEMY_PREVIEW)) if (id && type !== "boss") urls.add(PREVIEW.enemies(id));
  for (const id of Object.values(BOSS_PREVIEW)) urls.add(PREVIEW.boss(id));
  for (const id of Object.values(CLASS_PREVIEW)) urls.add(PREVIEW.mage(id));
  for (const t of TERRAIN_IDS) urls.add(assetPath(`/assets/v31/preview/biome_${t}.webp`));
  // menu chrome — the backdrop canvas + the Runes tab icon
  urls.add(assetPath("/assets/v31/menu-backdrop-clean.webp"));
  urls.add(assetPath("/assets/v31/icons/school_vortex.png"));
  return [...urls];
}

/** The ONE preload entry point — call from the engine boot, await from the
 *  boot gate. Pools jobs 8-wide so the browser fans the requests out while
 *  the RiftLoader paints its byte-weighted bar. */
export function preloadGameAssets(): PreloadHandle {
  if (current) return current;
  const jobs: Array<() => Promise<void>> = [];
  // layer 1 — terrain floors + scenery atlas
  for (const t of TERRAIN_IDS) jobs.push(() => cacheTexture(floorUrl(t)).then(() => undefined));
  jobs.push(() => cacheTexture(assetPath("/assets/v31/tilesets/scenery.png")).then(() => undefined));
  // layer 2 — the full combat sheet set (mages + enemies + bosses)
  jobs.push(() => preloadV31(V31_COMBAT_SHEETS));
  // layer 3 — UI bitmaps (icons, relics, codex previews)
  for (const url of uiBitmapUrls()) jobs.push(() => warmImage(url));

  const handle: PreloadHandle = { done: false, progress: 0 };
  let settled = 0;
  const total = jobs.length;
  const run = async () => {
    let next = 0;
    const worker = async () => {
      while (next < jobs.length) {
        const job = jobs[next++];
        await job().catch(() => undefined);
        settled++;
        handle.progress = settled / total;
      }
    };
    await Promise.all(Array.from({ length: Math.min(8, total) }, worker));
    handle.done = true;
    handle.progress = 1;
  };
  run();
  current = handle;
  return handle;
}

let current: PreloadHandle | null = null;
