#!/usr/bin/env node
/**
 * Regenerates lib/data/accessories.json: every accessory in the game and its
 * upgrade chain.
 *
 *   node scripts/update-accessories.mjs [--items <url|file>] [--neu <url|file>]
 *
 * Sources:
 *   items  Hypixel's public item list (names, rarities, which items are accessories)
 *   neu    NotEnoughUpdates-REPO constants/misc.json (upgrade chains, unobtainable list)
 */
import { readFile, writeFile } from "node:fs/promises";

const DEFAULTS = {
  items: "https://api.hypixel.net/v2/resources/skyblock/items",
  neu: "https://raw.githubusercontent.com/NotEnoughUpdates/NotEnoughUpdates-REPO/master/constants/misc.json",
};

function option(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? DEFAULTS[name] : process.argv[index + 1];
}

async function load(source) {
  if (/^https?:/.test(source)) {
    const res = await fetch(source);
    if (!res.ok) throw new Error(`${source}: HTTP ${res.status}`);
    return res.json();
  }
  return JSON.parse(await readFile(source, "utf8"));
}

const [resource, misc] = await Promise.all([load(option("items")), load(option("neu"))]);
const ignored = new Set(misc.ignored_talisman ?? []);

const items = {};
for (const item of resource.items) {
  if (item.category !== "ACCESSORY" || ignored.has(item.id)) continue;
  // Rift-only accessories can't be put in the normal accessory bag.
  if (item.origin === "RIFT" && !item.rift_transferrable) continue;
  // Hypixel leaves `tier` out for Common items.
  items[item.id] = [item.name.replace(/§./g, ""), item.tier ?? "COMMON"];
}

const upgrades = {};
for (const [id, later] of Object.entries(misc.talisman_upgrades ?? {})) {
  if (!items[id]) continue;
  const known = later.filter((next) => items[next]);
  if (known.length) upgrades[id] = known;
}

const sorted = (object) => Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));
const out = {
  generatedAt: new Date().toISOString().slice(0, 10),
  items: sorted(items),
  upgrades: sorted(upgrades),
};
await writeFile(new URL("../lib/data/accessories.json", import.meta.url), `${JSON.stringify(out)}\n`);
console.log(`${Object.keys(items).length} accessories, ${Object.keys(upgrades).length} with upgrades`);
