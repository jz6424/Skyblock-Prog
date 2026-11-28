import type { NextRequest } from "next/server";
import { buildPlan, type EvaluatedGoal } from "@/lib/guide/engine";
import { LookupError } from "@/lib/hypixel/client";
import { loadSnapshot } from "@/lib/lookup";

function plain(item: EvaluatedGoal) {
  const { goal, ...rest } = item;
  return {
    id: goal.id,
    stage: goal.stage,
    area: goal.area,
    title: goal.title,
    why: goal.why,
    how: goal.how,
    ruleOfThumb: goal.ruleOfThumb ?? false,
    ...rest,
  };
}

export async function GET(request: NextRequest, ctx: RouteContext<"/api/player/[name]">) {
  const { name } = await ctx.params;
  try {
    const snapshot = await loadSnapshot(name, request.nextUrl.searchParams.get("profile") ?? undefined);
    const plan = buildPlan(snapshot);
    return Response.json({
      snapshot,
      plan: {
        stage: plan.stage.id,
        stageProgress: plan.stageProgress,
        next: plan.next.map(plain),
        blocked: plan.blocked.map(plain),
        unknown: plan.unknown.map(plain),
        goals: plan.all.map(plain),
      },
    });
  } catch (err) {
    if (err instanceof LookupError) {
      return Response.json({ error: err.code, message: err.message }, { status: err.status });
    }
    throw err;
  }
}
