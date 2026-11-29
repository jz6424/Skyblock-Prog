import { describe, expect, it } from "vitest";
import data from "../lib/data/recipes.json";
import { buildAccessoryReport } from "../lib/guide/accessories";
import { bestOffer, craftCost, describeOffer } from "../lib/guide/crafting";
import { buildMuseumReport } from "../lib/guide/museum";
import { priceBook } from "../lib/guide/pricing";

const book = (entries: Record<string, number>) => priceBook(new Map(Object.entries(entries)), 0);

describe("recipe data", () => {
  it("has positive ingredient counts and outputs", () => {
    for (const [id, recipe] of Object.entries(data.recipes as unknown as Record<string, [string, number, Record<string, number>]>)) {
      expect(recipe[1], id).toBeGreaterThan(0);
      for (const count of Object.values(recipe[2])) expect(count, id).toBeGreaterThan(0);
    }
  });
});

describe("craft or buy", () => {
  // Wolf Ring: 14 Enchanted Bone, 1 Wolf Talisman, 1 Weak Wolf Catalyst.
  const prices = book({ ENCHANTED_BONE: 1_000, WOLF_TALISMAN: 50_000, WEAK_WOLF_CATALYST: 200_000, WOLF_RING: 900_000 });

  it("sums ingredients at live prices", () => {
    const quote = craftCost("WOLF_RING", prices)!;
    expect(quote.cost).toBe(14_000 + 50_000 + 200_000);
    expect(quote.parts.map((p) => [p.id, p.count, p.cost])).toEqual([
      ["ENCHANTED_BONE", 14, 14_000],
      ["WOLF_TALISMAN", 1, 50_000],
      ["WEAK_WOLF_CATALYST", 1, 200_000],
    ]);
  });

  it("picks crafting when it is cheaper and says what it takes", () => {
    const offer = bestOffer("WOLF_RING", prices)!;
    expect(offer).toMatchObject({ via: "craft", price: 264_000, buy: 900_000 });
    expect(describeOffer(offer)).toBe(
      "Craft it for 264K (900K to buy) from 14 Enchanted Bone, Wolf Talisman and Weak Wolf Catalyst",
    );
  });

  it("treats the owned lower version as free", () => {
    const offer = bestOffer("WOLF_RING", prices, new Set(["WOLF_TALISMAN"]))!;
    expect(offer.price).toBe(214_000);
    expect(describeOffer(offer)).toMatch(/your Wolf Talisman/);
  });

  it("picks buying when the listing is cheaper, and handles missing data", () => {
    const cheap = bestOffer("WOLF_RING", book({ ENCHANTED_BONE: 1_000, WOLF_TALISMAN: 50_000, WEAK_WOLF_CATALYST: 200_000, WOLF_RING: 100_000 }))!;
    expect(cheap).toMatchObject({ via: "buy", price: 100_000 });
    expect(describeOffer(cheap)).toBe("Buying is cheaper: 100K against 264K to craft");
    // An unpriced ingredient makes the craft cost unknown, not zero.
    expect(craftCost("WOLF_RING", book({ ENCHANTED_BONE: 1_000 }))).toBeNull();
    expect(bestOffer("WOLF_RING", book({ WOLF_RING: 5 }))).toMatchObject({ via: "buy", craft: null });
    expect(bestOffer("WOLF_RING", book({}))).toBeNull();
    expect(bestOffer("NOT_AN_ITEM", prices)).toBeNull();
  });

  it("crafts an ingredient itself when that is cheaper, and counts forge coins", () => {
    // Aspect of the End: 32 Enchanted Eye of Ender and 1 Enchanted Diamond (160 Diamond).
    const prices = book({ ENCHANTED_EYE_OF_ENDER: 10_000, ENCHANTED_DIAMOND: 5_000, DIAMOND: 10 });
    expect(craftCost("ASPECT_OF_THE_END", prices)!.cost).toBe(320_000 + 1_600);
    // Divan's Drill: Titanium Drill DR-X655, Divan's Alloy and 50M coins in the Forge.
    const drill = bestOffer("DIVAN_DRILL", book({ TITANIUM_DRILL_4: 100e6, DIVAN_ALLOY: 300e6 }))!;
    expect(drill).toMatchObject({ via: "forge", price: 450e6 });
    expect(describeOffer(drill)).toMatch(/^Forge it for 450M \(not sold on the Auction House\).*50M coins.*Needs HotM 7$/);
  });
});

describe("craft or buy in the reports", () => {
  const prices = book({ ENCHANTED_BONE: 1_000, WEAK_WOLF_CATALYST: 200_000, WOLF_RING: 900_000 });

  it("prices an accessory upgrade by crafting from the owned version", () => {
    const report = buildAccessoryReport(
      { unique: 1, recombobulated: 0, owned: [{ id: "WOLF_TALISMAN", name: "Wolf Talisman", recombobulated: false }] },
      [],
      prices,
    );
    const ring = report.bestValue.find((buy) => buy.id === "WOLF_RING")!;
    expect(ring).toMatchObject({ via: "craft", price: 214_000, gain: 3 });
    expect(ring.route).toMatch(/^Craft it for 214K \(900K to buy\)/);
  });

  it("marks museum entries that are cheaper to craft", () => {
    const report = buildMuseumReport([], [], book({ ENCHANTED_EYE_OF_ENDER: 10_000, ENCHANTED_DIAMOND: 5_000, ASPECT_OF_THE_END: 900_000 }));
    const aote = report.toBuy.find((entry) => entry.id === "ASPECT_OF_THE_END")!;
    expect(aote).toMatchObject({ via: "craft", price: 325_000 });
    expect(aote.route).toMatch(/Needs Ender Pearl VIII$/);
  });
});
