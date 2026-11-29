import type { Metadata } from "next";
import { MoneyTable } from "@/components/Money";
import { MONEY_DATA_DATE } from "@/lib/guide/money-data";
import { MONEY_METHODS, sortMethods, type MoneySort } from "@/lib/guide/money";
import { loadPrices } from "@/lib/hypixel/prices";

export const metadata: Metadata = { title: "Money making" };

const SORTS: MoneySort[] = ["rate", "setup", "payback"];

export default async function MoneyPage(props: PageProps<"/money">) {
  const query = await props.searchParams;
  const sort = SORTS.includes(query.sort as MoneySort) ? (query.sort as MoneySort) : "rate";
  const prices = await loadPrices();
  return (
    <div className="roadmap">
      <h1>Money making methods</h1>
      <p className="lede">
        {MONEY_METHODS.length} ways to earn coins, ranked by what players report earning per hour and what it
        costs to get started. Click a column heading to re-rank, and open a method to see how to build up to it.
      </p>
      <p className="notice">
        These are reported figures, not measurements. They come from price trackers, forum threads and the wiki as of{" "}
        {MONEY_DATA_DATE}, they assume good gear and practice, and they move with Bazaar prices. Video-title
        numbers run high and no video could be checked, so none are used here. Each rate is a range and each method lists its sources.
        Base setup is what a good kit costs from scratch, with reforges, stars, enchantments and levelled pets.
        It is our own estimate unless marked &quot;reported&quot;. The plain-gear column prices the same gear
        list bare, at today&apos;s lowest Buy It Now and Bazaar prices. Look up a player to see the setup cost
        estimated for what they already own.
        {!prices && " Live prices are still loading, so reload in a minute."} Hover, focus or tap a video
        link to watch a guide for the method. We found the videos by search and have not watched them.
      </p>
      <nav className="sections money-sort" aria-label="Rank by">
        <a href="/money?sort=rate" aria-current={sort === "rate" ? "true" : undefined}>
          Highest coins an hour
        </a>
        <a href="/money?sort=setup" aria-current={sort === "setup" ? "true" : undefined}>
          Cheapest base setup
        </a>
        <a href="/money?sort=payback" aria-current={sort === "payback" ? "true" : undefined}>
          Fastest to pay for itself
        </a>
      </nav>
      <MoneyTable methods={sortMethods(MONEY_METHODS, sort)} sort={sort} base="/money" prices={prices} />
    </div>
  );
}
