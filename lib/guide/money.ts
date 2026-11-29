import type { PlayerSnapshot } from "../skyblock/types";
import { MONEY_METHODS } from "./money-data";
import type { KitOption, MoneyMethod } from "./money-types";
import { bestOffer } from "./crafting";
import { setPieces, type PriceBook } from "./pricing";

/**
 * Money-making methods, ranked by coins per hour and by setup cost.
 *
 * The figures in `money-data.ts` are what players report in videos, forum
 * threads and the wiki. They move with Bazaar prices and patches, so every
 * method carries its sources and a confidence level, and rates are ranges.
 */

export type MoneySort = "rate" | "setup" | "payback";

const mid = (range: [number, number]) => (range[0] + range[1]) / 2;
const GOOD_PET_TIERS = ["EPIC", "LEGENDARY", "MYTHIC"];

/** Cheapest route for a kit option, and whether that route is crafting. */
function optionPrice(option: KitOption, prices: PriceBook): { cost: number; crafted: boolean } | null {
  if (option.kind === "pet") {
    const cost = prices.pet(option.type, option.tiers ?? GOOD_PET_TIERS);
    return cost === null ? null : { cost, crafted: false };
  }
  const ids = option.kind === "item" ? [option.id] : setPieces(option.prefix);
  let cost = 0;
  let crafted = false;
  for (const id of ids) {
    const offer = bestOffer(id, prices);
    if (!offer) return null;
    cost += offer.price;
    crafted ||= offer.via !== "buy";
  }
  return { cost, crafted };
}

function ownsOption(option: KitOption, s: PlayerSnapshot): boolean {
  if (option.kind === "pet") {
    const tiers = option.tiers ?? GOOD_PET_TIERS;
    return s.pets.all.some((owned) => owned.type === option.type && tiers.includes(owned.tier));
  }
  const ids = new Set(s.gear?.items.map((owned) => owned.id));
  if (option.kind === "item") return ids.has(option.id);
  return setPieces(option.prefix).filter((piece) => ids.has(piece)).length >= 3;
}

const RARITIES = ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY", "MYTHIC"];
const lower = (tier: string) => tier.toLowerCase();

/** The best qualifying pet the player owns for an option: highest rarity, then highest level. */
function ownedPet(option: Extract<KitOption, { kind: "pet" }>, s: PlayerSnapshot) {
  const tiers = option.tiers ?? GOOD_PET_TIERS;
  return (
    s.pets.all
      .filter((pet) => pet.type === option.type && tiers.includes(pet.tier))
      .sort((a, b) => RARITIES.indexOf(b.tier) - RARITIES.indexOf(a.tier) || b.level - a.level)[0] ?? null
  );
}

function petNote(option: KitOption, owned: boolean, prices: PriceBook, s?: PlayerSnapshot): string | null {
  if (option.kind !== "pet") return null;
  if (owned && s) {
    const mine = ownedPet(option, s);
    if (!mine) return null;
    const short = option.minLevel && mine.level < option.minLevel ? `, the guide asks for level ${option.minLevel}` : "";
    return `yours is ${lower(mine.tier)}, level ${mine.level}${short}`;
  }
  // Which rarity the cheapest qualifying listing is.
  let best: { tier: string; price: number } | null = null;
  for (const tier of option.tiers ?? GOOD_PET_TIERS) {
    const price = prices.pet(option.type, [tier]);
    if (price !== null && (!best || price < best.price)) best = { tier, price };
  }
  return best ? `cheapest listing is ${lower(best.tier)}` : null;
}

export type OptionStatus = "owned" | "needed" | "upgrade" | "alternative" | "covered";

export interface KitRow {
  name: string;
  /** For pets: the rarity the player owns, or the rarity of the cheapest listing. */
  note: string | null;
  /** Cheapest live route in coins; null when there is no price. */
  cost: number | null;
  crafted: boolean;
  /**
   * owned: the player has it. needed: the basic buy for an empty slot.
   * upgrade: better than what they own or need. alternative: an equal
   * choice. covered: below what they already own.
   */
  status: OptionStatus;
}

export interface KitLine {
  slot: string;
  optional: boolean;
  sameLevel: boolean;
  /** What fills the slot: the best owned option, or the basic one to buy. */
  name: string;
  owned: boolean;
  /** Coins to get it; 0 when owned, null when no live price exists. */
  cost: number | null;
  /** True when crafting it from materials is cheaper than buying it. */
  crafted: boolean;
  /** Every option for the slot, basic first. */
  rows: KitRow[];
}

export interface KitCost {
  lines: KitLine[];
  /** Coins still to spend on the basic option of each required slot. */
  total: number;
  /** Required slots with no live price, so the total leaves them out. */
  unpriced: number;
  /** Coins for the basic option of the optional slots the player lacks. */
  optionalTotal: number;
  /** Coins to go from the basic kit to the best option in every slot. */
  upgradeTotal: number;
}

/**
 * Price a method's kit from live listings, option by option. With a
 * snapshot, options the player owns cost nothing and anything better is
 * marked as an upgrade. Returns null without a kit or prices.
 */
export function kitCost(method: MoneyMethod, prices: PriceBook | null, s?: PlayerSnapshot): KitCost | null {
  if (!method.kit || !prices) return null;
  const lines: KitLine[] = method.kit.map(({ slot, options, sameLevel = false, optional = false }) => {
    const quotes = options.map((option) => optionPrice(option, prices));
    const ownedFlags = options.map((option) => Boolean(s?.gear) && ownsOption(option, s!));
    const ownedIndex = ownedFlags.lastIndexOf(true);
    // With nothing owned, the basic buy is the cheapest priced option (the first one if none has a price).
    let pick = 0;
    quotes.forEach((quote, index) => {
      if (quote && (!quotes[pick] || quote.cost < quotes[pick]!.cost)) pick = index;
    });
    const floor = ownedIndex >= 0 ? ownedIndex : pick;
    const rows: KitRow[] = options.map((option, index) => ({
      name: option.name,
      note: petNote(option, ownedFlags[index], prices, s),
      cost: quotes[index]?.cost ?? null,
      crafted: quotes[index]?.crafted ?? false,
      status: ownedFlags[index]
        ? "owned"
        : ownedIndex < 0 && index === pick
          ? "needed"
          : sameLevel
            ? "alternative"
            : index > floor
              ? "upgrade"
              : "covered",
    }));
    const chosen = ownedIndex >= 0 ? ownedIndex : pick;
    return {
      slot,
      optional,
      sameLevel,
      name: options[chosen].name,
      owned: ownedIndex >= 0,
      cost: ownedIndex >= 0 ? 0 : quotes[pick]?.cost ?? null,
      crafted: ownedIndex >= 0 ? false : quotes[pick]?.crafted ?? false,
      rows,
    };
  });
  const required = lines.filter((line) => !line.optional);
  // The step from what fills each slot now to its top option.
  const upgradeTotal = lines.reduce((sum, line) => {
    if (line.sameLevel) return sum;
    const top = line.rows[line.rows.length - 1];
    return top.status === "upgrade" && top.cost !== null ? sum + top.cost : sum;
  }, 0);
  return {
    lines,
    total: required.reduce((sum, line) => sum + (line.cost ?? 0), 0),
    unpriced: required.filter((line) => line.cost === null).length,
    optionalTotal: lines.filter((line) => line.optional).reduce((sum, line) => sum + (line.cost ?? 0), 0),
    upgradeTotal,
  };
}

/** Hours of running the method before it has paid for a good setup bought from scratch. */
export const paybackHours = (method: MoneyMethod) => (mid(method.rate) > 0 ? mid(method.setup) / mid(method.rate) : Infinity);

/** Ranks by the base setup: what a good kit costs from scratch. */
export function sortMethods(methods: readonly MoneyMethod[], sort: MoneySort): MoneyMethod[] {
  const list = [...methods];
  if (sort === "setup") return list.sort((a, b) => mid(a.setup) - mid(b.setup) || mid(b.rate) - mid(a.rate));
  if (sort === "payback") return list.sort((a, b) => paybackHours(a) - paybackHours(b) || mid(b.rate) - mid(a.rate));
  return list.sort((a, b) => mid(b.rate) - mid(a.rate) || mid(a.setup) - mid(b.setup));
}

export interface MethodStatus {
  method: MoneyMethod;
  /** Requirements the player has not met; empty means they can start. */
  missing: string[];
  /** Requirements we could not check because of API settings. */
  unknown: string[];
  /** Whether purse plus bank cover what is left to buy. */
  affordable: boolean | null;
  /** The kit priced for this player, when prices and inventory are available. */
  kit: KitCost | null;
  /**
   * The base setup range scaled down by the share of the kit the player
   * already owns, in millions. Null when we can't tell what they own.
   */
  yourSetup: [low: number, high: number] | null;
  /** Midpoint of what is left to spend, in millions. */
  setupLeft: number;
}

/**
 * Share of a method's kit the player still lacks, by live value where every
 * slot is priced and by slot count otherwise.
 */
function missingShare(method: MoneyMethod, mine: KitCost, prices: PriceBook | null): number {
  const full = kitCost(method, prices);
  if (full && full.unpriced === 0 && mine.unpriced === 0 && full.total > 0) return Math.min(1, mine.total / full.total);
  const required = mine.lines.filter((line) => !line.optional);
  return required.filter((line) => !line.owned).length / Math.max(1, required.length);
}

export function methodStatus(method: MoneyMethod, s: PlayerSnapshot, prices: PriceBook | null = null): MethodStatus {
  const missing: string[] = [];
  const unknown: string[] = [];
  for (const requirement of method.requires) {
    const met = requirement.met(s);
    if (met === null) unknown.push(requirement.label);
    else if (!met) missing.push(requirement.label);
  }
  const coins = s.coins.bank === null ? null : s.coins.purse + s.coins.bank;
  const kit = s.gear ? kitCost(method, prices, s) : null;
  const share = kit ? missingShare(method, kit, prices) : null;
  const yourSetup: [number, number] | null = share === null ? null : [method.setup[0] * share, method.setup[1] * share];
  const setupLeft = mid(yourSetup ?? method.setup);
  return {
    method,
    missing,
    unknown,
    kit,
    yourSetup,
    setupLeft,
    affordable: coins === null ? null : coins >= setupLeft * 1_000_000,
  };
}

export interface MoneyPlan {
  /** Best-paying methods the player qualifies for and can afford to set up. */
  now: MethodStatus[];
  /** Better-paying methods that need one or two more requirements, or more coins. */
  buildToward: MethodStatus[];
  /** Every method with its status, best-paying first. */
  all: MethodStatus[];
}

export function buildMoneyPlan(s: PlayerSnapshot, prices: PriceBook | null = null): MoneyPlan {
  const ranked = sortMethods(MONEY_METHODS, "rate").map((method) => methodStatus(method, s, prices));
  // "Now" means every requirement met and the setup within reach of their coins.
  const ready = (status: MethodStatus) => status.missing.length === 0 && status.affordable !== false;
  const now = ranked.filter(ready).slice(0, 4);
  const best = now[0] ? mid(now[0].method.rate) : 0;
  const buildToward = ranked
    .filter((status) => !ready(status) && status.missing.length <= 2 && mid(status.method.rate) > best)
    .sort((a, b) => a.missing.length - b.missing.length || mid(b.method.rate) - mid(a.method.rate))
    .slice(0, 4);
  return { now, buildToward, all: ranked };
}

export const formatMillions = (value: number) =>
  value === 0 ? "0" : value >= 1000 ? `${+(value / 1000).toFixed(1)}B` : value >= 1 ? `${+value.toFixed(1)}M` : `${Math.round(value * 1000)}K`;
export const formatRange = ([low, high]: [number, number]) =>
  low === high ? formatMillions(low) : `${formatMillions(low)} to ${formatMillions(high)}`;

export { MONEY_METHODS };
export type { Confidence, KitSlot, MoneyMethod, Requirement } from "./money-types";
