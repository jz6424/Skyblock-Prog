import type { Metadata } from "next";
import { SOURCES } from "@/lib/guide/roadmap";

export const metadata: Metadata = { title: "How it works" };

export default function AboutPage() {
  return (
    <div className="prose">
      <h1>How it works</h1>
      <h2>Where the numbers come from</h2>
      <p>
        When you look up a name, the server asks Mojang for the account&apos;s UUID, then asks the Hypixel API
        for that player&apos;s SkyBlock profiles and Garden. It reads skill XP, SkyBlock level, slayer XP and
        boss kills, Catacombs XP and floor completions, Heart of the Mountain XP, Kuudra clears, Accessory
        Power, fairy souls, minion crafts and coins. The server caches each result for three minutes.
      </p>
      <p>
        Players choose what the API shows. If skills, collections or banking are turned off in SkyBlock Menu,
        Settings, API Settings, the plan says which goals it couldn&apos;t check instead of guessing.
      </p>

      <h2>Where the advice comes from</h2>
      <p>
        Goals, unlock requirements and gear picks are distilled from the community wikis and guides below.
        Each goal links the page it came from. Targets marked &quot;rule of thumb&quot; are community
        advice, such as Accessory Power benchmarks. We set the stage boundaries ourselves from SkyBlock
        level. The game changes often, so check a goal against its linked page before spending coins on it.
      </p>
      <ul>
        {Object.values(SOURCES).map((source) => (
          <li key={source.url}>
            <a href={source.url} target="_blank" rel="noreferrer">
              {source.label}
            </a>
          </li>
        ))}
      </ul>

      <h2 id="key">Adding a Hypixel API key</h2>
      <p>If you run this site yourself, live lookups need a key.</p>
      <ol>
        <li>
          Sign in at <a href="https://developer.hypixel.net">developer.hypixel.net</a> and create a development
          key. Development keys are short-lived; apply for a personal key if you want one that lasts.
        </li>
        <li>
          Put it in <code>.env.local</code> as <code>HYPIXEL_API_KEY=your-key</code>.
        </li>
        <li>Restart the server.</li>
      </ol>
      <p>
        The key stays on the server and is never sent to the browser. Without one, the demo profile still
        works.
      </p>

      <h2>JSON</h2>
      <p>
        The same data is available as JSON at <code>/api/player/&lt;name&gt;</code>, with an optional{" "}
        <code>?profile=</code> for a specific profile name.
      </p>
    </div>
  );
}
