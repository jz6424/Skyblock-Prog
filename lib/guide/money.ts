import type { PlayerSnapshot } from "../skyblock/types";
import { MONEY_METHODS } from "./money-data";
import type { MoneyMethod } from "./money-types";

/**
 * Money-making methods, ranked by coins per hour and by setup cost.
 *
 * The figures in `money-data.ts` are what players report in videos, forum
 * threads and the wiki. They move with Bazaar prices and patches, so every
 * method carries its sources and a confidence level, and rates are ranges.
 */

export type MoneySort = "rate" | "setup" | "payback";

const mid = (range: [number, number]) => (range[0] + range[1]) / 2;

/** Hours of running the method before it has paid for its own setup. */
export const paybackHours = (method: MoneyMethod) => (mid(method.rate) > 0 ? mid(method.setup) / mid(method.rate) : Infinity);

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
  /** Setup cost (midpoint) the player can cover from purse plus bank. */
  affordable: boolean | null;
}

export function methodStatus(method: MoneyMethod, s: PlayerSnapshot): MethodStatus {
  const missing: string[] = [];
  const unknown: string[] = [];
  for (const requirement of method.requires) {
    const met = requirement.met(s);
    if (met === null) unknown.push(requirement.label);
    else if (!met) missing.push(requirement.label);
  }
  const coins = s.coins.bank === null ? null : s.coins.purse + s.coins.bank;
  return { method, missing, unknown, affordable: coins === null ? null : coins >= mid(method.setup) * 1_000_000 };
}

export interface MoneyPlan {
  /** Best-paying methods the player qualifies for and can afford to set up. */
  now: MethodStatus[];
  /** Better-paying methods that need one or two more requirements, or more coins. */
  buildToward: MethodStatus[];
}

export function buildMoneyPlan(s: PlayerSnapshot): MoneyPlan {
  const ranked = sortMethods(MONEY_METHODS, "rate").map((method) => methodStatus(method, s));
  // "Now" means every requirement met and the setup within reach of their coins.
  const ready = (status: MethodStatus) => status.missing.length === 0 && status.affordable !== false;
  const now = ranked.filter(ready).slice(0, 4);
  const best = now[0] ? mid(now[0].method.rate) : 0;
  const buildToward = ranked
    .filter((status) => !ready(status) && status.missing.length <= 2 && mid(status.method.rate) > best)
    .sort((a, b) => a.missing.length - b.missing.length || mid(b.method.rate) - mid(a.method.rate))
    .slice(0, 4);
  return { now, buildToward };
}

export const formatMillions = (value: number) =>
  value === 0 ? "0" : value >= 1000 ? `${+(value / 1000).toFixed(1)}B` : value >= 1 ? `${+value.toFixed(1)}M` : `${Math.round(value * 1000)}K`;
export const formatRange = ([low, high]: [number, number]) =>
  low === high ? formatMillions(low) : `${formatMillions(low)} to ${formatMillions(high)}`;

export { MONEY_METHODS };
export type { Confidence, MoneyMethod, Requirement } from "./money-types";
