import { describe, expect, it } from "vitest";
import { petLevel } from "../lib/skyblock/pets";
import { buildSnapshot } from "../lib/skyblock/snapshot";

describe("pet level", () => {
  it("starts at 1 and caps at 100", () => {
    expect(petLevel("TIGER", "COMMON", 0)).toEqual({ level: 1, maxLevel: 100 });
    expect(petLevel("TIGER", "COMMON", 99).level).toBe(1);
    expect(petLevel("TIGER", "COMMON", 100).level).toBe(2);
    expect(petLevel("TIGER", "LEGENDARY", 9e9).level).toBe(100);
  });

  it("uses the known total for a level 100 Legendary pet", () => {
    expect(petLevel("WOLF", "LEGENDARY", 25_353_230).level).toBe(100);
    expect(petLevel("WOLF", "LEGENDARY", 25_353_229).level).toBe(99);
  });

  it("needs more XP at higher rarities", () => {
    const xp = 1_000_000;
    const levels = ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY"].map((tier) => petLevel("TIGER", tier, xp).level);
    expect(levels).toEqual([...levels].sort((a, b) => b - a));
    expect(levels[0]).toBeGreaterThan(levels[4]);
    // Mythic uses the Legendary table.
    expect(petLevel("ENDERMAN", "MYTHIC", xp)).toEqual(petLevel("ENDERMAN", "LEGENDARY", xp));
  });

  it("lets the dragons go to level 200", () => {
    expect(petLevel("GOLDEN_DRAGON", "LEGENDARY", 25_353_230)).toEqual({ level: 100, maxLevel: 200 });
    expect(petLevel("GOLDEN_DRAGON", "LEGENDARY", 25_353_230 + 1_886_700).level).toBe(101);
    expect(petLevel("GOLDEN_DRAGON", "LEGENDARY", 9e12).level).toBe(200);
  });

  it("is read into the snapshot", () => {
    const s = buildSnapshot({
      player: { uuid: "u", name: "T" },
      profiles: [],
      profile: {
        profile_id: "p",
        members: { u: { pets_data: { pets: [{ type: "SCATHA", tier: "RARE", exp: 0, active: true }, { type: "WOLF", tier: "LEGENDARY", exp: 25_353_230 }] } } },
      },
    });
    expect(s.pets.active).toEqual({ type: "SCATHA", tier: "RARE", level: 1 });
    expect(s.pets.all[1]).toEqual({ type: "WOLF", tier: "LEGENDARY", level: 100 });
  });
});
