import type { SpendItem, SpendingPlan } from "@/lib/guide/spending";
import { formatCoins } from "@/lib/guide/pricing";

const KIND = { income: "Income", power: "Accessory Power", gear: "Gear", museum: "Museum" } as const;

function when(item: SpendItem) {
  if (item.buyNow) return "Buy now";
  if (item.hoursUntil === null) return "Save for it";
  const hours = item.hoursUntil;
  if (hours < 1) return "After under an hour of play";
  return `After about ${hours < 10 ? `${hours.toFixed(1)} hours` : `${Math.round(hours)} hours`} of play`;
}

/** The ordered shopping plan: what coins buy today and what to save for. */
export function Spending({ plan }: { plan: SpendingPlan }) {
  return (
    <div className="accessories">
      <p>
        {plan.coins === null
          ? "Your bank is hidden by API settings, so we can't tell what you can afford today."
          : `You hold ${formatCoins(plan.coins)} across purse and bank. In this order, ${formatCoins(plan.spendNow)} of it has a use today.`}
      </p>
      <p className="muted">
        Gear that raises your income comes first when it pays for itself within about 30 hours. After that it is
        the cheapest stats per coin.{" "}
        {plan.income
          ? `Saving times assume ${formatCoins(plan.income.perHour)} an hour from ${plan.income.method}, the low end of its reported range, and speed up once you buy gear for a better method.`
          : "We could not find a money method you qualify for, so there are no saving times."}
      </p>
      <ol className="goals spend">
        {plan.items.map((item) => (
          <li key={item.id} className={`goal${item.buyNow ? " is-now" : ""}`}>
            <div className="goal-head">
              <h3>{item.title}</h3>
              <span className="goal-measure">
                {formatCoins(item.cost)}, {KIND[item.kind].toLowerCase()}
              </span>
            </div>
            <p className={item.buyNow ? "spend-now" : "goal-blocked"}>{when(item)}</p>
            <p>
              {item.benefit}, {item.rate}
            </p>
            <details className="steps">
              <summary>
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <path d="m9 18 6-6-6-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                What to get
              </summary>
              <ul className="quest-tips">
                {item.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ol>
      <p className="goal-foot">
        Prices are the cheaper of buying and crafting at live prices, for bare items. Your coins go to the
        &quot;buy now&quot; items from the top down. The rest are saved for in order.
      </p>
    </div>
  );
}
