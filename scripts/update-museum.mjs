#!/usr/bin/env node
/**
 * Regenerates lib/data/museum.json from Hypixel's public item list:
 * every museum donation, the SkyBlock XP it gives, and upgrade chains.
 *
 *   node scripts/update-museum.mjs [--items <url|file>]
 */
import { readFile, writeFile } from "node:fs/promises";

const index = process.argv.indexOf("--items");
const source = index === -1 ? "https://api.hypixel.net/v2/resources/skyblock/items" : process.argv[index + 1];
const resource = /^https?:/.test(source)
  ? await (await fetch(source)).json()
  : JSON.parse(await readFile(source, "utf8"));

const clean = (name) => name.replace(/§./g, "");
const items = {};
const sets = {};
const upgrades = {};

for (const item of resource.items) {
  const museum = item.museum_data;
  if (!museum) continue;
  if (typeof museum.donation_xp === "number") {
    items[item.id] = [clean(item.name), museum.donation_xp, museum.category];
  }
  for (const [setId, xp] of Object.entries(museum.armor_set_donation_xp ?? {})) {
    sets[setId] ??= { xp, category: museum.category, pieces: [], names: [] };
    sets[setId].pieces.push(item.id);
    sets[setId].names.push(clean(item.name));
  }
  // `parent` maps an entry to the upgrade that also fills it.
  for (const [lower, higher] of Object.entries(museum.parent ?? {})) upgrades[lower] = higher;
}

/** Longest run of leading words every piece name shares, e.g. "Necron's". */
function setName(names, fallback) {
  const words = names.map((name) => name.split(" "));
  const shared = [];
  for (let i = 0; i < words[0].length; i++) {
    if (words.every((list) => list[i] === words[0][i])) shared.push(words[0][i]);
    else break;
  }
  const base = shared.join(" ") || fallback.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return `${base} set`;
}

const sorted = (object) => Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));
const out = {
  generatedAt: new Date().toISOString().slice(0, 10),
  items: sorted(items),
  sets: sorted(
    Object.fromEntries(
      Object.entries(sets).map(([id, set]) => [id, [setName(set.names, id), set.xp, set.category, set.pieces.sort()]]),
    ),
  ),
  upgrades: sorted(upgrades),
};
await writeFile(new URL("../lib/data/museum.json", import.meta.url), `${JSON.stringify(out)}\n`);
console.log(`${Object.keys(items).length} items, ${Object.keys(sets).length} sets, ${Object.keys(upgrades).length} upgrade links`);
