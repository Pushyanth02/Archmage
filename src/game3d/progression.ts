import type { MetaSave } from "./content";

type LevelStats = Pick<MetaSave, "totalKills" | "bestWave" | "combosFound" | "victories" | "runs">;

export function levelProgress(meta: LevelStats) {
  const total = meta.totalKills * 2 + meta.bestWave * 30 +
    meta.combosFound.length * 120 + meta.victories * 800 + meta.runs * 40;
  const earned = total % 1000;
  return { level: Math.floor(total / 1000) + 1, percent: earned / 10, remaining: 1000 - earned };
}
