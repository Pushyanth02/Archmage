# Astral Citadel wireframes

[Open the full-size vector board](media/citadel-wireframes.svg)

![Desktop and phone menus, combat HUD, touch lesson, and the three player paths](media/citadel-wireframes.svg)

## From the menu to wave one

| Entry | Player action | Game response |
| --- | --- | --- |
| Play | Keep, edit or reroll the seed, then select Play | Start solo with Ember, Frost and Bolt. Queue a fresh seed for the next run. |
| Online Party | Host for two, three or four players, or join by code or link | Wait for each guest to ready up. The host starts the shared run. |
| Tutorial | Start the lesson, then move, cast, change elements and blink | Advance on game actions. Skip or finish to start wave one with the chosen seed. |
| Collections | Open Vault, Runes or Codex | Review upgrades, spell combinations, opponents, controls and patch notes. Close to return to the menu. |

The center of the combat view stays open for the apprentice and enemy attacks. The cyan circle under the player turns gold during Surge. The selected spell has a second inset border, a larger card and a name. Shading and remaining seconds show cooldowns. A short Weave meter marks the chance to combine elements.

## Layout rules

Measurements use CSS pixels. The [citadel styles](../src/app/citadel.css) refine the [shared controls and HUD](../src/app/globals.css). Width and height rules can apply together.

| Viewport or mode | Menu | In combat |
| --- | --- | --- |
| Wide, 1100 px and above | Left action column, illustration on the right, seed above the footer | Full vitals, centered wave and boss, score and goals at right |
| 640–1099 px | Menu column changes at 1023 px | Vitals use 28vw, wave and boss 37vw, score 21vw. The biome label collapses through 850 px. |
| Portrait at 700 px or less, or aspect ratio at most 4∶5 | Stack the illustration, title, actions, collections and seed. Allow vertical scrolling on short screens. | Auto immersive requests landscape on touch devices at combat entry. With it disabled, narrow portrait raises the spell row above the thumb controls. |
| Landscape at most 590 px tall | Short title, tighter gaps and no decorative crest | Below 640 px wide, the wave and boss panels share a 36vw column. |
| Touch landscape at most 460 px tall | Same short menu | Hide keyboard hints, duplicate utility cards, map and goals. Keep the three spells between the thumb zones. |
| Landscape at most 430 / 360 px tall | Same short menu | HUD zoom changes to 84% / 72%. Touch controls retain their own sizing. |
| Lesson at most 1090 px wide or 600 px tall | Open the introduction as a scrollable dialog | Dock instructions at top right. In portrait up to 590 px wide place them below vitals. |

## Practice and accessibility

The knight stays still and takes real spell impacts. Aether refills continuously. The wave clock waits during practice. Training discoveries and rewards stay out of the save. The same controls work after training. The lesson can be replayed from the menu.

Instructions change for keyboard, touch and gamepad. A polite live region announces the current step. The touch layout supports mirrored controls and one-thumb aim. The menu and touch controls respect safe-area insets. Reduced motion stops decorative title particles and suppresses the rotating ground seals.

## Regression checks

Run [the tutorial browser test](../scripts/README.md#tutorial-and-layouts) against a served build. It covers 320×568, 390×844, 640×360, 844×390, 768×1024, 1024×768, 1280×720 and 1440×900. Check camera framing, long names, touch ergonomics and contrast separately on real devices.
