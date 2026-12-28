# Contributing to Archmage

For a bug, use the [bug report](.github/ISSUE_TEMPLATE/bug_report.md). Include the exact seed, mode, wave, spell slots in order, input method, device and browser. For a feature, use the [feature request](.github/ISSUE_TEMPLATE/feature_request.md). Keep room codes, credentials and save data out of screenshots.

## Reproduce a fight

1. Choose a fresh save slot. Record the game version, graphics preset, viewport and whether reduced effects are active. Use the title screen to enter a seed.
2. Compare `v2-rune-1007` (Broken Causeway), `v2-rune-1002` (Ring of Courtyards), `v2-rune-1000` (Split Grove) and `rune-1234` (legacy terrain).
3. Use Trials → Training room and pick the same target in each run. Start with Ember, Frost and Bolt. Cast just inside range, behind cover, while moving and after a blink. Repeat with Fateweaver off and on. In a normal run, verify the unlock wave and spawn budget.
4. Record expected vs observed damage, cooldown, counterplay, movement and any console errors. Compare a low and a high quality preset. Repeat multiplayer changes in host and guest seats.

## Spell design proposal

Supply a stable ID, element, player problem, targeting rule, interrupt window, release frame and recovery. State the cost, cooldown, range, damage formula, target cap and status duration. Define behavior for merged slots, evolutions, resonance, surge, invulnerable targets and death before release. Give the warning, impact and audio cues, a reduced-motion alternative and a non-color cue. Name any new RNG stream and save migration. Include a test for each boundary, a balance knob and a rollback plan. A purely visual update must leave damage timing and seeded outcomes unchanged.

## Art and audio review

- Record the author, exact source URL and revision, download date, file paths and license. Retain attribution and license notices. Verify permission to modify, ship in a game and redistribute source assets in a public repository.
- Use actual free game assets. Keep restricted source files and unlicensed exports out of Git. Document frame extraction, crops, pivot, facing, alpha, dimensions and animation timings. Check idle, locomotion, attack, hurt, defeat and Codex preview at gameplay scale.
- Update [credits](docs/ASSETS.md), the manifest and file hashes. Check mute, simultaneous sounds, reduced flashes and pooled effect cleanup. Run the [verification suite](scripts/README.md) and both [production builds](docs/OPERATIONS.md).
