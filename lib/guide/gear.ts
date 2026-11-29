import type { OwnedItem } from "../skyblock/items";
import type { PlayerSnapshot } from "../skyblock/types";
import { STAGES, type SourceKey } from "./roadmap";

/**
 * Gear ladders: for each slot, the sets or items guides recommend, in order.
 * The engine finds the highest rung the player already owns and suggests the
 * next one. Item ids and requirements were checked against Hypixel's public
 * items resource (`/v2/resources/skyblock/items`) when this was written.
 */

interface Option {
  name: string;
  /** Exact item ids, or for armor a prefix completed with `_HELMET` etc. */
  ids: string[];
  /** Guides name this option; others only count as "you already have this rung". */
  recommended?: boolean;
  /** For pets: the species alone ("Tiger"), used when naming the rarity the player owns. */
  petName?: string;
}

export interface Rung {
  label: string;
  stage: number;
  options: Option[];
  requires?: (s: PlayerSnapshot) => string | null;
  note?: string;
  /** Dungeon gear that can be starred. */
  starrable?: boolean;
}

export interface Ladder {
  id: "armor" | "weapon" | "mining" | "pet";
  title: string;
  /** Armor options are set prefixes and need 3 of 4 pieces. */
  kind: "armor-set" | "item" | "pet";
  rungs: Rung[];
  sources: SourceKey[];
}

const ARMOR_PIECES = ["_HELMET", "_CHESTPLATE", "_LEGGINGS", "_BOOTS"];

const floorCleared = (n: number) => (s: PlayerSnapshot) =>
  s.dungeons.highestFloor < n ? `Needs a floor ${n} completion` : null;

const hotmTier = (n: number) => (s: PlayerSnapshot) =>
  s.mining.hotm.level < n ? `Needs Heart of the Mountain tier ${n}` : null;

export const LADDERS: readonly Ladder[] = [
  {
    id: "armor",
    title: "Combat armor",
    kind: "armor-set",
    sources: ["armor", "ultimate"],
    rungs: [
      {
        label: "Starter sets",
        stage: 0,
        options: [
          { name: "Glacite armor", ids: ["GLACITE"], recommended: true },
          { name: "Ender armor", ids: ["END"], recommended: true },
          { name: "Farm Suit", ids: ["FARM_SUIT"] },
        ],
        note: "Ender armor needs Combat 12 and doubles its stats in The End.",
      },
      {
        label: "Dragon armor",
        stage: 1,
        options: [
          { name: "Unstable Dragon armor", ids: ["UNSTABLE_DRAGON"], recommended: true },
          { name: "Strong Dragon armor", ids: ["STRONG_DRAGON"], recommended: true },
          { name: "Young Dragon armor", ids: ["YOUNG_DRAGON"] },
          { name: "Wise Dragon armor", ids: ["WISE_DRAGON"] },
          { name: "Old Dragon armor", ids: ["OLD_DRAGON"] },
          { name: "Protector Dragon armor", ids: ["PROTECTOR_DRAGON"] },
          { name: "Holy Dragon armor", ids: ["HOLY_DRAGON"] },
          { name: "Superior Dragon armor", ids: ["SUPERIOR_DRAGON"] },
          { name: "Zombie Soldier armor", ids: ["ZOMBIE_SOLDIER"] },
        ],
        requires: (s) => (s.skills && s.skills.combat.level < 16 ? "Needs Combat 16" : null),
        note: "Inside dungeons, Zombie Soldier or Adaptive armor does the same job on early floors.",
        starrable: true,
      },
      {
        label: "Shadow Assassin",
        stage: 2,
        options: [
          { name: "Shadow Assassin armor", ids: ["SHADOW_ASSASSIN"], recommended: true },
          { name: "Final Destination armor", ids: ["FINAL_DESTINATION"] },
        ],
        requires: floorCleared(5),
        starrable: true,
      },
      {
        label: "Floor 7 and Kuudra sets",
        stage: 3,
        options: [
          { name: "Necron's armor", ids: ["POWER_WITHER"], recommended: true },
          { name: "Storm's armor", ids: ["WISE_WITHER"], recommended: true },
          { name: "Goldor's armor", ids: ["TANK_WITHER"], recommended: true },
          { name: "Maxor's armor", ids: ["SPEED_WITHER"] },
          { name: "Crimson armor", ids: ["CRIMSON", "HOT_CRIMSON", "BURNING_CRIMSON"], recommended: true },
          { name: "Aurora armor", ids: ["AURORA", "HOT_AURORA", "BURNING_AURORA"] },
          { name: "Terror armor", ids: ["TERROR", "HOT_TERROR", "BURNING_TERROR"] },
          { name: "Fervor armor", ids: ["FERVOR", "HOT_FERVOR", "BURNING_FERVOR"] },
          { name: "Hollow armor", ids: ["HOLLOW", "HOT_HOLLOW", "BURNING_HOLLOW"] },
        ],
        requires: (s) =>
          s.dungeons.highestFloor < 7 && s.crimsonIsle.kuudraTier < 1
            ? "Needs a floor 7 completion (Necron, Storm, Goldor) or a Kuudra clear (Crimson)"
            : null,
        note: "Necron for berserk and archer, Storm for mage, Goldor for tank.",
        starrable: true,
      },
      {
        label: "Fiery and Infernal Kuudra sets",
        stage: 4,
        options: ["CRIMSON", "AURORA", "TERROR", "FERVOR", "HOLLOW"].map((set, index) => ({
          name: `Fiery or Infernal ${set[0]}${set.slice(1).toLowerCase()} armor`,
          ids: [`FIERY_${set}`, `INFERNAL_${set}`],
          recommended: index < 3,
        })),
        requires: (s) => (s.crimsonIsle.kuudraTier < 4 ? "Needs a Fiery Kuudra clear" : null),
        note: "Crimson for melee, Aurora for mage, Terror for archer. Fiery sets need Combat 37 and Infernal sets Combat 42.",
      },
    ],
  },
  {
    id: "weapon",
    title: "Weapon",
    kind: "item",
    sources: ["ultimate"],
    rungs: [
      {
        label: "First sword",
        stage: 0,
        options: [{ name: "Undead Sword", ids: ["UNDEAD_SWORD"], recommended: true }],
      },
      {
        label: "Aspect of the End",
        stage: 0,
        options: [
          { name: "Aspect of the End", ids: ["ASPECT_OF_THE_END"], recommended: true },
          { name: "Aspect of the Void", ids: ["ASPECT_OF_THE_VOID"] },
        ],
        note: "You also move around with its teleport, so keep it after you replace it as a weapon.",
      },
      {
        label: "Mid-game dungeon weapons",
        stage: 2,
        options: [
          { name: "Livid Dagger (berserk)", ids: ["LIVID_DAGGER"], recommended: true },
          { name: "Spirit Sceptre (mage)", ids: ["BAT_WAND"], recommended: true },
          { name: "Juju Shortbow (archer)", ids: ["JUJU_SHORTBOW"], recommended: true },
          { name: "Flower of Truth", ids: ["FLOWER_OF_TRUTH"] },
          { name: "Shadow Fury", ids: ["SHADOW_FURY"] },
        ],
        note: "Pick the one for the class you play. Juju Shortbow needs Enderman Slayer 5.",
        starrable: true,
      },
      {
        label: "Giant's Sword",
        stage: 3,
        options: [
          { name: "Giant's Sword", ids: ["GIANTS_SWORD"], recommended: true },
          { name: "Dark Claymore", ids: ["DARK_CLAYMORE"] },
        ],
        requires: floorCleared(6),
        starrable: true,
      },
      {
        label: "End-game weapons",
        stage: 3,
        options: [
          { name: "Hyperion (mage)", ids: ["HYPERION"], recommended: true },
          { name: "Terminator (archer)", ids: ["TERMINATOR"], recommended: true },
          { name: "Valkyrie", ids: ["VALKYRIE"] },
          { name: "Scylla", ids: ["SCYLLA"] },
          { name: "Astraea", ids: ["ASTRAEA"] },
        ],
        requires: (s) =>
          s.dungeons.highestFloor < 7 && s.slayers.enderman.level < 7
            ? "Needs a floor 7 completion (Hyperion) or Enderman Slayer 7 (Terminator)"
            : null,
        note: "Terminator needs Enderman Slayer 7 instead of the floor 7 clear.",
        starrable: true,
      },
    ],
  },
  {
    id: "mining",
    title: "Mining tool",
    kind: "item",
    sources: ["mining"],
    rungs: [
      {
        label: "Mithril or Titanium pickaxe",
        stage: 1,
        options: [
          { name: "Mithril Pickaxe", ids: ["MITHRIL_PICKAXE", "REFINED_MITHRIL_PICKAXE"], recommended: true },
          { name: "Titanium Pickaxe", ids: ["TITANIUM_PICKAXE", "REFINED_TITANIUM_PICKAXE"], recommended: true },
        ],
        requires: hotmTier(2),
        note: "The Titanium Pickaxe needs tier 3.",
      },
      {
        label: "First drill",
        stage: 1,
        options: [
          { name: "Mithril Drill", ids: ["MITHRIL_DRILL_1", "MITHRIL_DRILL_2"], recommended: true },
          { name: "Ruby Drill", ids: ["GEMSTONE_DRILL_1"], recommended: true },
        ],
        requires: hotmTier(2),
        note: "Forged in the Dwarven Mines. The Ruby Drill needs tier 4.",
      },
      {
        label: "Titanium drills",
        stage: 2,
        options: [
          {
            name: "Titanium Drill DR-X355 to DR-X555",
            ids: ["TITANIUM_DRILL_1", "TITANIUM_DRILL_2", "TITANIUM_DRILL_3"],
            recommended: true,
          },
          { name: "Gemstone Drill", ids: ["GEMSTONE_DRILL_2", "GEMSTONE_DRILL_3"] },
        ],
        requires: hotmTier(5),
      },
      {
        label: "Titanium Drill DR-X655",
        stage: 3,
        options: [
          { name: "Titanium Drill DR-X655", ids: ["TITANIUM_DRILL_4"], recommended: true },
          { name: "Jasper Drill X", ids: ["GEMSTONE_DRILL_4"] },
        ],
        requires: hotmTier(6),
      },
      {
        label: "Divan's Drill",
        stage: 3,
        options: [{ name: "Divan's Drill", ids: ["DIVAN_DRILL"], recommended: true }],
        requires: hotmTier(7),
      },
    ],
  },
  {
    id: "pet",
    title: "Combat pet",
    kind: "pet",
    sources: ["ultimate"],
    rungs: [
      {
        label: "Epic or better damage pet",
        stage: 1,
        options: [
          { name: "Epic or Legendary Tiger", petName: "Tiger", ids: ["TIGER"], recommended: true },
          { name: "Epic or better Lion", petName: "Lion", ids: ["LION"] },
          { name: "Epic or better Wolf", petName: "Wolf", ids: ["WOLF"] },
          { name: "Epic or better Enderman", petName: "Enderman", ids: ["ENDERMAN"] },
        ],
        note: "Rarity sets a pet's stats and perks, so only Epic and above counts here.",
      },
      {
        label: "Dragon pet",
        stage: 4,
        options: [
          { name: "Epic or Legendary Ender Dragon", petName: "Ender Dragon", ids: ["ENDER_DRAGON"], recommended: true },
          { name: "Legendary Golden Dragon", petName: "Golden Dragon", ids: ["GOLDEN_DRAGON"], recommended: true },
        ],
      },
    ],
  },
];

export interface OwnedRung {
  rung: Rung;
  /** What the player has on this rung, e.g. "Necron's armor". */
  name: string;
  /** Where it is, e.g. "worn" or "wardrobe"; empty for pets. */
  place: string;
  items: OwnedItem[];
}

export interface GearAdvice {
  ladder: Ladder;
  have: OwnedRung | null;
  /** The next rung up, or null when the player is at the top. */
  next: { rung: Rung; picks: string[]; blockedBy: string | null; ahead: boolean } | null;
  /** Cheap improvements to what they already own. */
  polish: string[];
}

const GOOD_PET_TIERS = new Set(["EPIC", "LEGENDARY", "MYTHIC"]);
const PET_TIER_ORDER = ["EPIC", "LEGENDARY", "MYTHIC"];

function findOwned(ladder: Ladder, rung: Rung, s: PlayerSnapshot): OwnedRung | null {
  for (const option of rung.options) {
    if (ladder.kind === "pet") {
      // Name the best rarity they own, e.g. "Legendary Wolf".
      const best = s.pets.all
        .filter((pet) => option.ids.includes(pet.type) && GOOD_PET_TIERS.has(pet.tier))
        .sort((a, b) => PET_TIER_ORDER.indexOf(b.tier) - PET_TIER_ORDER.indexOf(a.tier) || b.level - a.level)[0];
      if (best) {
        const rarity = `${best.tier[0]}${best.tier.slice(1).toLowerCase()}`;
        return { rung, name: `${rarity} ${option.petName ?? option.name}, level ${best.level}`, place: "", items: [] };
      }
      continue;
    }
    const wanted =
      ladder.kind === "armor-set"
        ? option.ids.flatMap((prefix) => ARMOR_PIECES.map((piece) => prefix + piece))
        : option.ids;
    const items = (s.gear?.items ?? []).filter((item) => wanted.includes(item.id));
    const pieces = new Set(items.map((item) => item.id.replace(/^.*_(?=HELMET$|CHESTPLATE$|LEGGINGS$|BOOTS$)/, "")));
    if (ladder.kind === "armor-set" ? pieces.size >= 3 : items.length > 0) {
      const name = ladder.kind === "item" ? items[0].name : option.name;
      return { rung, name, place: items[0].place, items };
    }
  }
  return null;
}

const list = (names: string[]) =>
  names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

function polishFor(ladder: Ladder, owned: OwnedRung, stageIndex: number): string[] {
  const out: string[] = [];
  const { items, rung } = owned;
  if (!items.length) return out;
  const noReforge = items.filter((item) => !item.reforge);
  if (noReforge.length) out.push(`Reforge ${list(noReforge.map((item) => item.name))}`);
  // Books, stars and recombobulators are combat-gear advice; drills don't take them the same way.
  if (ladder.id === "mining") return out;
  const fewBooks = items.filter((item) => item.hotPotatoBooks < 10);
  if (fewBooks.length && rung.stage >= 1) {
    out.push(`Add Hot Potato Books (10 each) to ${list(fewBooks.map((item) => item.name))}`);
  }
  if (rung.starrable) {
    const unstarred = items.filter((item) => (item.stars ?? 0) < 5);
    if (unstarred.length) out.push(`Star ${list(unstarred.map((item) => item.name))} to 5 with essence`);
  }
  if (stageIndex >= 2 && rung.stage >= 2) {
    const plain = items.filter((item) => !item.recombobulated);
    if (plain.length) out.push(`Recombobulate ${list(plain.map((item) => item.name))}`);
  }
  return out;
}

/** Per-player gear advice; null when the Inventory API is off. */
export function buildGearAdvice(s: PlayerSnapshot, stageIndex: number): GearAdvice[] | null {
  if (!s.gear) return null;
  return LADDERS.map((ladder) => {
    let have: OwnedRung | null = null;
    let haveIndex = -1;
    ladder.rungs.forEach((rung, index) => {
      const owned = findOwned(ladder, rung, s);
      if (owned) {
        have = owned;
        haveIndex = index;
      }
    });
    // With nothing owned, don't send a late-game player back to starter gear.
    const startIndex = Math.max(
      0,
      ladder.rungs.findLastIndex((rung) => rung.stage <= Math.max(0, stageIndex - 1)),
    );
    const nextRung = ladder.rungs[have ? haveIndex + 1 : startIndex];
    return {
      ladder,
      have,
      next: nextRung
        ? {
            rung: nextRung,
            picks: nextRung.options.filter((option) => option.recommended).map((option) => option.name),
            blockedBy: nextRung.requires?.(s) ?? null,
            ahead: nextRung.stage > stageIndex,
          }
        : null,
      polish: have ? polishFor(ladder, have, stageIndex) : [],
    };
  });
}

export const stageName = (index: number) => STAGES[index].name.toLowerCase();
