import type { Metadata } from "next";
import Link from "next/link";
import { Accessories } from "@/components/Accessories";
import { Duplicates, Fights } from "@/components/Fights";
import { FocusSelect } from "@/components/FocusSelect";
import { GearCard } from "@/components/GearCard";
import { GoalItem, TooltipGoal } from "@/components/GoalCard";
import { MethodCard } from "@/components/Money";
import { Museum } from "@/components/Museum";
import { RiftGuide } from "@/components/RiftGuide";
import { Spending } from "@/components/Spending";
import { XpRadar } from "@/components/XpRadar";
import { StageTrack } from "@/components/StageTrack";
import { Bar, LevelRow, Panel, SearchForm, formatCompact, formatWhole } from "@/components/ui";
import { ACCESSORY_DATA_DATE, buildAccessoryReport } from "@/lib/guide/accessories";
import { goalDetail } from "@/lib/guide/details";
import { buildPlan, type EvaluatedGoal } from "@/lib/guide/engine";
import { buildFightAdvice } from "@/lib/guide/fights";
import { FOCUSES, focusGoals, isFocus, type FocusId } from "@/lib/guide/focus";
import { buildGearAdvice } from "@/lib/guide/gear";
import { buildMoneyPlan } from "@/lib/guide/money";
import { MUSEUM_DATA_DATE, buildMuseumReport } from "@/lib/guide/museum";
import { RIFT_DATA_DATE, buildRiftGuide } from "@/lib/guide/rift";
import { loadPrices } from "@/lib/hypixel/prices";
import { buildSpendingPlan } from "@/lib/guide/spending";
import { findDuplicateGear } from "@/lib/guide/storage";
import { LookupError } from "@/lib/hypixel/client";
import { loadSnapshot } from "@/lib/lookup";
import { DUNGEON_CLASSES, KUUDRA_TIER_NAMES, SKILLS, SLAYERS } from "@/lib/skyblock/constants";
import type { PlayerSnapshot } from "@/lib/skyblock/types";

export async function generateMetadata(props: PageProps<"/player/[name]">): Promise<Metadata> {
  const { name } = await props.params;
  return { title: `${decodeURIComponent(name)}'s plan` };
}

function LookupProblem({ name, error }: { name: string; error: LookupError }) {
  const heading: Record<string, string> = {
    no_api_key: "Live lookups aren't set up on this server",
    invalid_name: "That doesn't look like a Minecraft name",
    player_not_found: "No player by that name",
    no_profiles: "No SkyBlock profiles found",
    bad_api_key: "The server's Hypixel API key was rejected",
    rate_limited: "Hypixel is rate limiting this server",
    upstream: "Couldn't load that player",
  };
  return (
    <div className="home">
      <h1>{heading[error.code]}</h1>
      <p className="lede">{error.message}</p>
      {error.code === "no_api_key" || error.code === "bad_api_key" ? (
        <p className="notice">
          <Link href="/about#key">How to add a key</Link>, or <Link href="/player/demo">open the demo profile</Link>{" "}
          to see how the plan works.
        </p>
      ) : (
        <SearchForm defaultValue={name} />
      )}
    </div>
  );
}

function Stats({ s }: { s: PlayerSnapshot }) {
  const bestFloor =
    s.dungeons.highestMasterFloor > 0
      ? `Master ${s.dungeons.highestMasterFloor}`
      : s.dungeons.highestFloor > 0
        ? `Floor ${s.dungeons.highestFloor}`
        : s.dungeons.highestFloor === 0
          ? "Entrance"
          : "None yet";
  return (
    <>
      <Panel
        title="Skills"
        aside={s.skillAverage !== null && <span className="panel-aside">Average {s.skillAverage}</span>}
      >
        {s.skills ? (
          SKILLS.filter((def) => !def.cosmetic).map((def) => (
            <LevelRow key={def.id} name={def.name} info={s.skills![def.id]} />
          ))
        ) : (
          <p className="muted">Hidden by this player&apos;s API settings.</p>
        )}
      </Panel>

      <Panel title="Dungeons" aside={<span className="panel-aside">Best clear: {bestFloor}</span>}>
        <LevelRow name="Catacombs" info={s.dungeons.catacombs} />
        {DUNGEON_CLASSES.map((id) => (
          <LevelRow key={id} name={id[0].toUpperCase() + id.slice(1)} info={s.dungeons.classes[id]} />
        ))}
      </Panel>

      <Panel title="Slayers">
        {SLAYERS.map((def) => {
          const info = s.slayers[def.id];
          return (
            <LevelRow
              key={def.id}
              name={def.name}
              info={info}
              note={
                info.level >= info.maxLevel
                  ? "Maxed"
                  : info.highestTierKilled
                    ? `Best kill: tier ${info.highestTierKilled}`
                    : "Not started"
              }
            />
          );
        })}
      </Panel>

      <Panel title="Mining and the rest">
        <LevelRow name="Heart of the Mountain" info={s.mining.hotm} />
        <dl className="facts">
          <div>
            <dt>Mithril powder</dt>
            <dd>{formatCompact(s.mining.powder.mithril)}</dd>
          </div>
          <div>
            <dt>Gemstone powder</dt>
            <dd>{formatCompact(s.mining.powder.gemstone)}</dd>
          </div>
          <div>
            <dt>Heart of the Forest</dt>
            <dd>{s.foraging.hotfTier === null ? "Not started" : `Tier ${s.foraging.hotfTier}`}</dd>
          </div>
          <div>
            <dt>Garden</dt>
            <dd>{s.garden ? `Level ${s.garden.level}` : "Not unlocked"}</dd>
          </div>
          <div>
            <dt>Kuudra</dt>
            <dd>{s.crimsonIsle.kuudraTier ? KUUDRA_TIER_NAMES[s.crimsonIsle.kuudraTier - 1] : "Not beaten"}</dd>
          </div>
          <div>
            <dt>Accessory Power</dt>
            <dd>{s.accessoryPower === null ? "Unknown" : formatWhole(s.accessoryPower)}</dd>
          </div>
          <div>
            <dt>Active pet</dt>
            <dd>
              {s.pets.active
                ? `${s.pets.active.tier[0]}${s.pets.active.tier.slice(1).toLowerCase()} ${s.pets.active.type
                    .toLowerCase()
                    .replace(/_/g, " ")
                    .replace(/\b\w/g, (letter) => letter.toUpperCase())}, level ${s.pets.active.level}`
                : "None"}
            </dd>
          </div>
          <div>
            <dt>Fairy souls</dt>
            <dd>{s.fairySouls}</dd>
          </div>
          <div>
            <dt>Unique minions</dt>
            <dd>{s.minions.uniqueCrafts}</dd>
          </div>
          <div>
            <dt>Purse</dt>
            <dd>{formatCompact(s.coins.purse)}</dd>
          </div>
          <div>
            <dt>Bank</dt>
            <dd>{s.coins.bank === null ? "Hidden" : formatCompact(s.coins.bank)}</dd>
          </div>
        </dl>
      </Panel>
    </>
  );
}

export default async function PlayerPage(props: PageProps<"/player/[name]">) {
  const name = decodeURIComponent((await props.params).name);
  const query = await props.searchParams;
  const profileName = typeof query.profile === "string" ? query.profile : undefined;

  let s: PlayerSnapshot;
  try {
    s = await loadSnapshot(name, profileName);
  } catch (err) {
    if (err instanceof LookupError) return <LookupProblem name={name} error={err} />;
    throw err;
  }

  const plan = buildPlan(s);
  const gear = buildGearAdvice(s, plan.stage.index);
  const fights = buildFightAdvice(s);
  const prices = await loadPrices();
  const money = buildMoneyPlan(s, prices);
  const accessories = s.gear ? buildAccessoryReport(s.gear.accessories, s.gear.items, prices) : null;
  const museum = s.gear && s.museumDonated ? buildMuseumReport(s.museumDonated, s.gear.items, prices) : null;
  const spending = buildSpendingPlan(s, plan.stage.index, { money, accessories, museum, gear, prices });
  const detail = (item: EvaluatedGoal) => goalDetail(item.goal, s, { accessories, fights });
  const focus: FocusId = isFocus(query.focus) ? query.focus : "recommended";
  const focusLabel = FOCUSES.find((option) => option.id === focus)!.label;
  const [first, ...rest] = focus === "recommended" ? plan.next : focus === "rift" ? [] : focusGoals(plan, focus);
  const base = `/player/${encodeURIComponent(s.demo ? "demo" : s.player.name)}`;

  return (
    <div className="player">
      {s.demo && (
        <p className="notice">
          This is a made-up profile so you can see how the plan works. <Link href="/">Look up a real player</Link>.
        </p>
      )}

      <div className="player-head">
        <div>
          <h1>{s.player.name}</h1>
          <p className="player-sub">
            SkyBlock level {Math.floor(s.skyblockLevel)}, {plan.stage.name.toLowerCase()}
            {s.profile.gameMode !== "normal" && `, ${s.profile.gameMode}`}
          </p>
        </div>
        {s.profiles.length > 1 && (
          <nav className="profiles" aria-label="Profiles">
            {s.profiles.map((p) => (
              <Link
                key={p.id}
                href={`${base}?profile=${encodeURIComponent(p.cuteName)}`}
                aria-current={p.id === s.profile.id ? "page" : undefined}
              >
                {p.cuteName}
              </Link>
            ))}
          </nav>
        )}
      </div>

      <StageTrack level={s.skyblockLevel} current={plan.stage} />
      <p className="stage-summary">
        {plan.stage.summary}
        {plan.nextStage &&
          ` ${plan.nextStage.name} starts around level ${plan.nextStage.fromLevel}, ${Math.ceil(plan.nextStage.fromLevel - s.skyblockLevel)} levels away.`}
      </p>

      <div className="columns">
        <div className="plan">
          <nav className="sections" aria-label="On this page">
            <a href="#next">Next goals</a>
            {spending && <a href="#spending">Spending</a>}
            <a href="#gear">Gear</a>
            {fights && <a href="#fights">Fight weapons</a>}
            {fights && <a href="#duplicates">Duplicates</a>}
            {s.gear && <a href="#accessories">Accessories</a>}
            {museum && <a href="#museum">Museum</a>}
            <a href="#money">Money</a>
            <a href="#xp">XP chart</a>
            <a href="#progress">Progress</a>
          </nav>
          <div className="next-head">
            <h2 id="next">{focus === "recommended" ? "Do these next" : focus === "rift" ? "The Rift Guide" : `Next for ${focusLabel.toLowerCase()}`}</h2>
            <FocusSelect action={`${base}#next`} focus={focus} profile={profileName} />
          </div>
          {focus === "recommended" && plan.catchUpCount > 0 && (
            <p className="muted">
              {plan.catchUpCount === 1 ? "One goal is" : `${plan.catchUpCount} goals are`} left over from earlier
              stages. They come first because they take little effort at your level. Open a goal to see its steps.
            </p>
          )}
          {focus === "rift" ? (
            <RiftGuide guide={buildRiftGuide(s.rift)} rift={s.rift} level={s.skyblockLevel} dataDate={RIFT_DATA_DATE} />
          ) : focus === "money" ? (
            <>
              <p className="muted">
                The best-paying methods you qualify for, then ones worth building toward. The full list with
                setup costs is in the <a href="#money">Money making</a> section below.
              </p>
              <ul className="goals">
                {[...money.now, ...money.buildToward].map((status) => (
                  <MethodCard key={status.method.id} status={status} />
                ))}
              </ul>
            </>
          ) : first ? (
            <>
              {focus !== "recommended" && (
                <p className="muted">
                  Goals you can start come first, then ones waiting on something else. Goals more than one stage
                  ahead are left out.
                </p>
              )}
              <TooltipGoal item={first} detail={detail(first)} />
              <ol className="goals" start={2}>
                {rest.map((item) => (
                  <GoalItem key={item.goal.id} item={item} detail={detail(item)} />
                ))}
              </ol>
            </>
          ) : (
            <p className="muted">
              {focus === "recommended"
                ? "You have finished every goal in the roadmap."
                : `Nothing open for ${focusLabel.toLowerCase()} at your stage. Pick another activity, or see every goal in the roadmap.`}
            </p>
          )}

          {focus === "recommended" && plan.blocked.length > 0 && (
            <>
              <h2 id="waiting">Waiting on something else</h2>
              <ul className="goals">
                {plan.blocked.map((item) => (
                  <GoalItem key={item.goal.id} item={item} detail={detail(item)} />
                ))}
              </ul>
            </>
          )}

          {(plan.unknown.length > 0 || s.gaps.length > 0) && (
            <>
              <h2 id="hidden">What we couldn&apos;t see</h2>
              <ul className="gaps">
                {s.gaps.map((gap) => (
                  <li key={gap}>{gap}</li>
                ))}
                {plan.unknown.length > 0 && (
                  <li>
                    We could not check these goals: {plan.unknown.map((item) => item.goal.title).join("; ")}. Turn
                    the settings on in SkyBlock Menu, Settings, API Settings, then reload.
                  </li>
                )}
              </ul>
            </>
          )}

          {spending && spending.items.length > 0 && (
            <>
              <h2 id="spending">What to spend coins on next</h2>
              <Spending plan={spending} />
            </>
          )}

          <h2 id="gear">Your gear</h2>
          {gear ? (
            <>
              <ul className="gear-cards">
                {gear.map((advice) => (
                  <GearCard key={advice.ladder.id} advice={advice} />
                ))}
              </ul>
              <p className="goal-foot gear-foot">
                Read from your inventory, wardrobe, ender chest, backpacks and museum; items in chests on your
                island aren&apos;t visible to the API. Museum items have to be taken out or borrowed before you
                can use them.
              </p>
            </>
          ) : (
            <>
              <p className="muted">
                Your inventory is hidden by API settings, so this is the general list for{" "}
                {plan.stage.name.toLowerCase()}.
              </p>
              <dl className="gear">
                {plan.stage.gear.map((row) => (
                  <div key={row.slot}>
                    <dt>{row.slot}</dt>
                    <dd>
                      {row.pick}
                      {row.note && <span className="muted"> ({row.note})</span>}
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          )}

          {fights && (
            <>
              <h2 id="fights">Best weapon for each fight</h2>
              <Fights advice={fights} />
              <p className="goal-foot gear-foot">
                Slayer weapons and their requirements are from Hypixel&apos;s item data. Vampire slayer weapons
                stay in the Rift and aren&apos;t read.
              </p>
              <h2 id="duplicates">Duplicate gear</h2>
              <Duplicates items={findDuplicateGear(s.gear!.items)} />
            </>
          )}

          {s.gear && (
            <>
              <h2 id="accessories">Accessories</h2>
              <Accessories report={accessories!} dataDate={ACCESSORY_DATA_DATE} />
            </>
          )}

          {museum && (
            <>
              <h2 id="museum">Museum</h2>
              <Museum report={museum} priced={prices !== null} dataDate={MUSEUM_DATA_DATE} />
            </>
          )}

          <h2 id="money">Money making</h2>
          <p className="muted">
            The best-paying methods you qualify for and can afford to set up, by reported coins an hour. Base setup is what a good kit costs from scratch. The estimate for you scales that down by the share of the gear list you already own.{" "}
            <Link href="/money">See all methods ranked</Link>
          </p>
          <ul className="goals">
            {money.now.map((status) => (
              <MethodCard key={status.method.id} status={status} />
            ))}
          </ul>
          {money.buildToward.length > 0 && (
            <>
              <h3 className="sub">Worth building toward</h3>
              <ul className="goals">
                {money.buildToward.map((status) => (
                  <MethodCard key={status.method.id} status={status} />
                ))}
              </ul>
            </>
          )}

          <details className="steps all-methods">
            <summary>
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <path d="m9 18 6-6-6-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              All {money.all.length} methods and where you stand
            </summary>
            <p className="muted">
              Every method, best-paying first, including ones left out above because you can&apos;t afford the
              setup yet or because they pay less than what you can already do.
            </p>
            <ul className="goals">
              {money.all.map((status) => (
                <MethodCard key={status.method.id} status={status} />
              ))}
            </ul>
          </details>

          <h2 id="xp">SkyBlock XP by category</h2>
          <XpRadar xp={s.sbxp} />

          <h2 id="progress">Roadmap progress</h2>
          <ul className="stage-list">
            {plan.stages.map(({ stage, done, total }) => (
              <li key={stage.id} className={`stage-${stage.id}`}>
                <span>{stage.name}</span>
                <Bar value={done / total} label={`${stage.name} goals done`} tone="var(--tone)" />
                <span>
                  {done} of {total}
                </span>
              </li>
            ))}
          </ul>
          <p className="hint">
            <Link href="/roadmap">See every goal</Link>
          </p>
        </div>

        <aside className="stats">
          <Stats s={s} />
        </aside>
      </div>
    </div>
  );
}
