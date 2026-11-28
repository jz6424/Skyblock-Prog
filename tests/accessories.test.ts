import { describe, expect, it } from "vitest";
import data from "../lib/data/accessories.json";
import { DEMO_GEAR } from "../lib/demo/profile";
import { buildAccessoryReport } from "../lib/guide/accessories";

const bag = (...ids: (string | [string, boolean])[]) => {
  const owned = ids.map((entry) => {
    const [id, recombobulated] = typeof entry === "string" ? [entry, false] : entry;
    return { id, name: id, recombobulated };
  });
  return { unique: owned.length, recombobulated: owned.filter((o) => o.recombobulated).length, owned };
};

describe("accessory data", () => {
  it("only references known accessories and has no cycles", () => {
    const items = data.items as Record<string, unknown>;
    for (const [id, later] of Object.entries(data.upgrades as Record<string, string[]>)) {
      expect(items[id]).toBeDefined();
      expect(later).not.toContain(id);
      for (const next of later) expect(items[next]).toBeDefined();
    }
    for (const accessory of DEMO_GEAR.accessories.owned) expect(items[accessory.id]).toBeDefined();
  });
});

describe("accessory report", () => {
  it("lists upgrades for accessories below their best version", () => {
    const report = buildAccessoryReport(bag("CANDY_TALISMAN", "FEATHER_ARTIFACT"));
    const candy = report.owned.find((a) => a.id === "CANDY_TALISMAN")!;
    expect(candy.upgrades.map((u) => u.id)).toEqual(["CANDY_RING", "CANDY_ARTIFACT", "CANDY_RELIC"]);
    expect(candy.powerGain).toBeGreaterThan(0);
    expect(report.owned.find((a) => a.id === "FEATHER_ARTIFACT")!.upgrades).toEqual([]);
    expect(report.upgradeable).toBe(1);
    // Upgradeable accessories sort first.
    expect(report.owned[0].id).toBe("CANDY_TALISMAN");
  });

  it("does not list a line as missing when any version is owned", () => {
    const report = buildAccessoryReport(bag("WOLF_RING"));
    const missing = report.missing.map((m) => m.id);
    expect(missing).not.toContain("WOLF_TALISMAN");
    expect(missing).not.toContain("WOLF_RING");
    expect(missing).toContain("CANDY_TALISMAN");
    expect(report.ownedLines).toBe(1);
    expect(report.missing.length).toBe(report.totalLines - 1);
  });

  it("shows missing lines by their first version, with the path up", () => {
    const candy = buildAccessoryReport(bag()).missing.find((m) => m.id === "CANDY_TALISMAN")!;
    expect(candy.upgrades.at(-1)!.id).toBe("CANDY_RELIC");
    expect(buildAccessoryReport(bag()).missing.some((m) => m.id === "CANDY_RING")).toBe(false);
  });

  it("counts only the higher of two owned versions and bumps rarity when recombobulated", () => {
    const report = buildAccessoryReport(bag("WOLF_TALISMAN", ["WOLF_RING", true]));
    expect(report.owned.map((a) => a.id)).toEqual(["WOLF_RING"]);
    expect(report.owned[0].rarity).toBe("EPIC");
  });

  it("keeps unknown accessories without inventing upgrades", () => {
    const report = buildAccessoryReport(bag("SOME_FUTURE_ACCESSORY"));
    expect(report.owned[0]).toMatchObject({ id: "SOME_FUTURE_ACCESSORY", upgrades: [], powerGain: 0 });
  });
});
