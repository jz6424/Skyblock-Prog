import { describe, expect, it } from "vitest";
import { DEMO_GARDEN, DEMO_GEAR, DEMO_NAME, DEMO_PROFILES, DEMO_UUID } from "../lib/demo/profile";
import { buildPlan, stageForLevel } from "../lib/guide/engine";
import { GOALS, SOURCES, STAGES } from "../lib/guide/roadmap";
import {
  DUNGEON_XP_STEPS,
  SKILL_XP_STEPS,
  SLAYERS,
  levelFromSteps,
  levelFromThresholds,
} from "../lib/skyblock/constants";
import { buildSnapshot, pickProfile } from "../lib/skyblock/snapshot";

const demo = () =>
  buildSnapshot({
    player: { uuid: DEMO_UUID, name: DEMO_NAME },
    profiles: DEMO_PROFILES,
    profile: DEMO_PROFILES[0],
    garden: DEMO_GARDEN,
    gear: DEMO_GEAR,
    demo: true,
    now: 0,
  });

describe("level tables", () => {
  it("matches known skill totals", () => {
    expect(SKILL_XP_STEPS.slice(0, 50).reduce((a, b) => a + b)).toBe(55_172_425);
    expect(SKILL_XP_STEPS.reduce((a, b) => a + b)).toBe(111_672_425);
    expect(levelFromSteps(55_172_425, SKILL_XP_STEPS, 50).level).toBe(50);
    expect(levelFromSteps(55_172_424, SKILL_XP_STEPS, 60).level).toBe(49);
  });

  it("matches the Catacombs 50 total", () => {
    expect(DUNGEON_XP_STEPS.reduce((a, b) => a + b)).toBe(569_809_640);
  });

  it("reports progress inside a level", () => {
    const info = levelFromSteps(175 + 100, SKILL_XP_STEPS);
    expect(info).toMatchObject({ level: 2, current: 100, needed: 200 });
    expect(info.exact).toBeCloseTo(2.5);
  });

  it("resolves slayer levels from cumulative thresholds", () => {
    const zombie = SLAYERS.find((s) => s.id === "zombie")!;
    expect(levelFromThresholds(0, zombie.thresholds).level).toBe(0);
    expect(levelFromThresholds(5000, zombie.thresholds).level).toBe(5);
    expect(levelFromThresholds(1_000_000, zombie.thresholds)).toMatchObject({ level: 9, needed: 0 });
  });
});

describe("snapshot", () => {
  it("reads the demo profile", () => {
    const s = demo();
    expect(Math.floor(s.skyblockLevel)).toBe(118);
    expect(s.skills?.combat.level).toBe(28);
    expect(s.dungeons.catacombs.level).toBe(18);
    expect(s.dungeons.highestFloor).toBe(5);
    expect(s.dungeons.highestMasterFloor).toBe(0);
    expect(s.slayers.wolf.highestTierKilled).toBe(3);
    expect(s.mining.hotm.level).toBe(4);
    expect(s.mining.powder).toEqual({ mithril: 1_420_000, gemstone: 610_000, glacite: 0 });
    expect(s.coins.bank).toBe(61_250_000);
    expect(s.minions.uniqueCrafts).toBe(87);
    expect(s.gaps).toEqual([]);
  });

  it("flags data hidden by API settings instead of reading it as zero", () => {
    const s = buildSnapshot({
      player: { uuid: "abc", name: "Hidden" },
      profiles: [],
      profile: { profile_id: "p", cute_name: "Kiwi", members: { abc: { leveling: { experience: 900 } } } },
    });
    expect(s.skills).toBeNull();
    expect(s.skillAverage).toBeNull();
    expect(s.coins.bank).toBeNull();
    expect(s.gear).toBeNull();
    expect(s.gaps.length).toBeGreaterThanOrEqual(4);
    const plan = buildPlan(s);
    expect(plan.unknown.map((g) => g.goal.id)).toContain("mining-12");
    expect(plan.next.every((g) => g.measure.current !== null)).toBe(true);
  });

  it("picks the selected profile unless one is named", () => {
    const profiles = [
      { profile_id: "a", cute_name: "Apple", members: { u: {} } },
      { profile_id: "b", cute_name: "Pear", selected: true, members: { u: {} } },
    ];
    expect(pickProfile(profiles, "u").profile_id).toBe("b");
    expect(pickProfile(profiles, "u", "apple").profile_id).toBe("a");
    expect(pickProfile(profiles, "u", "nope").profile_id).toBe("b");
  });
});

describe("plan", () => {
  it("maps SkyBlock level to a stage", () => {
    expect(stageForLevel(0).id).toBe("early");
    expect(stageForLevel(25).id).toBe("early-mid");
    expect(stageForLevel(179.9).id).toBe("mid");
    expect(stageForLevel(450).id).toBe("end");
  });

  it("puts catch-up goals first and never recommends finished or blocked ones", () => {
    const plan = buildPlan(demo());
    expect(plan.stage.id).toBe("mid");
    expect(plan.next.length).toBeGreaterThan(0);
    for (const item of plan.next) expect(item.status).toBe("ready");
    const stages = plan.next.map((g) => g.goal.stage);
    expect(stages).toEqual([...stages].sort((a, b) => a - b));
    // Foraging 12 is an open early-mid goal for the demo player.
    expect(plan.next[0].goal.stage).toBe(1);
    // Floor 6 needs Catacombs 19; the demo player is 18.
    expect(plan.blocked.map((g) => g.goal.id)).toContain("floor-6");
  });

  it("looks a stage ahead once the current one is cleared", () => {
    const s = demo();
    s.skyblockLevel = 3;
    s.skills!.mining.level = 12;
    s.skills!.combat.level = 12;
    s.accessoryPower = 150;
    s.fairySouls = 120;
    const plan = buildPlan(s);
    expect(plan.next.some((g) => g.goal.stage === 1)).toBe(true);
  });
});

describe("roadmap data", () => {
  it("has unique ids, valid stages and known sources", () => {
    expect(new Set(GOALS.map((g) => g.id)).size).toBe(GOALS.length);
    for (const goal of GOALS) {
      expect(STAGES[goal.stage]).toBeDefined();
      expect(goal.sources.length).toBeGreaterThan(0);
      for (const key of goal.sources) expect(SOURCES[key]).toBeDefined();
    }
    for (const stage of STAGES) {
      expect(GOALS.some((g) => g.stage === stage.index)).toBe(true);
    }
  });
});
