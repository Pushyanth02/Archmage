# ARCHMAGE: RIFTBOUND — Interface & Design Reference

The [wireframes](WIREFRAMES.md) show the title, combat and tutorial layouts. The shared controls live in `src/components/game3d`, with responsive styles in `src/app/citadel.css` and `src/app/globals.css`.

## Combat presentation in Astral Citadel

Ten terrain palettes use four illustrated stone, garden, frost and volcanic surfaces. Mirrored tiles, soft drifting lights and a central gold seal establish scale. Enemy and boss animations use front-facing sprite sheets. The six class portraits and spell emblems use [OpenDuelyst art](ASSETS.md). Spell icons share a common element registry across the HUD and Codex. A pool of sixteen effects draws short-lived seals with the impact fragments. The seals fade out and disappear at reduced motion or low quality.

The rendered mage turns toward the aim point while the legs cycle with movement. The staff arm thrusts for Ice, Light, Lightning and Blood, lifts for Earth, Sonic, Time and Void, and sweeps for other casts. The class color changes with the dominant equipped element.

| Spell | Visible behavior |
| --- | --- |
| Fire, Ice, Blood | A burning orb bursts on impact or at range. An ice spread and blood javelin keep their direction through pierced targets. |
| Lightning, Light | Branches resolve between enemies in the chain. The lance draws a straight beam and lights the enemies it strikes. |
| Earth, Shadow | The ward stands ahead of the caster. Shadow marks the departure and arrival of the step. |
| Nature, Arcane, Wind | A pod climbs and falls into its cloud. Seekers bend toward targets. Three crescent blades open across a lane. |
| Time, Void, Sonic | A slowing field marks the aim point, a gravity well draws fragments inward, and the sound front expands from the mage. |

Keep the floor readable under the effects. Foreground stonework and trees establish scale against distant ruins. Camera look-ahead is bounded so a distant aim point cannot drag the player off screen. Reduced motion suppresses aim orbit, boss pullback and impact zoom.

## Screen inventory

| Screen | Guard | What is on it |
|---|---|---|
| Main menu | Menu phase | Profile, glyphs, sound, Settings, Play, Online Party, Tutorial, Vault, Runes, Codex, seed and footer links |
| Field lesson | Tutorial active during play | Contextual movement, casting, switching and blink prompts. A practice knight replaces waves. |
| Run HUD | mounted while `inRun` | Vitals plate top-left: vitality `#ff4d6b→#ff8fa3`, aether `#9a7bff→#c9baff`, surge `#b8860b→#f5c96b`, RIFT MERCY badge while mercy > 0.1%. Wave plate + boss bar top-center (boss fill = boss color). Score / glyph / foes top-right. Spell bar bottom: 3 slots with rising cooldown curtains, weave window (1.5s resonance timer), blink pip. Hints strip at ≥640px non-touch. Engine pushes `HudSnapshot` at 30 Hz; `apply()` writes DOM refs directly, zero React renders. |
| Pause | `phase==='paused'` | One `max-w-sm` card (`#14101f`): THE WEAVE HOLDS ITS BREATH, Resume / Settings / Abandon Run, h-11 buttons. Sim frozen, scene keeps rendering. |
| Defeat | `phase==='gameover' && !triumph` | FELL AT WAVE in 6xl serif, killer + last three wounds, 6 stats, glyph payout (25% banked on death, 75% to the rift), seed, Re-Enter Same Rift (restarts from wave 1) / Return. |
| Victory | `phase==='credits'` | Deeds roll (waves, foes, damage, first-woven resonances, tyrants, time, glyphs at 100% banked), Return (seal it) or Fight the Endless Echo (wave 51+, escalating). |
| Codex | `screen==='codex'` | Controls per device, lore, the changelog, art credits. |
| Vault | `screen==='reliquary'` | 4 upgrade tracks × 6 levels, cost `round(20 + 18L + 8L²)` glyphs, level pips, live bonus footer. |
| Runes | `screen==='arcanum'` | 5 tabs: Spellbook (13 element cards), Resonances (78 pair cards, locked pairs hidden until woven), Bestiary (first-kill discovery), Tyrants (waves 10/20/30/40/50), Records. |
| Settings | Radix dialog, z-50, over any screen incl. pause | Audio sliders + Mute All (M hotkey), video/feel toggles, quality 50–100, brightness, auto-performance, mercy tier chips (AUTO + tiers), touch & comfort (left-hand mirror, one-thumb, haptics), two-step reset dialog. |
| Legal | dialog from the menu footer | Terms of Service + Privacy Policy; one dialog, two documents, tab switch. |

In-run overlays (sim frozen, arena renders on, Escape does not dismiss): Banner (top 10%, z-30, 1.1s min-show / 2.5s life, newer banners queue), Tribute Gate (every 5th wave, 3 boon cards, mandatory pick), Spell Tear (3-card pool with explicit destination-slot plates, skip is legal), Sacrifice Merge (waves 9/19/29/39/49, pick exactly two), Evolve (after wave 12, v2.1).

## Boot and responsive layouts

The opening gate preloads combat sheets, terrain art, icons, portraits and Codex previews. A 12-second fallback keeps a stalled connection from trapping the player. See [operations](OPERATIONS.md) for the loading contract and [wireframes](WIREFRAMES.md) for the breakpoint matrix.

## Touch controls

Twin-thumb layer, z-20, mounts only in touch mode while `playing`. Left 40%×45% move zone summons a floating stick at the touch point (104px ring, 48px gold knob, ≤52px travel, up = −Z). Right cluster positions and sizes from CSS custom properties on `.tc-root`:

| Token | Value | Phone 375h | Tablet 768h+ |
|---|---|---|---|
| `--tc-cast` | `clamp(72px, 15vh, 96px)` | 72px | 96px |
| `--tc-btn` | `clamp(56px, 11.5vh, 74px)` | 56px | 74px |
| `--tc-mini` | `clamp(48px, 10vh, 62px)` | 48px | 62px |
| `--tc-hint` | `clamp(96px, 20vh, 124px)` | 96px | 124px |
| `--tc-edge` / `--tc-gap` | 16/12px (20/16px at ≥700h coarse) | 16/12px | 20/16px |

Every offset adds `env(safe-area-inset-bottom/right)` inside inline `calc()` (Tailwind arbitrary values cannot compile `env()` fallbacks), so the cluster clears notched and home-bar edges in every rotation. CAST and VOLLEY hold; BLINK, SURGE and SPELL tap. Per-pointer capture keeps stick + buttons working simultaneously; held inputs zero on release, cancel and layer hide. Meters come from a 250ms HUD-snapshot mirror.

Left-hand mirror (Settings → Touch & Comfort) flips zones and cluster to the left edge via `data-mirrored` CSS. One-thumb mode aims casts along the move stick, with auto-target covering standing still. Menus work in portrait. With Auto immersive enabled the game requests landscape when play starts and pauses combat behind a rotation prompt if needed.

## Type system

**Cinzel** (display) + **Alegreya Sans** (body), self-hosted and preloaded since v2.2, the only fonts the site ships (no third-party font requests). Signature grimoire caps: headings uppercase with 0.12–0.42em tracking, gold with glow; seeds and stat numerals in mono; body copy at `text-xs` white/50 with italic flavor at white/40.

## Color palette

The title and combat panels use midnight blue, brass, parchment and cyan. Element colors distinguish individual spells.

| Token | Value | Role |
|---|---|---|
| Night | `#071126` | app background; full screens wash it at 95% |
| Gold | `#f5c96b`, bright `#ffe9ad` | accents, CTA text and glow, seals, surge bar, glyph numerals |
| Violet | `#9a7bff` | aether, arcane element, resonance theming |
| Teal | `#43e8d8` | blink, quality slider, positive accents |
| Crimson | `#ff4d6b` | vitality, danger actions, defeat theming |
| Panel | `#14101f` (defeat card `#14080f`) | modal and card fills |

Text hierarchy is a white-alpha ramp from `white/90` down to `white/20`. The 13 element colors drive spell-slot borders, offer cards and VFX: fire `#ff7847`, ice `#7fd8ff`, lightning `#c489ff`, earth `#c9955a`, shadow `#b06bff`, light `#fff3b0`, time `#6bf0c2`, void `#d05bff`, arcane `#9a7bff`, blood `#ff4d6b`, nature `#7ed957`, wind `#8ce8dc`, sonic `#ff9ede`. Colorblind palettes (deuteranopia, protanopia, tritanopia) remap these with lightness separation; shape and name cues always carry identity too.

## Motion rules

- Shell-wide framer `MotionConfig reducedMotion="user"`; entrances respect `prefers-reduced-motion`.
- Overlays fade + y:20 in ~0.3s, exit 0.2–0.35s; card children stagger 0.09–0.14s; menu fade 0.28s; banner in/out 0.3s.
- Decorative CSS loops (ken-burns, sigil spin, motes, embers, grain, veil spinner) stop under `prefers-reduced-motion`.
- World-side pulses are gated by the reduce-flashes setting; UI motion is not reduced by it.
