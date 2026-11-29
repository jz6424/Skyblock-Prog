import data from "../data/npcs.json";

/**
 * NPC locations: island and coordinates from the NotEnoughUpdates data
 * repo, plus a few from wiki infoboxes. Used to annotate NPC names in the
 * site's text and to draw a small map of where they stand.
 */

type Raw = [island: string, x: number, y: number, z: number, wiki: string | null];
const NPCS = data.npcs as unknown as Record<string, Raw>;

export const NPC_DATA_DATE = data.generatedAt;

const ISLANDS: Record<string, string> = {
  hub: "Hub",
  private_island: "your Private Island",
  dungeon_hub: "Dungeon Hub",
  farming_1: "The Barn and Mushroom Desert",
  garden: "The Garden",
  mining_1: "Gold Mine",
  mining_2: "Deep Caverns",
  mining_3: "Dwarven Mines",
  crystal_hollows: "Crystal Hollows",
  foraging_1: "The Park",
  foraging_2: "Galatea",
  foraging_3: "Torrhus Canyon",
  combat_1: "Spider's Den",
  combat_3: "The End",
  crimson_isle: "Crimson Isle",
  fishing_1: "Backwater Bayou",
  lotus_atoll: "Lotus Atoll",
  safari: "Critter Safari",
  winter: "Jerry's Workshop",
  rift: "The Rift",
};

/** Short names used in the site's text, pointing at the full NPC name. */
const ALIASES: Record<string, string> = {
  Maddox: "Maddox the Slayer",
  Tia: "Tia the Fairy",
};

/**
 * One-word names are only linked when listed here. Many NPCs share a name
 * with an item or place ("Jerry", "Pat"), and linking those would mislead.
 */
const SINGLE_WORD = new Set([
  "Rhys", "Mort", "Elle", "Ryan", "Brian", "Seymour", "Gwendolyn", "Dulin", "Anita", "George", "Jacob", "Odger",
  "Moby", "Auryon", "Jaeger", "Alan", "Marco", "Baker", "Sam", "Juliette", "Diaz", "Drakuu",
]);

export interface Npc {
  name: string;
  island: string;
  islandName: string;
  x: number;
  y: number;
  z: number;
  wiki: string | null;
}

export function findNpc(name: string): Npc | null {
  const full = ALIASES[name] ?? name;
  const raw = NPCS[full];
  if (!raw) return null;
  const [island, x, y, z, wiki] = raw;
  return { name: full, island, islandName: ISLANDS[island] ?? island.replace(/_/g, " "), x, y, z, wiki };
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const LINKABLE = [...Object.keys(NPCS).filter((name) => name.includes(" ") || SINGLE_WORD.has(name)), ...Object.keys(ALIASES)]
  .filter((name) => name.length >= 3)
  .sort((a, b) => b.length - a.length);
// Whole names only, and not when the name is the first word of something longer ("Baker's hat" is fine, "Jacob's Farming Contests" is not an NPC).
const PATTERN = new RegExp(`(?<![\\w'])(${LINKABLE.map(escape).join("|")})(?![\\w])`, "g");

/** A plain run of text, or an NPC with the name as it was written ("Maddox"). */
export type TextPart = string | { npc: Npc; label: string };

/** Split text into plain runs and the NPCs named in it. */
export function annotate(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(PATTERN)) {
    const npc = findNpc(match[1]);
    if (!npc) continue;
    // "Jacob's Farming Contests" names an event, not a place to walk to.
    if (/^'s (Farming )?[Cc]ontest/.test(text.slice(match.index + match[1].length))) continue;
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push({ npc, label: match[1] });
    last = match.index + match[1].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

const MAP = { width: 200, height: 130, pad: 12 };

export interface NpcMap {
  width: number;
  height: number;
  /** One SVG path drawing every other NPC on the island as a dot. */
  others: string;
  /** This NPC's position in the same coordinates. */
  cx: number;
  cy: number;
}

const byIsland = new Map<string, { x: number; z: number }[]>();
for (const [island, x, , z] of Object.values(NPCS)) {
  byIsland.set(island, [...(byIsland.get(island) ?? []), { x, z }]);
}

/** A north-up plot of the island's NPCs with this one marked. East is right, north is up. */
export function npcMap(npc: Npc): NpcMap {
  const points = byIsland.get(npc.island) ?? [{ x: npc.x, z: npc.z }];
  const xs = points.map((point) => point.x);
  const zs = points.map((point) => point.z);
  const minX = Math.min(...xs);
  const minZ = Math.min(...zs);
  const span = Math.max(Math.max(...xs) - minX, Math.max(...zs) - minZ, 1);
  const scale = Math.min((MAP.width - MAP.pad * 2) / span, (MAP.height - MAP.pad * 2) / span);
  const offsetX = (MAP.width - (Math.max(...xs) - minX) * scale) / 2;
  const offsetY = (MAP.height - (Math.max(...zs) - minZ) * scale) / 2;
  const place = (point: { x: number; z: number }) => ({
    px: +(offsetX + (point.x - minX) * scale).toFixed(1),
    py: +(offsetY + (point.z - minZ) * scale).toFixed(1),
  });
  const me = place(npc);
  return {
    width: MAP.width,
    height: MAP.height,
    others: points.map((point) => place(point)).map(({ px, py }) => `M${px} ${py}h0`).join(""),
    cx: me.px,
    cy: me.py,
  };
}
