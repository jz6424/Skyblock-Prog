import Link from "next/link";
import { TooltipGoal } from "@/components/GoalCard";
import { StageTrack } from "@/components/StageTrack";
import { SearchForm } from "@/components/ui";
import { buildPlan } from "@/lib/guide/engine";
import { hasApiKey } from "@/lib/hypixel/client";
import { loadSnapshot } from "@/lib/lookup";

export const dynamic = "force-dynamic";

export default async function Home() {
  const live = hasApiKey();
  // The preview is the real planner run on the bundled sample profile.
  const sample = buildPlan(await loadSnapshot("demo")).next[0];
  return (
    <div className="home">
      <div className="hero">
        <div className="hero-text">
          <h1>What should you do next in SkyBlock?</h1>
          <p className="lede">
            Enter a Minecraft name. We read the player&apos;s SkyBlock profile from the Hypixel API, work out
            which stage of the game they&apos;re in, and list their next goals in priority order.
          </p>
          <SearchForm autoFocus />
          {!live ? (
            <p className="notice">
              This server has no Hypixel API key yet, so live lookups are off.{" "}
              <Link href="/player/demo">Open the sample profile</Link> or read{" "}
              <Link href="/about#key">how to add a key</Link>.
            </p>
          ) : (
            <p className="hint">
              No account handy? <Link href="/player/demo">Open the sample profile</Link>.
            </p>
          )}
        </div>
        {sample && (
          <div className="hero-preview">
            <p className="hint">The top goal for the sample profile</p>
            <TooltipGoal item={sample} />
          </div>
        )}
      </div>
      <StageTrack />
      <p className="hint">
        Stages follow SkyBlock level. <Link href="/roadmap">See every goal in the roadmap</Link>.
      </p>
    </div>
  );
}
