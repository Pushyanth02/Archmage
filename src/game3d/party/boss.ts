import { bossCue } from "../encounters";
import type { Enemy } from "../sim";

export type BossBar = { name: string; cue: string; percent: number };

export function bossBar(enemy?: Pick<Enemy, "boss" | "hp" | "hpMax"> | null): BossBar | undefined {
  if (!enemy?.boss || enemy.hp <= 0 || enemy.hpMax <= 0) return;
  return {
    name: enemy.boss.def.name,
    cue: bossCue(enemy.boss),
    percent: Math.min(100, Math.ceil(100 * enemy.hp / enemy.hpMax)),
  };
}

export function validBar(value: unknown): value is BossBar {
  if (!value || typeof value !== "object") return false;
  const bar = value as Partial<BossBar>;
  return typeof bar.name === "string" && bar.name.length > 0 && bar.name.length <= 48 &&
    typeof bar.cue === "string" && bar.cue.length <= 48 &&
    typeof bar.percent === "number" && Number.isInteger(bar.percent) && bar.percent >= 0 && bar.percent <= 100;
}
