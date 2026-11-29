import data from "../data/accessories.json";
import { placeLabel, type GearData, type OwnedItem } from "../skyblock/items";
import { buildQuestGuides, questFor, type QuestGuide } from "./accessory-quests";
import { bestOffer, describeOffer, type Offer } from "./crafting";
import type { PriceBook } from "./pricing";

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

const ITEMS = data.items as unknown as Record<string, [name: string, tier: Rarity, obtain: string | null]>;
const UPGRADES = data.upgrades as Record<string, string[]>;

/** Ids that some other accessory upgrades into. */
const HAS_LOWER = new Set(Object.values(UPGRADES).flat());

export const ACCESSORY_DATA_DATE = data.generatedAt;

export interface AccessoryRef {
  id: string;
  name: string;
  rarity: Rarity;
  power: number;
  /** Cheapest live route in coins, buying or crafting; null when neither is priced. */
  price: number | null;
  /** The craft-or-buy comparison behind `price`. */
  offer: Offer | null;
  /** How the game says it is obtained. */
  obtain: string | null;
  /** Name of the quest guide it belongs to, if any. */
  quest: string | null;
}

/** One purchase and the Accessory Power it adds. */
export interface PowerBuy {
  id: string;
  obtain: string | null;
  /** "craft", "forge" or "buy": whichever is cheaper right now. */
  via: Offer["via"];
  /** One line comparing the two routes. */
  route: string;
  name: string;
  rarity: Rarity;
  gain: number;
  price: number;
  coinsPerPower: number;
  /** For upgrades, the accessory it replaces. */
  from: string | null;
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

/** An accessory that is somewhere other than the accessory bag. */
export interface StoredAccessory extends AccessoryRef {
  where: string;
  /** What the bag already holds from the same line, if anything. */
  bagHas: string | null;
}

export interface AccessoryReport {
  owned: OwnedAccessory[];
  missing: MissingAccessory[];
  /** Outside the bag and better than what the bag has: move these in. */
  toMove: StoredAccessory[];
  /** Copies and lower versions that add nothing: in storage, or lower versions in the bag. */
  spare: StoredAccessory[];
  /** Distinct accessory lines in the game, and how many the player has. */
  totalLines: number;
  ownedLines: number;
  upgradeable: number;
  /** Power still available from upgrades plus missing lines at their best version. */
  powerAvailable: number;
  /** Every priced purchase, cheapest coins per power first. Empty without prices. */
  bestValue: PowerBuy[];
  /** Quest and trial accessories, with the player's current step. */
  quests: QuestGuide[];
}

const bump = (rarity: Rarity, recombobulated: boolean): Rarity =>
  recombobulated ? RARITIES[Math.min(RARITIES.indexOf(rarity) + 1, RARITIES.length - 1)] : rarity;

function makeRef(prices: PriceBook | null, owned: ReadonlySet<string>) {
  return (id: string, recombobulated = false): AccessoryRef => {
    const [name, tier] = ITEMS[id];
    const rarity = bump(tier, recombobulated);
    // An upgrade's recipe usually takes the version below it, which is free if the player has it.
    const offer = prices ? bestOffer(id, prices, owned) : null;
    return {
      id,
      name,
      rarity,
      power: POWER[rarity],
      price: offer?.price ?? null,
      offer,
      obtain: ITEMS[id][2] ?? null,
      quest: questFor(id),
    };
  };
}

const byRarityThenName = (a: AccessoryRef, b: AccessoryRef) =>
  RARITIES.indexOf(a.rarity) - RARITIES.indexOf(b.rarity) || a.name.localeCompare(b.name);

/** Index of an accessory within its line: 0 for the first version. */
const rank = (id: string) => Object.values(UPGRADES).reduce((max, later) => Math.max(max, later.indexOf(id) + 1), 0);
const sameLine = (a: string, b: string) =>
  a === b || (UPGRADES[a] ?? []).includes(b) || (UPGRADES[b] ?? []).includes(a);

export function buildAccessoryReport(
  accessories: GearData["accessories"],
  storage: readonly OwnedItem[] = [],
  prices: PriceBook | null = null,
): AccessoryReport {
  const ownedIds = new Set(accessories.owned.map((accessory) => accessory.id));
  const ref = makeRef(prices, ownedIds);
  const bagNames = new Map(accessories.owned.map((accessory) => [accessory.id, accessory.name]));

  // Accessories in the inventory, ender chest or backpacks give no power there.
  const toMove: StoredAccessory[] = [];
  const spare: StoredAccessory[] = [];
  const bestStored = new Map<string, OwnedItem>();
  for (const item of storage) {
    if (!ITEMS[item.id] || item.place === "worn" || item.place === "wardrobe" || item.place === "museum") continue;
    const inBag = [...ownedIds].find((id) => sameLine(id, item.id));
    const entry = { ...ref(item.id, item.recombobulated), where: placeLabel(item), bagHas: inBag ? bagNames.get(inBag)! : null };
    const rival = [...bestStored.keys()].find((id) => sameLine(id, item.id));
    if (inBag && rank(inBag) >= rank(item.id)) spare.push(entry);
    else if (rival && rank(rival) >= rank(item.id)) spare.push(entry);
    else {
      if (rival) {
        const lower = toMove.findIndex((other) => other.id === rival);
        if (lower !== -1) spare.push(...toMove.splice(lower, 1));
        bestStored.delete(rival);
      }
      bestStored.set(item.id, item);
      toMove.push(entry);
    }
  }
  // Lower versions sitting in the bag next to their upgrade.
  for (const accessory of accessories.owned) {
    const higher = (UPGRADES[accessory.id] ?? []).findLast((later) => ownedIds.has(later));
    if (higher && ITEMS[accessory.id]) {
      spare.push({ ...ref(accessory.id, accessory.recombobulated), where: "accessory bag", bagHas: bagNames.get(higher)! });
    }
  }
  const storedIds = new Set(toMove.map((entry) => entry.id));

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
        price: null,
        offer: null,
        obtain: null,
        quest: null,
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
  const have = (id: string) => ownedIds.has(id) || storedIds.has(id);
  const covered = (id: string) => have(id) || (UPGRADES[id] ?? []).some(have);
  const lineStarts = Object.keys(ITEMS).filter((id) => !HAS_LOWER.has(id));
  const missing: MissingAccessory[] = lineStarts
    .filter((id) => !covered(id))
    .map((id) => ({ ...ref(id), upgrades: (UPGRADES[id] ?? []).map((later) => ref(later)) }));

  const bestPower = (entry: MissingAccessory) => entry.upgrades[entry.upgrades.length - 1]?.power ?? entry.power;

  // Rank every purchase by coins per point of power. In a line, the version with the best ratio wins.
  const bestValue: PowerBuy[] = [];
  const offer = (target: AccessoryRef, gain: number, from: string | null) => {
    if (target.price === null || gain <= 0) return null;
    return {
      id: target.id,
      name: target.name,
      rarity: target.rarity,
      gain,
      price: target.price,
      coinsPerPower: target.price / gain,
      from,
      obtain: target.obtain,
      via: target.offer!.via,
      route: describeOffer(target.offer!),
    };
  };
  const cheapest = (offers: (PowerBuy | null)[]) =>
    offers.filter((entry): entry is PowerBuy => entry !== null).sort((a, b) => a.coinsPerPower - b.coinsPerPower)[0];
  for (const entry of missing) {
    const pick = cheapest([entry, ...entry.upgrades].map((version) => offer(version, version.power, null)));
    if (pick) bestValue.push(pick);
  }
  for (const entry of owned) {
    const pick = cheapest(entry.upgrades.map((version) => offer(version, version.power - entry.power, entry.name)));
    if (pick) bestValue.push(pick);
  }
  bestValue.sort((a, b) => a.coinsPerPower - b.coinsPerPower || a.name.localeCompare(b.name));

  const everywhere = new Map<string, string>(accessories.owned.map((accessory) => [accessory.id, accessory.name]));
  for (const item of storage) if (ITEMS[item.id] && !everywhere.has(item.id)) everywhere.set(item.id, item.name);

  return {
    quests: buildQuestGuides(everywhere),
    bestValue,
    owned: owned.sort((a, b) => Number(b.upgrades.length > 0) - Number(a.upgrades.length > 0) || byRarityThenName(a, b)),
    missing: missing.sort(byRarityThenName),
    toMove: toMove.sort(byRarityThenName),
    spare: spare.sort(byRarityThenName),
    totalLines: lineStarts.length,
    ownedLines: lineStarts.filter((id) => ownedIds.has(id) || (UPGRADES[id] ?? []).some((later) => ownedIds.has(later))).length,
    upgradeable: owned.filter((accessory) => accessory.upgrades.length > 0).length,
    powerAvailable:
      owned.reduce((sum, accessory) => sum + accessory.powerGain, 0) +
      missing.reduce((sum, entry) => sum + bestPower(entry), 0),
  };
}
