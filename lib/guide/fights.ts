import { placeLabel, type OwnedItem } from "../skyblock/items";
import type { DungeonClass, SlayerId } from "../skyblock/constants";
import type { PlayerSnapshot } from "../skyblock/types";
import { buildGearAdvice } from "./gear";

/**
 * Weapons made for a specific fight, weakest first. Slayer weapons and their
 * slayer-level requirements come from Hypixel's item data
 * (`/v2/resources/skyblock/items`); dungeon picks follow the wiki's class
 * guides. Vampire slayer weapons live in the Rift inventory, which this
 * site doesn't read.
 */

interface FightWeapon {
  name: string;
  /** Every id listed is needed (Blaze daggers come in pairs). */
  ids: string[];
  requires?: (s: PlayerSnapshot) => string | null;
}

export interface Fight {
  id: string;
  title: string;
  note: string;
  weapons: FightWeapon[];
  /** Only shown once the player can take this fight on. */
  available: (s: PlayerSnapshot) => boolean;
}

const slayerNames: Record<SlayerId, string> = {
  zombie: "Zombie Slayer",
  spider: "Spider Slayer",
  wolf: "Wolf Slayer",
  enderman: "Enderman Slayer",
  blaze: "Blaze Slayer",
  vampire: "Vampire Slayer",
};

const slayer = (boss: SlayerId, level: number) => (s: PlayerSnapshot) =>
  s.slayers[boss].level < level ? `Needs ${slayerNames[boss]} ${level}` : null;
const floor = (n: number) => (s: PlayerSnapshot) =>
  s.dungeons.highestFloor < n ? `Needs a floor ${n} completion` : null;
const master = (n: number) => (s: PlayerSnapshot) =>
  s.dungeons.highestMasterFloor < n ? `Needs a Master Mode ${n} completion` : null;

const bestClass = (s: PlayerSnapshot): DungeonClass =>
  (Object.entries(s.dungeons.classes) as [DungeonClass, { totalXp: number }][]).sort(
    (a, b) => b[1].totalXp - a[1].totalXp,
  )[0][0];
const inDungeons = (s: PlayerSnapshot) => s.dungeons.highestFloor >= 0;

export const FIGHTS: readonly Fight[] = [
  {
    id: "zombie",
    title: "Revenant Horror",
    note: "These swords come from this slayer's own recipes.",
    available: () => true,
    weapons: [
      { name: "Undead Sword", ids: ["UNDEAD_SWORD"] },
      { name: "Revenant Falchion", ids: ["REVENANT_SWORD"], requires: slayer("zombie", 3) },
      { name: "Reaper Falchion", ids: ["REAPER_SWORD"], requires: slayer("zombie", 6) },
      { name: "Halberd of the Shredded", ids: ["AXE_OF_THE_SHREDDED"], requires: slayer("zombie", 8) },
    ],
  },
  {
    id: "spider",
    title: "Tarantula Broodfather",
    note: "These swords come from this slayer's own recipes.",
    available: () => true,
    weapons: [
      { name: "Spider Sword", ids: ["SPIDER_SWORD"] },
      { name: "Recluse Fang", ids: ["RECLUSE_FANG"], requires: slayer("spider", 2) },
      { name: "Scorpion Foil", ids: ["SCORPION_FOIL"], requires: slayer("spider", 6) },
      { name: "Sting", ids: ["STING"], requires: slayer("spider", 8) },
    ],
  },
  {
    id: "wolf",
    title: "Sven Packmaster",
    note: "These swords come from this slayer's own recipes.",
    available: (s) => s.slayers.spider.highestTierKilled >= 2 || s.slayers.wolf.totalXp > 0,
    weapons: [
      { name: "Shaman Sword", ids: ["SHAMAN_SWORD"], requires: slayer("wolf", 3) },
      { name: "Edible Mace", ids: ["EDIBLE_MACE"], requires: slayer("wolf", 5) },
      { name: "Pooch Sword", ids: ["POOCH_SWORD"], requires: slayer("wolf", 6) },
    ],
  },
  {
    id: "enderman",
    title: "Voidgloom Seraph",
    note: "Katanas come from this slayer's own recipes. The wiki's tier 3 setup pairs a Voidedge Katana with Final Destination armor.",
    available: (s) => s.slayers.wolf.highestTierKilled >= 4 || s.slayers.enderman.totalXp > 0,
    weapons: [
      { name: "Voidwalker Katana", ids: ["VOIDWALKER_KATANA"] },
      { name: "Voidedge Katana", ids: ["VOIDEDGE_KATANA"], requires: slayer("enderman", 3) },
      { name: "Vorpal Katana", ids: ["VORPAL_KATANA"], requires: slayer("enderman", 5) },
      { name: "Atomsplit Katana", ids: ["ATOMSPLIT_KATANA"], requires: slayer("enderman", 6) },
    ],
  },
  {
    id: "blaze",
    title: "Inferno Demonlord",
    note: "The boss switches attunement, so you need both daggers of a pair.",
    available: (s) => s.slayers.enderman.highestTierKilled >= 3 || s.slayers.blaze.totalXp > 0,
    weapons: [
      { name: "Firedust and Twilight Daggers", ids: ["FIREDUST_DAGGER", "MAWDUST_DAGGER"], requires: slayer("blaze", 2) },
      { name: "Kindlebane and Mawdredge Daggers", ids: ["BURSTFIRE_DAGGER", "BURSTMAW_DAGGER"], requires: slayer("blaze", 4) },
      { name: "Pyrochaos and Deathripper Daggers", ids: ["HEARTFIRE_DAGGER", "HEARTMAW_DAGGER"], requires: slayer("blaze", 6) },
    ],
  },
  {
    id: "dungeon-mage",
    title: "Dungeons as mage",
    note: "Shown because mage is your highest class.",
    available: (s) => inDungeons(s) && bestClass(s) === "mage",
    weapons: [
      { name: "Spirit Sceptre", ids: ["BAT_WAND"], requires: floor(4) },
      { name: "Hyperion", ids: ["HYPERION"], requires: floor(7) },
    ],
  },
  {
    id: "dungeon-archer",
    title: "Dungeons as archer",
    note: "Shown because archer is your highest class.",
    available: (s) => inDungeons(s) && bestClass(s) === "archer",
    weapons: [
      { name: "Juju Shortbow", ids: ["JUJU_SHORTBOW"], requires: slayer("enderman", 5) },
      { name: "Terminator", ids: ["TERMINATOR"], requires: slayer("enderman", 7) },
    ],
  },
  {
    id: "dungeon-melee",
    title: "Dungeons as berserk",
    note: "Shown because your highest class fights in melee.",
    available: (s) => inDungeons(s) && !["mage", "archer"].includes(bestClass(s)),
    weapons: [
      { name: "Livid Dagger", ids: ["LIVID_DAGGER"], requires: floor(5) },
      { name: "Giant's Sword", ids: ["GIANTS_SWORD"], requires: floor(6) },
      { name: "Dark Claymore", ids: ["DARK_CLAYMORE"], requires: master(7) },
    ],
  },
];

export interface FightAdvice {
  fight: Fight;
  /** Best weapon for this fight the player owns, and where it is. */
  best: { name: string; where: string } | null;
  /** They hold one dagger of a pair. */
  halfPair: string | null;
  next: { name: string; blockedBy: string | null } | null;
  /** With no fight-specific weapon: the strongest general weapon they own. */
  fallback: string | null;
}

export function buildFightAdvice(s: PlayerSnapshot): FightAdvice[] | null {
  if (!s.gear) return null;
  const byId = new Map<string, OwnedItem>();
  for (const item of s.gear.items) if (!byId.has(item.id)) byId.set(item.id, item);

  const general = buildGearAdvice(s, 0)?.find((advice) => advice.ladder.id === "weapon")?.have?.name ?? null;

  return FIGHTS.filter((fight) => fight.available(s)).map((fight) => {
    let bestIndex = -1;
    let halfPair: string | null = null;
    fight.weapons.forEach((weapon, index) => {
      const held = weapon.ids.filter((id) => byId.has(id));
      if (held.length === weapon.ids.length) bestIndex = index;
      else if (held.length > 0) halfPair = weapon.name;
    });
    const best = fight.weapons[bestIndex];
    // Aim for the best weapon they already qualify for; failing that, the next one and what it needs.
    const unlocked = fight.weapons.findLastIndex((weapon, index) => index > bestIndex && !weapon.requires?.(s));
    const next = fight.weapons[unlocked !== -1 ? unlocked : bestIndex + 1];
    return {
      fight,
      best: best
        ? { name: best.name, where: [...new Set(best.ids.map((id) => placeLabel(byId.get(id)!)))].join(" and ") }
        : null,
      halfPair,
      next: next ? { name: next.name, blockedBy: next.requires?.(s) ?? null } : null,
      // Blaze attunement can't be worked around with another weapon.
      fallback: !best && fight.id !== "blaze" && general && !fight.weapons.some((weapon) => weapon.name === general) ? general : null,
    };
  });
}
