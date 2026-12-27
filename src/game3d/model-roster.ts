export const strikes = { mage: "Spellcast_Shoot" };
export type Character = keyof typeof strikes;
export const props = [
  "terrain-tomb",
  "terrain-cross",
  "terrain-tree",
  "terrain-crypt",
  "terrain-sarcophagus",
  "terrain-pillar",
  "terrain-lantern",
] as const;
