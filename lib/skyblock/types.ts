import type { DungeonClass, LevelInfo, SkillId, SlayerId } from "./constants";
import type { GearData } from "./items";
import type { SbXp } from "./sbxp";

export interface ProfileRef {
  id: string;
  cuteName: string;
  gameMode: string;
  selected: boolean;
}

export interface SlayerProgress extends LevelInfo {
  /** Highest boss tier killed at least once (0 = none). */
  highestTierKilled: number;
}

/**
 * Everything the guide engine needs, normalised from one profile member.
 * A field is `null` when the player has that part of their API turned off
 * (or the data doesn't exist yet), so goals can say "unknown" instead of
 * pretending the answer is zero.
 */
export interface PlayerSnapshot {
  player: { uuid: string; name: string };
  profile: ProfileRef;
  profiles: ProfileRef[];
  /** SkyBlock level with fractional progress, e.g. 142.37. */
  skyblockLevel: number;
  skills: Record<SkillId, LevelInfo> | null;
  /** Average of non-cosmetic skills, whole levels only. */
  skillAverage: number | null;
  slayers: Record<SlayerId, SlayerProgress>;
  dungeons: {
    catacombs: LevelInfo;
    classes: Record<DungeonClass, LevelInfo>;
    classAverage: number;
    /** Highest normal floor cleared: -1 none, 0 Entrance, 1..7. */
    highestFloor: number;
    /** Highest Master Mode floor cleared: 0 none, 1..7. */
    highestMasterFloor: number;
  };
  mining: {
    hotm: LevelInfo;
    powder: { mithril: number; gemstone: number; glacite: number };
  };
  foraging: {
    /** Heart of the Forest tier; null when the API doesn't report it. */
    hotfTier: number | null;
  };
  coins: { purse: number; bank: number | null };
  fairySouls: number;
  /** Accessory Power (formerly Magical Power); null if never computed. */
  accessoryPower: number | null;
  pets: {
    count: number;
    active: { type: string; tier: string; level: number } | null;
    all: { type: string; tier: string; level: number }[];
  };
  /** SkyBlock XP split by category, as far as the API lets us rebuild it. */
  sbxp: SbXp;
  /** Ids donated to the Museum; null when the museum could not be read. */
  museumDonated: string[] | null;
  /** Decoded armor, weapons and tools; null when the Inventory API is off. */
  gear: GearData | null;
  minions: { uniqueCrafts: number };
  /** Number of collections with at least one item; null when the API is off. */
  collectionsStarted: number | null;
  garden: { level: number } | null;
  crimsonIsle: {
    /** 0 none, 1 Basic, 2 Hot, 3 Burning, 4 Fiery, 5 Infernal. */
    kuudraTier: number;
    reputation: number;
    faction: string | null;
  };
  rift: {
    visited: boolean;
    /** Ids of in-game Rift Guide objectives marked complete. */
    completed: string[];
    /** Timecharms secured in the Rift Gallery. */
    timecharms: number;
    enigmaSouls: number;
    /** Montezuma soul pieces found. */
    catSouls: number;
  };
  /** Human-readable notes about data the API didn't provide. */
  gaps: string[];
  fetchedAt: number;
  demo: boolean;
}
