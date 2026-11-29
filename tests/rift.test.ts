import { describe, expect, it } from "vitest";
import data from "../lib/data/rift.json";
import { buildRiftGuide } from "../lib/guide/rift";
import { buildSnapshot } from "../lib/skyblock/snapshot";

const rift = (completed: string[]) => ({ visited: true, completed, timecharms: 0, enigmaSouls: 0, catSouls: 0 });

describe("rift guide", () => {
  it("bundles the 120 in-game objectives with unique ids", () => {
    const ids = data.areas.flatMap((area) => area.objectives.map((o) => o.id));
    expect(ids).toHaveLength(120);
    expect(new Set(ids).size).toBe(120);
    expect(data.areas).toHaveLength(9);
    for (const id of ids) expect(id).toMatch(/^rift_/);
  });

  it("ticks completed objectives and counts per area", () => {
    const guide = buildRiftGuide(rift(["rift_accessory_1", "rift_boat_1", "not_a_real_objective"]));
    expect(guide).toMatchObject({ done: 2, total: 120 });
    const woods = guide.areas[0];
    expect(woods).toMatchObject({ name: "Wyld Woods", done: 2 });
    expect(woods.objectives.find((o) => o.id === "rift_accessory_1")!.done).toBe(true);
    expect(woods.objectives.find((o) => o.id === "rift_bughunter")!.done).toBe(false);
  });

  it("suggests the next open quests in guide order, before collectibles", () => {
    const guide = buildRiftGuide(rift(["rift_accessory_1"]));
    expect(guide.next).toHaveLength(6);
    expect(guide.next[0]).toMatchObject({ id: "rift_boat_1", area: "Wyld Woods", done: false });
    expect(guide.next.every((o) => !o.group)).toBe(true);
    // With every quest done, only grouped collectibles are left to suggest.
    const quests = data.areas.flatMap((a) => a.objectives.filter((o) => !o.group).map((o) => o.id));
    expect(buildRiftGuide(rift(quests)).next.every((o) => o.group)).toBe(true);
    const all = data.areas.flatMap((a) => a.objectives.map((o) => o.id));
    expect(buildRiftGuide(rift(all))).toMatchObject({ done: 120, next: [] });
  });

  it("reads completion, timecharms and souls from the profile", () => {
    const s = buildSnapshot({
      player: { uuid: "u", name: "T" },
      profiles: [],
      profile: {
        profile_id: "p",
        members: {
          u: {
            player_stats: { rift: { visits: 3 } },
            objectives: {
              rift_reed: { status: "COMPLETE" },
              rift_seraphine: { status: "ACTIVE" },
              talk_to_someone: { status: "COMPLETE" },
            },
            rift: {
              gallery: { secured_trophies: [{ type: "a" }, { type: "b" }] },
              enigma: { found_souls: ["x", "y", "z"] },
              dead_cats: { found_cats: ["first"] },
            },
          },
        },
      },
    });
    expect(s.rift).toEqual({ visited: true, completed: ["rift_reed"], timecharms: 2, enigmaSouls: 3, catSouls: 1 });
    // 3 XP per Rift Guide objective under Story, 100 per Timecharm under Miscellaneous.
    const part = (category: string, label: string) =>
      s.sbxp.categories.find((c) => c.id === category)!.parts.find((p) => p.label === label)?.xp;
    expect(part("story", "Rift Guide objectives")).toBe(3);
    expect(part("misc", "Timecharms")).toBe(200);
  });
});
