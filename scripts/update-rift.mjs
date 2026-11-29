#!/usr/bin/env node
/**
 * Regenerates lib/data/rift.json: the in-game Rift Guide, area by area,
 * from NotEnoughUpdates-REPO constants/rift_guide.json.
 *
 *   node scripts/update-rift.mjs [--guide <url|file>]
 */
import { readFile, writeFile } from "node:fs/promises";

const index = process.argv.indexOf("--guide");
const source =
  index === -1
    ? "https://raw.githubusercontent.com/NotEnoughUpdates/NotEnoughUpdates-REPO/master/constants/rift_guide.json"
    : process.argv[index + 1];
const guide = /^https?:/.test(source) ? await (await fetch(source)).json() : JSON.parse(await readFile(source, "utf8"));

const title = (key) => key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const clean = (text) => (text ?? "").replace(/§./g, "").replace(/\s+/g, " ").trim();

const areas = Object.entries(guide).map(([id, entries]) => ({
  id,
  name: title(id),
  objectives: entries.flatMap((entry) =>
    entry.tasks
      ? // A group such as "Enigma Souls": one objective per soul.
        entry.tasks.map((task) => ({
          id: task.id,
          name: clean(task.name),
          description: clean(task.description),
          group: clean(entry.name),
          wiki: task.wiki ?? entry.wiki ?? null,
        }))
      : [{ id: entry.id, name: clean(entry.name), description: clean(entry.description), group: null, wiki: entry.wiki ?? null }],
  ),
}));

const out = { generatedAt: new Date().toISOString().slice(0, 10), areas };
await writeFile(new URL("../lib/data/rift.json", import.meta.url), `${JSON.stringify(out)}\n`);
console.log(`${areas.length} areas, ${areas.reduce((sum, area) => sum + area.objectives.length, 0)} objectives`);
