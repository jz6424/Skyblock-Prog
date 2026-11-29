import {
  DUNGEON_CLASSES,
  DUNGEON_XP_STEPS,
  GARDEN_XP_STEPS,
  HOTF_XP_STEPS,
  HOTM_XP_STEPS,
  KUUDRA_TIERS,
  SKILLS,
  SKYBLOCK_XP_PER_LEVEL,
  SLAYERS,
  levelFromSteps,
  levelFromThresholds,
  type DungeonClass,
  type LevelInfo,
  type SkillId,
  type SlayerId,
} from "./constants";
import { readGear, type GearData } from "./items";
import { petLevel } from "./pets";
import { computeSbXp } from "./sbxp";
import type { PlayerSnapshot, ProfileRef, SlayerProgress } from "./types";

type Json = Record<string, unknown>;

/** Safe nested read: `get(member, "dungeons.dungeon_types.catacombs")`. */
function get(source: unknown, path: string): unknown {
  let node: unknown = source;
  for (const key of path.split(".")) {
    if (node === null || typeof node !== "object") return undefined;
    node = (node as Json)[key];
  }
  return node;
}

function num(source: unknown, path: string): number {
  const value = get(source, path);
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function obj(source: unknown, path: string): Json | null {
  const value = get(source, path);
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Json) : null;
}

function list(source: unknown, path: string): unknown[] {
  const value = get(source, path);
  return Array.isArray(value) ? value : [];
}

export function profileRef(profile: Json): ProfileRef {
  return {
    id: String(profile.profile_id ?? ""),
    cuteName: String(profile.cute_name ?? "Unknown"),
    gameMode: String(profile.game_mode ?? "normal"),
    selected: profile.selected === true,
  };
}

/** Pick a profile by cute name or id; default to the selected one. */
export function pickProfile(profiles: Json[], uuid: string, want?: string): Json {
  const mine = profiles.filter((p) => obj(p, `members.${uuid}`));
  const pool = mine.length ? mine : profiles;
  if (want) {
    const wanted = want.toLowerCase();
    const match = pool.find(
      (p) => String(p.cute_name ?? "").toLowerCase() === wanted || p.profile_id === want,
    );
    if (match) return match;
  }
  return pool.find((p) => p.selected === true) ?? pool[0];
}

/** Highest key in a `tier_completions`-style map that has a count above 0. */
function highestCompleted(completions: Json | null): number {
  let best = -1;
  for (const [key, count] of Object.entries(completions ?? {})) {
    const tier = Number(key);
    if (Number.isInteger(tier) && typeof count === "number" && count > 0) best = Math.max(best, tier);
  }
  return best;
}

/**
 * Lifetime powder is unspent plus spent. The API's `powder_*_total` field is
 * not a lifetime total (it can even be negative on real profiles).
 */
function lifetimePowder(member: Json, kind: string): number {
  return num(member, `mining_core.powder_${kind}`) + num(member, `mining_core.powder_spent_${kind}`);
}

function describePet(pet: Json) {
  const type = String(pet.type);
  const tier = String(pet.tier);
  return { type, tier, level: petLevel(type, tier, typeof pet.exp === "number" ? pet.exp : 0).level };
}

export interface SnapshotInput {
  player: { uuid: string; name: string };
  profiles: Json[];
  profile: Json;
  garden?: Json | null;
  /** This member's entry from the museum endpoint. */
  museum?: Json | null;
  /** Pre-decoded gear, used by the demo profile instead of NBT blobs. */
  gear?: GearData;
  demo?: boolean;
  now?: number;
}

/** Normalise one raw profile member into the shape the guide engine reads. */
export function buildSnapshot(input: SnapshotInput): PlayerSnapshot {
  const { player, profile } = input;
  const member = obj(profile, `members.${player.uuid}`) ?? {};
  const members = Object.values(obj(profile, "members") ?? {});
  const gaps: string[] = [];

  // Skills. `player_data.experience` is absent when the skills API is off.
  const experience = obj(member, "player_data.experience");
  let skills: Record<SkillId, LevelInfo> | null = null;
  let skillAverage: number | null = null;
  if (experience) {
    const farmingCap = 50 + num(member, "jacobs_contest.perks.farming_level_cap");
    const tamingCap = 50 + list(member, "pets_data.pet_care.pet_types_sacrificed").length;
    skills = {} as Record<SkillId, LevelInfo>;
    for (const def of SKILLS) {
      let cap = def.maxLevel;
      if (def.id === "farming") cap = Math.min(cap, farmingCap);
      if (def.id === "taming") cap = Math.min(cap, tamingCap);
      skills[def.id] = levelFromSteps(num(experience, def.apiKey), def.steps, cap);
    }
    const counted = SKILLS.filter((def) => !def.cosmetic);
    skillAverage =
      Math.round((counted.reduce((sum, def) => sum + skills![def.id].level, 0) / counted.length) * 10) / 10;
  } else {
    gaps.push("Skills are hidden: this player has the Skills API setting turned off.");
  }

  const slayers = {} as Record<SlayerId, SlayerProgress>;
  for (const def of SLAYERS) {
    const boss = obj(member, `slayer.slayer_bosses.${def.id}`);
    let highestTierKilled = 0;
    for (let tier = 0; tier < 5; tier++) {
      if (num(boss, `boss_kills_tier_${tier}`) > 0) highestTierKilled = tier + 1;
    }
    slayers[def.id] = { ...levelFromThresholds(num(boss, "xp"), def.thresholds), highestTierKilled };
  }

  const classes = {} as Record<DungeonClass, LevelInfo>;
  for (const id of DUNGEON_CLASSES) {
    classes[id] = levelFromSteps(num(member, `dungeons.player_classes.${id}.experience`), DUNGEON_XP_STEPS);
  }
  const classAverage =
    Math.round((DUNGEON_CLASSES.reduce((sum, id) => sum + classes[id].level, 0) / DUNGEON_CLASSES.length) * 10) / 10;

  // HotM moved to `skill_tree` with the Foraging update; older data sits in `mining_core`.
  const hotmXp = num(member, "skill_tree.experience.mining") || num(member, "mining_core.experience");
  const hotfXp = get(member, "skill_tree.experience.foraging");

  const kuudraDone = obj(member, "nether_island_player_data.kuudra_completed_tiers");
  let kuudraTier = 0;
  KUUDRA_TIERS.forEach((key, index) => {
    if (num(kuudraDone, key) > 0) kuudraTier = index + 1;
  });
  const reputation = Math.max(
    num(member, "nether_island_player_data.mages_reputation"),
    num(member, "nether_island_player_data.barbarians_reputation"),
  );
  const faction = get(member, "nether_island_player_data.selected_faction");

  // Minion crafts are shared by the co-op, so count the union.
  const crafts = new Set<string>();
  for (const other of members) {
    for (const id of list(other, "player_data.crafted_generators")) crafts.add(String(id));
  }

  const bankBalance = get(profile, "banking.balance");
  if (typeof bankBalance !== "number") {
    gaps.push("Bank balance is hidden: the Banking API setting is turned off.");
  }
  const collection = obj(member, "collection");
  if (!collection) gaps.push("Collections are hidden: the Collections API setting is turned off.");

  const pets = list(member, "pets_data.pets") as Json[];
  const activePet = pets.find((pet) => pet.active === true);
  const power = get(member, "accessory_bag_storage.highest_magical_power");
  if (typeof power !== "number") {
    gaps.push("Accessory Power is unknown: the accessory bag has never been opened, or the API hides it.");
  }

  const gear = input.gear ?? readGear(member, input.museum);
  if (!gear) gaps.push("Gear is hidden: the Inventory API setting is turned off, so gear advice is general.");

  const museumItems = input.museum && typeof input.museum.items === "object" ? (input.museum.items as Json) : null;
  const museumDonated = museumItems
    ? [
        ...Object.keys(museumItems),
        ...(Array.isArray(input.museum!.special) ? (input.museum!.special as Json[]) : []).map((entry) => String(entry.id ?? "")),
      ].filter(Boolean)
    : null;

  const garden = input.garden
    ? { level: levelFromSteps(num(input.garden, "garden_experience"), GARDEN_XP_STEPS).level }
    : null;

  const base = {
    player,
    profile: profileRef(profile),
    profiles: input.profiles.map(profileRef),
    skyblockLevel: num(member, "leveling.experience") / SKYBLOCK_XP_PER_LEVEL,
    skills,
    skillAverage,
    slayers,
    dungeons: {
      catacombs: levelFromSteps(num(member, "dungeons.dungeon_types.catacombs.experience"), DUNGEON_XP_STEPS),
      classes,
      classAverage,
      highestFloor: highestCompleted(obj(member, "dungeons.dungeon_types.catacombs.tier_completions")),
      highestMasterFloor: Math.max(
        0,
        highestCompleted(obj(member, "dungeons.dungeon_types.master_catacombs.tier_completions")),
      ),
    },
    mining: {
      hotm: levelFromSteps(hotmXp, HOTM_XP_STEPS),
      powder: {
        mithril: lifetimePowder(member, "mithril"),
        gemstone: lifetimePowder(member, "gemstone"),
        glacite: lifetimePowder(member, "glacite"),
      },
    },
    foraging: {
      hotfTier: typeof hotfXp === "number" ? levelFromSteps(hotfXp, HOTF_XP_STEPS).level : null,
    },
    coins: {
      purse: num(member, "currencies.coin_purse"),
      bank: typeof bankBalance === "number" ? bankBalance + num(member, "profile.bank_account") : null,
    },
    fairySouls: num(member, "fairy_soul.total_collected"),
    accessoryPower: typeof power === "number" ? power : null,
    pets: {
      count: pets.length,
      active: activePet ? describePet(activePet) : null,
      all: pets.map(describePet),
    },
    gear,
    museumDonated,
    minions: { uniqueCrafts: crafts.size },
    collectionsStarted: collection
      ? Object.values(collection).filter((amount) => typeof amount === "number" && amount > 0).length
      : null,
    garden,
    crimsonIsle: { kuudraTier, reputation, faction: typeof faction === "string" ? faction : null },
    rift: {
      visited: num(member, "player_stats.rift.visits") > 0,
      completed: Object.entries(obj(member, "objectives") ?? {})
        .filter(([id, state]) => id.startsWith("rift_") && (state as Json | null)?.status === "COMPLETE")
        .map(([id]) => id),
      timecharms: list(member, "rift.gallery.secured_trophies").length,
      enigmaSouls: list(member, "rift.enigma.found_souls").length,
      catSouls: list(member, "rift.dead_cats.found_cats").length,
    },
    gaps,
    fetchedAt: input.now ?? Date.now(),
    demo: input.demo ?? false,
  };
  return { ...base, sbxp: computeSbXp(member, profile, base) };
}
