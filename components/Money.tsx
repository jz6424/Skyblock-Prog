import Link from "next/link";
import { formatRange, paybackHours, type MethodStatus, type MoneyMethod } from "@/lib/guide/money";
import { STAGES } from "@/lib/guide/roadmap";

const KIND = { active: "Active", passive: "Passive", flipping: "Trading" } as const;
const CONFIDENCE = {
  high: "Several recent sources agree",
  medium: "One solid source",
  low: "One player's claim, or old",
} as const;

export function payback(method: MoneyMethod) {
  const hours = paybackHours(method);
  if (!Number.isFinite(hours)) return "n/a";
  if (hours < 0.1) return "Under 10 min";
  return hours < 10 ? `${hours.toFixed(1)} h` : `${Math.round(hours)} h`;
}

/** One method opened up: what it is, how to build up to it, and its sources. */
export function MethodDetail({ method, status }: { method: MoneyMethod; status?: MethodStatus }) {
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
          {formatRange(method.rate)} an hour, {formatRange(method.setup)}
          {method.setupEstimated && " (est.)"} to set up
        </span>
      </div>
      {status.missing.length > 0 && <p className="goal-blocked">Needs {status.missing.join(" and ")}</p>}
      {status.missing.length === 0 && status.affordable === false && (
        <p className="goal-blocked">Setup costs more than your purse and bank hold</p>
      )}
      <p>{method.what}</p>
      <MethodDetail method={method} status={status} />
    </li>
  );
}

export function MoneyTable({ methods, sort, base }: { methods: MoneyMethod[]; sort: string; base: string }) {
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
          {header("setup", "Setup cost")}
          {header("payback", "Pays for itself in")}
        </tr>
      </thead>
      <tbody>
        {methods.map((method, index) => (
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
              <MethodDetail method={method} />
            </th>
            <td>{formatRange(method.rate)}</td>
            <td>
              {formatRange(method.setup)}
              {method.setupEstimated && <span className="money-est"> est.</span>}
            </td>
            <td>{payback(method)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
