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
