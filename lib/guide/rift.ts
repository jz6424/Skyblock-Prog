import data from "../data/rift.json";
import type { PlayerSnapshot } from "../skyblock/types";

/**
 * The in-game Rift Guide, area by area, with the player's completed
 * objectives ticked off. The text is the game's own, bundled from the
 * NotEnoughUpdates data repo; completion comes from the profile's
 * `objectives`.
 */

export const RIFT_DATA_DATE = data.generatedAt;

interface RawObjective {
  id: string;
  name: string;
  description: string;
  group: string | null;
  wiki: string | null;
}

export interface RiftObjective extends RawObjective {
  done: boolean;
}

export interface RiftArea {
  id: string;
  name: string;
  done: number;
  total: number;
  objectives: RiftObjective[];
}

export interface RiftGuide {
  done: number;
  total: number;
  areas: RiftArea[];
  /** The first open objectives in guide order: story tasks before Enigma Souls. */
  next: (RiftObjective & { area: string })[];
}

const AREAS = data.areas as { id: string; name: string; objectives: RawObjective[] }[];

export function buildRiftGuide(rift: PlayerSnapshot["rift"], nextCount = 6): RiftGuide {
  const completed = new Set(rift.completed);
  const areas: RiftArea[] = AREAS.map((area) => {
    const objectives = area.objectives.map((objective) => ({ ...objective, done: completed.has(objective.id) }));
    return { id: area.id, name: area.name, done: objectives.filter((o) => o.done).length, total: objectives.length, objectives };
  });
  const open = areas.flatMap((area) => area.objectives.filter((o) => !o.done).map((o) => ({ ...o, area: area.name })));
  // Collectible groups (Enigma Souls) can be picked up any time, so quests come first.
  const next = [...open.filter((o) => !o.group), ...open.filter((o) => o.group)].slice(0, nextCount);
  return {
    done: areas.reduce((sum, area) => sum + area.done, 0),
    total: areas.reduce((sum, area) => sum + area.total, 0),
    areas,
    next,
  };
}
