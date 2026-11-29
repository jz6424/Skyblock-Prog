import { describe, expect, it } from "vitest";
import { DEMO_GARDEN, DEMO_GEAR, DEMO_NAME, DEMO_PROFILES, DEMO_UUID } from "../lib/demo/profile";
import { buildPlan } from "../lib/guide/engine";
import { FOCUSES, focusGoals, goalFocuses, isFocus } from "../lib/guide/focus";
import { GOALS } from "../lib/guide/roadmap";
import { buildSnapshot } from "../lib/skyblock/snapshot";

const demo = () =>
  buildSnapshot({
    player: { uuid: DEMO_UUID, name: DEMO_NAME },
    profiles: DEMO_PROFILES,
    profile: DEMO_PROFILES[0],
    garden: DEMO_GARDEN,
    gear: DEMO_GEAR,
  });

describe("focus filter", () => {
  it("gives every goal a known focus and every goal-based focus at least one goal", () => {
    const ids = new Set(FOCUSES.map((focus) => focus.id));
    const used = new Set<string>();
    for (const goal of GOALS) {
      const focuses = goalFocuses(goal.id);
      expect(focuses.length, goal.id).toBeGreaterThan(0);
      for (const focus of focuses) {
        expect(ids.has(focus), `${goal.id}: ${focus}`).toBe(true);
        used.add(focus);
      }
    }
    for (const focus of FOCUSES) {
      if (focus.id !== "recommended" && focus.id !== "money") expect(used.has(focus.id), focus.id).toBe(true);
    }
    expect(isFocus("mining")).toBe(true);
    expect(isFocus("cooking")).toBe(false);
    expect(isFocus(undefined)).toBe(false);
  });

  it("keeps side activities out of the recommended list", () => {
    const s = demo();
    s.skills!.fishing.level = 2;
    const plan = buildPlan(s, 50);
    expect(plan.next.some((item) => item.goal.id.startsWith("fishing-"))).toBe(false);
    expect(plan.blocked.concat(plan.unknown).some((item) => item.goal.side)).toBe(false);
  });

  it("lists a focus's open goals: startable first, then blocked, nothing finished", () => {
    const s = demo();
    s.skills!.fishing.level = 7;
    const plan = buildPlan(s);
    const fishing = focusGoals(plan, "fishing");
    // Fishing 5 is done; 10, 19 and 27 are open for a mid-game player (27 is one stage ahead).
    expect(fishing.map((item) => item.goal.id)).toEqual(["fishing-10", "fishing-19", "fishing-27"]);

    const dungeons = focusGoals(plan, "dungeons");
    expect(dungeons.every((item) => item.status === "ready" || item.status === "blocked")).toBe(true);
    const firstBlocked = dungeons.findIndex((item) => item.status === "blocked");
    if (firstBlocked !== -1) expect(dungeons.slice(firstBlocked).every((item) => item.status === "blocked")).toBe(true);
    expect(dungeons.some((item) => item.goal.id === "floor-6")).toBe(true);
  });

  it("leaves out goals more than one stage ahead", () => {
    const s = demo();
    s.skyblockLevel = 10;
    const mining = focusGoals(buildPlan(s), "mining");
    expect(mining.every((item) => item.goal.stage <= 1)).toBe(true);
  });
});
