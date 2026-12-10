<div align="center">

<img src="docs/media/battlefield.gif" width="800" alt="A staff-wielding apprentice casts across a ruined grove as the Bone Regent closes in."/>

# ⚔️ ARCHMAGE: RIFTBOUND

**A dark-fantasy pixel roguelite for the browser — 50 waves, 13 elements, one rift.**

[![Play](https://img.shields.io/badge/%E2%96%B6_Play_the_Game-171321?style=for-the-badge&logo=githubpages&labelColor=%23D9BA72&color=%23171321)](https://pushyanth02.github.io/Archmage/)
[![Version](https://img.shields.io/badge/version-3.5.0_%22One_Loading_Screen%22-A991F7?style=flat-square&labelColor=%23140E1D)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-58D6C2?style=flat-square&labelColor=%23140E1D)](LICENSE)
[![CI](https://github.com/Pushyanth02/Archmage/actions/workflows/ci.yml/badge.svg?style=flat-square&labelColor=%23140E1D)](https://github.com/Pushyanth02/Archmage/actions/workflows/ci.yml)
[![Runtime](https://img.shields.io/badge/runtime-WebGL%202%20%C2%B7%20no%20install-5B8DB8?style=flat-square&labelColor=%23140E1D)](https://pushyanth02.github.io/Archmage/)

<sub>no backend · no tracking · progress saved on-device</sub>

</div>

---

Guide a young mage through **fifty waves** of a seeded, dark-fantasy roguelite. Bind three of thirteen elements, fuse them into **78 resonances**, and face a tyrant every tenth wave. Survive the fifth tyrant to enter the **Endless Echo**.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/battlefield.jpg">
  <img src="docs/media/battlefield.gif" width="720" alt="The apprentice casts across the ruined grove.">
</picture>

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

Eleven validator harnesses gate every push — run them all:

```sh
bun run lint && bunx tsc --noEmit
for v in saves terrain runcommit enemy-motion audio-mute blink spell-offer mercy evolutions web assets; do bun scripts/validate-$v.ts; done
```

Full list and CI details: [docs/OPERATIONS.md](docs/OPERATIONS.md).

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
| [docs/DESIGN.md](docs/DESIGN.md) | Spell behavior, animation, camera, screens, palette |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Build modes, CI gates, Pages deploy, debugging |
| [docs/AUDITS.md](docs/AUDITS.md) | Five audit waves, verification history |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Open work by tier |
| [CHANGELOG.md](CHANGELOG.md) | Patch notes (mirrors the in-game Codex) |
| [Asset manifest](public/assets/manifests/assets.json) | Art credits & licenses (MIT/CC0 packs) |

## 📄 Recent patch — v3.5.0 · One Loading Screen

The ONE loading screen now prefetches the entire session asset set (combat sheets, terrain floors, scenery, icons, portraits, all 45 Codex previews). After it lifts: zero network fetches — act transitions, every menu and mid-run effects draw from warm caches. A 12-second cap keeps a stalled network from hanging the reveal.

[Full patch history](CHANGELOG.md) · [Play now](https://pushyanth02.github.io/Archmage/)

---

<div align="center">
<sub>Built with <b>Next.js · React · Three.js · peerjs</b> — MIT licensed.</sub><br/>
<sub>⭐ Star the repo if you enjoy the game — it genuinely helps.</sub>
</div>
