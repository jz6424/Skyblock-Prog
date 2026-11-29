import data from "../data/museum.json";
import { placeLabel, type OwnedItem } from "../skyblock/items";
import { bestOffer, describeOffer } from "./crafting";
import type { PriceBook } from "./pricing";

/**
 * What a player has not yet donated to the Museum, with the SkyBlock XP
 * each donation gives and, when prices are loaded, the XP per coin.
 * Entries and XP values come from Hypixel's item data.
 */

const ITEMS = data.items as unknown as Record<string, [name: string, xp: number, category: string]>;
const SETS = data.sets as unknown as Record<string, [name: string, xp: number, category: string, pieces: string[]]>;
const UPGRADES = data.upgrades as Record<string, string>;

export const MUSEUM_DATA_DATE = data.generatedAt;

/** Entries that an upgrade of this one also fills, lowest first. */
const LOWER: Record<string, string[]> = {};
for (const [lower, higher] of Object.entries(UPGRADES)) (LOWER[higher] ??= []).push(lower);
function allLower(id: string, seen = new Set<string>()): string[] {
  const out: string[] = [];
  for (const lower of LOWER[id] ?? []) {
    if (seen.has(lower)) continue;
    seen.add(lower);
    out.push(lower, ...allLower(lower, seen));
  }
  return out;
}

const isEntry = (id: string) => id in ITEMS || id in SETS;
const entryName = (id: string) => ITEMS[id]?.[0] ?? SETS[id]?.[0] ?? id;
const entryXp = (id: string) => ITEMS[id]?.[1] ?? SETS[id]?.[1] ?? 0;

/** The armor pieces a set donation needs; equipment pieces are separate slots in game. */
function setArmor(id: string): string[] {
  const pieces = SETS[id][3];
  const armor = pieces.filter((piece) => /_(HELMET|CHESTPLATE|LEGGINGS|BOOTS)$|^(HELMET|CHESTPLATE|LEGGINGS|BOOTS)_|_(HELMET|CHESTPLATE|LEGGINGS|BOOTS)_/.test(piece));
  return armor.length ? armor : pieces;
}

export interface MuseumEntry {
  id: string;
  name: string;
  category: string;
  /** XP gained by donating this, including lower tiers it fills. */
  xp: number;
  /** Cheapest live route in coins, buying or crafting; null when neither is priced. */
  price: number | null;
  /** How the price is reached, for a single item: craft, forge or buy. */
  via: "craft" | "forge" | "buy" | null;
  /** One line comparing crafting with buying; null for sets and unpriced entries. */
  route: string | null;
  /** SkyBlock XP per million coins. */
  xpPerMillion: number | null;
  /** Where the player already holds it, if they do. */
  where: string | null;
}

export interface MuseumReport {
  donated: number;
  total: number;
  xpMissing: number;
  /** Owned but not donated: free XP. */
  ownedNotDonated: MuseumEntry[];
  /** Not owned, best XP per coin first; unpriced entries last. */
  toBuy: MuseumEntry[];
}

export function buildMuseumReport(
  donatedIds: readonly string[],
  items: readonly OwnedItem[],
  prices: PriceBook | null,
): MuseumReport {
  // Donating an upgrade also fills the entries below it.
  const filled = new Set<string>();
  for (const id of donatedIds) {
    if (!isEntry(id)) continue;
    filled.add(id);
    for (const lower of allLower(id)) filled.add(lower);
  }

  const held = new Map<string, OwnedItem>();
  for (const item of items) if (item.place !== "museum" && !held.has(item.id)) held.set(item.id, item);

  const all = [...Object.keys(ITEMS), ...Object.keys(SETS)];
  const ownedNotDonated: MuseumEntry[] = [];
  const toBuy: MuseumEntry[] = [];
  let xpMissing = 0;

  for (const id of all) {
    if (filled.has(id)) continue;
    xpMissing += entryXp(id);
    const needs = id in SETS ? setArmor(id) : [id];
    const xp = entryXp(id) + allLower(id).filter((lower) => !filled.has(lower)).reduce((sum, lower) => sum + entryXp(lower), 0);
    // A set is the sum of its pieces, each by its own cheapest route.
    const offers = prices ? needs.map((piece) => bestOffer(piece, prices)) : [];
    const price = offers.length && offers.every((offer) => offer !== null) ? offers.reduce((sum, offer) => sum + offer!.price, 0) : null;
    const single = needs.length === 1 ? offers[0] ?? null : null;
    const owned = needs.every((piece) => held.has(piece));
    const entry: MuseumEntry = {
      id,
      name: entryName(id),
      category: (ITEMS[id]?.[2] ?? SETS[id][2]).toLowerCase(),
      xp,
      price,
      via: single ? single.via : price !== null && offers.some((offer) => offer!.via !== "buy") ? "craft" : price !== null ? "buy" : null,
      route: single ? describeOffer(single) : null,
      xpPerMillion: price ? xp / (price / 1_000_000) : null,
      where: owned ? placeLabel(held.get(needs[0])!) : null,
    };
    (owned ? ownedNotDonated : toBuy).push(entry);
  }

  ownedNotDonated.sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name));
  toBuy.sort(
    (a, b) =>
      (b.xpPerMillion ?? -1) - (a.xpPerMillion ?? -1) || b.xp - a.xp || a.name.localeCompare(b.name),
  );

  return { donated: all.length - ownedNotDonated.length - toBuy.length, total: all.length, xpMissing, ownedNotDonated, toBuy };
}
