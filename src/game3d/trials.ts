import {
  SPELL_ORDER,
  STARTER_SPELLS,
  evolvedSpellDef,
  type ElementId,
} from "./content";
export type Mode =
  | "standard"
  | "training"
  | "rush"
  | "glass"
  | "grounded"
  | "single"
  | "resonance"
  | "custom";
export const modes: Record<Mode, string> = {
  standard: "Adventure",
  training: "Training room",
  rush: "Boss rush",
  glass: "Glass mage",
  grounded: "No blink",
  single: "Single element",
  resonance: "Resonance only",
  custom: "Data pack",
};
export const descriptions: Record<Mode, string> = {
  standard: "Start with three discovered elements. Earn normal rewards.",
  training:
    "Practice against a chosen enemy or discovered tyrant. Health and aether refill. No progression.",
  rush: "Fight discovered tyrants in succession with a fresh heal between fights.",
  glass: "Half health, double spell damage. Survive with movement.",
  grounded: "Blink is disabled. Plan an escape route before you cast.",
  single:
    "Only the first equipped element is available. No volley or spell drops.",
  resonance:
    "Only a two-element resonance can hurt a foe. Alternate spells within 1.5 seconds.",
  custom: "Play a local numeric ruleset. Custom runs cannot earn progression.",
};
export type Pack = {
  version: 1;
  health: number;
  speed: number;
  damage: number;
};
export function readPack(text: string): Pack {
  if (new TextEncoder().encode(text).length > 2048)
    throw Error("Maximum file size is 2 KB.");
  const p = JSON.parse(text);
  if (
    !p ||
    p.version !== 1 ||
    Object.keys(p).length !== 4 ||
    !["health", "speed", "damage"].every(
      (k) =>
        Object.hasOwn(p, k) &&
        typeof p[k] === "number" &&
        p[k] >= 0.5 &&
        p[k] <= 2,
    )
  )
    throw Error(
      "Use version 1 and only health, speed and damage from 0.5 to 2.",
    );
  return { version: 1, health: p.health, speed: p.speed, damage: p.damage };
}
export const links = [
  {
    id: "ember",
    name: "Backdraft",
    keys: ["power", "haste"],
    text: "Resonances refund 12 aether.",
  },
  {
    id: "mist",
    name: "Mist step",
    keys: ["focus", "swift"],
    text: "Blink restores 15 aether.",
  },
  {
    id: "oak",
    name: "Ironwood",
    keys: ["vitality", "ward"],
    text: "Heal 8 HP after each wave.",
  },
];
export const controls = {
  w: "Up",
  s: "Down",
  a: "Left",
  d: "Right",
  " ": "Blink",
  f: "Surge",
  q: "Previous",
  e: "Next",
  "1": "Slot 1",
  "2": "Slot 2",
  "3": "Slot 3",
  p: "Pause",
  c: "Cast",
  v: "Volley",
};
export const prefs = {
  keys: Object.fromEntries(Object.keys(controls).map((k) => [k, k])) as Record<
    string,
    string
  >,
  deadzone: 0.18,
  toggle: false,
  preview: true,
  inset: 16,
  gap: 12,
  scale: 100,
  cadence: 0,
  language: "en",
};
const key = "archmage.controls.v1";
export function loadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!p) return prefs;
    const safe = { ...prefs };
    for (const [name, lo, hi] of [
      ["deadzone", 0.05, 0.5],
      ["scale", 90, 125],
      ["gap", 6, 18],
      ["inset", 8, 28],
      ["cadence", 0, 15],
    ] as const) {
      if (typeof p[name] === "number")
        safe[name] = Math.max(lo, Math.min(hi, p[name]));
    }
    safe.preview = p.preview !== false;
    safe.toggle = p.toggle === true;
    safe.language = p.language === "es" ? "es" : "en";
    const values = Object.keys(controls).map((k) => p.keys?.[k]);
    if (
      values.every(
        (k) => typeof k === "string" && /^[a-z0-9 ]$/.test(k) && k !== "m",
      ) &&
      new Set(values).size === values.length
    )
      safe.keys = p.keys;
    return safe;
  } catch {
    return prefs;
  }
}
export function savePrefs(p: typeof prefs) {
  try {
    localStorage.setItem(key, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}
export function mapKey(k: string, p: typeof prefs) {
  const found = Object.keys(controls).find((action) => p.keys[action] === k);
  return found ?? (Object.hasOwn(controls, k) ? "" : k);
}
export function weeklySeed(date = new Date()) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return "v2-week-" + d.toISOString().slice(0, 10);
}
export type TrialEntry = { target: string } | { tab: "inputs" | "kit" };

export function practiceTarget(target: string, seenBosses: string[], enemies: readonly string[], bosses: readonly string[]) {
  return enemies.includes(target) || (bosses.includes(target) && seenBosses.includes(target)) ? target : null;
}

export interface Trial {
  mode: Mode;
  loadout: ElementId[];
  target: string;
  bosses: string[];
  assist: boolean;
  pack?: Pack;
  slot: number;
  relics: Record<string, number>;
}
export function trialDefaults(): Trial {
  return {
    mode: "standard",
    loadout: [...STARTER_SPELLS],
    target: "goblin",
    bosses: [],
    assist: false,
    slot: 0,
    relics: {},
  };
}
export function scoreKey(mode: Mode, seed: string) {
  return mode === "standard" && /^v2-(day|week)-\d{4}-\d{2}-\d{2}$/.test(seed)
    ? seed
    : mode;
}
export function records(slot: number): Record<string, number> {
  try {
    const data = JSON.parse(
      localStorage.getItem("archmage.bests." + slot) ?? "{}",
    );
    return Object.fromEntries(
      Object.entries(data).filter(
        ([id, v]) =>
          (Object.hasOwn(modes, id) ||
            /^v2-(day|week)-\d{4}-\d{2}-\d{2}$/.test(id)) &&
          Number.isSafeInteger(v) &&
          Number(v) >= 0,
      ),
    ) as Record<string, number>;
  } catch {
    return {};
  }
}
export function recordBest(slot: number, id: string, score: number) {
  if (id === "training" || id === "custom") return;
  const data = records(slot);
  if ((data[id] ?? -1) >= score) return;
  data[id] = score;
  const dates = Object.keys(data)
    .filter((k) => k.startsWith("v2-"))
    .sort((a, b) => a.slice(-10).localeCompare(b.slice(-10)));
  while (dates.length > 32) delete data[dates.shift()!];
  try {
    localStorage.setItem("archmage.bests." + slot, JSON.stringify(data));
  } catch {
    /* Storage is optional. */
  }
}
export type Slot = string | { merged: string[] } | null;
export function slotStats(slot: Slot, evolved: Record<string, string> = {}) {
  const parts = slot ? (typeof slot === "string" ? [slot] : slot.merged) : [];
  let mana = 0,
    cd = 0;
  for (const id of parts) {
    const def = evolvedSpellDef(id as ElementId, evolved[id]);
    mana += def.manaCost;
    cd = Math.max(cd, def.cooldown);
  }
  return {
    parts,
    mana: mana * (parts.length > 1 ? 0.72 : 1),
    cd: cd * (parts.length > 1 ? 0.8 : 1),
  };
}
export function allowedElements(seen: string[], mode: Mode) {
  return SPELL_ORDER.filter(
    (el) =>
      mode === "training" || STARTER_SPELLS.includes(el) || seen.includes(el),
  );
}
