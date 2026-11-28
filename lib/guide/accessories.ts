import data from "../data/accessories.json";
import type { GearData } from "../skyblock/items";

/**
 * Compares a player's accessory bag with every accessory in the game.
 *
 * The item list comes from Hypixel's items resource and the upgrade chains
 * from the NotEnoughUpdates data repo; `scripts/update-accessories.mjs`
 * regenerates the bundled copy.
 */

export type Rarity = "COMMON" | "UNCOMMON" | "RARE" | "EPIC" | "LEGENDARY" | "MYTHIC";

const RARITIES: readonly Rarity[] = ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY", "MYTHIC"];

/** Accessory Power granted per accessory, by rarity. */
const POWER: Record<Rarity, number> = { COMMON: 3, UNCOMMON: 5, RARE: 8, EPIC: 12, LEGENDARY: 16, MYTHIC: 22 };

const ITEMS = data.items as unknown as Record<string, [name: string, tier: Rarity]>;
const UPGRADES = data.upgrades as Record<string, string[]>;

/** Ids that some other accessory upgrades into. */
const HAS_LOWER = new Set(Object.values(UPGRADES).flat());

export const ACCESSORY_DATA_DATE = data.generatedAt;

export interface AccessoryRef {
  id: string;
  name: string;
  rarity: Rarity;
  power: number;
}

export interface OwnedAccessory extends AccessoryRef {
  recombobulated: boolean;
  /** Later versions, nearest first; empty when this is the best version. */
  upgrades: AccessoryRef[];
  /** Accessory Power gained by going to the best version. */
  powerGain: number;
}

export interface MissingAccessory extends AccessoryRef {
  /** Later versions of the same line, nearest first. */
  upgrades: AccessoryRef[];
}

export interface AccessoryReport {
  owned: OwnedAccessory[];
  missing: MissingAccessory[];
  /** Distinct accessory lines in the game, and how many the player has. */
  totalLines: number;
  ownedLines: number;
  upgradeable: number;
  /** Power still available from upgrades plus missing lines at their best version. */
  powerAvailable: number;
}

const bump = (rarity: Rarity, recombobulated: boolean): Rarity =>
  recombobulated ? RARITIES[Math.min(RARITIES.indexOf(rarity) + 1, RARITIES.length - 1)] : rarity;

function ref(id: string, recombobulated = false): AccessoryRef {
  const [name, tier] = ITEMS[id];
  const rarity = bump(tier, recombobulated);
  return { id, name, rarity, power: POWER[rarity] };
}

const byRarityThenName = (a: AccessoryRef, b: AccessoryRef) =>
  RARITIES.indexOf(a.rarity) - RARITIES.indexOf(b.rarity) || a.name.localeCompare(b.name);

export function buildAccessoryReport(accessories: GearData["accessories"]): AccessoryReport {
  const ownedIds = new Set(accessories.owned.map((accessory) => accessory.id));

  // When a player holds two versions of one line, only the higher one counts.
  const active = accessories.owned.filter(
    (accessory) => !(UPGRADES[accessory.id] ?? []).some((later) => ownedIds.has(later)),
  );

  const owned: OwnedAccessory[] = active.map((accessory) => {
    if (!ITEMS[accessory.id]) {
      // Not in the bundled list (a new or special item): show it, with no upgrade data.
      return {
        id: accessory.id,
        name: accessory.name,
        rarity: "COMMON",
        power: 0,
        recombobulated: accessory.recombobulated,
        upgrades: [],
        powerGain: 0,
      };
    }
    const current = ref(accessory.id, accessory.recombobulated);
    const upgrades = (UPGRADES[accessory.id] ?? []).map((id) => ref(id));
    const best = upgrades[upgrades.length - 1];
    return {
      ...current,
      recombobulated: accessory.recombobulated,
      upgrades,
      powerGain: best ? Math.max(0, best.power - current.power) : 0,
    };
  });

  // A line is covered when the player owns any version of it.
  const covered = (id: string) => ownedIds.has(id) || (UPGRADES[id] ?? []).some((later) => ownedIds.has(later));
  const lineStarts = Object.keys(ITEMS).filter((id) => !HAS_LOWER.has(id));
  const missing: MissingAccessory[] = lineStarts
    .filter((id) => !covered(id))
    .map((id) => ({ ...ref(id), upgrades: (UPGRADES[id] ?? []).map((later) => ref(later)) }));

  const bestPower = (entry: MissingAccessory) => entry.upgrades[entry.upgrades.length - 1]?.power ?? entry.power;

  return {
    owned: owned.sort((a, b) => Number(b.upgrades.length > 0) - Number(a.upgrades.length > 0) || byRarityThenName(a, b)),
    missing: missing.sort(byRarityThenName),
    totalLines: lineStarts.length,
    ownedLines: lineStarts.length - missing.length,
    upgradeable: owned.filter((accessory) => accessory.upgrades.length > 0).length,
    powerAvailable:
      owned.reduce((sum, accessory) => sum + accessory.powerGain, 0) +
      missing.reduce((sum, entry) => sum + bestPower(entry), 0),
  };
}
