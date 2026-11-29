import type { RiftGuide as Guide, RiftObjective } from "@/lib/guide/rift";
import type { PlayerSnapshot } from "@/lib/skyblock/types";
import { Bar } from "./ui";

function Objective({ objective }: { objective: RiftObjective }) {
  return (
    <li className={objective.done ? "is-done" : undefined}>
      <span className="rift-mark" aria-hidden="true">
        {objective.done ? "✓" : ""}
      </span>
      <span>
        <span className="rift-name">{objective.name}</span>
        <span className="visually-hidden">{objective.done ? " (done)" : " (to do)"}</span>
        {!objective.done && <span className="rift-desc"> {objective.description}</span>}
        {!objective.done && objective.wiki && (
          <>
            {" "}
            <a href={objective.wiki} target="_blank" rel="noreferrer">
              Wiki
            </a>
          </>
        )}
      </span>
    </li>
  );
}

/** The in-game Rift Guide with the player's progress. */
export function RiftGuide({ guide, rift, level, dataDate }: { guide: Guide; rift: PlayerSnapshot["rift"]; level: number; dataDate: string }) {
  const firstOpen = guide.areas.find((area) => area.done < area.total)?.id;
  return (
    <div className="accessories">
      {!rift.visited && (
        <p className="notice">
          You have not entered the Rift yet.{" "}
          {level < 12
            ? "It opens at SkyBlock level 12."
            : "Get a Dimensional Infusion (200 Bits or 32 Grand Experience Bottles) and use the Wizard Portal in the Hub's Wizard Tower."}
        </p>
      )}
      <p>
        You have completed {guide.done} of the Rift Guide&apos;s {guide.total} objectives. Each one gives 3
        SkyBlock XP.
      </p>
      <dl className="facts rift-facts">
        <div>
          <dt>Timecharms secured</dt>
          <dd>{rift.timecharms} of 8</dd>
        </div>
        <div>
          <dt>Enigma Souls found</dt>
          <dd>{rift.enigmaSouls}</dd>
        </div>
        <div>
          <dt>Montezuma soul pieces</dt>
          <dd>{rift.catSouls} of 9</dd>
        </div>
      </dl>

      {guide.next.length > 0 && (
        <>
          <h3>Next in the guide</h3>
          <ul className="rift-list">
            {guide.next.map((objective) => (
              <li key={objective.id}>
                <span className="rift-mark" aria-hidden="true" />
                <span>
                  <span className="rift-name">{objective.name}</span>
                  <span className="rift-desc"> {objective.description}</span>{" "}
                  <span className="muted">{objective.area}.</span>
                  {objective.wiki && (
                    <>
                      {" "}
                      <a href={objective.wiki} target="_blank" rel="noreferrer">
                        Wiki
                      </a>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <h3>Every area</h3>
      {guide.areas.map((area) => (
        <details key={area.id} className="steps rift-area" open={area.id === firstOpen}>
          <summary>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <path d="m9 18 6-6-6-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {area.name}
            <span className="rift-count">
              {area.done} of {area.total}
            </span>
          </summary>
          <Bar value={area.done / area.total} label={`${area.name} objectives done`} />
          <ul className="rift-list">
            {area.objectives.map((objective) => (
              <Objective key={objective.id} objective={objective} />
            ))}
          </ul>
        </details>
      ))}
      <p className="goal-foot">
        This is the game&apos;s own Rift Guide (SkyBlock Menu, or /riftguide inside the Rift), bundled from the
        NotEnoughUpdates data repo as of {dataDate}. Ticks come from your profile&apos;s objectives.
      </p>
    </div>
  );
}
