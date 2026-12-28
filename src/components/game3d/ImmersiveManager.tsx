"use client";

/* ARCHMAGE: RIFTBOUND (3D Edition) — v2.1 cross-device immersion layer.
 *
 * Menus remain available in portrait. On touch-primary devices with auto
 * immersive enabled, prefer landscape at launch and retry on a menu gesture. Where
 * locking is unsupported, a rotation prompt pauses the live simulation.
 * Desktop fullscreen stays manual. The installed PWA requests landscape.
 *
 * Everything is opt-out: Settings → Display → "Auto immersive" (persisted per
 * save slot like every other setting). With it off, the game behaves exactly
 * as v2.0 did (responsive layout, manual fullscreen, no gate).
 *
 * Implementation notes:
 *   - Orientation + fullscreen state are tracked with useSyncExternalStore
 *     over matchMedia / fullscreenchange — no polling, SSR-safe snapshots.
 *   - requestImmersive() must run inside a user gesture (browsers demand it);
 *     it is idempotent and never throws (all failures resolve to the gate).
 *   - The engine is driven ONLY through its public phase-guarded pause() /
 *     resume(); we never poke the simulation directly.
 */

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { RefObject } from "react";
import { Maximize2, RotateCcw, Smartphone } from "lucide-react";
import type { RiftEngine } from "@/game3d/engine";
import { usePointerCoarse } from "@/game3d/capability";
import { useRiftStore } from "@/game3d/store";
import { cn } from "@/lib/utils";

/* ------------------------- capability detection ------------------------- */

interface OrientationCapable {
  lock?: (orientation: "landscape" | "portrait" | "any") => Promise<void>;
  unlock?: () => void;
}
type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitCurrentFullScreenElement?: Element | null;
  webkitIsFullScreen?: boolean;
};
type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

/* --------------------------- orientation state -------------------------- */

function subscribeOrientation(cb: () => void) {
  const mq = window.matchMedia("(orientation: portrait)");
  mq.addEventListener("change", cb);
  /* Some browsers lag matchMedia on rotation; orientationchange + a delayed
   * re-check covers the stragglers (the callback is idempotent). */
  const recheck = () => {
    cb();
    window.setTimeout(cb, 120);
  };
  window.addEventListener("orientationchange", recheck);
  return () => {
    mq.removeEventListener("change", cb);
    window.removeEventListener("orientationchange", recheck);
  };
}
function portraitSnapshot(): boolean {
  return window.matchMedia("(orientation: portrait)").matches;
}
function usePortrait(): boolean {
  return useSyncExternalStore(
    subscribeOrientation,
    portraitSnapshot,
    () => false,
  );
}

/* --------------------------- fullscreen state ---------------------------- */

function fsElementLive(): boolean {
  const d = document as FullscreenDocument;
  return !!(d.fullscreenElement || d.webkitFullscreenElement || d.webkitCurrentFullScreenElement || d.webkitIsFullScreen);
}
function subscribeFullscreen(cb: () => void) {
  document.addEventListener("fullscreenchange", cb);
  document.addEventListener("webkitfullscreenchange", cb);
  return () => {
    document.removeEventListener("fullscreenchange", cb);
    document.removeEventListener("webkitfullscreenchange", cb);
  };
}
function useFullscreenActive(): boolean {
  return useSyncExternalStore(subscribeFullscreen, fsElementLive, () => false);
}

async function lockLandscape() {
  try {
    await (screen.orientation as OrientationCapable | undefined)?.lock?.("landscape");
  } catch {
    // Safari and restricted frames may require physical rotation.
  }
}

// Start fullscreen synchronously in the activation handler. Waiting for assets
// or the combat phase can use up the browser's transient user activation.
export async function requestImmersive() {
  if (!window.matchMedia("(pointer: coarse)").matches ||
      !useRiftStore.getState().meta.settings.autoImmersive) return;
  const el = document.documentElement as FullscreenElement;
  if (!fsElementLive() && document.fullscreenEnabled !== false) {
    try {
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: "hide" });
      else await el.webkitRequestFullscreen?.();
    } catch {
      // A failed fullscreen request should never block play.
    }
  }
  if (useRiftStore.getState().meta.settings.autoImmersive) await lockLandscape();
}

/* ------------------------------ the manager ----------------------------- */

export interface ImmersiveManagerProps {
  /** Live engine ref (pause/resume behind the portrait gate). */
  engineRef: RefObject<RiftEngine | null>;
}

export function ImmersiveManager({ engineRef }: ImmersiveManagerProps) {
  const coarse = usePointerCoarse();
  const portrait = usePortrait();
  const fsActive = useFullscreenActive();
  const autoImmersive = useRiftStore(s => s.meta.settings.autoImmersive ?? true);
  const [lockSupported] = useState<boolean>(() =>
    typeof screen !== "undefined" && typeof (screen.orientation as OrientationCapable | undefined)?.lock === "function",
  );
  /* Set when THIS component's gate paused a live run — only then may it
   * auto-resume (a player who paused manually stays paused after rotating). */
  const gatePausedRef = useRef(false);

  // Installed games and some mobile browsers allow a lock without fullscreen.
  // Others require a new lock request after a user-initiated fullscreen change.
  useEffect(() => {
    if (!coarse || !autoImmersive) return;
    void lockLandscape();
    return () => {
      try { screen.orientation?.unlock?.(); } catch { /* sandboxed frame */ }
    };
  }, [coarse, autoImmersive]);

  const phase = useRiftStore(s => s.phase);
  const [allowPortrait, setAllowPortrait] = useState(false);
  const gateVisible = coarse && autoImmersive && portrait && !allowPortrait
    && (phase === "playing" || phase === "paused");

  /* Auto-pause a live run behind the gate; auto-resume on return to
   * landscape — but ONLY runs the gate itself paused. Engine calls are
   * phase-guarded on both sides, so double-fires are harmless. */
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (gateVisible) {
      if (useRiftStore.getState().phase === "playing") {
        engine.pause();
        gatePausedRef.current = true;
      }
    } else if (gatePausedRef.current) {
      gatePausedRef.current = false;
      if (useRiftStore.getState().phase === "paused") engine.resume();
    }
  }, [gateVisible, engineRef]);

  /* Zero held inputs while gated — same contract as every other overlay
   * (a finger mid-cast when the device rotates must not strand input). */
  useEffect(() => {
    if (!gateVisible) return;
    const e = engineRef.current;
    if (e) {
      e.input.moveX = 0;
      e.input.moveZ = 0;
      e.input.castHeld = false;
      e.input.volleyHeld = false;
      e.input.blink = false;
      e.input.surge = false;
      e.input.cycle = 0;
      e.input.select = -1;
    }
  }, [gateVisible, engineRef]);

  if (!gateVisible) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 overflow-y-auto bg-[#061229]/95 px-5 py-6 text-center backdrop-blur-md"
      role="alertdialog"
      aria-modal="true"
      aria-label="Rotate your device — the rift opens in landscape"
    >
      {/* ambient rift glow */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-1/2 h-[54vh] w-[88vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#9a7bff] opacity-[0.09] blur-[110px]" />
        <div className="absolute bottom-[-16%] right-[-8%] h-[36vh] w-[46vw] rounded-full bg-[#43e8d8] opacity-[0.05] blur-[120px]" />
      </div>

      {/* the rotating phone rite */}
      <div className="rift-rotate-hint relative flex h-28 w-28 items-center justify-center" aria-hidden>
        <div className="absolute inset-0 rounded-full border border-[#9a7bff]/25" />
        <div className="absolute inset-3 rounded-full border border-dashed border-[#f5c96b]/20" />
        <Smartphone className="size-12 text-[#f5c96b]" strokeWidth={1.5} />
      </div>

      <div className="relative">
        <div className="font-display text-xl font-black uppercase tracking-[0.3em] text-[#f5e3b3] [text-shadow:0_0_26px_rgba(245,201,107,0.45)] sm:text-2xl">
          Turn your device sideways
        </div>
        <p className="mx-auto mt-3 max-w-xs text-base leading-relaxed text-[#c7e5f5]">
          Landscape gives you more room for the controls.
        </p>
      </div>

      {(!fsActive || lockSupported) && <button
        type="button"
        onClick={() => void requestImmersive()}
        className={cn(
          "relative flex min-h-11 items-center gap-2.5 rounded-full border px-6 py-2.5",
          "border-[#43e8d8]/50 bg-[#43e8d8]/10 text-[11px] font-black uppercase tracking-[0.22em] text-[#43e8d8]",
          "transition-transform duration-75 active:scale-95 [-webkit-tap-highlight-color:transparent]",
        )}
        aria-label="Retry immersive fullscreen landscape mode"
      >
        {fsActive ? <RotateCcw className="size-4" /> : <Maximize2 className="size-4" />}
        {fsActive ? "Try landscape again" : "Enter fullscreen"}
      </button>}
      <p className="relative max-w-xs text-sm leading-relaxed text-[#bfd4e5]">
        If the screen stays upright, enable auto-rotate on your device.
      </p>
      <button type="button" className="relative min-h-11 px-4 text-sm font-semibold text-[#ffdd9c] underline underline-offset-4"
        onClick={() => setAllowPortrait(true)}>
        Continue in portrait
      </button>
    </div>
  );
}
