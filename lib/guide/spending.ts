import type { PlayerSnapshot } from "../skyblock/types";
import type { AccessoryReport, PowerBuy } from "./accessories";
import { bestOffer } from "./crafting";
import type { GearAdvice } from "./gear";
import type { MoneyPlan } from "./money";
import type { MuseumReport } from "./museum";
import { setPieces, type PriceBook } from "./pricing";

/**
 * What to spend coins on, in order, with what the player can buy today and
 * how long the rest takes to save for.
 *
 * Ordering is a rule of thumb, not an optimiser:
 *   1. gear that unlocks a better-paying money method and pays for itself
 *      within PAYBACK_LIMIT_HOURS, fastest payback first;
 *   2. the cheapest accessory power;
 *   3. the next gear tier in each slot the player can already use;
 *   4. more accessory power, then Museum XP;
 *   5. income gear with a slow payback.
 * Coins on hand go to whatever they cover, top down. The rest is saved for
 * in order at the low end of the player's best steady method, which rises
 * once gear for a better method has been bought.
 */

const PAYBACK_LIMIT_HOURS = 30;
const BUNDLE_SIZE = 8;

export type SpendKind = "income" | "power" | "gear" | "museum";

export interface SpendItem {
  id: string;
  kind: SpendKind;
  title: string;
  /** Coins. */
  cost: number;
  /** What it gets you, e.g. "+38 Accessory Power". */
  benefit: string;
  /** The ratio it was ranked by, e.g. "42K per power". */
  rate: string;
  /** Lines to buy or craft. */
  lines: string[];
  /** True when the coins on hand cover it after everything above it. */
  buyNow: boolean;
  /** Hours of play, from now, until it is affordable; 0 when `buyNow`. Null without an income figure. */
  hoursUntil: number | null;
}

export interface SpendingPlan {
  /** Purse plus bank; null when the bank is hidden. */
  coins: number | null;
  /** The method the saving times assume, and its coins per hour. */
  income: { method: string; perHour: number } | null;
  items: SpendItem[];
  /** Total of the items marked "buy now". */
  spendNow: number;
}

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const coinsText = (coins: number) => compact.format(Math.round(coins));
const mid = (range: [number, number]) => (range[0] + range[1]) / 2;

type Draft = Omit<SpendItem, "buyNow" | "hoursUntil"> & { tier: number; order: number; newIncome?: { method: string; perHour: number } };

function powerBundles(report: AccessoryReport): Draft[] {
  const out: Draft[] = [];
  for (let start = 0; start < Math.min(report.bestValue.length, BUNDLE_SIZE * 3); start += BUNDLE_SIZE) {
    const buys: PowerBuy[] = report.bestValue.slice(start, start + BUNDLE_SIZE);
    const cost = buys.reduce((sum, buy) => sum + buy.price, 0);
    const gain = buys.reduce((sum, buy) => sum + buy.gain, 0);
    const index = start / BUNDLE_SIZE;
    out.push({
      id: `power-${index}`,
      kind: "power",
      title: index === 0 ? `The ${buys.length} cheapest accessories` : `The next ${buys.length} accessories`,
      cost,
      benefit: `+${gain} Accessory Power`,
      rate: `${coinsText(cost / gain)} per power`,
      lines: buys.map((buy) => `${buy.name}: +${buy.gain} power for ${coinsText(buy.price)}, ${buy.via === "buy" ? "buy" : buy.via}`),
      tier: index === 0 ? 2 : 4,
      order: index,
    });
  }
  return out;
}

function gearRung(advice: GearAdvice, prices: PriceBook, stageIndex: number): Draft | null {
  const next = advice.next;
  if (!next || next.blockedBy || next.rung.stage > stageIndex) return null;
  let best: { name: string; cost: number } | null = null;
  for (const option of next.rung.options.filter((candidate) => candidate.recommended)) {
    let cost: number | null = 0;
    if (advice.ladder.kind === "pet") {
      cost = option.ids.map((type) => prices.pet(type, ["EPIC", "LEGENDARY", "MYTHIC"])).find((price) => price !== null) ?? null;
    } else {
      // A slot filled by several ids (a set, or alternatives): take sets whole, alternatives by the cheapest.
      const groups = advice.ladder.kind === "armor-set" ? option.ids.map(setPieces) : option.ids.map((id) => [id]);
      let cheapest: number | null = null;
      for (const group of groups) {
        const offers = group.map((id) => bestOffer(id, prices));
        if (offers.some((offer) => offer === null)) continue;
        const total = offers.reduce((sum, offer) => sum + offer!.price, 0);
        if (cheapest === null || total < cheapest) cheapest = total;
      }
      cost = cheapest;
    }
    if (cost !== null && (best === null || cost < best.cost)) best = { name: option.name, cost };
  }
  if (!best) return null;
  return {
    id: `gear-${advice.ladder.id}`,
    kind: "gear",
    title: `${advice.ladder.title}: ${best.name}`,
    cost: best.cost,
    benefit: `Your next ${advice.ladder.title.toLowerCase()} tier, ${next.rung.label.toLowerCase()}`,
    rate: advice.have ? `replaces ${advice.have.name}` : "you have nothing in this slot yet",
    lines: [`${best.name} for about ${coinsText(best.cost)} bare`, ...(next.rung.note ? [next.rung.note] : [])],
    tier: 3,
    order: best.cost,
  };
}

export function buildSpendingPlan(
  s: PlayerSnapshot,
  stageIndex: number,
  context: {
    money: MoneyPlan;
    accessories: AccessoryReport | null;
    museum: MuseumReport | null;
    gear: GearAdvice[] | null;
    prices: PriceBook | null;
  },
): SpendingPlan | null {
  const { money, accessories, museum, gear, prices } = context;
  if (!prices) return null;

  // What the player can run today with nothing more to buy. Event-only methods don't count as steady income.
  const steady = money.all.filter((status) => !status.method.eventOnly && status.missing.length === 0);
  const current = steady.find((status) => (status.kit ? status.kit.total === 0 && status.kit.unpriced === 0 : true));
  let income = current ? { method: current.method.name, perHour: current.method.rate[0] * 1_000_000 } : null;
  const drafts: Draft[] = [];

  // Gear that opens a better-paying method the player already qualifies for.
  // Pick the fastest payback, then only methods that beat the one just picked.
  let rate = current ? mid(current.method.rate) : 0;
  let beats = current ? current.method.name : "what you earn now";
  const pool = steady.filter((status) => status.kit && status.kit.total > 0 && status.kit.unpriced === 0);
  for (let picked = 0; picked < 2; picked++) {
    const best = pool
      .filter((status) => mid(status.method.rate) > rate)
      .map((status) => ({ status, payback: status.kit!.total / ((mid(status.method.rate) - rate) * 1_000_000) }))
      .sort((a, b) => a.payback - b.payback)[0];
    if (!best) break;
    const { status, payback } = best;
    const extra = (mid(status.method.rate) - rate) * 1_000_000;
    drafts.push({
      id: `income-${status.method.id}`,
      kind: "income",
      title: `Gear for ${status.method.name}`,
      cost: status.kit!.total,
      benefit: `About ${coinsText(extra)} more an hour than ${beats}${status.method.confidence === "low" ? " (a low-confidence figure)" : ""}`,
      rate: `pays for itself in ${payback < 1 ? "under an hour" : `about ${payback < 10 ? payback.toFixed(1) : Math.round(payback)} hours`}`,
      lines: status.kit!.lines
        .filter((line) => !line.owned && !line.optional)
        .map((line) => `${line.name}: ${line.cost === null ? "no live price" : coinsText(line.cost)}${line.crafted ? ", cheaper to craft" : ""}`),
      tier: payback <= PAYBACK_LIMIT_HOURS ? 1 : 5,
      order: picked,
      newIncome: { method: status.method.name, perHour: status.method.rate[0] * 1_000_000 },
    });
    rate = mid(status.method.rate);
    beats = status.method.name;
  }

  if (accessories) drafts.push(...powerBundles(accessories));
  for (const advice of gear ?? []) {
    const rung = gearRung(advice, prices, stageIndex);
    if (rung) drafts.push(rung);
  }

  if (museum) {
    const entries = museum.toBuy.filter((entry) => entry.price !== null).slice(0, 10);
    const cost = entries.reduce((sum, entry) => sum + entry.price!, 0);
    const xp = entries.reduce((sum, entry) => sum + entry.xp, 0);
    if (entries.length && cost > 0) {
      drafts.push({
        id: "museum",
        kind: "museum",
        title: `The ${entries.length} best-value Museum donations`,
        cost,
        benefit: `+${xp} SkyBlock XP, ${(xp / 100).toFixed(1)} levels`,
        rate: `${(xp / (cost / 1_000_000)).toFixed(1)} XP per million coins`,
        lines: entries.map((entry) => `${entry.name}: +${entry.xp} XP for ${coinsText(entry.price!)}${entry.via && entry.via !== "buy" ? ", craft" : ""}`),
        tier: 4,
        order: 10,
      });
    }
  }

  drafts.sort((a, b) => a.tier - b.tier || a.order - b.order);

  // Walk the list with the coins on hand, then with income from playing.
  const coins = s.coins.bank === null ? null : s.coins.purse + s.coins.bank;
  let budget = coins ?? 0;
  let hours = 0;
  let spendNow = 0;
  const items: SpendItem[] = drafts.map((draft) => {
    const { newIncome } = draft;
    const item = {
      id: draft.id,
      kind: draft.kind,
      title: draft.title,
      cost: draft.cost,
      benefit: draft.benefit,
      rate: draft.rate,
      lines: draft.lines,
    };
    let buyNow = false;
    let hoursUntil: number | null = 0;
    if (coins === null) {
      hoursUntil = null;
    } else if (item.cost <= budget) {
      // Coins on hand go to whatever they cover, in order.
      buyNow = true;
      budget -= item.cost;
      spendNow += item.cost;
    } else if (income && income.perHour > 0) {
      // The rest is saved for in order, out of income.
      hours += item.cost / income.perHour;
      hoursUntil = hours;
    } else {
      hoursUntil = null;
    }
    // Once the gear is bought, saving speeds up to the new method's rate.
    if (newIncome && (!income || newIncome.perHour > income.perHour)) income = newIncome;
    return { ...item, buyNow, hoursUntil };
  });

  return {
    coins,
    income: current ? { method: current.method.name, perHour: current.method.rate[0] * 1_000_000 } : null,
    items,
    spendNow,
  };
}
