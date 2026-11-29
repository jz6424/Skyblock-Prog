import { describe, expect, it } from "vitest";
import { DEMO_GARDEN, DEMO_GEAR, DEMO_NAME, DEMO_PROFILES, DEMO_UUID } from "../lib/demo/profile";
import { MONEY_METHODS, buildMoneyPlan, formatRange, methodStatus, paybackHours, sortMethods } from "../lib/guide/money";
import { buildSnapshot } from "../lib/skyblock/snapshot";

const demo = () =>
  buildSnapshot({
    player: { uuid: DEMO_UUID, name: DEMO_NAME },
    profiles: DEMO_PROFILES,
    profile: DEMO_PROFILES[0],
    garden: DEMO_GARDEN,
    gear: DEMO_GEAR,
  });
const mid = (range: [number, number]) => (range[0] + range[1]) / 2;

describe("money data", () => {
  it("is well formed", () => {
    expect(new Set(MONEY_METHODS.map((m) => m.id)).size).toBe(MONEY_METHODS.length);
    for (const method of MONEY_METHODS) {
      expect(method.rate[0], method.id).toBeLessThanOrEqual(method.rate[1]);
      expect(method.setup[0], method.id).toBeLessThanOrEqual(method.setup[1]);
      expect(method.buildUp.length, method.id).toBeGreaterThan(2);
      expect(method.sources.length, method.id).toBeGreaterThan(0);
      for (const source of method.sources) expect(source.url).toMatch(/^https:\/\//);
      // YouTube ids are 11 characters from a fixed alphabet.
      expect(method.video?.id, method.id).toMatch(/^[\w-]{11}$/);
    }
  });
});

describe("ranking", () => {
  it("sorts by rate, setup cost and payback", () => {
    const byRate = sortMethods(MONEY_METHODS, "rate").map((m) => mid(m.rate));
    expect(byRate).toEqual([...byRate].sort((a, b) => b - a));
    const bySetup = sortMethods(MONEY_METHODS, "setup").map((m) => mid(m.setup));
    expect(bySetup).toEqual([...bySetup].sort((a, b) => a - b));
    const byPayback = sortMethods(MONEY_METHODS, "payback").map((m) => paybackHours(m));
    expect(byPayback).toEqual([...byPayback].sort((a, b) => a - b));
    expect(sortMethods(MONEY_METHODS, "rate")[0].id).toBe("kuudra-infernal");
  });

  it("formats ranges in millions", () => {
    expect(formatRange([0.5, 4])).toBe("500K to 4M");
    expect(formatRange([1500, 4000])).toBe("1.5B to 4B");
    expect(formatRange([0, 1])).toBe("0 to 1M");
  });
});

describe("per-player matching", () => {
  it("lists only methods the player qualifies for, best first", () => {
    const plan = buildMoneyPlan(demo());
    expect(plan.now.length).toBeGreaterThan(0);
    for (const status of plan.now) {
      expect(status.missing).toEqual([]);
      expect(status.affordable).not.toBe(false);
    }
    const rates = plan.now.map((status) => mid(status.method.rate));
    expect(rates).toEqual([...rates].sort((a, b) => b - a));
    // The demo player has not beaten Kuudra, so Infernal runs are out.
    expect(plan.now.map((s) => s.method.id)).not.toContain("kuudra-infernal");
    for (const status of plan.buildToward) {
      expect(status.missing.length > 0 || status.affordable === false).toBe(true);
      expect(mid(status.method.rate)).toBeGreaterThan(rates[0]);
    }
  });

  it("names unmet requirements and flags what it cannot check", () => {
    const s = demo();
    const infernal = MONEY_METHODS.find((m) => m.id === "kuudra-infernal")!;
    expect(methodStatus(infernal, s).missing).toEqual(["Fiery Kuudra cleared"]);
    s.skills = null;
    expect(methodStatus(infernal, s).unknown).toEqual(["Combat 22"]);
    s.coins.bank = null;
    expect(methodStatus(infernal, s).affordable).toBeNull();
  });
});
