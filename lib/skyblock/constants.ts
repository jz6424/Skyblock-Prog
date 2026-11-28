/**
 * XP tables and static game constants.
 *
 * Skill tables are also published live at
 * https://api.hypixel.net/v2/resources/skyblock/skills (no key needed); these
 * bundled copies are the fallback so the site works offline and in demo mode.
 */

/** XP needed to go from level n-1 to level n, levels 1..60. */
export const SKILL_XP_STEPS: readonly number[] = [
  50, 125, 200, 300, 500, 750, 1000, 1500, 2000, 3500, 5000, 7500, 10000,
  15000, 20000, 30000, 50000, 75000, 100000, 200000, 300000, 400000, 500000,
  600000, 700000, 800000, 900000, 1000000, 1100000, 1200000, 1300000, 1400000,
  1500000, 1600000, 1700000, 1800000, 1900000, 2000000, 2100000, 2200000,
  2300000, 2400000, 2500000, 2600000, 2750000, 2900000, 3100000, 3400000,
  3700000, 4000000, 4300000, 4600000, 4900000, 5200000, 5500000, 5800000,
  6100000, 6400000, 6700000, 7000000,
];

export const RUNECRAFTING_XP_STEPS: readonly number[] = [
  50, 100, 125, 160, 200, 250, 315, 400, 500, 625, 785, 1000, 1250, 1600, 2000,
  2465, 3125, 4000, 5000, 6200, 7800, 9800, 12200, 15300, 19050,
];

export const SOCIAL_XP_STEPS: readonly number[] = [
  50, 100, 150, 250, 500, 750, 1000, 1250, 1500, 2000, 2500, 3000, 3750, 4500,
  6000, 8000, 10000, 12500, 15000, 20000, 25000, 30000, 35000, 40000, 50000,
];

/** Catacombs and dungeon class levels 1..50. */
export const DUNGEON_XP_STEPS: readonly number[] = [
  50, 75, 110, 160, 230, 330, 470, 670, 950, 1340, 1890, 2665, 3760, 5260,
  7380, 10300, 14400, 20000, 27600, 38000, 52500, 71500, 97000, 132000, 180000,
  243000, 328000, 445000, 600000, 800000, 1065000, 1410000, 1900000, 2500000,
  3300000, 4300000, 5600000, 7200000, 9200000, 12000000, 15000000, 19000000,
  24000000, 30000000, 38000000, 48000000, 60000000, 75000000, 93000000,
  116250000,
];

/** Garden levels 1..15 (level 1 is free). */
export const GARDEN_XP_STEPS: readonly number[] = [
  0, 70, 70, 140, 240, 600, 1500, 2000, 2500, 3000, 10000, 10000, 10000, 10000, 10000,
];

/** Heart of the Forest tiers 1..7 (tier 1 is free). */
export const HOTF_XP_STEPS: readonly number[] = [0, 3000, 9000, 25000, 60000, 100000, 150000];

/** Kuudra tier keys in `kuudra_completed_tiers`, lowest first. */
export const KUUDRA_TIERS = ["none", "hot", "burning", "fiery", "infernal"] as const;
export const KUUDRA_TIER_NAMES = ["Basic", "Hot", "Burning", "Fiery", "Infernal"] as const;

/** Heart of the Mountain tiers 1..10 (tier 1 is free). */
export const HOTM_XP_STEPS: readonly number[] = [
  0, 3000, 9000, 25000, 60000, 100000, 150000, 210000, 290000, 400000,
];

export type SkillId =
  | "farming"
  | "mining"
  | "combat"
  | "foraging"
  | "fishing"
  | "enchanting"
  | "alchemy"
  | "taming"
  | "carpentry"
  | "hunting"
  | "runecrafting"
  | "social";

export interface SkillDef {
  id: SkillId;
  name: string;
  /** Key inside `player_data.experience`. */
  apiKey: string;
  maxLevel: number;
  steps: readonly number[];
  /** Cosmetic skills don't count toward skill average. */
  cosmetic?: boolean;
}

export const SKILLS: readonly SkillDef[] = [
  { id: "farming", name: "Farming", apiKey: "SKILL_FARMING", maxLevel: 60, steps: SKILL_XP_STEPS },
  { id: "mining", name: "Mining", apiKey: "SKILL_MINING", maxLevel: 60, steps: SKILL_XP_STEPS },
  { id: "combat", name: "Combat", apiKey: "SKILL_COMBAT", maxLevel: 60, steps: SKILL_XP_STEPS },
  { id: "foraging", name: "Foraging", apiKey: "SKILL_FORAGING", maxLevel: 54, steps: SKILL_XP_STEPS },
  { id: "fishing", name: "Fishing", apiKey: "SKILL_FISHING", maxLevel: 50, steps: SKILL_XP_STEPS },
  { id: "enchanting", name: "Enchanting", apiKey: "SKILL_ENCHANTING", maxLevel: 60, steps: SKILL_XP_STEPS },
  { id: "alchemy", name: "Alchemy", apiKey: "SKILL_ALCHEMY", maxLevel: 50, steps: SKILL_XP_STEPS },
  { id: "taming", name: "Taming", apiKey: "SKILL_TAMING", maxLevel: 60, steps: SKILL_XP_STEPS },
  { id: "carpentry", name: "Carpentry", apiKey: "SKILL_CARPENTRY", maxLevel: 50, steps: SKILL_XP_STEPS },
  { id: "hunting", name: "Hunting", apiKey: "SKILL_HUNTING", maxLevel: 50, steps: SKILL_XP_STEPS },
  { id: "runecrafting", name: "Runecrafting", apiKey: "SKILL_RUNECRAFTING", maxLevel: 25, steps: RUNECRAFTING_XP_STEPS, cosmetic: true },
  { id: "social", name: "Social", apiKey: "SKILL_SOCIAL", maxLevel: 25, steps: SOCIAL_XP_STEPS, cosmetic: true },
];

export type SlayerId = "zombie" | "spider" | "wolf" | "enderman" | "blaze" | "vampire";

export interface SlayerDef {
  id: SlayerId;
  name: string;
  /** Cumulative XP needed for levels 1..n. */
  thresholds: readonly number[];
}

const STANDARD_SLAYER = [10, 30, 250, 1500, 5000, 20000, 100000, 400000, 1000000];

export const SLAYERS: readonly SlayerDef[] = [
  { id: "zombie", name: "Revenant Horror", thresholds: [5, 15, 200, 1000, 5000, 20000, 100000, 400000, 1000000] },
  { id: "spider", name: "Tarantula Broodfather", thresholds: [5, 25, 200, 1000, 5000, 20000, 100000, 400000, 1000000] },
  { id: "wolf", name: "Sven Packmaster", thresholds: STANDARD_SLAYER },
  { id: "enderman", name: "Voidgloom Seraph", thresholds: STANDARD_SLAYER },
  { id: "blaze", name: "Inferno Demonlord", thresholds: STANDARD_SLAYER },
  { id: "vampire", name: "Riftstalker Bloodfiend", thresholds: [20, 75, 240, 840, 2400] },
];

export const DUNGEON_CLASSES = ["healer", "mage", "berserk", "archer", "tank"] as const;
export type DungeonClass = (typeof DUNGEON_CLASSES)[number];

export const SKYBLOCK_XP_PER_LEVEL = 100;

export interface LevelInfo {
  level: number;
  maxLevel: number;
  /** XP into the current level. */
  current: number;
  /** XP the current level needs in total; 0 when maxed. */
  needed: number;
  /** Level plus fractional progress, capped at maxLevel. */
  exact: number;
  totalXp: number;
}

/** Resolve a level from total XP and a per-level step table. */
export function levelFromSteps(
  totalXp: number,
  steps: readonly number[],
  maxLevel = steps.length,
): LevelInfo {
  let remaining = Math.max(0, totalXp || 0);
  let level = 0;
  const cap = Math.min(maxLevel, steps.length);
  while (level < cap && remaining >= steps[level]) {
    remaining -= steps[level];
    level++;
  }
  const needed = level < cap ? steps[level] : 0;
  return {
    level,
    maxLevel: cap,
    current: needed ? remaining : 0,
    needed,
    exact: needed ? level + remaining / needed : level,
    totalXp: Math.max(0, totalXp || 0),
  };
}

/** Resolve a level from total XP and cumulative thresholds. */
export function levelFromThresholds(totalXp: number, thresholds: readonly number[]): LevelInfo {
  const xp = Math.max(0, totalXp || 0);
  let level = 0;
  while (level < thresholds.length && xp >= thresholds[level]) level++;
  const prev = level > 0 ? thresholds[level - 1] : 0;
  const next = level < thresholds.length ? thresholds[level] : 0;
  return {
    level,
    maxLevel: thresholds.length,
    current: next ? xp - prev : 0,
    needed: next ? next - prev : 0,
    exact: next ? level + (xp - prev) / (next - prev) : level,
    totalXp: xp,
  };
}
