import type { AccessoryRef, AccessoryReport } from "@/lib/guide/accessories";
import { formatCoins } from "@/lib/guide/pricing";
import { Annotated } from "./Annotated";

const rarityName = (rarity: string) => rarity[0] + rarity.slice(1).toLowerCase();

/** The upgrade path shown when a chip is hovered, focused or tapped. */
function UpgradeTip({
  id,
  entry,
  upgrades,
  gain,
  owned,
}: {
  id: string;
  entry: AccessoryRef;
  upgrades: AccessoryRef[];
  gain?: number;
  owned: boolean;
}) {
  const shown = upgrades.length > 4 ? upgrades.slice(0, 3) : upgrades;
  const best = upgrades[upgrades.length - 1];
  // For an owned accessory the useful line is how to get its next version.
  const target = owned ? upgrades[0] : entry;
  return (
    <span className="acc-tip" role="tooltip" id={id}>
      {target?.obtain && (
        <>
          <span className="acc-tip-title">How to get {target.name}</span>
          <span className="acc-tip-how">{target.obtain}</span>
        </>
      )}
      {target?.quest && <span className="acc-tip-gain">Steps are in the quest guides above</span>}
      {upgrades.length > 0 && <span className="acc-tip-title">{entry.name} upgrades to</span>}
      {shown.map((step) => (
        <span key={step.id} className={`acc-step rarity-${step.rarity.toLowerCase()}`}>
          {step.name}{" "}
          <span className="acc-step-rarity">
            {rarityName(step.rarity)}
            {step.price !== null && `, ${formatCoins(step.price)}${step.offer && step.offer.via !== "buy" ? ` to ${step.offer.via}` : ""}`}
          </span>
        </span>
      ))}
      {shown.length < upgrades.length && (
        <span className={`acc-step rarity-${best.rarity.toLowerCase()}`}>
          then {upgrades.length - shown.length - 1} more, ending at {best.name}{" "}
          <span className="acc-step-rarity">{rarityName(best.rarity)}</span>
        </span>
      )}
      {gain !== undefined && gain > 0 && (
        <span className="acc-tip-gain">+{gain} Accessory Power at the best version</span>
      )}
    </span>
  );
}

/** Lucide "arrow-up", the one icon this page uses. */
function UpIcon() {
  return (
    <svg className="acc-up" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Chip({ entry, prefix, gain, recombobulated }: {
  entry: AccessoryRef & { upgrades: AccessoryRef[] };
  prefix: string;
  gain?: number;
  recombobulated?: boolean;
}) {
  const owned = prefix === "own";
  const hasTip = entry.upgrades.length > 0 || (!owned && entry.obtain !== null);
  const tipId = `${prefix}-${entry.id}`;
  return (
    <li
      className={`acc rarity-${entry.rarity.toLowerCase()}${hasTip ? " has-tip" : ""}`}
      tabIndex={hasTip ? 0 : undefined}
      aria-describedby={hasTip ? tipId : undefined}
    >
      {entry.name}
      {recombobulated && (
        <span className="acc-mark" title="Recombobulated">
          R
        </span>
      )}
      {hasTip && (
        <>
          {entry.upgrades.length > 0 && <UpIcon />}
          <UpgradeTip id={tipId} entry={entry} upgrades={entry.upgrades} gain={gain} owned={owned} />
        </>
      )}
    </li>
  );
}

export function Accessories({ report, dataDate }: { report: AccessoryReport; dataDate: string }) {
  const upgradeable = report.owned.filter((entry) => entry.upgrades.length > 0);
  const maxed = report.owned.filter((entry) => entry.upgrades.length === 0);
  return (
    <div className="accessories">
      <p>
        You have {report.ownedLines} of {report.totalLines} accessory lines. {report.upgradeable} can still be
        upgraded and {report.missing.length} are missing, worth about {report.powerAvailable} more Accessory Power
        in total.
      </p>
      <p className="muted">
        Accessories marked <UpIcon /> have a better version. Hover, focus or tap an accessory to see how to get
        it and what it upgrades to.
      </p>

      <h3>Quest and trial accessories</h3>
      <ul className="quests">
        {report.quests.map((quest) => (
          <li key={quest.id} className={quest.done ? "is-done" : undefined}>
            <p className="quest-title">{quest.title}</p>
            <p className="muted">{quest.progress}</p>
            {!quest.done && (
              <details className="steps">
                <summary>
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                    <path d="m9 18 6-6-6-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  What to do next
                </summary>
                <ol>
                  {quest.next.map((line) => (
                    <li key={line}>
                      <Annotated text={line} />
                    </li>
                  ))}
                </ol>
                <p className="steps-list-title">Tips</p>
                <ul className="quest-tips">
                  {quest.tips.map((tip) => (
                    <li key={tip}>
                      <Annotated text={tip} />
                    </li>
                  ))}
                </ul>
                <p className="steps-note">
                  From{" "}
                  <a href={quest.source.url} target="_blank" rel="noreferrer">
                    {quest.source.label}
                  </a>
                </p>
              </details>
            )}
          </li>
        ))}
      </ul>

      <h3>Best power per coin</h3>
      {report.bestValue.length > 0 ? (
        <>
          <table className="value">
            <thead>
              <tr>
                <th scope="col">Buy</th>
                <th scope="col">Power</th>
                <th scope="col">Price</th>
                <th scope="col">Coins per power</th>
              </tr>
            </thead>
            <tbody>
              {report.bestValue.slice(0, 15).map((buy) => (
                <tr key={`${buy.id}-${buy.from}`} className={`rarity-${buy.rarity.toLowerCase()}`}>
                  <th scope="row">
                    <span className="dot" />
                    {buy.name}
                    {buy.from && <span className="goal-foot">upgrade from {buy.from}</span>}
                    <span className="goal-foot">{buy.route}</span>
                    {buy.obtain && buy.via === "buy" && (
                      <span className="goal-foot">
                        <Annotated text={buy.obtain} />
                      </span>
                    )}
                  </th>
                  <td>+{buy.gain}</td>
                  <td>
                    {formatCoins(buy.price)}
                    <span className="money-est"> {buy.via === "buy" ? "buy" : buy.via}</span>
                  </td>
                  <td>{formatCoins(buy.coinsPerPower)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="goal-foot">
            The 15 cheapest ways to add power, out of {report.bestValue.length} priced. Each price is the cheaper of
            buying the accessory and crafting it from materials at today&apos;s Bazaar and lowest Buy It Now prices.
            An upgrade&apos;s recipe uses the version you already own, which counts as free.
          </p>
        </>
      ) : (
        <p className="muted">Live prices are still loading. Reload in a minute to see what each point of power costs.</p>
      )}

      <h3>Not in your bag ({report.toMove.length})</h3>
      {report.toMove.length > 0 ? (
        <>
          <p className="muted">
            You own these, they are not duplicates, and they give no Accessory Power until they are in your
            accessory bag.
          </p>
          <ul className="acc-rows">
            {report.toMove.map((entry) => (
              <li key={`${entry.id}-${entry.where}`} className={`rarity-${entry.rarity.toLowerCase()}`}>
                <span className="acc-row-name">{entry.name}</span> in your {entry.where}
                <span className="muted">
                  , +{entry.power} power{entry.bagHas && `, replaces ${entry.bagHas}`}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="muted">
          None found. We checked your inventory, ender chest, backpacks and personal vault for accessories that
          your bag lacks. Island chests, sacks and the Rift are not visible to the API.
        </p>
      )}

      {report.spare.length > 0 && (
        <>
          <h3>Duplicates and lower versions ({report.spare.length})</h3>
          <p className="muted">These add no power on top of what your bag already holds. Some are soulbound and can&apos;t be sold.</p>
          <ul className="acc-rows">
            {report.spare.map((entry, index) => (
              <li key={`${entry.id}-${entry.where}-${index}`} className={`rarity-${entry.rarity.toLowerCase()}`}>
                <span className="acc-row-name">{entry.name}</span> in your {entry.where}
                {entry.bagHas && entry.bagHas !== entry.name && (
                  <span className="muted">, you already have {entry.bagHas}</span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {upgradeable.length > 0 && (
        <>
          <h3>In your bag, not at the best version ({upgradeable.length})</h3>
          <ul className="acc-list">
            {upgradeable.map((entry) => (
              <Chip key={entry.id} entry={entry} prefix="own" gain={entry.powerGain} recombobulated={entry.recombobulated} />
            ))}
          </ul>
        </>
      )}

      {maxed.length > 0 && (
        <>
          <h3>In your bag, at the best version ({maxed.length})</h3>
          <ul className="acc-list">
            {maxed.map((entry) => (
              <Chip key={entry.id} entry={entry} prefix="own" recombobulated={entry.recombobulated} />
            ))}
          </ul>
        </>
      )}

      <h3>Missing ({report.missing.length})</h3>
      {report.missing.length > 0 ? (
        <ul className="acc-list is-missing">
          {report.missing.map((entry) => (
            <Chip key={entry.id} entry={entry} prefix="miss" />
          ))}
        </ul>
      ) : (
        <p className="muted">You own a version of every accessory line.</p>
      )}
      <p className="goal-foot">
        Missing accessories show the first version of each line, cheapest rarity first. Only the accessory bag
        gives power; your inventory, ender chest, backpacks and personal vault are checked for strays and duplicates. R marks a recombobulated accessory. Accessory list and how-to-obtain lines from Hypixel&apos;s item data, and upgrade
        paths from the NotEnoughUpdates data repo, as of {dataDate}.
      </p>
    </div>
  );
}
