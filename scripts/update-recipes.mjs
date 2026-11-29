#!/usr/bin/env node
/**
 * Regenerates lib/data/recipes.json from a local clone of
 * NotEnoughUpdates-REPO: one crafting, forge or NPC shop recipe per item.
 *
 *   git clone --depth 1 https://github.com/NotEnoughUpdates/NotEnoughUpdates-REPO neu
 *   node scripts/update-recipes.mjs --neu-items neu/items
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const index = process.argv.indexOf("--neu-items");
if (index === -1) {
  console.error("Pass --neu-items <path to the repo's items folder>");
  process.exit(1);
}
const dir = process.argv[index + 1];
const SLOTS = ["A1", "A2", "A3", "B1", "B2", "B3", "C1", "C2", "C3"];

/** "ENCHANTED_BONE:2" or "PET;3:1" into [id, count]. */
function parse(entry) {
  if (typeof entry !== "string" || !entry) return null;
  const at = entry.lastIndexOf(":");
  const id = at === -1 ? entry : entry.slice(0, at);
  const count = at === -1 ? 1 : Number(entry.slice(at + 1));
  return id && count > 0 ? [id, count] : null;
}

function total(entries) {
  const out = {};
  for (const entry of entries) {
    const parsed = parse(entry);
    if (parsed) out[parsed[0]] = (out[parsed[0]] ?? 0) + parsed[1];
  }
  return Object.keys(out).length ? out : null;
}

function pick(item) {
  const list = item.recipes ?? (item.recipe ? [{ type: "crafting", ...item.recipe }] : []);
  const byType = (type) => list.find((recipe) => (recipe.type ?? "crafting") === type);
  const crafting = byType("crafting");
  if (crafting) {
    const inputs = total(SLOTS.map((slot) => crafting[slot]));
    if (inputs) return ["craft", Number(crafting.count) || 1, inputs];
  }
  const forge = byType("forge");
  if (forge) {
    const inputs = total(forge.inputs ?? []);
    if (inputs) return ["forge", Number(forge.count) || 1, inputs];
  }
  const shop = list.find((recipe) => recipe.type === "npc_shop" && parse(recipe.result)?.[0] === item.internalname);
  if (shop) {
    const inputs = total(shop.cost ?? []);
    if (inputs) return ["npc", parse(shop.result)[1], inputs];
  }
  return null;
}

const recipes = {};
const names = {};
const all = {};
for (const file of await readdir(dir)) {
  if (!file.endsWith(".json")) continue;
  let item;
  try {
    item = JSON.parse(await readFile(join(dir, file), "utf8"));
  } catch {
    continue;
  }
  const id = item.internalname ?? file.slice(0, -5);
  all[id] = (item.displayname ?? id).replace(/§./g, "");
  const recipe = pick(item);
  if (!recipe) continue;
  const note = (item.crafttext ?? "").replace(/§./g, "").replace(/^Requires:\s*/, "");
  recipes[id] = note ? [...recipe, note] : recipe;
}
for (const [, , inputs] of Object.values(recipes)) {
  for (const id of Object.keys(inputs)) if (all[id]) names[id] = all[id];
}

const sorted = (object) => Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));
const out = { generatedAt: new Date().toISOString().slice(0, 10), recipes: sorted(recipes), names: sorted(names) };
await writeFile(new URL("../lib/data/recipes.json", import.meta.url), `${JSON.stringify(out)}\n`);
console.log(`${Object.keys(recipes).length} recipes, ${Object.keys(names).length} ingredient names`);
