import Link from "next/link";
import {
  formatMillions,
  formatRange,
  kitCost,
  paybackHours,
  type KitCost,
  type KitRow,
  type MethodStatus,
  type MoneyMethod,
} from "@/lib/guide/money";
import { formatCoins, type PriceBook } from "@/lib/guide/pricing";
import { STAGES } from "@/lib/guide/roadmap";
import { VideoHover } from "./VideoHover";
import { Annotated } from "./Annotated";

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

const STATUS: Record<KitRow["status"], string> = {
  owned: "You own this",
  needed: "Basic pick",
  upgrade: "Upgrade",
  alternative: "Alternative",
  covered: "Below what you own",
};

function price(row: KitRow) {
  if (row.status === "owned") return row.note ?? "";
  if (row.cost === null) return "no live price";
  return `${formatCoins(row.cost)}${row.crafted ? ", craft" : ""}${row.note ? `, ${row.note}` : ""}`;
}

/** Every item a method uses, slot by slot: what is owned, the basic pick, and the upgrades. */
function Kit({ kit, personal }: { kit: KitCost; personal: boolean }) {
  return (
    <>
      <p className="steps-list-title">{personal ? "Itemized setup, checked against what you own" : "Itemized setup at live prices"}</p>
      <table className="kit-table">
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col">Status</th>
            <th scope="col">Price</th>
          </tr>
        </thead>
        {kit.lines.map((line) => (
          <tbody key={line.slot}>
            <tr className="kit-slot">
              <th scope="rowgroup" colSpan={3}>
                {line.slot}
                {line.optional && <span className="money-est"> optional</span>}
                {line.sameLevel && <span className="money-est"> any one of these</span>}
              </th>
            </tr>
            {line.rows.map((row) => (
              <tr key={row.name} className={`kit-${row.status}`}>
                <td>{row.name}</td>
                <td>{row.status === "covered" && !line.owned ? "Lower tier" : STATUS[row.status]}</td>
                <td>{price(row)}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
      <dl className="kit-totals">
        <div>
          <dt>{personal ? "Basic setup, left to buy" : "Basic setup"}</dt>
          <dd>
            {formatCoins(kit.total)}
            {kit.unpriced > 0 && `, plus ${kit.unpriced} with no live price`}
          </dd>
        </div>
        {kit.optionalTotal > 0 && (
          <div>
            <dt>Optional extras</dt>
            <dd>{formatCoins(kit.optionalTotal)}</dd>
          </div>
        )}
        {kit.upgradeTotal > 0 && (
          <div>
            <dt>Best option in every slot</dt>
            <dd>{formatCoins(kit.upgradeTotal)} more</dd>
          </div>
        )}
      </dl>
      <p className="steps-note">
        Options run from basic to best in each slot. Prices are the cheaper of the lowest Buy It Now listing and
        crafting from materials, for the bare item without reforges, stars or enchantments.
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
          <li key={step}>
            <Annotated text={step} />
          </li>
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
        <span className="goal-measure">
          Base setup: {formatRange(method.setup)}
          {method.setupEstimated ? " (est.)" : ""} for a good kit from scratch
        </span>
        <span className="goal-measure">
          Estimated for you:{" "}
          {status.yourSetup
            ? status.yourSetup[1] === 0
              ? "nothing more, you own the whole gear list"
              : formatRange(status.yourSetup)
            : "same as base, we could not read your gear"}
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
      <p>
        {method.what}
        {method.eventOnly && " Only available during the event."}
      </p>
      {method.video && <VideoHover id={method.video.id} title={method.video.title} />}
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
          <th scope="col">Plain gear, live</th>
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
              {method.video && (
                <span className="money-video">
                  <VideoHover id={method.video.id} title={method.video.title} />
                </span>
              )}
              <MethodDetail method={method} kit={kit} />
            </th>
            <td>{formatRange(method.rate)}</td>
            <td>
              {formatRange(method.setup)}
              <span className="money-est">{method.setupEstimated ? " est." : " reported"}</span>
            </td>
            <td>
              {live ? (
                formatMillions(kit.total / 1_000_000)
              ) : (
                <span className="money-est">{kit ? "Not fully priced" : "No gear list"}</span>
              )}
            </td>
            <td>{payback(method)}</td>
          </tr>
          );
        })}
      </tbody>
    </table>
  );
}
