# Archmage playtest results

**Tested game build** · [bc78153](https://github.com/Pushyanth02/Archmage/commit/bc78153) on the landscape and party branch. Later commits contain the comparison harness and playtest notes. This candidate is for playtesting. Main and public Pages have separate deployment gates.

## Verification

| Check | Result | Coverage |
|---|---|---|
| Static checks | Pass | ESLint and TypeScript |
| Automated game checks | Pass | All 22 validator scripts, including saves, combat, routes, audio, party state, movement and asset checks |
| Asset inventory | Pass | 218 files and eight packs validated against the repository inventory |
| World generation | Pass | 3,000 v3 layouts, 300 v2 layouts, one classic fixture, spawn connectivity, blinks and boss clearance |
| Encounters | Pass | 50 waves with one player and 50 with four simulated players. The same roster retained all elite affixes and the opening enemy |
| Movement and spells | Pass | Input traces at 30, 60 and 120 Hz, cooldown tracking, merged casts, Surge and resonance boundaries |
| Crowd simulation | Pass | 108,000 steps at a simulated 60 Hz. All 35 standard enemy types participated. CPU step p50 was 0.098 ms and p95 was 0.415 ms. This harness had no GPU or network load |
| Desktop and touch | Pass | Chromium, nine title sizes, keyboard and touch tutorials, rotation requests, portrait fallback and HUD clearance |
| Practice and progression | Pass | Codex navigation, Spanish and English Trial controls, training, loadout, score isolation and WebGL context recovery |
| Local storage | Pass | Exact report download, backup cancellation and import, offline install, disconnected solo start and removal |
| Multiplayer | Pass | Independent two-, three- and four-player Firefox sessions on a local signaling server. Roster statistics, guest movement, casting, interrupted video, recovery, host pause and end confirmation |
| Packaging | Pass | Standalone and static production builds, /Archmage/ subpath, 327 offline manifest files and ZIP integrity |

## Timing comparison

Chromium 159.0.8154.6 used the SwiftShader software renderer at 960 × 580 in a two-core environment. Each run used a fresh browser profile, default quality, weekly seed v2-week-2026-12-28, the Void Juggernaut training target and Fateweaver. The test changed the first slot, moved, blinked and restored the WebGL context before timing frames. Launch and HUD times include automation overhead. Smaller values are better. All times below are milliseconds.

| Commit | Sample | Launch | Play to HUD | Frames | Median | p95 | Warm p95 | Worst |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| fb58707 | 30 s | 4,666 | 8,091 | 94 | 300 | 867 | 800 | 1,700 |
| 3ab0d2b | 30 s | 3,911 | 6,340 | 102 | 250 | 850 | 850 | 2,167 |
| bc78153 | 30 s | 4,000 | 5,052 | 89 | 283 | 967 | 967 | 1,766 |
| bc78153 | 60 s | 6,221 | 7,634 | 182 | 300 | 783 | 783 | 1,450 |
| fb58707 | 60 s | 6,112 | 8,401 | 165 | 300 | 800 | 800 | 2,033 |

The first three rows use 30-second measurements. The next two use 60 seconds in reverse build order. Warm p95 excludes the first ten frames. An earlier tutorial attempt timed out with several concurrent graphical sessions. The rerun passed at its original timeout with the graphics suites serialized.

| Interval | Previous release p95 | Candidate p95 |
|---|---:|---:|
| 0–10 s | 2,033 | 1,250 |
| 10–20 s | 600 | 883 |
| 20–30 s | 517 | 650 |
| 30–40 s | 800 | 667 |
| 40–50 s | 617 | 483 |
| 50–60 s | 767 | 767 |

fb58707 drawing buffer · 960 × 580 at 0.0 s → 864 × 522 at 29.9 s → 768 × 464 at 42.3 s → 672 × 406 at 55.6 s

bc78153 drawing buffer · 672 × 406 at 0.0 s → 576 × 348 at 8.2 s → 528 × 319 at 13.4 s

The 30-second comparison exceeded the 10% p95 investigation threshold. In the reverse-order 60-second repeat, the candidate measured 783 ms versus 800 ms for the previous release. The 300 ms median on both builds is too slow for responsive gameplay on this software renderer. These results do not establish a reliable performance gain. The candidate reduced internal resolution earlier, which can trade sharpness for smoother rendering on struggling devices.

## Open release work

- Use a physical Android device, iPhone or iPad and gamepad to check safe areas, orientation lock denial, reconnects, input lag and thermal behavior.
- Repeat the performance test on a native low-end GPU for 30 minutes. Inspect memory across five returns to the title. Software timings cannot establish a device frame rate.
- Run four players for 30 minutes across independent networks. Verify forced relay use, expiry, outages, recovery, packet loss and bandwidth.
- Finish the English and Spanish catalogs outside Trials and review them with native speakers. Complete the manual visual checks for the 35 enemies and five bosses.
- Review legacy art and source licenses before replacing further assets. No new art files are included in this change.
