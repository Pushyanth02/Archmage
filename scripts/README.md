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
