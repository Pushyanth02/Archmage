# Verification and art scripts

Run validators from the repository root after installing dependencies with Bun.

```sh
for validator in scripts/validate-*.ts
do
  bun "$validator" || exit 1
done
```

The suite checks save migration, run rewards, deterministic terrain, enemy motion, audio mute behavior, blink targeting, spell offers, mercy, evolutions, web metadata and asset provenance. For an art change, refresh the manifest with `python3 scripts/reconcile-manifest.py` before validating asset sizes. `crop-previews.py` derives illustrated enemy and boss previews from their atlas frames. Mage portraits are renders of the 3D rig.

The browser smoke test should include a projectile hit, a ground field, an instant cast, a boss encounter and reduced-motion input. Check the actual playable export at its configured base path. [Build commands](../docs/OPERATIONS.md)

## Online room regression

With the game and a signaling service running, use `bun run test:party` to open isolated browser sessions for two-, three- and four-player runs. The checks cover room capacity, ready gating, late joins, video playback, casting, leaving, synchronized pause and host shutdown. Set `PARTY_TEST_URL` to the served game URL, including its base path. The default browser is Chromium. Set `PARTY_BROWSER=firefox` for Firefox, `PARTY_BROWSER_PATH` for an installed executable, or `PARTY_HEADED=1` for a visible display. Install the matching browser with `bunx playwright install chromium` or `bunx playwright install firefox`.

## Tutorial and layouts

With a production build served, run the following commands. Use the full URL including the Pages base path when testing a static export.

```sh
bunx playwright install chromium
TUTORIAL_TEST_URL=http://localhost:3000/Archmage/ bun run test:tutorial
```

Set `TUTORIAL_BROWSER_PATH` to use an installed Chromium executable. The test opens fresh keyboard and touch sessions, checks nine menu sizes, uses real input events to complete all four steps and checks the HUD columns after wave one starts. See the [wireframes](../docs/WIREFRAMES.md) for the expected layout.

## Trials, context recovery and timing

Serve the Pages build on `http://127.0.0.1:4173/Archmage/` as described in [Operations](../docs/OPERATIONS.md). The smoke test uses Chromium. Set `TUTORIAL_BROWSER_PATH` to a local executable if needed. For a different server, set `TUTORIAL_TEST_URL`.

```sh
bun scripts/validate-trials.ts
node scripts/check-trials.mjs
CROWD_SOAK=1 bun scripts/validate-enemy-motion.ts
SOAK_SECONDS=15 node scripts/check-trials.mjs
PERF_CLASS=integrated PERF_GPU=native SOAK_SECONDS=1800 node scripts/check-trials.mjs
```

The first browser run verifies target selection, pack limits, weekly seed selection, equipping, moving, blinking, pausing, swapping and returning with unchanged progression. The crowd run simulates 108,000 fixed steps with all 35 species, obstacles and a moving player. It measures CPU update time without rendering. Positive `SOAK_SECONDS` also forces WebGL context loss, restores the scene and reports animation frame intervals in milliseconds. The default renderer is SwiftShader. Native mode needs a working desktop and GPU. Check the reported renderer before accepting the device classification.

Repeat the half-hour run on low-end, integrated and discrete graphics with an otherwise idle machine. Record renderer, resolution, quality, seed, input method, frame count and p50/p95. Compare to a baseline on the same device. Also run the separate four-player release check in [the combat plan](../docs/COMBAT-PLAN.md). A solo browser result cannot establish streaming performance.

## Candidate regression checks

- `validate-routes.ts` runs a classic fixture plus 100 v2 and 1,000 v3 seeds over three acts. It compares both quality settings on the first 100 seeds of each version. It checks collision-free paths from fractional spawns to a reachable grid cell.
- `validate-trials.ts` exercises merged casting, a tap released between frames, cooldown expiry, Surge, slot swaps, and the 1.5 second resonance boundary. The 30, 60 and 120 Hz cases simulate input slices and make no GPU performance claims.
- `check-trials.mjs` starts from one known enemy in isolated storage. It checks the Codex return path and English to Spanish switching before a training run.
- `check-party.mjs` opens both rosters, checks the guest stick and directional alternative where supported, interrupts video and checks cancellation of the host end action.
- `check-offline.mjs` verifies the diagnostic download byte for byte before exercising the independent save backup and offline cache.

Run the graphics-heavy browser suites sequentially on a software renderer. Use the [encounter drills](../docs/ENCOUNTERS.md) for visual and human reaction checks.

### Comparing an older build

Serve each export under the same path. Run one browser at a time on an idle machine. The comparison path requires a positive duration. It uses only shared Trial controls so a past export can use the current harness. Regular CI continues to exercise the full profile, Codex, language and diagnostics flow.

```sh
PERF_COMPARE=1 SOAK_SECONDS=60 PERF_REVISION=fb58707 \
  TUTORIAL_TEST_URL=http://127.0.0.1:4174/Archmage/ node scripts/check-trials.mjs
PERF_COMPARE=1 SOAK_SECONDS=60 PERF_REVISION="$(git rev-parse --short HEAD)" \
  TUTORIAL_TEST_URL=http://127.0.0.1:4173/Archmage/ node scripts/check-trials.mjs
```

Compare matching seed, browser, viewport and renderer values only. Play to HUD includes the first render. Frame intervals start after forced WebGL restoration. The full p95 includes early stalls. The warm p95 excludes the first ten samples. The ten-second segments group frames by start time. Drawing-buffer dimensions are in pixels and show resolution changes. They do not measure the physical display or GPU memory.

If one run is slower, reverse the order, use longer samples and check the individual time segments. Inspect the target device before changing visual quality based on a software renderer.
