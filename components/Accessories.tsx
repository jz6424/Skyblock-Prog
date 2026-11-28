import type { AccessoryRef, AccessoryReport } from "@/lib/guide/accessories";
import { formatCoins } from "@/lib/guide/pricing";

const rarityName = (rarity: string) => rarity[0] + rarity.slice(1).toLowerCase();

/** The upgrade path shown when a chip is hovered, focused or tapped. */
function UpgradeTip({ id, from, upgrades, gain }: { id: string; from: string; upgrades: AccessoryRef[]; gain?: number }) {
  const shown = upgrades.length > 4 ? upgrades.slice(0, 3) : upgrades;
  const best = upgrades[upgrades.length - 1];
  return (
    <span className="acc-tip" role="tooltip" id={id}>
      <span className="acc-tip-title">{from} upgrades to</span>
      {shown.map((step) => (
        <span key={step.id} className={`acc-step rarity-${step.rarity.toLowerCase()}`}>
          {step.name}{" "}
          <span className="acc-step-rarity">
            {rarityName(step.rarity)}
            {step.price !== null && `, ${formatCoins(step.price)}`}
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
  const hasTip = entry.upgrades.length > 0;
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
          <UpIcon />
          <UpgradeTip id={tipId} from={entry.name} upgrades={entry.upgrades} gain={gain} />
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
        Accessories marked <UpIcon /> have a better version. Hover, focus or tap one to see its upgrades.
      </p>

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
                  </th>
                  <td>+{buy.gain}</td>
                  <td>{formatCoins(buy.price)}</td>
                  <td>{formatCoins(buy.coinsPerPower)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="goal-foot">
            The 15 cheapest ways to add power, out of {report.bestValue.length} priced. Prices are today&apos;s lowest
            Buy It Now or Bazaar price for the finished accessory, so crafting an upgrade yourself can cost less.
          </p>
        </>
      ) : (
        <p className="muted">Live prices are still loading. Reload in a minute to see what each point of power costs.</p>
      )}

      {report.toMove.length > 0 && (
        <>
          <h3>Not in your bag ({report.toMove.length})</h3>
          <p className="muted">These give no Accessory Power until they are in your accessory bag.</p>
          <ul className="acc-rows">
            {report.toMove.map((entry) => (
              <li key={`${entry.id}-${entry.where}`} className={`rarity-${entry.rarity.toLowerCase()}`}>
                <span className="acc-row-name">{entry.name}</span> in your {entry.where}
                {entry.bagHas && <span className="muted">, replaces {entry.bagHas}</span>}
              </li>
            ))}
          </ul>
        </>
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
        gives power; your inventory, ender chest and backpacks are checked for strays and duplicates. R marks a recombobulated accessory. Accessory list from Hypixel&apos;s item data and upgrade
        paths from the NotEnoughUpdates data repo, as of {dataDate}.
      </p>
    </div>
  );
}
