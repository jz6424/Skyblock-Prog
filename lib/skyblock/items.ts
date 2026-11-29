import accessoryData from "../data/accessories.json";
import { decodeInventory, type NbtValue } from "./nbt";

type Json = Record<string, unknown>;
type Compound = { [key: string]: NbtValue };

export type ItemPlace = "worn" | "wardrobe" | "inventory" | "ender chest" | "backpack" | "personal vault" | "museum";

const ACCESSORY_IDS = new Set(Object.keys(accessoryData.items));

export interface OwnedItem {
  /** SkyBlock item id, e.g. `POWER_WITHER_CHESTPLATE`. */
  id: string;
  /** Display name without colour codes, stars or reforge prefix. */
  name: string;
  place: ItemPlace;
  /** Backpack number as shown in game (1-based), when `place` is "backpack". */
  backpack?: number;
  recombobulated: boolean;
  /** Dungeon stars; null when the item has never been starred. */
  stars: number | null;
  reforge: string | null;
  hotPotatoBooks: number;
}

export interface GearData {
  /** Every armor piece, weapon and tool found, most accessible place first. */
  items: OwnedItem[];
  accessories: {
    unique: number;
    recombobulated: number;
    /** One entry per distinct accessory in the bag. */
    owned: { id: string; name: string; recombobulated: boolean }[];
  };
}

const isCompound = (value: unknown): value is Compound =>
  typeof value === "object" && value !== null && !Array.isArray(value) && !(value instanceof Uint8Array);

function cleanName(raw: unknown, reforge: string | null): string {
  let name = String(raw ?? "")
    .replace(/§./g, "")
    .replace(/[✪➊➋➌➍➎⚚✦]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (reforge) {
    const prefix = `${reforge.replace(/_/g, " ")} `;
    if (name.toLowerCase().startsWith(prefix)) name = name.slice(prefix.length);
  }
  return name;
}

function readItems(blob: unknown, place: ItemPlace): (OwnedItem & { uuid: string | null })[] {
  const data = isCompound(blob) || (blob && typeof blob === "object") ? (blob as Json).data : null;
  if (typeof data !== "string" || !data) return [];
  let decoded: Compound[];
  try {
    decoded = decodeInventory(data);
  } catch {
    return [];
  }
  const out: (OwnedItem & { uuid: string | null })[] = [];
  for (const item of decoded) {
    const tag = item.tag;
    if (!isCompound(tag) || !isCompound(tag.ExtraAttributes)) continue;
    const extra = tag.ExtraAttributes;
    if (typeof extra.id !== "string") continue;
    const reforge = typeof extra.modifier === "string" ? extra.modifier : null;
    const stars =
      typeof extra.upgrade_level === "number"
        ? extra.upgrade_level
        : typeof extra.dungeon_item_level === "number"
          ? extra.dungeon_item_level
          : null;
    out.push({
      id: extra.id,
      name: cleanName(isCompound(tag.display) ? tag.display.Name : extra.id, reforge),
      place,
      recombobulated: extra.rarity_upgrades === 1,
      stars,
      reforge,
      hotPotatoBooks: typeof extra.hot_potato_count === "number" ? extra.hot_potato_count : 0,
      uuid: typeof extra.uuid === "string" ? extra.uuid : null,
    });
  }
  return out;
}

const child = (source: unknown, key: string): unknown =>
  source && typeof source === "object" ? (source as Json)[key] : undefined;

/**
 * Collect a member's gear from every storage the API exposes, plus items
 * donated to the museum. Returns null when the Inventory API setting is off
 * (`inventory` is then missing).
 */
export function readGear(member: Json, museum?: Json | null): GearData | null {
  const inventory = child(member, "inventory");
  if (!inventory || typeof inventory !== "object") return null;

  const found: (OwnedItem & { uuid: string | null })[] = [
    ...readItems(child(inventory, "inv_armor"), "worn"),
    ...readItems(child(inventory, "equipment_contents"), "worn"),
    ...readItems(child(inventory, "inv_contents"), "inventory"),
  ];

  // The wardrobe lives in `loadout` (one blob per slot); older data used `wardrobe_contents`.
  for (const group of ["armor", "equipment"]) {
    for (const loadout of Object.values((child(child(member, "loadout"), group) as Json) ?? {})) {
      if (!loadout || typeof loadout !== "object") continue;
      for (const slot of Object.values(loadout as Json)) found.push(...readItems(slot, "wardrobe"));
    }
  }
  found.push(...readItems(child(inventory, "wardrobe_contents"), "wardrobe"));
  found.push(...readItems(child(inventory, "ender_chest_contents"), "ender chest"));
  for (const [slot, backpack] of Object.entries((child(inventory, "backpack_contents") as Json) ?? {})) {
    const number = Number(slot) + 1;
    found.push(...readItems(backpack, "backpack").map((item) => ({ ...item, backpack: number })));
  }

  found.push(...readItems(child(inventory, "personal_vault_contents"), "personal vault"));

  // Donated items stay listed while borrowed; the copy in the inventory is seen first.
  for (const donation of [
    ...Object.values((child(museum, "items") as Json) ?? {}),
    ...((child(museum, "special") as unknown[]) ?? []),
  ]) {
    found.push(...readItems(child(donation, "items"), "museum"));
  }

  // The worn set also appears in its wardrobe slot; keep the first sighting.
  const seen = new Set<string>();
  const items: OwnedItem[] = [];
  for (const { uuid, ...item } of found) {
    if (uuid) {
      if (seen.has(uuid)) continue;
      seen.add(uuid);
    } else if (!ACCESSORY_IDS.has(item.id)) {
      // Items without a uuid are stackables and materials, not gear. Some old accessories have none.
      continue;
    }
    items.push(item);
  }

  const bag = readItems(child(child(inventory, "bag_contents"), "talisman_bag"), "inventory");
  const uniqueAccessories = new Map<string, { id: string; name: string; recombobulated: boolean }>();
  for (const { id, name, recombobulated } of bag) {
    const seenBefore = uniqueAccessories.get(id);
    uniqueAccessories.set(id, { id, name, recombobulated: recombobulated || Boolean(seenBefore?.recombobulated) });
  }
  const owned = [...uniqueAccessories.values()];

  return {
    items,
    accessories: {
      unique: owned.length,
      recombobulated: owned.filter((accessory) => accessory.recombobulated).length,
      owned,
    },
  };
}

/** "ender chest", "backpack 3", "wardrobe"... */
export const placeLabel = (item: Pick<OwnedItem, "place" | "backpack">): string =>
  item.place === "backpack" && item.backpack ? `backpack ${item.backpack}` : item.place;
