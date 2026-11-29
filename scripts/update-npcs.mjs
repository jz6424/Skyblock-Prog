#!/usr/bin/env node
/**
 * Regenerates lib/data/npcs.json: every NPC with an island and coordinates,
 * from a local clone of NotEnoughUpdates-REPO.
 *
 *   node scripts/update-npcs.mjs --neu-items neu/items
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const index = process.argv.indexOf("--neu-items");
if (index === -1) {
  console.error("Pass --neu-items <path to the repo's items folder>");
  process.exit(1);
}
const dir = process.argv[index + 1];

// NPCs the repo has no position for, taken from their wiki infoboxes.
const EXTRA = {
  Sam: ["private_island", 8, 100, 41, "https://hypixelskyblock.minecraft.wiki/w/Sam"],
  Juliette: ["foraging_1", -415, 130, -121, "https://hypixelskyblock.minecraft.wiki/w/Juliette"],
  Diaz: ["hub", 6, 79, 19, "https://hypixelskyblock.minecraft.wiki/w/Diaz"],
};

const npcs = { ...EXTRA };
for (const file of await readdir(dir)) {
  if (!file.endsWith("_NPC.json")) continue;
  let item;
  try {
    item = JSON.parse(await readFile(join(dir, file), "utf8"));
  } catch {
    continue;
  }
  if (typeof item.x !== "number" || typeof item.z !== "number" || !item.island) continue;
  const name = (item.displayname ?? "").replace(/§./g, "").replace(/\s*\((Rift )?NPC\)\s*$/, "").trim();
  if (!name || npcs[name]) continue;
  const wiki = (item.info ?? []).find((url) => /^https:\/\/hypixelskyblock\.minecraft\.wiki\//.test(url)) ?? null;
  npcs[name] = [item.island, Math.round(item.x), Math.round(item.y ?? 0), Math.round(item.z), wiki];
}

const sorted = Object.fromEntries(Object.entries(npcs).sort(([a], [b]) => a.localeCompare(b)));
const out = { generatedAt: new Date().toISOString().slice(0, 10), npcs: sorted };
await writeFile(new URL("../lib/data/npcs.json", import.meta.url), `${JSON.stringify(out)}\n`);
console.log(`${Object.keys(sorted).length} NPCs`);
