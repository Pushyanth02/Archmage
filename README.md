<div align="center">

<picture>
<source media="(prefers-reduced-motion: reduce)" srcset="docs/media/battlefield.jpg">
<img src="docs/media/battlefield.gif" width="800" alt="The apprentice casts spells against the Bone Regent in a staged encounter."/>
</picture>

# ⚔️ ARCHMAGE: RIFTBOUND

**A dark-fantasy roguelite for the browser — 50 waves, 13 elements, one rift.**

[![Play](https://img.shields.io/badge/%E2%96%B6_Play_the_Game-171321?style=for-the-badge&logo=githubpages&labelColor=%23D9BA72&color=%23171321)](https://pushyanth02.github.io/Archmage/)
[![Version](https://img.shields.io/badge/version-3.6.0_%22Astral_Citadel%22-A991F7?style=flat-square&labelColor=%23140E1D)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-58D6C2?style=flat-square&labelColor=%23140E1D)](LICENSE)
[![CI](https://github.com/Pushyanth02/Archmage/actions/workflows/ci.yml/badge.svg?style=flat-square&labelColor=%23140E1D)](https://github.com/Pushyanth02/Archmage/actions/workflows/ci.yml)
[![Runtime](https://img.shields.io/badge/runtime-WebGL%202%20%C2%B7%20no%20install-5B8DB8?style=flat-square&labelColor=%23140E1D)](https://pushyanth02.github.io/Archmage/)

<sub>solo play runs locally · no tracking · progress saved on-device</sub>

</div>

---

Guide a young mage through **fifty waves** of a seeded, dark-fantasy roguelite. Bind three of thirteen elements, fuse them into **78 resonances**, and face a tyrant every tenth wave. Survive the fifth tyrant to enter the **Endless Echo**.

## Astral Citadel · branch preview

![The apprentice at the gates of the Astral Citadel](docs/media/citadel.webp)

The Play badge opens the live release on GitHub Pages. To try this redesign, run this branch locally. [See the wireframes and layout rules](docs/WIREFRAMES.md).

All **35 enemy types and five bosses** use animated pixel art. The 35 monsters and five bosses use the OpenDuelyst roster. The mage uses KayKit animations and the new routes use Kenney scenery. See [asset sources and import instructions](docs/ASSETS.md) and the [development and test plan](docs/COMBAT-PLAN.md).

Open **Trials** for 35 practice targets, discovered bosses, a three-slot spell editor, boss rush, four challenges and weekly seeds. Use **Pause → Loadout & timeline** to inspect recent combat, swap slots and choose an unlocked synergy. **Trials → Controls** offers remapping, toggle casting, touch layout, text scale and optional spoken event cues. See the [trial rules](docs/ROADMAP.md) and [sample data pack](docs/data-pack.json).

Choose **Daily seed** for the same UTC date-based map as other players. Open **Settings → Data** from the menu to export progress or preview an import into an inactive slot. On the Pages build, **Save for offline play** downloads the solo game. Online rooms require a connection.

**First time playing?** Choose **Tutorial** to practice against a stationary knight. Move while casting. Aim Ember at a group, use Frost to slow a line of attackers, or let Bolt jump between nearby enemies. Cast two different elements within 1.5 seconds to trigger a resonance. Save Blink for when enemies surround you.

## ✨ Highlights

| | |
|---|---|
| 🎲 **Seeded worlds** | Every run has a shareable seed — identical terrain, boss order and drops |
| 🔥 **13 elements · 78 resonances** | Pair elements on the field to unlock combo effects, tracked in the Codex |
| 👑 **5 tyrants + Endless Echo** | Distinct boss brains; wave 50 opens the endless mode |
| 🧑‍🤝‍🧑 **2–4 player online party** | Share a room code; co-op vitality, per-guest cooldowns, host-streamed video |
| 🕹️ **Every input** | Keyboard+mouse, gamepad, twin-thumb touch, left-hand mirror, one-thumb cast |
| ⚡ **Runs anywhere** | Adaptive quality governor, dynamic resolution, battery-aware mode, reduced-motion support |

## 🎮 Controls

| Action | Keyboard & mouse |
|---|---|
| Move / aim | `WASD` + pointer |
| Cast / volley | Hold left / right mouse |
| Change spell slot | `1` `2` `3` or `Q`/`E` |
| Blink / surge | `Space` / `F` |
| Pause | `P` or `Esc` |
| Telemetry overlay | `F3` |

Touch and gamepad have full equivalents — see **Codex → Controls** in game.

## Connected maps

New seeds begin with `v3-`. The causeway gains outer loops, the courtyards have flanking entrances and the grove has two crossing lanes. Replay `v2-` seeds for the original connected layouts. Daily and weekly challenges still use those layouts. Each run visits three route types in a seeded order over the first three acts. Roads lead through open ground. The tactical map shows paths in blue and obstacles in slate. You can still move freely off the roads.

Select the seed on the title screen and enter one of these to try its opening map.

| Seed | First layout | Terrain |
|---|---|---|
| `v2-rune-1007` | Broken Causeway | Glacial Archive |
| `v2-rune-1002` | Ring of Courtyards | Twin Lanes |
| `v2-rune-1000` | Split Grove | Twin Lanes |

Entering an unversioned seed such as `rune-1234` retains the original terrain generator. Keep the full prefix when copying a new seed.

## 🎈 Online Party (v3.4.0)

1. Open **Online Party** → enter a mage name → pick **2/3/4 players** → **Host room**.
2. Share the 7-character code (or the invite link). Guests join and **Ready up**.
3. **Start party run** — everyone ready? The battlefield streams from the host over WebRTC.

Guests move with WASD/arrows, cast, blink and manage their own aether; the party shares one vitality bar. The host can pause for everyone; a guest may drop mid-fight.

<details>
<summary><b>🌐 Room connection settings</b> (self-hosted signaling, STUN/TURN)</summary>

```sh
bunx peerjs --host 127.0.0.1 --port 9102 --path /
NEXT_PUBLIC_PARTY_SIGNAL_URL=http://127.0.0.1:9102 bun run dev
```

`NEXT_PUBLIC_PARTY_ICE_SERVERS` accepts a JSON array of `RTCIceServer` descriptors for your own STUN/TURN. Unset → PeerJS Cloud. See [Operations → Online room connections](docs/OPERATIONS.md#online-room-connections).

</details>

## 🚀 Run locally

Requires [Bun](https://bun.sh) and a WebGL 2 browser:

```sh
bun install
bun run dev        # → http://localhost:3000
```

Production build (standalone, Vercel-ready):

```sh
bun run build && bun run start
```

Static GitHub Pages export:

```sh
BUILD_MODE=pages BASE_PATH=/Archmage bun run build:pages
```

## 🧪 Verification

Run the same validators as CI.

```sh
bun run lint && bunx tsc --noEmit
for v in scripts/validate-*.ts; do bun "$v" || exit 1; done
```

See [browser tests](scripts/README.md) for tutorial and party checks and [operations](docs/OPERATIONS.md) for CI details.

## 🔩 Under the hood

| Layer | Tech |
|---|---|
| Rendering | Three.js — perspective camera, articulated mage, sprite atlas billboards, pooled VFX |
| Simulation | Fixed-step deterministic loop; seeded RNG streams |
| UI | React 19 + Next.js 16 (App Router) — zero-render HUD (DOM refs at 30 Hz) |
| Audio | Web Audio synthesis — no audio files |
| Multiplayer | peerjs/WebRTC — canvas+audio streaming from host |
| Saves | localStorage, schema-versioned with migration harness |

## 📚 Documentation

| | |
|---|---|
| [docs/WIREFRAMES.md](docs/WIREFRAMES.md) | Menu paths, combat layouts, responsive breakpoints |
| [docs/DESIGN.md](docs/DESIGN.md) | Spell behavior, animation, camera, screens, palette |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Build modes, CI gates, Pages deploy, debugging |
| [docs/AUDITS.md](docs/AUDITS.md) | Five audit waves, verification history |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Open work by tier |
| [CHANGELOG.md](CHANGELOG.md) | Patch notes (mirrors the in-game Codex) |
| [Asset manifest](public/assets/manifests/assets.json) | Art credits & licenses (MIT/CC0 packs) |

## 📄 Patch preview — v3.6.0 · Astral Citadel

- The new title screen puts Play, Online Party and Tutorial together. Portrait menus move the actions below the illustration.
- The apprentice has an animated scarf, a jeweled staff and a cyan ground marker. New creature sheets and five boss portraits accompany ten retextured arenas.
- All thirteen spells, Blink and Surge have new icons. Elemental seals animate at spell events when quality and motion settings allow.
- Practice all four actions without a wave timer. Skip or finish the lesson to begin a fresh run.

[Full patch history](CHANGELOG.md) · [Current live release](https://pushyanth02.github.io/Archmage/)

---

<div align="center">
<sub>Built with <b>Next.js · React · Three.js · peerjs</b> — MIT licensed.</sub><br/>
<sub>⭐ Star the repo if you enjoy the game — it genuinely helps.</sub>
</div>
