import type { SkillId, SlayerId } from "../skyblock/constants";
import type { PlayerSnapshot } from "../skyblock/types";

/** Types and requirement helpers shared by the money data and its ranking. */

export type Confidence = "high" | "medium" | "low";

export interface Requirement {
  label: string;
  met: (s: PlayerSnapshot) => boolean | null;
}

/** One way to fill a kit slot: a single item, a 4-piece armor set, or a pet. */
export type KitOption =
  | { kind: "item"; id: string; name: string }
  | { kind: "set"; prefix: string; name: string }
  | { kind: "pet"; type: string; name: string; tiers?: readonly string[]; minLevel?: number };

/** A piece of the setup; any one of the options fills it. */
export interface KitSlot {
  slot: string;
  /** Ordered from the most basic to the best. */
  options: KitOption[];
  /** The options are equals for different classes or tastes, not steps up. */
  sameLevel?: boolean;
  /** Helpful but not needed to start; left out of the basic total. */
  optional?: boolean;
}

export const item = (id: string, name: string): KitOption => ({ kind: "item", id, name });
export const armor = (prefix: string, name: string): KitOption => ({ kind: "set", prefix, name });
const RARITY_ORDER = ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY", "MYTHIC"];
const titleCase = (word: string) => word[0] + word.slice(1).toLowerCase();

/** "Epic or better", "Legendary", "Any rarity": how to say which pet rarities qualify. */
export function rarityLabel(tiers: readonly string[] = ["EPIC", "LEGENDARY", "MYTHIC"]): string {
  const sorted = [...tiers].sort((a, b) => RARITY_ORDER.indexOf(a) - RARITY_ORDER.indexOf(b));
  if (sorted.length >= RARITY_ORDER.length) return "Any rarity";
  if (sorted.length === 1) return titleCase(sorted[0]);
  const reachesTop = sorted[sorted.length - 1] === "MYTHIC";
  const contiguous = sorted.every((tier, index) => RARITY_ORDER.indexOf(tier) === RARITY_ORDER.indexOf(sorted[0]) + index);
  return reachesTop && contiguous ? `${titleCase(sorted[0])} or better` : sorted.map(titleCase).join(" or ");
}

/**
 * A pet option. `species` is the plain name ("Scatha"); the rarity and,
 * when the guide asks for one, the level are added to the label.
 */
export const pet = (type: string, species: string, tiers?: readonly string[], minLevel?: number): KitOption => ({
  kind: "pet",
  type,
  name:
    (rarityLabel(tiers) === "Any rarity" ? `${species} pet, any rarity` : `${rarityLabel(tiers)} ${species} pet`) +
    (minLevel ? `, level ${minLevel}` : ""),
  tiers,
  minLevel,
});

export interface MoneyMethod {
  id: string;
  name: string;
  /** Earliest stage index it suits (0 early .. 4 end). */
  stage: number;
  kind: "active" | "passive" | "flipping";
  /** Coins per hour, in millions. Passive methods are converted from per day. */
  rate: [low: number, high: number];
  /** Setup cost in millions of coins. */
  setup: [low: number, high: number];
  /** True when no source gave a cost and the range is our own estimate. */
  setupEstimated: boolean;
  confidence: Confidence;
  what: string;
  /** A YouTube guide for the method, shown on hover. Found by search and not watched by us. */
  video?: { id: string; title: string };
  /** Only available during an event or a mayor's term, so it can't be relied on for income. */
  eventOnly?: boolean;
  /** The gear the method needs, checked against what the player owns and priced live. */
  kit?: KitSlot[];
  /** Hard gates the API can check. */
  requires: Requirement[];
  /** How to get from nothing to running it, in order. */
  buildUp: string[];
  caveat?: string;
  sources: { label: string; url: string }[];
}

export const skillAt = (skill: SkillId, level: number, name: string): Requirement => ({
  label: `${name} ${level}`,
  met: (s) => (s.skills ? s.skills[skill].level >= level : null),
});
export const hotmAt = (tier: number): Requirement => ({
  label: `Heart of the Mountain ${tier}`,
  met: (s) => s.mining.hotm.level >= tier,
});
export const cataAt = (level: number): Requirement => ({
  label: `Catacombs ${level}`,
  met: (s) => s.dungeons.catacombs.level >= level,
});
export const floorCleared = (floor: number): Requirement => ({
  label: `Floor ${floor} cleared`,
  met: (s) => s.dungeons.highestFloor >= floor,
});
export const masterCleared = (floor: number): Requirement => ({
  label: `Master Mode ${floor} cleared`,
  met: (s) => s.dungeons.highestMasterFloor >= floor,
});
export const kuudraCleared = (tier: number, name: string): Requirement => ({
  label: `${name} Kuudra cleared`,
  met: (s) => s.crimsonIsle.kuudraTier >= tier,
});
export const slayerAt = (boss: SlayerId, level: number, name: string): Requirement => ({
  label: `${name} Slayer ${level}`,
  met: (s) => s.slayers[boss].level >= level,
});
export const sbLevelAt = (level: number): Requirement => ({
  label: `SkyBlock level ${level}`,
  met: (s) => s.skyblockLevel >= level,
});
export const gardenUnlocked: Requirement = { label: "Garden unlocked", met: (s) => s.garden !== null };
export const riftVisited: Requirement = { label: "Rift entered", met: (s) => s.rift.visited };
export const slayerTierKilled = (boss: SlayerId, tier: number, name: string): Requirement => ({
  label: `${name} tier ${tier} killed`,
  met: (s) => s.slayers[boss].highestTierKilled >= tier,
});
export const gardenAt = (level: number): Requirement => ({
  label: `Garden level ${level}`,
  met: (s) => (s.garden ? s.garden.level >= level : false),
});
