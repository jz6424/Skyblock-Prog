import { describe, expect, it } from "vitest";
import { STEPS_FOR_TEST } from "../lib/guide/details";
import { annotate, findNpc, npcMap } from "../lib/guide/npcs";
import { GOALS } from "../lib/guide/roadmap";

const names = (text: string) =>
  annotate(text)
    .filter((part) => typeof part !== "string")
    .map((part) => (part as { npc: { name: string }; label: string }).label);

describe("npc lookup", () => {
  it("returns island and coordinates", () => {
    expect(findNpc("Maddox the Slayer")).toMatchObject({ islandName: "Hub", x: -84, y: 68, z: -130 });
    expect(findNpc("Maddox")!.name).toBe("Maddox the Slayer");
    expect(findNpc("Rhys")).toMatchObject({ islandName: "Dwarven Mines" });
    expect(findNpc("Sam")).toMatchObject({ islandName: "your Private Island" });
    expect(findNpc("Juliette")).toMatchObject({ islandName: "The Park", x: -415 });
    expect(findNpc("Nobody Here")).toBeNull();
  });
});

describe("annotating text", () => {
  it("finds names and keeps the text intact", () => {
    const text = "Talk to Maddox the Slayer in the Hub tavern, then Rhys.";
    const parts = annotate(text);
    expect(names(text)).toEqual(["Maddox the Slayer", "Rhys"]);
    expect(parts.map((part) => (typeof part === "string" ? part : part.label)).join("")).toBe(text);
  });

  it("links short forms and possessives", () => {
    expect(names("Start quests with Maddox in the Hub tavern.")).toEqual(["Maddox"]);
    expect(names("Follow Elle's quest until she takes you to Kuudra")).toEqual(["Elle"]);
    expect(names("Trade souls with Tia the Fairy in the Hub")).toEqual(["Tia the Fairy"]);
  });

  it("does not link look-alikes", () => {
    // Not in the one-word allow list, part of a longer word, or an event name.
    expect(names("Jerry's Workshop sells a Jerry Talisman")).toEqual([]);
    expect(names("Enter Jacob's Farming Contests for medals")).toEqual([]);
    expect(names("Samurai armor and Georgette")).toEqual([]);
    expect(names("Buy level cap upgrades from Anita with Jacob's contest medals")).toEqual(["Anita"]);
  });

  it("links at least the NPCs the goal steps rely on", () => {
    const all = [...GOALS.flatMap((goal) => [goal.why, goal.how]), ...Object.values(STEPS_FOR_TEST).flat()].join(" ");
    const linked = new Set(names(all));
    for (const expected of ["Rhys", "Mort", "Maddox", "Sam", "Gwendolyn", "Dulin", "Elle", "Anita", "George"]) {
      expect(linked.has(expected) || linked.has(`${expected} the Slayer`), expected).toBe(true);
    }
  });
});

describe("npc map", () => {
  it("places the NPC inside the drawing and plots the rest of the island", () => {
    const npc = findNpc("Maddox")!;
    const map = npcMap(npc);
    expect(map.cx).toBeGreaterThanOrEqual(0);
    expect(map.cx).toBeLessThanOrEqual(map.width);
    expect(map.cy).toBeGreaterThanOrEqual(0);
    expect(map.cy).toBeLessThanOrEqual(map.height);
    expect(map.others.match(/M/g)!.length).toBeGreaterThan(50);
  });

  it("puts east to the right and north up", () => {
    // Tia the Fairy (x 119, z 147) is east and south of Maddox (x -84, z -130).
    const maddox = npcMap(findNpc("Maddox")!);
    const tia = npcMap(findNpc("Tia")!);
    expect(tia.cx).toBeGreaterThan(maddox.cx);
    expect(tia.cy).toBeGreaterThan(maddox.cy);
  });

  it("handles an island with a single known NPC", () => {
    const map = npcMap(findNpc("Sam")!);
    expect(Number.isFinite(map.cx) && Number.isFinite(map.cy)).toBe(true);
  });
});
