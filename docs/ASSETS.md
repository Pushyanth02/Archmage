# Archmage combat art

## The bestiary

All 35 standard enemies and five bosses use the original CC0 animation frames. The Nightfiend, Chaos Knight, Fire Wyrm and Onyx Scorpion retain the original save identifiers for the Ghoul, Rust Knight, Fire Imp and Skitter. No private art imports are needed. Atlas and Codex preview filenames stay stable for those four roles.

## Public assets

The [manifest](../public/assets/manifests/assets.json) records provenance and file hashes. The following imports are [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

| Creator and source | In-game use |
|---|---|
| Counterplay Games · [OpenDuelyst](https://github.com/open-duelyst/duelyst/tree/df697549cad25dae6f7a2a863989e2e380841a5b/app/resources/units) · [license](https://github.com/open-duelyst/duelyst/blob/df697549cad25dae6f7a2a863989e2e380841a5b/LICENSE) | 40 sets of frames repacked from PNG and plist. The Codex enemy portraits use their idle frames. |
| Counterplay Games · [OpenDuelyst profiles](https://github.com/open-duelyst/duelyst/tree/df697549cad25dae6f7a2a863989e2e380841a5b/app/resources/profile_icons) | Six 200 px class avatars, stored as PNG. |
| Counterplay Games · [OpenDuelyst interface art](https://github.com/open-duelyst/duelyst/tree/df697549cad25dae6f7a2a863989e2e380841a5b/app/resources) | 23 icons for spell schools, actions, vitals, currencies and collections. The manifest lists each original file and the selected frame for sprite sheets. Archmage applies its own school colors and octagonal borders in the Codex. |
| Kay Lousberg · [KayKit Adventurers](https://kaylousberg.itch.io/kaykit-adventurers) | Mage, staff and animation clips from the creator’s repository |
| Kenney · [Graveyard Kit](https://opengameart.org/content/graveyard-kit) | Seven obstacles along the new routes |
| Kronbits · [Particle Pack](https://kronbits.itch.io/particle-pack) | Flare, glow and rays |
| Kenney · [Particle Pack](https://opengameart.org/content/particle-pack-80-sprites) | Crescent and ripple |

The Kenney props and five particle sprites come from the project's earlier collection of CC0 downloads. Existing interface illustrations, mage fallback sheets and other game artwork retain their original credits.

## Review before shipping

Run `bun scripts/validate-assets.ts` and `bun scripts/validate-rigs.ts`. Check both facings, grounded feet, frame transitions and death cleanup. Compare the Codex and actual opponents at low and high graphics quality. Check the first wave and boss warning lanes over guest video. Confirm the Pages export boots under `/Archmage/` and plays offline without contacting an asset host.
