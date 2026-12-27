# Archmage combat art

## Tiny RPG by Zerie

The two free editions supply four characters. The remaining roles use animated pixel art from Counterplay Games. Every enemy has idle, walk, attack, hit and death frames. Boss wind-ups follow the existing combat clock. Changing the art does not change collision or damage.

| Source | Character | Encounter |
|---|---|---|
| [Pack 01 v2.0](https://zerie.itch.io/tiny-rpg-character-asset-pack) | Orc | Ghoul |
| Pack 01 | Soldier | Rust Knight |
| [Pack 02 v1.01](https://zerie.itch.io/tiny-rpg-character-asset-pack-02) | Demon A | Fire Imp |
| Pack 02 | Blood Monster A | Skitter |

Zerie allows personal and commercial video game use and edits. Redistribution, resale and re-upload of the original or modified assets are prohibited. The creator also prohibits AI training and NFT use. Keep the archives, sheets and intermediate files private. Only distribute the compiled game. The repository's MIT license does not cover Zerie's work.

### Building locally

After installing dependencies, run the following from the project root. The importer uses Python 3, Node, Sharp and the system unzip command. It requests only the two free uploads and verifies the archive hashes before reading their PNGs. No account, payment or token is needed.

```sh
python3 scripts/fetch-zerie.py
bun scripts/validate-rigs.ts
bun run dev
```

If itch.io is unavailable, use free ZIPs downloaded from the links above.

```sh
node scripts/import-zerie.mjs "/path/to/pack-01.zip" "/path/to/pack-02.zip"
```

Both methods pack the original animation strips and idle portraits in the ignored file `.zerie.local.json`. Restart the dev server or rebuild to pick up changes. A clean checkout without that file has a complete CC0 enemy roster. The Pages workflow imports Zerie before building. To skip this step and use the CC0 alternatives, set the Actions variable `ZERIE_PACKS` to `off` and rebuild from a clean checkout. If the author changes an archive, review the new license, exact files and cell sizes before changing the pinned upload and checksum.

## Public assets

The [manifest](../public/assets/manifests/assets.json) records provenance and file hashes. The following imports are [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

| Creator and source | In-game use |
|---|---|
| Counterplay Games · [OpenDuelyst](https://github.com/open-duelyst/duelyst/tree/df697549cad25dae6f7a2a863989e2e380841a5b/app/resources/units) · [license](https://github.com/open-duelyst/duelyst/blob/df697549cad25dae6f7a2a863989e2e380841a5b/LICENSE) | 24 sets of frames repacked from PNG and plist, including four alternatives. The Codex portraits use their idle frames. |
| Kay Lousberg · [KayKit Adventurers](https://kaylousberg.itch.io/kaykit-adventurers) | Mage, staff and animation clips from the creator’s repository |
| Kenney · [Graveyard Kit](https://opengameart.org/content/graveyard-kit) | Seven obstacles along the new routes |
| Kronbits · [Particle Pack](https://kronbits.itch.io/particle-pack) | Flare, glow and rays |
| Kenney · [Particle Pack](https://opengameart.org/content/particle-pack-80-sprites) | Crescent and ripple |

The Kenney props and five particle sprites come from the project's earlier collection of CC0 downloads. Existing interface illustrations, mage fallback sheets and other game artwork retain their original credits.

## Review before shipping

Run `bun scripts/validate-assets.ts` and `bun scripts/validate-rigs.ts` before and after importing. Check both facings, grounded feet, frame transitions and death cleanup. Compare the Codex and actual opponents at low and high graphics quality. Check the first wave and boss warning lanes over guest video. Confirm the Pages export boots under `/Archmage/` and plays offline without contacting an asset host.
