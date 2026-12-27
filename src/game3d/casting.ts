import type { ElementId } from "./content";

// KayKit Adventurers, original names. Reuse the same rig for all seats.
export const gestures = {
  fire: "Spellcast_Shoot",
  ice: "Throw",
  lightning: "Spellcast_Shoot",
  earth: "Spellcast_Raise",
  shadow: "Spellcast_Long",
  light: "Spellcast_Shoot",
  time: "Spellcast_Long",
  void: "Spellcast_Raise",
  arcane: "Throw",
  blood: "Spellcast_Shoot",
  nature: "Throw",
  wind: "Spellcast_Long",
  sonic: "Spellcast_Raise",
} as const satisfies Record<ElementId, string>;
