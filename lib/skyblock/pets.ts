import data from "../data/pets.json";

/**
 * Pet level from pet XP. The tables are the game's, bundled from the
 * NotEnoughUpdates data repo: one shared list of XP steps, entered at a
 * different point for each rarity, plus a few pets with their own rules.
 */

interface Custom {
  /** Type 1 adds further steps after level 100 (the dragons that go to 200). */
  type?: number;
  pet_levels?: number[];
  max_level?: number;
  rarity_offset?: Record<string, number>;
  xp_multiplier?: number;
}

const LEVELS = data.levels as number[];
const OFFSET = data.rarityOffset as Record<string, number>;
const CUSTOM = data.custom as Record<string, Custom>;

export interface PetLevel {
  level: number;
  maxLevel: number;
}

export function petLevel(type: string, tier: string, exp: number): PetLevel {
  const custom = CUSTOM[type] ?? {};
  const offset = custom.rarity_offset?.[tier] ?? OFFSET[tier] ?? 0;
  // 99 steps take a pet from level 1 to 100.
  const steps = [...LEVELS.slice(offset, offset + 99), ...(custom.type === 1 ? custom.pet_levels ?? [] : [])];
  const maxLevel = custom.max_level ?? 100;
  let remaining = Math.max(0, exp || 0) * (custom.xp_multiplier ?? 1);
  let level = 1;
  for (const step of steps) {
    if (level >= maxLevel || remaining < step) break;
    remaining -= step;
    level++;
  }
  return { level, maxLevel };
}
