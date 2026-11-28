import Link from "next/link";
import {
  formatMillions,
  formatRange,
  kitCost,
  paybackHours,
  type KitCost,
  type MethodStatus,
  type MoneyMethod,
} from "@/lib/guide/money";
import { formatCoins, type PriceBook } from "@/lib/guide/pricing";
import { STAGES } from "@/lib/guide/roadmap";

const KIND = { active: "Active", passive: "Passive", flipping: "Trading" } as const;
const CONFIDENCE = {
  high: "Several recent sources agree",
  medium: "One solid source",
  low: "One player's claim, or old",
} as const;

const midRate = (method: MoneyMethod) => (method.rate[0] + method.rate[1]) / 2;

function hoursText(hours: number) {
  if (!Number.isFinite(hours)) return "n/a";
  if (hours < 0.1) return "Under 10 min";
  return hours < 10 ? `${hours.toFixed(1)} h` : `${Math.round(hours)} h`;
}

export const payback = (method: MoneyMethod, prices: PriceBook | null = null) => hoursText(paybackHours(method, prices));

/** Payback on the estimated full setup rather than the base kit. */
const estimatedPayback = (method: MoneyMethod) =>
  hoursText(midRate(method) > 0 ? (method.setup[0] + method.setup[1]) / 2 / midRate(method) : Infinity);

/** The gear a method needs, with what is owned and what each missing piece costs. */
function Kit({ kit, personal }: { kit: KitCost; personal: boolean }) {
  return (
    <>
      <p className="steps-list-title">{personal ? "Your setup" : "Setup at live prices"}</p>
      <ul className="steps-list kit">
        {kit.lines.map((line) => (
          <li key={line.slot} className={line.owned ? "is-owned" : undefined}>
            <span className="steps-meta">{line.slot}</span> <span className="steps-item">{line.name}</span>{" "}
            <span className="steps-meta">
              {line.owned ? "you own it" : line.cost === null ? "no live price" : formatCoins(line.cost)}
            </span>
          </li>
        ))}
      </ul>
      <p className="steps-note">
        {personal ? "Left to buy" : "Total"}: {formatCoins(kit.total)}
        {kit.unpriced > 0 && `, plus ${kit.unpriced} with no live price`}. Lowest Buy It Now prices for the base
        item, without reforges, stars or enchantments.
      </p>
    </>
  );
}

/** One method opened up: what it is, how to build up to it, and its sources. */
export function MethodDetail({ method, status, kit }: { method: MoneyMethod; status?: MethodStatus; kit?: KitCost | null }) {
  const shownKit = status?.kit ?? kit ?? null;
  return (
    <details className="steps">
      <summary>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="m9 18 6-6-6-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        How to set it up
      </summary>
      {status && status.missing.length > 0 && <p className="steps-fact">You still need: {status.missing.join(", ")}</p>}
      {status && status.unknown.length > 0 && (
        <p className="steps-note">Could not check because of API settings: {status.unknown.join(", ")}</p>
      )}
      <ol>
        {method.buildUp.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {shownKit && <Kit kit={shownKit} personal={Boolean(status?.kit)} />}
      {method.caveat && <p className="steps-note">{method.caveat}</p>}
      <p className="steps-note">
        {CONFIDENCE[method.confidence]}. From{" "}
        {method.sources.map((source, index) => (
          <span key={source.url}>
            {index > 0 && ", "}
            <a href={source.url} target="_blank" rel="noreferrer">
              {source.label}
            </a>
          </span>
        ))}
      </p>
    </details>
  );
}

/** Compact card used on the player page. */
export function MethodCard({ status }: { status: MethodStatus }) {
  const { method } = status;
  return (
    <li className={`goal stage-${STAGES[method.stage].id}`}>
      <div className="goal-head">
        <h3>
          <span className="dot" title={STAGES[method.stage].name} />
          {method.name}
        </h3>
        <span className="goal-measure">
          {formatRange(method.rate)} an hour
        </span>
        {status.kit && (
          <span className="goal-measure">
            Base setup: {status.kit.total === 0 && status.kit.unpriced === 0 ? "nothing" : formatCoins(status.kit.total)}{" "}
            left to buy
            {status.kit.unpriced > 0 &&
              `, plus ${status.kit.unpriced} item${status.kit.unpriced > 1 ? "s" : ""} with no live price`}
          </span>
        )}
        <span className="goal-measure">
          {method.setupEstimated ? "Estimated" : "Reported"} full setup: {formatRange(method.setup)}
        </span>
      </div>
      {status.missing.length > 0 && <p className="goal-blocked">Needs {status.missing.join(" and ")}</p>}
      {status.missing.length === 0 && status.affordable === false && (
        <p className="goal-blocked">What is left to buy costs more than your purse and bank hold</p>
      )}
      {status.kit && status.kit.lines.some((line) => line.owned) && (
        <p className="goal-measure">
          You already own{" "}
          {status.kit.lines
            .filter((line) => line.owned)
            .map((line) => line.name)
            .join(", ")}
        </p>
      )}
      <p>{method.what}</p>
      <MethodDetail method={method} status={status} />
    </li>
  );
}

export function MoneyTable({
  methods,
  sort,
  base,
  prices,
}: {
  methods: MoneyMethod[];
  sort: string;
  base: string;
  prices: PriceBook | null;
}) {
  const header = (key: string, label: string) => (
    <th scope="col" aria-sort={sort === key ? (key === "rate" ? "descending" : "ascending") : undefined}>
      <Link href={`${base}?sort=${key}`} aria-current={sort === key ? "true" : undefined}>
        {label}
      </Link>
    </th>
  );
  return (
    <table className="money">
      <thead>
        <tr>
          <th scope="col">Method</th>
          {header("rate", "Coins an hour")}
          {header("setup", "Base setup")}
          <th scope="col">Full setup</th>
          {header("payback", "Pays for itself in")}
        </tr>
      </thead>
      <tbody>
        {methods.map((method, index) => {
          const kit = kitCost(method, prices);
          const live = kit && kit.unpriced === 0;
          return (
          <tr key={method.id} className={`stage-${STAGES[method.stage].id}`}>
            <th scope="row">
              <span className="money-rank">{index + 1}</span>
              <span className="dot" title={STAGES[method.stage].name} />
              {method.name}
              <span className="goal-foot">
                {STAGES[method.stage].name}, {KIND[method.kind].toLowerCase()}
                {method.confidence === "low" && ", low confidence"}
              </span>
              <span className="money-what">{method.what}</span>
              <MethodDetail method={method} kit={kit} />
            </th>
            <td>{formatRange(method.rate)}</td>
            <td>
              {live ? (
                <>
                  {formatMillions(kit.total / 1_000_000)}
                  <span className="money-est"> live</span>
                </>
              ) : (
                <span className="money-est">{kit ? "Not fully priced" : "No gear list"}</span>
              )}
            </td>
            <td>
              {formatRange(method.setup)}
              <span className="money-est">{method.setupEstimated ? " est." : " reported"}</span>
            </td>
            <td>
              {live && (
                <>
                  {payback(method, prices)}
                  <span className="money-est"> base</span>
                  <br />
                </>
              )}
              {estimatedPayback(method)}
              <span className="money-est"> full</span>
            </td>
          </tr>
          );
        })}
      </tbody>
    </table>
  );
}
