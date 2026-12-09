# Archmage: Riftbound

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/battlefield.jpg">
  <img src="docs/media/battlefield.gif" width="800" alt="A staff-wielding apprentice casts across a ruined grove as the Bone Regent closes in.">
</picture>

Guide a young mage through fifty waves of a seeded, dark-fantasy roguelite. Bind three of thirteen elements, combine them into resonances, and face a tyrant every tenth wave. Survive the fifth tyrant to enter the Endless Echo. The game runs in a browser and saves progress on the device.

[Play the Pages build](https://pushyanth02.github.io/Archmage/) · [Patch notes](CHANGELOG.md) · [Still image](docs/media/battlefield.jpg)

## Patch notes · v3.3.0 · The Living Battlefield

December 9, 2026

- **Spellcraft.** Ice shards pierce a lane, arcane seekers curve toward targets, and a lobbed spore pod opens into a damaging cloud where it lands. Each of the thirteen elements has its own illustrated icon and cast sound. Trails follow the projectile and impact effects appear at the hit.
- **The apprentice.** A boy in a crooked hat, short tunic and boots carries his crystal staff into the arena. His head, legs and arms move independently. Watch his staff arm as he switches from a lance thrust to a field cast. His six class portraits come from the playable model.
- **The grove.** Stone gateways, braziers and crystal pillars rise above the painted floor. Shadows ground the larger forms on supported quality settings. The camera leads movement and aim and widens the view for tyrants. Reduced motion keeps the follow view steady.
- **Presentation.** New title and share artwork depict the apprentice above the ruined grove. The animation above is a capture of the renderer using a staged Bone Regent encounter.

[Full patch history](CHANGELOG.md) · [Combat design](docs/DESIGN.md)

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Move and aim | WASD and pointer |
| Cast or volley | Hold left or right mouse button |
| Change spell slot | 1, 2, 3 or Q/E |
| Blink or surge | Space or F |
| Pause | P or Escape |

Touch offers twin-thumb controls, a left-handed layout and one-thumb casting. Gamepads use sticks, triggers and face buttons. Open **Codex → Controls** for the full bindings.

## Run locally

Use Bun and a browser with WebGL 2.

```sh
bun install
bun run dev
```

Open `http://localhost:3000`.

## Inside the game

Three.js handles the perspective camera, articulated mage, illustrated enemy atlases and pooled effects. A fixed-step simulation drives combat. React renders the HUD and menus, and Web Audio synthesizes combat sounds and music. Seeds govern terrain and boss order. Progress and settings use browser storage.

[Build and verification](docs/OPERATIONS.md) · [Documentation](docs/README.md) · [Art credits](public/assets/manifests/assets.json) · [MIT license](LICENSE)
