import Link from "next/link";
import { StageTrack } from "@/components/StageTrack";
import { SearchForm } from "@/components/ui";
import { hasApiKey } from "@/lib/hypixel/client";

export const dynamic = "force-dynamic";

export default function Home() {
  const live = hasApiKey();
  return (
    <div className="home">
      <h1>What should you do next in SkyBlock?</h1>
      <p className="lede">
        Enter a Minecraft name. We read the player&apos;s SkyBlock profile from the Hypixel API, work out
        which stage of the game they&apos;re in, and list the goals that will move them forward, in order.
      </p>
      <SearchForm autoFocus />
      {!live && (
        <p className="notice">
          This server has no Hypixel API key yet, so live lookups are off.{" "}
          <Link href="/player/demo">Open the demo profile</Link> or read{" "}
          <Link href="/about#key">how to add a key</Link>.
        </p>
      )}
      {live && (
        <p className="hint">
          No account handy? <Link href="/player/demo">Open the demo profile</Link>.
        </p>
      )}
      <StageTrack />
      <p className="hint">
        Stages follow SkyBlock level. <Link href="/roadmap">See every goal in the roadmap</Link>.
      </p>
    </div>
  );
}
