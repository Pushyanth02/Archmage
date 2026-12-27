# Astral Citadel · combat and visual development plan

The goal is a battlefield players can read during a crowded wave on either side of a streamed party. Reserve the strongest contrast for imminent danger. Give each spell an identifiable silhouette and keep decorative detail below the intensity of a telegraph.

## Branch status and release checks

| Phase | Implemented | Further release checks |
|---|---|---|
| 1 · Persistence | Failed writes block switching. Export, preview, inactive-slot import and a recovery copy protect the current save. | Simulate a full storage quota on phones and verify restoration after restart. |
| 2 · Maps | Classic seeds retain their layouts. New seeds use three connected layouts, matching radar paths and imported scenery. | Compare route visibility in late waves and measure memory after act changes. |
| 3 · Movement | Time-based steering, obstacle sliding, immediate stops and gait driven by actual travel. | Compare physical gamepad and touch response at multiple frame rates. |
| 4 · Spells | Thirteen elements use directed release and impact effects, imported cast clips and CC0 particles. | Review readability with overlapping casts, reduced motion and compressed video. |
| 5 · Enemies | All 35 enemy roles use [pixel sheets](ASSETS.md) at every quality. The Codex shows matching portraits. | Measure full-wave frame times on low-end devices. |
| 6 · Bosses | Five pixel-art bosses use dedicated attack sequences, ground cues and damage cancellation on death. | Inspect arena edges and phase transitions on narrow screens. |
| 7 · Party | Shared roster, version checks, phase-aware inputs, mirrored controls and video recovery. | Test physical phones and crowded rooms across different networks. |
| 8 · Optional features | Invite sharing, optional temporary relay credentials, backups, UTC daily seeds and opt-in offline solo play. | Stage the relay separately and rehearse cache updates and rollback. |

## Phase 2 · connected terrain

The [example seeds](../README.md#connected-maps) open on each route family. Each act uses the same geometry for scenery anchors, player collision, enemy movement and radar. Paving adds one static mesh. Waystones join the existing scenery batch. The host renders the new maps for the party through the existing video stream.

Run `bun scripts/validate-routes.ts` to compare 100 seeds across three acts at low and high quality. The test flood-fills the collision grid, checks routes and spawn points for player and boss access, probes blink placement and pins an unversioned layout. The release checks below still apply.

## Acceptance criteria for each phase

1. **Stabilize the baseline.** Keep the original seed, loadout, viewport and graphics settings with each comparison. Test blocked storage, retry, copy, reload and victory followed by endless death. Exercise ready cancellation, pause under held input, countdown, guest drop and host exit. Record a repeatable late-wave scene on a low-end GPU before expanding geometry.
2. **Build a new generation mode.** Prototype a broken causeway, a ring of courtyards and a split grove behind an explicit generation version. Plan a connected walkable graph first, then place obstacles and dress the remaining space with terrain-specific silhouettes. Preserve old seed behavior. For at least 100 seeds per layout, flood-fill a player-radius clearance grid, verify spawn-to-center routes, blink landings, boss clearance and identical collision at every quality. Review minimap and full arena side by side.
3. **Tune movement and aiming.** Replay the same keyboard, analog stick, touch and remote input traces at 30, 60 and 120 Hz rendering. Check diagonals, reversal, wall sliding, focus loss, blink and pause. Keep the fixed simulation step and verify end positions within one simulation step. Track time to first response and stopping distance. Maintain immediate release.
4. **Give spells a readable sequence.** Start with Ember, Frost and Bolt. Match staff pose, muzzle direction, travel silhouette, contact and decay to the authoritative hit time. Move next to area effects, beams and merged casts. Test identical damage, cost, cooldown and target selection against the old implementation. Check all 13 elements and evolution variants. Verify no new particles or lights accumulate after repeated casts.
5. **Check every standard enemy at gameplay scale.** Check the foot pivot, hit radius, silhouette and facing of every enemy. Sample idle, walk, attack, hit and death frames for all 35 roles. Compare low and high graphics quality. Confirm that a missing sheet still leaves the enemy visible.
6. **Choreograph each boss.** Give the charger a braced dash, juggernaut a planted slam, dancer a rotating sweep, fortress a spreading core and storm a converging lightning crown. Bind release frames to existing damage events. Show safe lanes in the ground projection. Verify every phase change, cancel on death, camera-edge visibility, no lingering damage and legibility after video compression. Keep the essential wind-up visible with reduced motion.
7. **Finish online presentation.** Use a shared roster with seat, You, ready state and disconnect reason. Keep vitality and wave in sync, display personal resources locally and reserve pause, upgrades and End room for the host. Validate contrast, keyboard focus, safe areas, long names and 44 px targets. Test stalled video with data still flowing. Keep Leave room available even when all gameplay input is disabled.
8. **Introduce optional external features individually.** Start with native invite sharing and clipboard fallback. Then add versioned save import with a validated preview and recovery copy. Trial managed signaling and TURN only after measuring four-player bandwidth on separate networks. Fetch short-lived relay credentials outside Pages. Finish with a versioned offline cache and local daily seeds. Keep integrations independently switchable. Test denied permissions, malformed responses, offline mode, cancellation, expiry, rate limits and rollback. Never block solo play on a service.

## Verification and rollout

- Before pushing, follow [the local checks](OPERATIONS.md), including `bun scripts/validate-foundations.ts`. Run [browser tests](../scripts/README.md) with the standalone server and local signaling. Keep external services and live saves out of routine tests.
- Before merging, require the checks on the candidate commit and serve the Pages export at `/Archmage/`. Verify invite query strings, actual assets and tutorial completion. Compare host and guest at 320×568, 390×844, 640×360, 844×390, 920×570, 1280×720 and 1440×900. Test physical iOS and Android, keyboard and gamepad.
- Before releasing changes to rendering or streaming, run a 30-minute four-player soak. Compare the same hardware and seed for frame-time percentiles, dropped video frames, memory and draw calls. Investigate any persistent growth or more than 10% slower p95 frames before release. This is a proposed regression budget.
- Keep each art family or mechanic in a separate reversible change. If saves, party admission, solo boot or damage timing regress, stop rollout and restore the previous verified artifact. Build-time Pages flags require a new deployment.

## Trial hall verification

Use the [seed fixtures](../CONTRIBUTING.md#reproduce-a-fight) to isolate a target before reviewing the same pattern in a mixed wave. Each regular practice target first tries a clear position 9.5 units away. A blocked ring falls back to the arena spawn sweep. Bosses retain their safety distances. Trial modes have separate result handling. Practice, challenge and custom runs must not update campaign discoveries or currency.

Validate the 130 ms tap buffer, 140 ms blink buffer, 110 ms impact throttle, reduced-effects setting and upgrades that alter aether. Vary frame rate and include fast press/release events between updates. Check that the boss health bar remains visible with Fateweaver active. Test swapping merged slots during a solo pause and confirm their cooldowns move with them.
