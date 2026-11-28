import data from "../data/accessories.json";
import { placeLabel, type OwnedItem } from "../skyblock/items";

const ACCESSORY_IDS = new Set(Object.keys(data.items));

/** Ids that share one item id but differ inside (books, potions, runes, pets). */
const NOT_COMPARABLE = /^(ENCHANTED_BOOK|POTION|RUNE|UNIQUE_RUNE|PET|NEW_YEAR_CAKE|ABIPHONE.*|.*_BACKPACK)$/;

export interface DuplicateGear {
  id: string;
  name: string;
  count: number;
  /** e.g. ["ender chest ×2", "backpack 3"]. */
  places: string[];
}

/**
 * Gear the player holds more than one of across inventory, wardrobe, ender
 * chest and backpacks. Accessories are reported separately, and museum
 * donations are left out.
 */
export function findDuplicateGear(items: readonly OwnedItem[]): DuplicateGear[] {
  const groups = new Map<string, OwnedItem[]>();
  for (const item of items) {
    // A museum donation next to a copy in use isn't a spare.
    if (item.place === "museum") continue;
    if (ACCESSORY_IDS.has(item.id) || NOT_COMPARABLE.test(item.id)) continue;
    groups.set(item.id, [...(groups.get(item.id) ?? []), item]);
  }
  const out: DuplicateGear[] = [];
  for (const [id, group] of groups) {
    if (group.length < 2) continue;
    const perPlace = new Map<string, number>();
    for (const item of group) perPlace.set(placeLabel(item), (perPlace.get(placeLabel(item)) ?? 0) + 1);
    out.push({
      id,
      name: group[0].name,
      count: group.length,
      places: [...perPlace].map(([place, count]) => (count > 1 ? `${place} ×${count}` : place)),
    });
  }
  return out.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
