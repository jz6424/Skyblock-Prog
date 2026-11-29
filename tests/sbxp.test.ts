import { describe, expect, it } from "vitest";
import { DEMO_GARDEN, DEMO_GEAR, DEMO_NAME, DEMO_PROFILES, DEMO_UUID } from "../lib/demo/profile";
import { buildSnapshot } from "../lib/skyblock/snapshot";

const snapshot = (member: Record<string, unknown>, museum?: Record<string, unknown>) =>
  buildSnapshot({
    player: { uuid: "u", name: "Test" },
    profiles: [],
    profile: { profile_id: "p", cute_name: "Kiwi", members: { u: member } },
    museum,
  });
const part = (s: ReturnType<typeof snapshot>, category: string, label: string) =>
  s.sbxp.categories.find((c) => c.id === category)!.parts.find((p) => p.label === label)?.xp ?? 0;

describe("SkyBlock XP by category", () => {
  it("counts skill levels with the wiki's bands", () => {
    // Combat 28: ten levels at 5, fifteen at 10, three at 20.
    const s = snapshot({ leveling: { experience: 500 }, player_data: { experience: { SKILL_COMBAT: 6_500_000 } } });
    expect(s.skills!.combat.level).toBe(28);
    expect(part(s, "core", "Skill levels")).toBe(50 + 150 + 3 * 20);
  });

  it("counts dungeon, slayer and mining tasks", () => {
    const s = snapshot({
      leveling: { experience: 0 },
      dungeons: {
        dungeon_types: {
          catacombs: { experience: 17_960, tier_completions: { "0": 1, "1": 1, "5": 2 } },
          master_catacombs: { tier_completions: { "2": 1 } },
        },
        player_classes: { mage: { experience: 50 + 75 } },
      },
      slayer: { slayer_bosses: { zombie: { xp: 200, boss_kills_tier_0: 1, boss_kills_tier_2: 1 } } },
      skill_tree: { experience: { mining: 12_000 }, nodes: { mining: { core_of_the_mountain: 2 } } },
    });
    // Catacombs 14: 14 levels at 20. Mage 2: 2 levels at 4.
    expect(part(s, "dungeon", "Catacombs levels")).toBe(280);
    expect(part(s, "dungeon", "Class levels")).toBe(8);
    // Highest floor 5: Entrance to IV at 20 each, V at 30.
    expect(part(s, "dungeon", "Floors cleared")).toBe(130);
    expect(part(s, "dungeon", "Master Mode floors cleared")).toBe(100);
    // Zombie slayer 3: 15 + 25 + 35. Highest tier killed is III: 25 + 25 + 50.
    expect(part(s, "slaying", "Slayer levels")).toBe(75);
    expect(part(s, "slaying", "Slayer boss tiers defeated")).toBe(100);
    // HotM 3: 35 + 45 + 60. Peak 2: 25 + 35.
    expect(part(s, "skill", "Heart of the Mountain tiers")).toBe(140);
    expect(part(s, "skill", "Peak of the Mountain")).toBe(60);
  });

  it("counts minions, collections, souls, fast travel and museum donations", () => {
    const s = snapshot(
      {
        leveling: { experience: 0, highest_pet_score: 10, completed_tasks: ["FAST_TRAVEL_MUSEUM", "FAST_TRAVEL_HUB", "OBJECTIVE_X", "SONG_Y"] },
        player_data: { crafted_generators: ["COBBLESTONE_1", "COBBLESTONE_7", "COBBLESTONE_11"], unlocked_coll_tiers: ["GRAVEL_1", "GRAVEL_2"] },
        fairy_soul: { fairy_exchanges: 3, total_collected: 17 },
        accessory_bag_storage: { highest_magical_power: 120, bag_upgrades_purchased: 4, unlocked_powers: ["a", "b"] },
      },
      { items: { DARK_CLAYMORE: { donated_time: 1 }, MELON_DICER_2: { donated_time: 1 } } },
    );
    expect(part(s, "core", "Unique minions")).toBe(1 + 2 + 12);
    expect(part(s, "core", "Collections")).toBe(8);
    expect(part(s, "core", "Fairy souls")).toBe(30);
    expect(part(s, "core", "Accessory Power")).toBe(120);
    expect(part(s, "core", "Pet score")).toBe(30);
    expect(part(s, "core", "Fast travel scrolls")).toBe(30);
    // Dark Claymore 30 XP, plus Melon Dicer 2 and the first Melon Dicer it fills.
    expect(part(s, "core", "Museum donations")).toBeGreaterThan(30);
    expect(part(s, "misc", "Accessory bag upgrades")).toBe(8);
    expect(part(s, "misc", "Powers unlocked")).toBe(30);
    expect(part(s, "story", "Objectives completed")).toBe(5);
  });

  it("never exceeds a category's maximum and keeps the API total", () => {
    const s = buildSnapshot({
      player: { uuid: DEMO_UUID, name: DEMO_NAME },
      profiles: DEMO_PROFILES,
      profile: DEMO_PROFILES[0],
      garden: DEMO_GARDEN,
      gear: DEMO_GEAR,
    });
    expect(s.sbxp.total).toBe(11_840);
    expect(s.sbxp.categories).toHaveLength(8);
    for (const category of s.sbxp.categories) {
      expect(category.counted, category.id).toBeLessThanOrEqual(category.max);
      expect(category.counted, category.id).toBe(Math.min(category.max, category.parts.reduce((sum, p) => sum + p.xp, 0)));
    }
    expect(s.sbxp.counted).toBe(s.sbxp.categories.reduce((sum, c) => sum + c.counted, 0));
    expect(s.sbxp.categories.find((c) => c.id === "essence")).toMatchObject({ counted: 0, parts: [] });
  });
});
