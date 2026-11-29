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

const names = Object.fromEntries(resource.items.map((item) => [item.id, item.name.replace(/§./g, "")]));
const title = (key) =>
  key
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

/** Turn Hypixel's markup ("{npc:ROMERO|'s} quest in {zone:the_park}") into a plain sentence. */
function plain(text) {
  if (!text) return null;
  if (/^(Recipe|Upgrade) unlocked from \{recipe_unlock:[^}]+\}\.$/.test(text)) {
    return "Crafted. The in-game recipe book shows which collection or slayer level unlocks the recipe.";
  }
  return text
    .replace(/%%\w+%%/g, "")
    .replace(/\{\w+\}/g, "")
    .replace(/§./g, "")
    .replace(/\{item:([^}|]+)(?:\|([^}]*))?\}/g, (_, id, suffix = "") => (names[id] ?? title(id)) + suffix)
    .replace(/\{recipe_unlock:[^}]+\}/g, "its recipe requirement")
    .replace(/\{\w+:([^}|]+)(?:\|([^}]*))?\}/g, (_, key, suffix = "") => title(key) + suffix)
    .replace(/\s+/g, " ")
    .trim();
}

const items = {};
for (const item of resource.items) {
  if (item.category !== "ACCESSORY" || ignored.has(item.id)) continue;
  // Rift-only accessories can't be put in the normal accessory bag.
  if (item.origin === "RIFT" && !item.rift_transferrable) continue;
  // Hypixel leaves `tier` out for Common items.
  items[item.id] = [item.name.replace(/§./g, ""), item.tier ?? "COMMON", plain(item.obtainment)];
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
