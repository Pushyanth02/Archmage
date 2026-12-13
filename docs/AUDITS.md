# ARCHMAGE: RIFTBOUND — Audits & Licensing

Five audit waves (V1 design fidelity, V2 baseline + remediation, V3 repository, V4 scope conformance, V5 performance / cross-device / UX / copy) led to v2.2.0. This file replaces the seven per-wave reports. The table below records the historical findings.

## Astral Citadel branch checks

The static export under `/Archmage/` passed the manifest check for 178 assets. All 45 sheet definitions reference available images and valid row and frame ranges. The browser test completed both tutorial paths and checked menu widths and HUD geometry. The separate Firefox room test covered two, three and four players with local signaling.

The cover illustration, enemy and boss sheets, terrain textures and spell icons use AI-generated source art prepared for this project. Class portraits come from the in-engine apprentice model. The README encounter uses a staged lineup and the real rendering and spell systems. Hardware frame rates and physical touch ergonomics still need device testing.

## Verified state at v2.2.0

| Pillar | Score at V5 | Where it stands |
|---|---|---|
| Engine optimization | 4.5/5 | per-frame paths measured allocation-free; pooling, quality governor, dispose symmetry all verified. v2.2 also fixed the mousemove `getBoundingClientRect` and threat-scratch allocations |
| Deploy weight | 2.5/5 (18 MB, of which ~5.9 MB unreferenced or duplicated) | v2.2 shed ~9 MB: source art moved out of `public/`, the two byte-identical social images became one 133 KB JPEG, the 651 KB favicon became a 1 KB vector, 49 packages left |
| Cross-device | 4/5, 41/45 emulated checks | five contexts, zero page errors; the one real gap (landscape menu CTA below the fold at 844×390) fixed in v2.2 |
| UX | 4/5 | 898 ms to a clickable CTA; edge states and first-run teaching were the gaps; the v2.2 pass fixed Wave-0 display, strip contrast, Re-Enter wording, Time Survived, seed focus ring |
| Copy | 4.5/5 | 1 slop pattern repo-wide; 5 truthfulness defects, all corrected by the v2.2 pass |

## The waves

**V1 · design fidelity (task 1-a).** Read-only comparison against the reference Canvas game (Pushyanth02/Archmage v1.3). Of 21 audited systems: 9 faithful, 2 adapted, 6 extended, 2 exceeded, 1 partial, 1 justified omission. Seeded runs, wave-director math, the 78-resonance codex, tyrant brains and the mercy ladder all ported at the constant level; the spell-evolution system, the Fateweaver autopilot and arena-as-gameplay were named as the real gaps.

**V2 · baseline (static audit of the recovered v1.2 archive).** Twelve findings: mute was gain-only (synthesis kept scheduling), the context-menu guard covered only the canvas during play, spell-slot replacement was implicit, cooldowns showed fractions without seconds, blink was a fixed 5.5-unit hop, glyph pickups could vanish into particles, branding still said v1.2, and no Pages deploy config existed.

**V2 · remediation (R-01…R-11).** The register behind v2.0 "The Resonance Update": readable cooldowns with READY states, mute as an invariant across every bus, blink at ~9 strides following the mouse with a safe-spot search, distinct glyph iconography, a full-game input guard, explicit destination-slot binding, v2.0 branding, and dual build modes + CI. All acceptance criteria landed in v2.0 and are harness-tested (`validate-audio-mute` 20/20, `validate-blink` 28/28, `validate-spell-offer` 19/19).

**V3 · repository audit (v2.0 tree).** Verdict 4.5/5. Strengths: callback-decoupled engine (it never imports the store), determinism as a contract (seeded RNG streams, 100-seed terrain gate, bit-identical motion harness), zero-allocation HUD path, 8 validator harnesses. The one systemic weakness was cross-device maturity (width-only breakpoints, fixed-px touch geometry, no orientation lifecycle), which v2.1 then closed. It also caught the mercy constants unwired with divergent inline literals (fixed in v2.1, `validate-mercy` 15/15) and flagged the monolith files (splits still deferred on purpose).

**V4 · scope conformance (v2.1).** Record against the approved v2.0 scope: Spell Evolutions (22 cards, deterministic offers, `validate-evolutions` 28/28), the mercy integrity fix, colorblind palettes, left-hand mirror, death-cause log, off-screen threat markers, Wake Lock, gamepad-disconnect auto-pause, battery-aware mode, the crash-snapshot overlay, the QoL batch and the dead-export removals all shipped. Exclusions honored and verified absent: no run recap, no arena interactions, no local ledger, no seed share-links in code, UI, docs or tests.

**V5 · performance, cross-device, UX, copy (v2.1.1 tree).** Four parallel agents plus lead verification of every headline claim; every engine-optimization claim checked true. The 14-item fix list is now implemented: tithe label corrected to 75% (v2.2), landscape menu compaction so the CTA fits 390px (v2.2), ~4.9 MB unreferenced art moved out + og/twitter dedupe (v2.2), the 20 in-run blur surfaces made solid (v2.2), sr-only link dropped from the tab order (v2.2), renderer phase-gated behind opaque screens (v2.2), self-hosted fonts (v2.2), the truthfulness pass on 60 fps wording, terrain scope and the data stance (v2.2), Wave-0 / strip contrast / Re-Enter caption / Time Survived / seed focus ring (v2.2), favicon to a 1 KB vector (v2.2), `maximumScale:1` dropped + desktop control hint (v2.2), and the micro-allocation fixes (v2.2). The llms.txt punctuation cleanup is partial (two body em-dashes remain); the optional service worker (item 14) was not taken.

## Asset licensing

The v3.3.0 inventory is the Moonlit Grove pack. Its manifest records the original AI-assisted illustration credit and MIT terms for each shipped texture. The playable mage, stonework, spell geometry and synthesis are authored in TypeScript. Run the asset validator to compare recorded byte sizes and pack membership with the checkout.

The browser encounter in the README stages a boss and nearby targets using the game spawners. Rendering uses the production WebGL path. It demonstrates effects and camera movement. Device-specific performance needs a separate measurement with device, resolution and quality recorded.

[Asset manifest](../public/assets/manifests/assets.json) · [Release checks](OPERATIONS.md)

---

## v3.0 — The Pixel Reforging asset audit (2026-11-20)

The GLTF bestiary (KayKit adventurers/skeletons, Quaternius bestiary/animated
monsters, Augusto Faria monsters) and the shared `anims.glb` clip bank are
**retired from the deploy** — replaced by the in-engine chibi pixel sprites
(`src/game3d/pixelsprites.ts`) and, from v3.1, the project-made validated
sprite-sheet library (`public/assets/v31/`, MIT). Remaining third-party
packs, all CC0 and unchanged: Kenney Graveyard Kit (terrain decor), Kronbits +
Kenney particle sprites. The share images
(`public/art/og-image.jpg`, `public/art/cover.png`) are AI-conjured key art;
the v3 background vistas and HD keyart JPEGs retired in v3.2 (the in-engine
pixel arena owns every backdrop now).
