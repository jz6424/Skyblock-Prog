import { describe, expect, it } from "vitest";
import { DEMO_GARDEN, DEMO_GEAR, DEMO_NAME, DEMO_PROFILES, DEMO_UUID } from "../lib/demo/profile";
import { buildAccessoryReport } from "../lib/guide/accessories";
import { goalDetail } from "../lib/guide/details";
import { buildFightAdvice } from "../lib/guide/fights";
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
const detailFor = (id: string, s = demo()) =>
  goalDetail(GOALS.find((goal) => goal.id === id)!, s, {
    accessories: s.gear ? buildAccessoryReport(s.gear.accessories, s.gear.items) : null,
    fights: buildFightAdvice(s),
  });

describe("goal details", () => {
  it("has steps for every goal", () => {
    for (const goal of GOALS) expect(detailFor(goal.id).steps.length, goal.id).toBeGreaterThan(1);
  });

  it("says how much XP is left", () => {
    // Demo foraging XP is 20,000 and level 12 needs 22,425.
    expect(detailFor("foraging-12").facts).toContain("You need 2,425 more foraging XP");
    expect(detailFor("cata-24").facts[0]).toMatch(/more Catacombs XP$/);
    expect(detailFor("hotm-6").facts[0]).toMatch(/more Heart of the Mountain XP$/);
  });

  it("builds an accessory shopping list that covers the missing power", () => {
    const detail = detailFor("power-500");
    // Demo Accessory Power is 412.
    expect(detail.facts).toContain("You need 88 more Accessory Power");
    const items = detail.list!.items;
    expect(items.length).toBeGreaterThan(5);
    expect(new Set(items.map((item) => item.name)).size).toBe(items.length);
    const gained = items.reduce((total, item) => total + Number(/\+(\d+) power/.exec(item.meta)?.[1] ?? 0), 0);
    expect(gained).toBeGreaterThanOrEqual(88);
    // Cheapest rarity first.
    expect(items[0].rarity).toBe("COMMON");
  });

  it("puts accessories already owned but outside the bag first", () => {
    const s = demo();
    s.gear!.items.push({ ...s.gear!.items[0], id: "BAT_ARTIFACT", name: "Bat Artifact", place: "ender chest" });
    expect(detailFor("power-500", s).list!.items[0]).toMatchObject({
      name: "Bat Artifact",
      meta: "in your ender chest, move it to your bag",
    });
  });

  it("names the weapon to use for a slayer goal and handles hidden inventories", () => {
    expect(detailFor("voidgloom-unlock").facts.join(" ")).toMatch(/You qualify for|Your strongest general weapon/);
    const s = demo();
    s.gear = null;
    const hidden = detailFor("power-500", s);
    expect(hidden.list).toBeUndefined();
    expect(hidden.facts.join(" ")).toMatch(/hidden by API settings/);
  });
});
