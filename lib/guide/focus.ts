import type { EvaluatedGoal, Plan } from "./engine";

/**
 * "What do you feel like doing?" filters for the next-goals list.
 * Every goal belongs to at least one focus; `money` shows the money
 * methods and `rift` the in-game Rift Guide instead of goals.
 */

export const FOCUSES = [
  { id: "recommended", label: "Recommended order" },
  { id: "combat", label: "Combat" },
  { id: "dungeons", label: "Dungeons" },
  { id: "slayers", label: "Slayers" },
  { id: "mining", label: "Mining" },
  { id: "farming", label: "Farming" },
  { id: "foraging", label: "Foraging" },
  { id: "fishing", label: "Fishing" },
  { id: "accessories", label: "Accessories" },
  { id: "rift", label: "The Rift" },
  { id: "account", label: "Levels and collecting" },
  { id: "money", label: "Making money" },
] as const;

export type FocusId = (typeof FOCUSES)[number]["id"];

export const isFocus = (value: unknown): value is FocusId => FOCUSES.some((focus) => focus.id === value);

/** Which focuses a goal belongs to, by its id. */
export function goalFocuses(id: string): FocusId[] {
  if (/^(floor|cata|master)-/.test(id)) return ["dungeons", "combat"];
  if (/^(sven-unlock|voidgloom-unlock|blaze-unlock|slayers-|terminator)/.test(id)) return ["slayers", "combat"];
  if (/^kuudra-/.test(id)) return ["combat"];
  if (id === "combat-25") return ["combat", "slayers"];
  if (id === "combat-15") return ["combat", "dungeons"];
  if (/^combat-/.test(id)) return ["combat"];
  if (/^(mining-|hotm-)/.test(id)) return ["mining"];
  if (/^(farming-|garden-)/.test(id)) return ["farming"];
  if (/^foraging-/.test(id)) return ["foraging"];
  if (/^fishing-/.test(id)) return ["fishing"];
  if (/^power-/.test(id)) return ["accessories"];
  if (id === "rift") return ["rift", "account"];
  return ["account"];
}

/**
 * Open goals for one focus: ones the player can start first (earlier
 * stages first, then by priority), then ones waiting on a prerequisite.
 * Goals more than one stage ahead are left out.
 */
export function focusGoals(plan: Plan, focus: FocusId): EvaluatedGoal[] {
  const inFocus = plan.all.filter(
    (item) =>
      goalFocuses(item.goal.id).includes(focus) &&
      item.goal.stage <= plan.stage.index + 1 &&
      (item.status === "ready" || item.status === "blocked"),
  );
  return inFocus.sort(
    (a, b) =>
      Number(a.status === "blocked") - Number(b.status === "blocked") ||
      a.goal.stage - b.goal.stage ||
      b.goal.priority - a.goal.priority,
  );
}
