import { describe, expect, it } from "vitest";
import { DEMO_GARDEN, DEMO_GEAR, DEMO_NAME, DEMO_PROFILES, DEMO_UUID } from "../lib/demo/profile";
import { buildAccessoryReport } from "../lib/guide/accessories";
import { buildGearAdvice } from "../lib/guide/gear";
import { buildMoneyPlan } from "../lib/guide/money";
import { buildMuseumReport } from "../lib/guide/museum";
import { priceBook } from "../lib/guide/pricing";
import { buildSpendingPlan } from "../lib/guide/spending";
import { buildSnapshot } from "../lib/skyblock/snapshot";

const PRICES = {
  // Accessories
  FEATHER_RING: 40_000,
  SPEED_RING: 60_000,
  CANDY_ARTIFACT: 900_000,
  INTIMIDATION_ARTIFACT: 2_000_000,
  // Gear ladders
  SHADOW_ASSASSIN_HELMET: 2e6,
  SHADOW_ASSASSIN_CHESTPLATE: 6e6,
  SHADOW_ASSASSIN_LEGGINGS: 4e6,
  SHADOW_ASSASSIN_BOOTS: 2e6,
  LIVID_DAGGER: 8e6,
  // Quartz mining kit
  TITANIUM_DRILL_1: 40e6,
  "PET:SCATHA:RARE": 30e6,
  MINERAL_BOOTS: 5e6,
  // Museum
  DARK_CLAYMORE: 300e6,
  LEAPING_SWORD: 500_000,
};
const prices = priceBook(new Map(Object.entries(PRICES)), 0);

function plan(coins: number, combat = 31) {
  const s = buildSnapshot({
    player: { uuid: DEMO_UUID, name: DEMO_NAME },
    profiles: DEMO_PROFILES,
    profile: DEMO_PROFILES[0],
    garden: DEMO_GARDEN,
    gear: { ...DEMO_GEAR, items: [...DEMO_GEAR.items] },
  });
  s.coins = { purse: coins, bank: 0 };
  s.skills!.combat.level = combat;
  const money = buildMoneyPlan(s, prices);
  const accessories = buildAccessoryReport(s.gear!.accessories, s.gear!.items, prices);
  const museum = buildMuseumReport([], s.gear!.items, prices);
  const gear = buildGearAdvice(s, 2);
  return { s, money, result: buildSpendingPlan(s, 2, { money, accessories, museum, gear, prices })! };
}

describe("spending plan", () => {
  it("needs prices", () => {
    const { s, money } = plan(1e6);
    expect(buildSpendingPlan(s, 2, { money, accessories: null, museum: null, gear: null, prices: null })).toBeNull();
  });

  it("puts fast-payback income gear first, then cheap power, then gear tiers", () => {
    const { result } = plan(500e6);
    const kinds = result.items.map((item) => item.kind);
    expect(result.items[0]).toMatchObject({ kind: "income", title: "Gear for Quartz mining on the Crimson Isle", cost: 75e6 });
    expect(result.items[0].rate).toMatch(/^pays for itself in (under an hour|about [\d.]+ hours)$/);
    // Diana is event-only, so it is never offered as income gear, and each pick beats the one before.
    const income = result.items.filter((item) => item.kind === "income");
    expect(income.some((item) => /Diana/.test(item.title))).toBe(false);
    expect(income.length).toBeLessThanOrEqual(2);
    expect(kinds.indexOf("power")).toBeLessThan(kinds.indexOf("gear"));
    expect(kinds).toContain("museum");
    const armor = result.items.find((item) => item.id === "gear-armor")!;
    expect(armor).toMatchObject({ title: "Combat armor: Shadow Assassin armor", cost: 14e6 });
    const weapon = result.items.find((item) => item.id === "gear-weapon")!;
    expect(weapon.cost).toBe(8e6);
  });

  it("marks what the coins on hand cover, top down, and never more than the player holds", () => {
    const rich = plan(50e9).result;
    expect(rich.items.every((item) => item.buyNow)).toBe(true);
    expect(rich.spendNow).toBe(rich.items.reduce((sum, item) => sum + item.cost, 0));

    const poor = plan(1e6).result;
    expect(poor.spendNow).toBeLessThanOrEqual(1e6);
    expect(poor.items.some((item) => !item.buyNow)).toBe(true);
    // A cheap item further down is still bought when the coins left cover it.
    const cheap = poor.items.find((item) => item.kind === "power")!;
    expect(cheap.buyNow).toBe(cheap.cost <= 1e6);
    for (const item of poor.items.filter((entry) => entry.buyNow)) expect(item.hoursUntil).toBe(0);
  });

  it("estimates saving time from the current method and it only grows down the list", () => {
    const { result } = plan(1e6);
    expect(result.income).not.toBeNull();
    const waits = result.items.filter((item) => !item.buyNow).map((item) => item.hoursUntil!);
    expect(waits.every((hours) => hours > 0)).toBe(true);
    expect(waits).toEqual([...waits].sort((a, b) => a - b));
    // First wait: its cost divided by the low end of the current method's rate.
    const first = result.items.find((item) => !item.buyNow)!;
    expect(first.hoursUntil).toBeCloseTo(first.cost / result.income!.perHour);
  });

  it("gives no timings when the bank is hidden", () => {
    const { s, money } = plan(1e6);
    s.coins.bank = null;
    const hidden = buildSpendingPlan(s, 2, { money, accessories: null, museum: null, gear: buildGearAdvice(s, 2), prices })!;
    expect(hidden.coins).toBeNull();
    expect(hidden.items.every((item) => !item.buyNow && item.hoursUntil === null)).toBe(true);
  });
});
