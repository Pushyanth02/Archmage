# Archmage Riftbound roadmap

## Landscape and party playtest

The current candidate builds on Astral Citadel. The [release record](RELEASE-CHECKS.md) tracks hardware checks and the [encounter sheet](ENCOUNTERS.md) lists all enemy and boss drills.

| Area | Available in this branch | Still to verify or finish |
|---|---|---|
| Controls and co-op | Guest movement stick, direction buttons, handedness, personal spell icons, shared health and boss warnings. Host confirmation protects live rooms. | Physical devices, controller reconnect, network latency, four players for 30 minutes and forced relay connections |
| Combat | Visual hitstop, cast duration and resource indicators, initial fire, frost and lightning effects, and boss counterplay prompts | Side-by-side impact review across evolutions, merged spells, noisy waves and muted sessions |
| Progression | Shared level math, mage form guidance, discovery shortcuts and Settings access to key bindings | Controller focus, all menus at larger text sizes and further art review |
| World | New v3 routes, spaced enemy roles, boss cues and layered slam warning | Review attack overlaps and exits in both phases. Keep unversioned and v2 replay fixtures |
| Performance and language | Smaller preload list, local timing report, expanded Spanish trial instructions and controls | Low-end GPU measurements, remaining text extraction and human translation review |
| Online services | Optional signaling and relay integration, on-demand stream details, local JSON export | Production relay provisioning, restricted-network and outage testing |

## Astral Citadel branch

This is the development branch checklist. The [combat plan](COMBAT-PLAN.md) covers the original eight phases, from persistence to online rooms. The [art inventory](ASSETS.md) records the 35 standard monsters and five bosses. The checks below distinguish features in the branch from physical-device release work.

## Tier 1 — controls and combat clarity

| Need | Interaction and rules | Verification |
|---|---|---|
| Compare spells before committing | Open Trials → Loadout, select a position and choose a known spell. Selecting an equipped spell exchanges slots. A paused solo run can swap slots with their remaining cooldowns. Merged slots display components and combined cost. | Check discovery locks, cooldowns, party and lesson restrictions. |
| Avoid blind blinks | The range ring marks maximum travel. The landing indicator uses the collision planner. Teal means clear, amber means shortened, red means blocked. Switch off in Controls. | Check short hops, walls, boundaries and the No blink modifier. |
| Understand combat | Pause → Loadout & timeline keeps 24 recent events, including affixes, tyrant phases, glyphs and resonances. The Codex explains warnings, counterplay, recent discoveries and personal bests. | Check the timeline clears between runs and narration respects mute. |
| Adapt controls | Remap keys, toggle casting, tune gamepad dead zone and adjust touch inset and gap. Existing HUD density, one-thumb and mirror options remain in Settings. | Test quick taps, key conflicts, gamepad disconnect and pointer cancellation. |

## Tier 2 — trials and progression

- **Practice.** Choose any standard monster or a discovered tyrant. Health is protected and aether refills. Optional Fateweaver aims at the nearest enemy in range and uses the chosen spell on cooldown. Boss rush visits discovered tyrants with an optional first opponent and restores health between fights.
- **Challenges.** Glass mage halves health and doubles spell damage. No blink removes teleportation. Single element locks the first slot. Resonance only requires a two-element chain. Training, boss rush, challenges and packs use separate results and award no permanent progression. Training and pack scores are discarded.
- **Synergies.** Backdraft refunds 12 aether on resonance, Mist step restores 15 after blink and Ironwood heals 8 after a wave. One pair can be active at a time. Preview required upgrades and boons in Trials and switch unlocked bonuses while paused. The 22 previously shipped evolutions remain available.
- **Calendar.** Daily seeds change at midnight UTC. Weekly seeds change on Monday UTC. Each slot stores local bests by challenge and up to 32 dated scores. These use browser storage without a leaderboard service. The same seed and inputs repeat a run within a build. Changes to the spawn pool can alter older encounters.

## Tier 3 — platform and community

- **Save portability.** Backup format 2 adds a checksum for accidental damage. Version 1 remains readable. Imports use validation, preview, an inactive slot and a recovery copy. Preferences and challenge bests are local to the browser.
- **Offline.** The Pages build offers opt-in cached solo play, versioned assets and connection and installation status. Party play still requires connectivity.
- **Local packs.** Load [sample JSON](data-pack.json) in Trials → Data pack. The limit is 2,048 bytes. Version 1 requires exactly three numeric multipliers for health, speed and damage in the inclusive range 0.5–2. Packs never execute code or load URLs.
- **Accessibility.** Color palettes, text scale, optional speech intervals and a reduced-sensory preset are available. Trial navigation, mode descriptions, inputs and practice guidance have English and Spanish catalogs. Full-game translation remains open.
- **Performance.** The [test guide](../scripts/README.md) covers deterministic crowd simulation, WebGL context recovery and measured frame intervals. Physical mobile devices, controller hardware, low-end graphics and a half-hour four-player stream across networks still need release checks.
- **Community.** The [contribution kit](../CONTRIBUTING.md) includes issue templates, a spell design brief, art licensing checks and seed fixtures.

## Rollout

Run all validators, both production builds and browser checks for each candidate. Retain the current production artifact until physical-device checks pass. To roll back, restore the previous build. The optional settings and bests use separate storage keys and can remain in place. Keep a copy of version 2 exports before reverting to an older reader. Offline installation and external party services have separate build switches documented in [Operations](OPERATIONS.md).

## Earlier decisions

Version 3.4 added two- to four-player rooms, ready checks and cooperative combat. Version 3.3 introduced animated combat and arena effects. [Release notes](../CHANGELOG.md) cover earlier versions.

The approved v2.0 exclusions remain in effect for run recaps, interactive arena objects, run history, share codes and seed share links. Heart-drop gating and a swift-elite chase cap were never scoped. The attract camera and large engine and screen file splits are deferred.
