import museumData from "../data/museum.json";
import type { PlayerSnapshot } from "./types";

/**
 * SkyBlock XP by category.
 *
 * The API only reports a player's total SkyBlock XP, not the split the
 * in-game menu shows. This rebuilds the split from the tasks whose rules
 * the wiki states exactly and whose inputs the API exposes, and says which
 * tasks it could not count. Category maxima are the sum of each task's
 * "Max" column on the wiki's SkyBlock Levels task list.
 */

type Json = Record<string, unknown>;

export interface XpPart {
  label: string;
  xp: number;
}

export interface XpCategory {
  id: string;
  label: string;
  /** Highest XP the category offers, per the wiki. */
  max: number;
  /** XP we could attribute to it. A lower bound: uncounted tasks add more. */
  counted: number;
  parts: XpPart[];
  /** Tasks in this category we have no way to measure from the API. */
  notCounted: string[];
}

export interface SbXp {
  /** Exact total from the API. */
  total: number;
  /** Sum of every category's `counted`. */
  counted: number;
  categories: XpCategory[];
}

const get = (source: unknown, path: string): unknown =>
  path.split(".").reduce<unknown>((node, key) => (node && typeof node === "object" ? (node as Json)[key] : undefined), source);
const num = (source: unknown, path: string) => {
  const value = get(source, path);
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
};
const list = (source: unknown, path: string) => {
  const value = get(source, path);
  return Array.isArray(value) ? value : [];
};

/** Skill level-ups: 5 XP for levels 1 to 10, 10 to 25, 20 to 50, 30 to 60. */
function skillLevelXp(level: number): number {
  let xp = 0;
  for (let n = 1; n <= level; n++) xp += n <= 10 ? 5 : n <= 25 ? 10 : n <= 50 ? 20 : 30;
  return xp;
}

const SLAYER_LEVEL_XP = [15, 25, 35, 50, 70, 100, 125, 150, 150];
const SLAYER_TIER_XP = [25, 25, 50, 50, 75];
const KUUDRA_TIER_XP = [20, 40, 60, 80, 100];
const HOTM_TIER_XP = [35, 45, 60, 75, 90, 110, 130, 180, 210, 240];
const PEAK_TIER_XP = [25, 35, 50, 65, 75, 100, 125, 150, 175, 200];
/** Minion tiers I to XII. */
const MINION_TIER_XP = [1, 1, 1, 1, 1, 1, 2, 3, 4, 6, 12, 24];
const FLOOR_XP = [20, 20, 20, 20, 20, 30, 30, 30];
const sumTo = (table: readonly number[], count: number) => table.slice(0, Math.max(0, count)).reduce((a, b) => a + b, 0);

const MUSEUM_ITEMS = museumData.items as unknown as Record<string, [string, number, string]>;
const MUSEUM_SETS = museumData.sets as unknown as Record<string, [string, number, string, string[]]>;
const MUSEUM_UPGRADES = museumData.upgrades as Record<string, string>;

function museumXp(donated: readonly string[]): number {
  const lower: Record<string, string[]> = {};
  for (const [below, above] of Object.entries(MUSEUM_UPGRADES)) (lower[above] ??= []).push(below);
  const filled = new Set<string>();
  const add = (id: string) => {
    if (filled.has(id)) return;
    filled.add(id);
    for (const below of lower[id] ?? []) add(below);
  };
  donated.forEach(add);
  let xp = 0;
  for (const id of filled) xp += MUSEUM_ITEMS[id]?.[1] ?? MUSEUM_SETS[id]?.[1] ?? 0;
  return xp;
}

type Known = Pick<
  PlayerSnapshot,
  "skills" | "slayers" | "dungeons" | "mining" | "garden" | "accessoryPower" | "museumDonated" | "crimsonIsle" | "fairySouls" | "rift"
>;

export function computeSbXp(member: Json, profile: Json, known: Known): SbXp {
  const tasks = list(member, "leveling.completed_tasks").map(String);
  const members = Object.values((get(profile, "members") as Json) ?? {});
  const union = (path: string) => {
    const all = new Set<string>();
    for (const other of members) for (const id of list(other, path)) all.add(String(id));
    return [...all];
  };
  const parts = (entries: [string, number][]): XpPart[] =>
    entries.map(([label, xp]) => ({ label, xp: Math.round(xp) })).filter((part) => part.xp > 0);

  // Core
  const skillXp = known.skills
    ? (["farming", "mining", "combat", "foraging", "fishing", "enchanting", "alchemy", "taming", "carpentry", "hunting"] as const).reduce(
        (sum, id) => sum + skillLevelXp(known.skills![id].level),
        0,
      )
    : 0;
  const exchanges = num(member, "fairy_soul.fairy_exchanges");
  const minionXp = union("player_data.crafted_generators").reduce((sum, id) => {
    const tier = Number(/_(\d+)$/.exec(id)?.[1]);
    return sum + (MINION_TIER_XP[tier - 1] ?? 0);
  }, 0);
  const core = parts([
    ["Skill levels", skillXp],
    ["Museum donations", known.museumDonated ? museumXp(known.museumDonated) : 0],
    ["Fairy souls", (exchanges || Math.floor(known.fairySouls / 5)) * 10],
    ["Accessory Power", known.accessoryPower ?? 0],
    ["Pet score", num(member, "leveling.highest_pet_score") * 3],
    ["Collections", union("player_data.unlocked_coll_tiers").length * 4],
    ["Unique minions", minionXp],
    ["Fast travel scrolls", tasks.filter((task) => task.startsWith("FAST_TRAVEL_")).length * 15],
  ]);

  // Dungeons
  const cata = known.dungeons.catacombs.level;
  const classLevels = Object.values(known.dungeons.classes).reduce((sum, info) => sum + info.level, 0);
  const dungeon = parts([
    ["Catacombs levels", Math.min(cata, 39) * 20 + Math.max(0, cata - 39) * 40],
    ["Class levels", classLevels * 4],
    ["Floors cleared", sumTo(FLOOR_XP, known.dungeons.highestFloor + 1)],
    ["Master Mode floors cleared", known.dungeons.highestMasterFloor * 50],
  ]);

  // Slaying
  const slayerList = Object.values(known.slayers);
  const slaying = parts([
    ["Slayer levels", slayerList.reduce((sum, slayer) => sum + sumTo(SLAYER_LEVEL_XP, slayer.level), 0)],
    ["Slayer boss tiers defeated", slayerList.reduce((sum, slayer) => sum + sumTo(SLAYER_TIER_XP, slayer.highestTierKilled), 0)],
    ["Kuudra tiers defeated", sumTo(KUUDRA_TIER_XP, known.crimsonIsle.kuudraTier)],
  ]);

  // Skill related
  const peak = num(member, "skill_tree.nodes.mining.core_of_the_mountain");
  const skill = parts([
    ["Heart of the Mountain tiers", sumTo(HOTM_TIER_XP, known.mining.hotm.level)],
    ["Peak of the Mountain", sumTo(PEAK_TIER_XP, peak)],
    ["Garden levels", known.garden ? Math.max(0, known.garden.level - 1) * 10 : 0],
  ]);

  // Events
  const event = parts([
    ["Mining Fiesta ores", Math.min(200, Math.floor(num(member, "leveling.mining_fiesta_ores_mined") / 5000))],
    ["Fishing Festival sharks", Math.min(100, Math.floor(num(member, "leveling.fishing_festival_sharks_killed") / 50))],
  ]);

  // Miscellaneous
  const misc = parts([
    ["Accessory bag upgrades", num(member, "accessory_bag_storage.bag_upgrades_purchased") * 2],
    ["Powers unlocked", list(member, "accessory_bag_storage.unlocked_powers").length * 15],
    ["Timecharms", Math.min(8, known.rift.timecharms) * 100],
    ["Taming cap increases", Math.min(10, list(member, "pets_data.pet_care.pet_types_sacrificed").length) * 10],
  ]);

  // Story
  const story = parts([
    ["Objectives completed", Math.min(212, tasks.filter((task) => task.startsWith("OBJECTIVE_")).length * 5)],
    ["Rift Guide objectives", Math.min(360, known.rift.completed.length * 3)],
  ]);

  const build = (id: string, label: string, max: number, counted: XpPart[], notCounted: string[]): XpCategory => ({
    id,
    label,
    max,
    counted: Math.min(max, counted.reduce((sum, part) => sum + part.xp, 0)),
    parts: counted,
    notCounted,
  });

  const categories = [
    build("core", "Core", 23564, core, ["Bank upgrades"]),
    build("slaying", "Slaying", 12295, slaying, ["Bestiary", "Boss collections", "Dragons", "Arachne", "Mythological creatures"]),
    build("skill", "Skill related", 9844, skill, ["Powder", "Commission milestones", "Crystal Nucleus runs", "Most Garden tasks", "Heart of the Forest", "Fishing"]),
    build("misc", "Miscellaneous", 6409, misc, ["Attribute levels", "Abiphone contacts", "Harp songs", "Community shop", "Faction reputation"]),
    build("dungeon", "Dungeons", 2760, dungeon, []),
    build("essence", "Essence shops", 2202, [], ["Every essence shop perk"]),
    build("event", "Events", 1439, event, ["Spooky Festival", "Hoppity's Hunt", "Jacob's contests", "Event perk shops"]),
    build("story", "Story", 1132, story, ["Chapters"]),
  ];

  return {
    total: num(member, "leveling.experience"),
    counted: categories.reduce((sum, category) => sum + category.counted, 0),
    categories,
  };
}
