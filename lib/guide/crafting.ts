import data from "../data/recipes.json";
import { formatCoins, type PriceBook } from "./pricing";

/**
 * Craft-or-buy comparison. Recipes come from the NotEnoughUpdates data
 * repo; ingredient prices are the live Bazaar or lowest Buy It Now price,
 * and an ingredient is itself crafted when that works out cheaper.
 */

type Recipe = [kind: "craft" | "forge", output: number, inputs: Record<string, number>, requires?: string];

const RECIPES = data.recipes as unknown as Record<string, Recipe>;
const NAMES = data.names as Record<string, string>;
const COIN = "SKYBLOCK_COIN";
const MAX_DEPTH = 4;

export const RECIPE_DATA_DATE = data.generatedAt;

export interface CraftPart {
  id: string;
  name: string;
  count: number;
  /** Coins for the whole stack; 0 when the player already owns it. */
  cost: number;
  owned: boolean;
}

export interface CraftQuote {
  cost: number;
  kind: "craft" | "forge";
  parts: CraftPart[];
  /** What unlocks the recipe, e.g. "Spider Slayer 6"; null when nothing is listed. */
  requires: string | null;
}

export interface Offer {
  /** The cheaper of the two, in coins. */
  price: number;
  via: "craft" | "forge" | "buy";
  /** Lowest listing; null when it isn't for sale. */
  buy: number | null;
  /** Crafting cost; null when there is no recipe or an ingredient has no price. */
  craft: CraftQuote | null;
}

const name = (id: string) => NAMES[id] ?? id.toLowerCase().replace(/_/g, " ");

/** Cheapest way to get one unit of an ingredient: buy it, or craft it from its own recipe. */
function unitCost(id: string, prices: PriceBook, depth: number, path: Set<string>): number | null {
  const buy = prices.price(id);
  const craft = depth < MAX_DEPTH ? craftCost(id, prices, undefined, depth + 1, path)?.cost ?? null : null;
  if (buy === null) return craft;
  return craft === null ? buy : Math.min(buy, craft);
}

/**
 * Cost to craft one of `id`. Ingredients in `owned` are free (used for an
 * upgrade whose recipe takes the version the player already has).
 */
export function craftCost(
  id: string,
  prices: PriceBook,
  owned?: ReadonlySet<string>,
  depth = 0,
  path: Set<string> = new Set(),
): CraftQuote | null {
  const recipe = RECIPES[id];
  if (!recipe || path.has(id)) return null;
  const [kind, output, inputs, requires] = recipe;
  const inner = new Set(path).add(id);
  const parts: CraftPart[] = [];
  for (const [ingredient, count] of Object.entries(inputs)) {
    if (ingredient === COIN) {
      parts.push({ id: COIN, name: "coins", count, cost: count, owned: false });
      continue;
    }
    if (depth === 0 && count === 1 && owned?.has(ingredient)) {
      parts.push({ id: ingredient, name: name(ingredient), count, cost: 0, owned: true });
      continue;
    }
    const unit = unitCost(ingredient, prices, depth, inner);
    if (unit === null) return null;
    parts.push({ id: ingredient, name: name(ingredient), count, cost: unit * count, owned: false });
  }
  const total = parts.reduce((sum, part) => sum + part.cost, 0);
  return { cost: total / (output || 1), kind, parts, requires: requires ?? null };
}

/** Compare buying an item with crafting it. Null when neither has a price. */
export function bestOffer(id: string, prices: PriceBook, owned?: ReadonlySet<string>): Offer | null {
  const buy = prices.price(id);
  const craft = craftCost(id, prices, owned);
  if (buy === null && craft === null) return null;
  if (craft !== null && (buy === null || craft.cost < buy)) return { price: craft.cost, via: craft.kind, buy, craft };
  return { price: buy!, via: "buy", buy, craft };
}

/** "14 Enchanted Bone, Weak Wolf Catalyst and your Wolf Talisman". */
export function describeParts(quote: CraftQuote): string {
  const text = quote.parts.map((part) =>
    part.id === COIN
      ? `${formatCoins(part.count)} coins`
      : part.owned
        ? `your ${part.name}`
        : `${part.count > 1 ? `${part.count} ` : ""}${part.name}`,
  );
  return text.length <= 1 ? text.join("") : `${text.slice(0, -1).join(", ")} and ${text[text.length - 1]}`;
}

/** One line saying which route is cheaper and by how much. */
export function describeOffer(offer: Offer): string {
  const verb = offer.craft?.kind === "forge" ? "Forge" : "Craft";
  if (offer.via === "buy") {
    return offer.craft
      ? `Buying is cheaper: ${formatCoins(offer.buy!)} against ${formatCoins(offer.craft.cost)} to ${verb.toLowerCase()}`
      : "No recipe found, so buy it";
  }
  const saving = offer.buy === null ? "not sold on the Auction House" : `${formatCoins(offer.buy)} to buy`;
  const needs = offer.craft!.requires ? `. Needs ${offer.craft!.requires}` : "";
  return `${verb} it for ${formatCoins(offer.price)} (${saving}) from ${describeParts(offer.craft!)}${needs}`;
}
