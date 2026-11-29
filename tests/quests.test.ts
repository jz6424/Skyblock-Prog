import { describe, expect, it } from "vitest";
import data from "../lib/data/accessories.json";
import { buildAccessoryReport } from "../lib/guide/accessories";
import { buildQuestGuides, questFor } from "../lib/guide/accessory-quests";

const owned = (...entries: [string, string][]) => new Map(entries);
const guide = (id: string, map: Map<string, string>) => buildQuestGuides(map).find((g) => g.id === id)!;

describe("obtain text", () => {
  it("is plain language with no leftover markup", () => {
    const items = data.items as unknown as Record<string, [string, string, string | null]>;
    for (const [id, [, , obtain]] of Object.entries(items)) {
      if (obtain) expect(obtain, id).not.toMatch(/[{}§]|%%/);
    }
    expect(items.WOLF_TALISMAN[2]).toBe("Dropped rarely from Old Wolves in the Hub.");
    expect(items.WEDDING_RING_7[2]).toBe("Upgraded by progressing through Romero's quest in The Park.");
  });

  it("is attached to missing accessories and to upgrades", () => {
    const report = buildAccessoryReport({
      unique: 1,
      recombobulated: 0,
      owned: [{ id: "WOLF_TALISMAN", name: "Wolf Talisman", recombobulated: false }],
    });
    expect(report.owned[0].upgrades[0].obtain).toMatch(/Weak Wolf Catalyst/);
    expect(report.missing.find((m) => m.id === "WEDDING_RING_0")).toMatchObject({ quest: "Ring of Love" });
    expect(report.missing.every((m) => m.obtain)).toBe(true);
  });
});

describe("quest guides", () => {
  it("gives the next Romero step from the ring the player holds", () => {
    const g = guide("ring-of-love", owned(["WEDDING_RING_7", "Exquisite Ring of Love"]));
    expect(g.progress).toBe("You have the Exquisite Ring of Love, step 8 of 10");
    expect(g.next[0]).toMatch(/^Step 9 of 10: find Romero at a small house in the Mushroom Desert/);
    expect(g.next[1]).toBe("Bring him a Flower Minion");
    expect(g.done).toBe(false);
  });

  it("starts with Juliette and finishes at the Legendary ring", () => {
    const start = guide("ring-of-love", owned());
    expect(start.next[0]).toMatch(/talking to Juliette/);
    expect(start.next[1]).toMatch(/^Step 1 of 10/);
    const end = guide("ring-of-love", owned(["WEDDING_RING_9", "Legendary Ring of Love"]));
    expect(end).toMatchObject({ done: true, next: [] });
  });

  it("states the next fire trial's damage and adds late-trial methods", () => {
    // CAMPFIRE_TALISMAN_21 is the reward for trial XXII, so trial XXIII is next.
    const g = guide("campfire", owned(["CAMPFIRE_TALISMAN_21", "Campfire God Badge I"]));
    expect(g.progress).toBe("You have the Campfire God Badge I, with trial XXII of XXX cleared");
    expect(g.next[0]).toBe("Trial XXIII deals 2,601 damage a second, 26,010 over the 10 seconds");
    expect(g.next.join(" ")).toMatch(/Mastiff armor/);
    expect(g.tips.join(" ")).toMatch(/80% normal damage and 20% true damage/);
    const fresh = guide("campfire", owned());
    expect(fresh.next[0]).toMatch(/A Helping Hand/);
    expect(fresh.next[1]).toMatch(/^Trial I deals 1 damage a second/);
    expect(guide("campfire", owned(["CAMPFIRE_TALISMAN_29", "Campfire God Badge IX"])).done).toBe(true);
  });

  it("names the log cost when the next trial changes the badge tier", () => {
    // Three trials cleared: the fourth reward is the first Adept badge.
    expect(guide("campfire", owned(["CAMPFIRE_TALISMAN_2", "x"])).next.join(" ")).toMatch(/160 Dark Oak Logs/);
  });

  it("keeps soul and fire badges apart and puts unfinished guides first", () => {
    expect(questFor("SOUL_CAMPFIRE_TALISMAN_3")).toBe("Soul Campfire Badge");
    expect(questFor("CAMPFIRE_TALISMAN_3")).toBe("Campfire Badge");
    expect(questFor("WOLF_RING")).toBeNull();
    const map = owned(["WEDDING_RING_9", "Legendary Ring of Love"], ["SOUL_CAMPFIRE_TALISMAN_1", "Soul Campfire Initiate Badge I"]);
    expect(guide("campfire", map).progress).toMatch(/not started/);
    expect(guide("soul-campfire", map).progress).toMatch(/trial II of XXX cleared/);
    expect(buildQuestGuides(map).at(-1)!.id).toBe("ring-of-love");
  });
});
