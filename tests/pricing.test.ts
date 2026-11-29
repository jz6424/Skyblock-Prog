import { describe, expect, it } from "vitest";
import { DEMO_GARDEN, DEMO_GEAR, DEMO_NAME, DEMO_PROFILES, DEMO_UUID } from "../lib/demo/profile";
import { buildAccessoryReport } from "../lib/guide/accessories";
import { goalDetail } from "../lib/guide/details";
import { MONEY_METHODS, buildMoneyPlan, kitCost, methodStatus } from "../lib/guide/money";
import { buildMuseumReport } from "../lib/guide/museum";
import { pet, rarityLabel } from "../lib/guide/money-types";
import { priceBook } from "../lib/guide/pricing";
import { GOALS } from "../lib/guide/roadmap";
import type { OwnedItem } from "../lib/skyblock/items";
import { buildSnapshot } from "../lib/skyblock/snapshot";

const book = (entries: Record<string, number>) => priceBook(new Map(Object.entries(entries)), 0);
const demo = () =>
  buildSnapshot({
    player: { uuid: DEMO_UUID, name: DEMO_NAME },
    profiles: DEMO_PROFILES,
    profile: DEMO_PROFILES[0],
    garden: DEMO_GARDEN,
    gear: { ...DEMO_GEAR, items: [...DEMO_GEAR.items] },
  });
const held = (id: string, place: OwnedItem["place"] = "inventory"): OwnedItem => ({
  id,
  name: id,
  place,
  recombobulated: false,
  stars: null,
  reforge: null,
  hotPotatoBooks: 0,
});
const method = (id: string) => MONEY_METHODS.find((m) => m.id === id)!;

describe("price book", () => {
  it("finds the cheapest pet tier that qualifies", () => {
    const prices = book({ "PET:SCATHA:RARE": 50, "PET:SCATHA:EPIC": 140, "PET:TIGER:COMMON": 1 });
    expect(prices.pet("SCATHA")).toBe(50);
    expect(prices.pet("SCATHA", ["EPIC", "LEGENDARY"])).toBe(140);
    expect(prices.pet("GRIFFIN")).toBeNull();
    expect(prices.price("NOPE")).toBeNull();
  });
});

describe("setup kits", () => {
  const prices = book({
    DIVAN_DRILL: 900e6,
    TITANIUM_DRILL_1: 40e6,
    "PET:SCATHA:RARE": 60e6,
    MINERAL_BOOTS: 5e6,
  });

  it("prices the cheapest option as the basic pick and marks the rest as upgrades", () => {
    const kit = kitCost(method("quartz-mining"), prices)!;
    const drill = kit.lines.find((line) => line.slot === "Drill")!;
    expect(drill).toMatchObject({ name: "Titanium Drill DR-X355", cost: 40e6, owned: false });
    const status = Object.fromEntries(drill.rows.map((row) => [row.name, row.status]));
    // The Ruby Drill has no price here and sits below the pick; Divan's Drill is above it.
    expect(status["Titanium Drill DR-X355"]).toBe("needed");
    expect(status["Ruby Drill TX-15"]).toBe("covered");
    expect(status["Divan's Drill"]).toBe("upgrade");
    // Required slots only: drill 40M, pet 60M, boots 5M. Mining armor is optional.
    expect(kit.total).toBe(105e6);
    expect(kit.lines.find((line) => line.slot === "Armor")!.optional).toBe(true);
    // Going to the best drill costs its full price on top.
    expect(kit.upgradeTotal).toBe(900e6);
  });

  it("charges nothing for gear the player already owns and ranks options around it", () => {
    const s = demo();
    s.gear!.items.push(held("TITANIUM_DRILL_3", "museum"));
    s.pets.all.push({ type: "SCATHA", tier: "RARE", level: 100 });
    const status = methodStatus(method("quartz-mining"), s, prices);
    const drill = status.kit!.lines.find((line) => line.slot === "Drill")!;
    expect(drill).toMatchObject({ name: "Titanium Drill DR-X555", owned: true, cost: 0 });
    const rows = Object.fromEntries(drill.rows.map((row) => [row.name, row.status]));
    expect(rows["Titanium Drill DR-X555"]).toBe("owned");
    expect(rows["Titanium Drill DR-X355"]).toBe("covered");
    expect(rows["Divan's Drill"]).toBe("upgrade");
    expect(status.kit!.total).toBe(5e6);
    // 5M of a 105M gear list is missing, so the 60M to 250M base scales to that share.
    expect(status.yourSetup![0]).toBeCloseTo((60 * 5) / 105);
    expect(status.yourSetup![1]).toBeCloseTo((250 * 5) / 105);
    expect(status.affordable).toBe(true);
  });

  it("treats same-level options as alternatives, not upgrades", () => {
    const s = demo();
    s.gear!.items.push(held("HYPERION"));
    const weapon = kitCost(method("master-mode"), book({ HYPERION: 1e9, TERMINATOR: 9e8, DARK_CLAYMORE: 3e8 }), s)!.lines.find(
      (line) => line.slot === "Weapon",
    )!;
    expect(weapon.rows.map((row) => row.status)).toEqual(["owned", "alternative", "alternative"]);
  });

  it("falls back to the estimate when a slot has no price", () => {
    const kit = kitCost(method("quartz-mining"), book({ MINERAL_BOOTS: 5e6 }))!;
    expect(kit.unpriced).toBe(2);
    // Without full prices the share is counted in required slots: the demo player lacks all three.
    expect(methodStatus(method("quartz-mining"), demo(), book({ MINERAL_BOOTS: 5e6 })).yourSetup).toEqual([60, 250]);
    const hidden = demo();
    hidden.gear = null;
    expect(methodStatus(method("quartz-mining"), hidden, prices).yourSetup).toBeNull();
    expect(kitCost(method("quartz-mining"), null)).toBeNull();
    expect(kitCost(method("foraging"), prices)).toBeNull();
  });

  it("moves a method into reach once owned gear is counted", () => {
    const s = demo();
    s.skills!.combat.level = 30;
    s.coins.bank = 20e6;
    s.coins.purse = 0;
    expect(buildMoneyPlan(s, prices).now.map((x) => x.method.id)).not.toContain("quartz-mining");
    s.gear!.items.push(held("DIVAN_DRILL"));
    s.pets.all.push({ type: "SCATHA", tier: "EPIC", level: 100 });
    expect(buildMoneyPlan(s, prices).now.map((x) => x.method.id)).toContain("quartz-mining");
  });
});

describe("pet rarity", () => {
  it("labels which rarities qualify", () => {
    expect(rarityLabel()).toBe("Epic or better");
    expect(rarityLabel(["LEGENDARY"])).toBe("Legendary");
    expect(rarityLabel(["LEGENDARY", "MYTHIC"])).toBe("Legendary or better");
    expect(rarityLabel(["EPIC", "LEGENDARY"])).toBe("Epic or Legendary");
    expect(rarityLabel(["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY", "MYTHIC"])).toBe("Any rarity");
    expect(pet("SCATHA", "Scatha").name).toBe("Epic or better Scatha pet");
    expect(pet("GOLDEN_DRAGON", "Golden Dragon", ["LEGENDARY"]).name).toBe("Legendary Golden Dragon pet");
    expect(pet("SLUG", "Slug", ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY", "MYTHIC"]).name).toBe("Slug pet, any rarity");
    expect(pet("SCATHA", "Scatha", undefined, 100).name).toBe("Epic or better Scatha pet, level 100");
  });

  it("says which rarity is owned or cheapest in a setup", () => {
    const prices = book({ "PET:SCATHA:RARE": 50e6, "PET:SCATHA:EPIC": 140e6, MINERAL_BOOTS: 5e6, TITANIUM_DRILL_1: 40e6 });
    const rows = (s?: ReturnType<typeof demo>) =>
      kitCost(method("quartz-mining"), prices, s)!.lines.find((line) => line.slot === "Pet")!.rows;
    // Nothing owned: the any-rarity option's cheapest listing is Rare, the Epic-or-better one's is Epic.
    expect(rows().map((row) => [row.name, row.note])).toEqual([
      ["Scatha pet, any rarity, level 100", "cheapest listing is rare"],
      ["Epic or better Scatha pet, level 100", "cheapest listing is epic"],
    ]);
    const s = demo();
    s.pets.all.push({ type: "SCATHA", tier: "LEGENDARY", level: 42 });
    expect(rows(s).map((row) => [row.status, row.note])).toEqual([
      ["owned", "yours is legendary, level 42, the guide asks for level 100"],
      ["owned", "yours is legendary, level 42, the guide asks for level 100"],
    ]);
  });
});

describe("accessory power per coin", () => {
  const bag = { unique: 1, recombobulated: 0, owned: [{ id: "WOLF_TALISMAN", name: "Wolf Talisman", recombobulated: false }] };
  const prices = book({ WOLF_RING: 900_000, CANDY_TALISMAN: 500_000, CANDY_RING: 600_000, FEATHER_TALISMAN: 30_000 });

  it("ranks purchases by coins per point of power", () => {
    const report = buildAccessoryReport(bag, [], prices);
    const byName = Object.fromEntries(report.bestValue.map((buy) => [buy.name, buy]));
    // Feather Talisman: Common, 3 power for 30k.
    expect(report.bestValue[0]).toMatchObject({ name: "Feather Talisman", gain: 3, coinsPerPower: 10_000, from: null });
    // Wolf Talisman (Uncommon, 5) to Wolf Ring (Rare, 8) adds 3 power.
    expect(byName["Wolf Ring"]).toMatchObject({ gain: 3, price: 900_000, coinsPerPower: 300_000, from: "Wolf Talisman" });
    // In the Candy line the Ring (8 power for 600k) beats the Talisman (5 power for 500k).
    expect(byName["Candy Ring"].coinsPerPower).toBe(75_000);
    expect(byName["Candy Talisman"]).toBeUndefined();
    const ratios = report.bestValue.map((buy) => buy.coinsPerPower);
    expect(ratios).toEqual([...ratios].sort((a, b) => a - b));
  });

  it("is empty without prices and feeds the goal shopping list with them", () => {
    expect(buildAccessoryReport(bag, []).bestValue).toEqual([]);
    const s = demo();
    const goal = GOALS.find((g) => g.id === "power-500")!;
    const detail = goalDetail(goal, s, {
      accessories: buildAccessoryReport(s.gear!.accessories, s.gear!.items, prices),
      fights: null,
    });
    expect(detail.list!.items[0].meta).toMatch(/^\+\d+ power for [\d.]+[KM], [\d.]+K per power/);
    expect(detail.list!.note).toMatch(/Cheapest coins per power/);
  });
});

describe("museum", () => {
  const prices = book({
    DARK_CLAYMORE: 300e6,
    HYPERION: 1000e6,
    POWER_WITHER_HELMET: 10e6,
    POWER_WITHER_CHESTPLATE: 20e6,
    POWER_WITHER_LEGGINGS: 15e6,
    POWER_WITHER_BOOTS: 5e6,
  });

  it("counts donations and what an upgrade fills", () => {
    const empty = buildMuseumReport([], [], null);
    expect(empty.donated).toBe(0);
    expect(empty.toBuy.length).toBe(empty.total);
    // Melon Dicer 2 also fills the first Melon Dicer.
    const report = buildMuseumReport(["MELON_DICER_2", "NOT_A_MUSEUM_ITEM"], [], null);
    expect(report.donated).toBe(2);
    expect(report.xpMissing).toBeLessThan(empty.xpMissing);
  });

  it("lists owned items that are not donated, and ignores museum copies", () => {
    const report = buildMuseumReport(["HYPERION"], [held("DARK_CLAYMORE", "ender chest"), held("HYPERION", "museum"), held("GIANTS_SWORD", "museum")], prices);
    expect(report.ownedNotDonated.map((e) => [e.id, e.where, e.xp])).toEqual([["DARK_CLAYMORE", "ender chest", 30]]);
    expect(report.toBuy.some((e) => e.id === "DARK_CLAYMORE" || e.id === "HYPERION")).toBe(false);
  });

  it("ranks purchases by XP per million coins and prices a set as its armor pieces", () => {
    const report = buildMuseumReport([], [], prices);
    const claymore = report.toBuy.find((e) => e.id === "DARK_CLAYMORE")!;
    expect(claymore).toMatchObject({ xp: 30, price: 300e6, xpPerMillion: 0.1 });
    const necron = report.toBuy.find((e) => e.id === "POWER_WITHER")!;
    // Its XP includes lower tiers of the same line that the donation also fills.
    expect(necron).toMatchObject({ name: "Necron's set", price: 50e6 });
    expect(necron.xp).toBeGreaterThanOrEqual(6);
    expect(necron.xpPerMillion).toBeCloseTo(necron.xp / 50);
    const priced = report.toBuy.filter((e) => e.xpPerMillion !== null).map((e) => e.xpPerMillion!);
    expect(priced).toEqual([...priced].sort((a, b) => b - a));
    // Unpriced entries come after every priced one.
    expect(report.toBuy.findIndex((e) => e.price === null)).toBe(priced.length);
  });
});
