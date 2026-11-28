import type { Metadata } from "next";
import { MoneyTable } from "@/components/Money";
import { MONEY_DATA_DATE } from "@/lib/guide/money-data";
import { MONEY_METHODS, sortMethods, type MoneySort } from "@/lib/guide/money";

export const metadata: Metadata = { title: "Money making" };

const SORTS: MoneySort[] = ["rate", "setup", "payback"];

export default async function MoneyPage(props: PageProps<"/money">) {
  const query = await props.searchParams;
  const sort = SORTS.includes(query.sort as MoneySort) ? (query.sort as MoneySort) : "rate";
  return (
    <div className="roadmap">
      <h1>Money making methods</h1>
      <p className="lede">
        {MONEY_METHODS.length} ways to earn coins, ranked by what players report earning per hour and what it
        costs to get started. Click a column heading to re-rank, and open a method to see how to build up to it.
      </p>
      <p className="notice">
        These are reported figures, not measurements. They come from videos, forum threads and the wiki as of{" "}
        {MONEY_DATA_DATE}, they assume good gear and practice, and they move with Bazaar prices. Video-title
        numbers run high, so each rate is a range and each method lists its sources.
      </p>
      <MoneyTable methods={sortMethods(MONEY_METHODS, sort)} sort={sort} base="/money" />
    </div>
  );
}
