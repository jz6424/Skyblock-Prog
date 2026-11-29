import type { PlayerSnapshot } from "../skyblock/types";
import { GOALS, STAGES, type Goal, type Measure, type Stage } from "./roadmap";

export type GoalStatus = "done" | "ready" | "blocked" | "unknown";

export interface EvaluatedGoal {
  goal: Goal;
  status: GoalStatus;
  measure: Measure;
  /** 0..1; 0 when unknown. */
  progress: number;
  blockedBy: string | null;
}

export interface StageProgress {
  stage: Stage;
  done: number;
  total: number;
}

export interface Plan {
  stage: Stage;
  nextStage: Stage | null;
  /** 0..1 through the current stage, by SkyBlock level. */
  stageProgress: number;
  /** Ordered: what to do now. */
  next: EvaluatedGoal[];
  /** Goals from earlier stages still open; a subset of `next`. */
  catchUpCount: number;
  blocked: EvaluatedGoal[];
  unknown: EvaluatedGoal[];
  all: EvaluatedGoal[];
  stages: StageProgress[];
}

export function stageForLevel(level: number): Stage {
  let current = STAGES[0];
  for (const stage of STAGES) if (level >= stage.fromLevel) current = stage;
  return current;
}

export function evaluateGoal(goal: Goal, snapshot: PlayerSnapshot): EvaluatedGoal {
  const measure = goal.measure(snapshot);
  if (measure.current === null) {
    return { goal, status: "unknown", measure, progress: 0, blockedBy: null };
  }
  const progress = Math.max(0, Math.min(1, measure.current / measure.target));
  if (progress >= 1) return { goal, status: "done", measure, progress: 1, blockedBy: null };
  const blockedBy = goal.blockedBy?.(snapshot) ?? null;
  return { goal, status: blockedBy ? "blocked" : "ready", measure, progress, blockedBy };
}

/**
 * Build the plan for a player.
 *
 * The stage comes from SkyBlock level, since that is the game's own summary
 * of overall progress. "Next" is every open goal the player can start now
 * from their stage or earlier, oldest stage first: unfinished early goals
 * are usually cheap and are what holds an account back.
 */
export function buildPlan(snapshot: PlayerSnapshot, limit = 8): Plan {
  const stage = stageForLevel(snapshot.skyblockLevel);
  const nextStage = STAGES[stage.index + 1] ?? null;
  const all = GOALS.map((goal) => evaluateGoal(goal, snapshot));

  const stageProgress = nextStage
    ? Math.min(1, (snapshot.skyblockLevel - stage.fromLevel) / (nextStage.fromLevel - stage.fromLevel))
    : 1;

  // Side activities (fishing, for example) only appear when the player filters for them.
  const inReach = all.filter((g) => g.goal.stage <= stage.index && !g.goal.side);
  const ready = inReach
    .filter((g) => g.status === "ready")
    .sort(
      (a, b) =>
        a.goal.stage - b.goal.stage ||
        b.goal.priority + b.progress * 20 - (a.goal.priority + a.progress * 20),
    );

  // If the player has cleared their stage, look one stage ahead.
  let next = ready;
  if (next.length < 3 && nextStage) {
    const ahead = all
      .filter((g) => g.goal.stage === nextStage.index && g.status === "ready" && !g.goal.side)
      .sort((a, b) => b.goal.priority - a.goal.priority);
    next = [...next, ...ahead];
  }
  next = next.slice(0, limit);

  return {
    stage,
    nextStage,
    stageProgress,
    next,
    catchUpCount: next.filter((g) => g.goal.stage < stage.index).length,
    blocked: inReach.filter((g) => g.status === "blocked"),
    unknown: inReach.filter((g) => g.status === "unknown"),
    all,
    stages: STAGES.map((s) => {
      const goals = all.filter((g) => g.goal.stage === s.index);
      return { stage: s, done: goals.filter((g) => g.status === "done").length, total: goals.length };
    }),
  };
}
