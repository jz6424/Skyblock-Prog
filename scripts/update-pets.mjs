#!/usr/bin/env node
/**
 * Regenerates lib/data/pets.json: the XP tables used to turn a pet's XP
 * into its level, from NotEnoughUpdates-REPO constants/pets.json.
 *
 *   node scripts/update-pets.mjs [--pets <url|file>]
 */
import { readFile, writeFile } from "node:fs/promises";

const index = process.argv.indexOf("--pets");
const source =
  index === -1
    ? "https://raw.githubusercontent.com/NotEnoughUpdates/NotEnoughUpdates-REPO/master/constants/pets.json"
    : process.argv[index + 1];
const pets = /^https?:/.test(source) ? await (await fetch(source)).json() : JSON.parse(await readFile(source, "utf8"));

const out = {
  generatedAt: new Date().toISOString().slice(0, 10),
  levels: pets.pet_levels,
  rarityOffset: pets.pet_rarity_offset,
  custom: pets.custom_pet_leveling,
};
await writeFile(new URL("../lib/data/pets.json", import.meta.url), `${JSON.stringify(out)}\n`);
console.log(`${out.levels.length} level steps, ${Object.keys(out.custom).length} custom pets`);
