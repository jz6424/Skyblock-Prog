import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { DEMO_GARDEN, DEMO_GEAR, DEMO_NAME, DEMO_PROFILES, DEMO_UUID } from "../lib/demo/profile";
import { LADDERS, buildGearAdvice } from "../lib/guide/gear";
import { readGear } from "../lib/skyblock/items";
import { decodeInventory } from "../lib/skyblock/nbt";
import { buildSnapshot } from "../lib/skyblock/snapshot";

// A tiny NBT writer, just enough to build inventory blobs for these tests.
type Tag = string | number | Tag[] | { [key: string]: Tag };
const str = (text: string) => {
  const bytes = Buffer.from(text, "utf8");
  const length = Buffer.alloc(2);
  length.writeUInt16BE(bytes.length);
  return Buffer.concat([length, bytes]);
};
const typeOf = (value: Tag) => (typeof value === "string" ? 8 : typeof value === "number" ? 3 : Array.isArray(value) ? 9 : 10);
function payload(value: Tag): Buffer {
  if (typeof value === "string") return str(value);
  if (typeof value === "number") {
    const out = Buffer.alloc(4);
    out.writeInt32BE(value);
    return out;
  }
  if (Array.isArray(value)) {
    const head = Buffer.alloc(5);
    head.writeInt8(value.length ? typeOf(value[0]) : 0);
    head.writeInt32BE(value.length, 1);
    return Buffer.concat([head, ...value.map(payload)]);
  }
  const parts = Object.entries(value).map(([key, child]) =>
    Buffer.concat([Buffer.from([typeOf(child)]), str(key), payload(child)]),
  );
  return Buffer.concat([...parts, Buffer.from([0])]);
}
const blob = (items: Tag[]) => ({
  type: 0,
  data: gzipSync(Buffer.concat([Buffer.from([10]), str(""), payload({ i: items })])).toString("base64"),
});
const stack = (id: string, name: string, extra: { [key: string]: Tag } = {}, uuid = id) => ({
  id: 1,
  tag: { display: { Name: name }, ExtraAttributes: { id, uuid, ...extra } },
});

describe("inventory decoding", () => {
  it("round-trips an NBT inventory", () => {
    const items = decodeInventory(blob([stack("HYPERION", "§6Withered Hyperion §6✪✪✪"), {}]).data);
    expect(items).toHaveLength(2);
    expect((items[0].tag as { ExtraAttributes: { id: string } }).ExtraAttributes.id).toBe("HYPERION");
  });

  it("rejects corrupt data instead of throwing", () => {
    expect(readGear({ inventory: { inv_contents: { data: "not-base64-gzip" } } })?.items).toEqual([]);
    expect(readGear({})).toBeNull();
  });

  it("reads gear from every storage and cleans names", () => {
    const sword = stack("HYPERION", "§6Withered Hyperion §6✪✪✪", {
      modifier: "withered",
      upgrade_level: 3,
      hot_potato_count: 10,
      rarity_upgrades: 1,
    });
    const gear = readGear({
      inventory: {
        inv_armor: blob([stack("POWER_WITHER_BOOTS", "§6Ancient Necron's Boots", { modifier: "ancient" })]),
        inv_contents: blob([sword, stack("ENCHANTED_COBBLESTONE", "Enchanted Cobblestone", {}, "")]),
        backpack_contents: { "0": blob([stack("DIVAN_DRILL", "§6Divan's Drill")]) },
        bag_contents: {
          talisman_bag: blob([
            stack("BAT_ARTIFACT", "Bat Artifact", { rarity_upgrades: 1 }),
            stack("WOLF_RING", "Wolf Ring"),
          ]),
        },
      },
      loadout: {
        armor: {
          "1": {
            id: 1,
            // The worn boots also sit in their wardrobe slot.
            BOOTS: blob([stack("POWER_WITHER_BOOTS", "§6Ancient Necron's Boots", { modifier: "ancient" })]),
            HELMET: blob([stack("POWER_WITHER_HELMET", "§6Necron's Helmet")]),
          },
        },
      },
    })!;
    expect(gear.items.map((item) => `${item.id}@${item.place}`)).toEqual([
      "POWER_WITHER_BOOTS@worn",
      "HYPERION@inventory",
      "POWER_WITHER_HELMET@wardrobe",
      "DIVAN_DRILL@backpack",
    ]);
    expect(gear.items[1]).toMatchObject({ name: "Hyperion", stars: 3, recombobulated: true, reforge: "withered" });
    expect(gear.items[0].name).toBe("Necron's Boots");
    expect(gear.accessories).toMatchObject({ unique: 2, recombobulated: 1 });
    expect(gear.accessories.owned[0]).toEqual({ id: "BAT_ARTIFACT", name: "Bat Artifact", recombobulated: true });
  });
});

describe("museum", () => {
  it("adds donated items and keeps the inventory copy of a borrowed one", () => {
    const gear = readGear(
      { inventory: { inv_contents: blob([stack("HYPERION", "Hyperion")]) } },
      {
        items: {
          DARK_CLAYMORE: { donated_time: 1, items: blob([stack("DARK_CLAYMORE", "§6Dark Claymore")]) },
          HYPERION: { donated_time: 1, borrowing: true, items: blob([stack("HYPERION", "Hyperion")]) },
          POWER_WITHER: {
            donated_time: 1,
            items: blob([stack("POWER_WITHER_HELMET", "Necron's Helmet"), stack("POWER_WITHER_BOOTS", "Necron's Boots")]),
          },
        },
        special: [{ donated_time: 1, items: blob([stack("WARDEN_HELMET", "Warden Helmet")]) }],
      },
    )!;
    expect(gear.items.map((item) => `${item.id}@${item.place}`)).toEqual([
      "HYPERION@inventory",
      "DARK_CLAYMORE@museum",
      "POWER_WITHER_HELMET@museum",
      "POWER_WITHER_BOOTS@museum",
      "WARDEN_HELMET@museum",
    ]);
  });

  it("reads the personal vault and keeps accessories that have no uuid", () => {
    const gear = readGear({
      inventory: {
        ender_chest_contents: blob([
          stack("WOLF_RING", "Wolf Ring", {}, ""),
          stack("ENCHANTED_COBBLESTONE", "Enchanted Cobblestone", {}, ""),
        ]),
        personal_vault_contents: blob([stack("HEGEMONY_ARTIFACT", "Hegemony Artifact")]),
      },
    })!;
    expect(gear.items.map((item) => `${item.id}@${item.place}`)).toEqual([
      "WOLF_RING@ender chest",
      "HEGEMONY_ARTIFACT@personal vault",
    ]);
  });

  it("works without a museum", () => {
    expect(readGear({ inventory: {} }, null)?.items).toEqual([]);
  });
});

describe("gear advice", () => {
  const demo = () =>
    buildSnapshot({
      player: { uuid: DEMO_UUID, name: DEMO_NAME },
      profiles: DEMO_PROFILES,
      profile: DEMO_PROFILES[0],
      garden: DEMO_GARDEN,
      gear: DEMO_GEAR,
    });

  it("finds the best owned rung and the next one", () => {
    const advice = buildGearAdvice(demo(), 2)!;
    const bySlot = Object.fromEntries(advice.map((a) => [a.ladder.id, a]));
    expect(bySlot.armor.have?.name).toBe("Strong Dragon armor");
    expect(bySlot.armor.next?.rung.label).toBe("Shadow Assassin");
    expect(bySlot.armor.next?.blockedBy).toBeNull();
    expect(bySlot.weapon.have?.name).toBe("Aspect of the End");
    expect(bySlot.weapon.next?.picks).toContain("Livid Dagger (berserk)");
    expect(bySlot.mining.have?.name).toBe("Mithril Drill SX-R226");
    expect(bySlot.mining.polish).toEqual([]);
    expect(bySlot.mining.next?.blockedBy).toBe("Needs Heart of the Mountain tier 5");
    // The demo Tiger has 9.2M XP: 16 rarity steps in for Epic.
    expect(bySlot.pet.have?.name).toMatch(/^Epic Tiger, level \d+$/);
    expect(bySlot.pet.next?.picks).toEqual(["Epic or Legendary Ender Dragon", "Legendary Golden Dragon"]);
  });

  it("suggests cheap fixes for owned gear", () => {
    const armor = buildGearAdvice(demo(), 2)!.find((a) => a.ladder.id === "armor")!;
    expect(armor.polish).toContain("Reforge Strong Dragon Boots");
    expect(armor.polish).toContain("Add Hot Potato Books (10 each) to Strong Dragon Leggings");
    expect(armor.polish.some((line) => line.startsWith("Star Strong Dragon Chestplate"))).toBe(true);
  });

  it("needs three armor pieces to count a set and ignores low-rarity pets", () => {
    const s = demo();
    s.gear = { ...DEMO_GEAR, items: DEMO_GEAR.items.filter((item) => !/LEGGINGS|BOOTS/.test(item.id)) };
    s.pets.all = [{ type: "TIGER", tier: "RARE", level: 50 }];
    const advice = buildGearAdvice(s, 2)!;
    expect(advice.find((a) => a.ladder.id === "armor")!.have).toBeNull();
    expect(advice.find((a) => a.ladder.id === "pet")!.have).toBeNull();
  });

  it("returns null without inventory access and has sane ladder data", () => {
    const s = demo();
    s.gear = null;
    expect(buildGearAdvice(s, 2)).toBeNull();
    for (const ladder of LADDERS) {
      const stages = ladder.rungs.map((rung) => rung.stage);
      expect(stages).toEqual([...stages].sort((a, b) => a - b));
      for (const rung of ladder.rungs) expect(rung.options.some((option) => option.recommended)).toBe(true);
    }
  });
});
