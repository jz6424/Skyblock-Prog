/** A lookup of live item prices in coins. Pets are keyed `PET:TYPE:TIER`. */
export interface PriceBook {
  price(id: string): number | null;
  /** Cheapest listing of a pet type, optionally limited to some rarities. */
  pet(type: string, tiers?: readonly string[]): number | null;
  /** When the prices were gathered (ms since epoch). */
  at: number;
  size: number;
}

export function priceBook(prices: ReadonlyMap<string, number>, at: number): PriceBook {
  return {
    at,
    size: prices.size,
    price: (id) => prices.get(id) ?? null,
    pet(type, tiers) {
      let best: number | null = null;
      for (const tier of tiers ?? ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY", "MYTHIC"]) {
        const price = prices.get(`PET:${type}:${tier}`);
        if (price !== undefined && (best === null || price < best)) best = price;
      }
      return best;
    },
  };
}

const ARMOR_PIECES = ["_HELMET", "_CHESTPLATE", "_LEGGINGS", "_BOOTS"];
export const setPieces = (prefix: string) => ARMOR_PIECES.map((piece) => prefix + piece);

/** Total of several items; null when any one has no listing. */
export function sumPrices(prices: PriceBook, ids: readonly string[]): number | null {
  let total = 0;
  for (const id of ids) {
    const price = prices.price(id);
    if (price === null) return null;
    total += price;
  }
  return total;
}

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
export const formatCoins = (coins: number) => compact.format(Math.round(coins));
