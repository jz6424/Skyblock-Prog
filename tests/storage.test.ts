import { describe, expect, it } from "vitest";
import { DEMO_GARDEN, DEMO_GEAR, DEMO_NAME, DEMO_PROFILES, DEMO_UUID } from "../lib/demo/profile";
import { buildAccessoryReport } from "../lib/guide/accessories";
import { FIGHTS, buildFightAdvice } from "../lib/guide/fights";
import { findDuplicateGear } from "../lib/guide/storage";
import type { OwnedItem } from "../lib/skyblock/items";
import { buildSnapshot } from "../lib/skyblock/snapshot";

const item = (id: string, place: OwnedItem["place"], backpack?: number): OwnedItem => ({
  id,
  name: id,
  place,
  backpack,
  recombobulated: false,
  stars: null,
  reforge: null,
  hotPotatoBooks: 0,
});
const bag = (...ids: string[]) => ({
  unique: ids.length,
  recombobulated: 0,
  owned: ids.map((id) => ({ id, name: id, recombobulated: false })),
});

describe("duplicate gear", () => {
  it("groups copies across storage and says where they are", () => {
    const dupes = findDuplicateGear([
      item("WOOD_SWORD", "ender chest"),
      item("WOOD_SWORD", "ender chest"),
      item("WOOD_SWORD", "backpack", 3),
      item("HYPERION", "inventory"),
      item("ENCHANTED_BOOK", "ender chest"),
      item("ENCHANTED_BOOK", "ender chest"),
      item("WOLF_RING", "ender chest"),
      item("WOLF_RING", "ender chest"),
      item("HYPERION", "museum"),
    ]);
    expect(dupes).toEqual([
      { id: "WOOD_SWORD", name: "WOOD_SWORD", count: 3, places: ["ender chest ×2", "backpack 3"] },
    ]);
  });
});

describe("accessories outside the bag", () => {
  it("flags useful strays to move and stops listing them as missing", () => {
    const report = buildAccessoryReport(bag("WOLF_TALISMAN"), [
      item("WOLF_RING", "ender chest"),
      item("CANDY_ARTIFACT", "backpack", 2),
    ]);
    expect(report.toMove.map((e) => [e.id, e.where, e.bagHas])).toEqual([
      ["WOLF_RING", "ender chest", "WOLF_TALISMAN"],
      ["CANDY_ARTIFACT", "backpack 2", null],
    ]);
    expect(report.missing.some((m) => m.id === "CANDY_TALISMAN")).toBe(false);
    expect(report.ownedLines).toBe(1);
  });

  it("lists copies and lower versions as spare", () => {
    const report = buildAccessoryReport(bag("WOLF_RING", "FEATHER_TALISMAN", "FEATHER_ARTIFACT"), [
      item("WOLF_RING", "ender chest"),
      item("WOLF_TALISMAN", "backpack", 1),
      item("CANDY_RING", "ender chest"),
      item("CANDY_TALISMAN", "ender chest"),
    ]);
    expect(report.toMove.map((e) => e.id)).toEqual(["CANDY_RING"]);
    expect(report.spare.map((e) => `${e.id}@${e.where}`).sort()).toEqual([
      "CANDY_TALISMAN@ender chest",
      "FEATHER_TALISMAN@accessory bag",
      "WOLF_RING@ender chest",
      "WOLF_TALISMAN@backpack 1",
    ]);
  });

  it("keeps the higher stray when the lower one is seen first, and ignores worn items", () => {
    const report = buildAccessoryReport(bag(), [
      item("CANDY_TALISMAN", "ender chest"),
      item("CANDY_RING", "ender chest"),
      item("WOLF_RING", "worn"),
    ]);
    expect(report.toMove.map((e) => e.id)).toEqual(["CANDY_RING"]);
    expect(report.spare.map((e) => e.id)).toEqual(["CANDY_TALISMAN"]);
  });
});

describe("fight weapons", () => {
  const demo = () =>
    buildSnapshot({
      player: { uuid: DEMO_UUID, name: DEMO_NAME },
      profiles: DEMO_PROFILES,
      profile: DEMO_PROFILES[0],
      garden: DEMO_GARDEN,
      gear: { ...DEMO_GEAR, items: [...DEMO_GEAR.items] },
    });
  const byId = (s: ReturnType<typeof demo>) => Object.fromEntries(buildFightAdvice(s)!.map((a) => [a.fight.id, a]));

  it("suggests the best weapon the player already qualifies for", () => {
    const fights = byId(demo());
    // Zombie Slayer 6 in the demo: Reaper Falchion is unlocked, the Halberd is not.
    expect(fights.zombie.best).toBeNull();
    expect(fights.zombie.next).toEqual({ name: "Reaper Falchion", blockedBy: null });
    expect(fights.zombie.fallback).toBe("Aspect of the End");
    // Voidgloom and Blaze aren't unlocked yet, so they aren't shown.
    expect(fights.enderman).toBeUndefined();
    expect(fights.blaze).toBeUndefined();
    expect(fights["dungeon-mage"]).toBeDefined();
  });

  it("finds owned weapons, half pairs and the next step", () => {
    const s = demo();
    s.slayers.blaze.totalXp = 10;
    s.gear!.items.push(item("REVENANT_SWORD", "backpack", 4), item("FIREDUST_DAGGER", "ender chest"));
    const fights = byId(s);
    expect(fights.zombie.best).toEqual({ name: "Revenant Falchion", where: "backpack 4" });
    expect(fights.zombie.fallback).toBeNull();
    expect(fights.blaze.best).toBeNull();
    expect(fights.blaze.halfPair).toBe("Firedust and Twilight Daggers");
    expect(fights.blaze.next?.blockedBy).toBe("Needs Blaze Slayer 2");
    expect(fights.blaze.fallback).toBeNull();
  });

  it("lists every fight weakest first with a first weapon", () => {
    for (const fight of FIGHTS) expect(fight.weapons.length).toBeGreaterThan(1);
    const s = demo();
    s.gear = null;
    expect(buildFightAdvice(s)).toBeNull();
  });
});
