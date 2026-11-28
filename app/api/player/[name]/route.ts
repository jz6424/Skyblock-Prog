import type { NextRequest } from "next/server";
import { buildAccessoryReport } from "@/lib/guide/accessories";
import { buildPlan, type EvaluatedGoal } from "@/lib/guide/engine";
import { buildFightAdvice } from "@/lib/guide/fights";
import { buildGearAdvice } from "@/lib/guide/gear";
import { buildMuseumReport } from "@/lib/guide/museum";
import { findDuplicateGear } from "@/lib/guide/storage";
import { loadPrices } from "@/lib/hypixel/prices";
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
    const prices = await loadPrices();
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
      gear:
        buildGearAdvice(snapshot, plan.stage.index)?.map((advice) => ({
          slot: advice.ladder.title,
          have: advice.have && { name: advice.have.name, place: advice.have.place },
          next: advice.next && {
            label: advice.next.rung.label,
            picks: advice.next.picks,
            blockedBy: advice.next.blockedBy,
            ahead: advice.next.ahead,
          },
          polish: advice.polish,
        })) ?? null,
      accessories: snapshot.gear ? buildAccessoryReport(snapshot.gear.accessories, snapshot.gear.items, prices) : null,
      museum:
        snapshot.gear && snapshot.museumDonated
          ? buildMuseumReport(snapshot.museumDonated, snapshot.gear.items, prices)
          : null,
      pricesAt: prices?.at ?? null,
      duplicateGear: snapshot.gear ? findDuplicateGear(snapshot.gear.items) : null,
      fights:
        buildFightAdvice(snapshot)?.map(({ fight, ...rest }) => ({ id: fight.id, title: fight.title, ...rest })) ?? null,
    });
  } catch (err) {
    if (err instanceof LookupError) {
      return Response.json({ error: err.code, message: err.message }, { status: err.status });
    }
    throw err;
  }
}
