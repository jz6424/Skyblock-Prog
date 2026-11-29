import type { MuseumEntry, MuseumReport } from "@/lib/guide/museum";
import { formatCoins } from "@/lib/guide/pricing";

function Rows({ entries, owned }: { entries: MuseumEntry[]; owned: boolean }) {
  return (
    <table className="value">
      <thead>
        <tr>
          <th scope="col">Donate</th>
          <th scope="col">SkyBlock XP</th>
          <th scope="col">{owned ? "Where it is" : "Price"}</th>
          {!owned && <th scope="col">XP per million coins</th>}
        </tr>
      </thead>
      <tbody>
        {entries.map((entry) => (
          <tr key={entry.id}>
            <th scope="row">
              {entry.name}
              <span className="goal-foot">{entry.category}</span>
              {!owned && entry.route && entry.via !== "buy" && <span className="goal-foot">{entry.route}</span>}
            </th>
            <td>+{entry.xp}</td>
            <td>
              {owned ? entry.where : entry.price === null ? "Not for sale" : formatCoins(entry.price)}
              {!owned && entry.price !== null && entry.via !== "buy" && <span className="money-est"> craft</span>}
            </td>
            {!owned && <td>{entry.xpPerMillion === null ? "" : entry.xpPerMillion >= 10 ? Math.round(entry.xpPerMillion) : entry.xpPerMillion.toFixed(1)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Museum donations still open: free ones first, then the best XP per coin. */
export function Museum({ report, priced, dataDate }: { report: MuseumReport; priced: boolean; dataDate: string }) {
  const forSale = report.toBuy.filter((entry) => entry.price !== null);
  return (
    <div className="accessories">
      <p>
        You have donated {report.donated} of {report.total} Museum entries. The rest are worth {report.xpMissing}{" "}
        SkyBlock XP, which is {(report.xpMissing / 100).toFixed(1)} levels.
      </p>

      {report.ownedNotDonated.length > 0 && (
        <>
          <h3>You own these but have not donated them ({report.ownedNotDonated.length})</h3>
          <p className="muted">Free XP. A donated item can be borrowed back whenever you need it.</p>
          <Rows entries={report.ownedNotDonated.slice(0, 25)} owned />
        </>
      )}

      <h3>Best XP per coin</h3>
      {priced && forSale.length > 0 ? (
        <>
          <Rows entries={forSale.slice(0, 20)} owned={false} />
          <p className="goal-foot">
            The 20 best of {forSale.length} entries with a live price. {report.toBuy.length - forSale.length} more
            are not for sale and have to be earned. Prices are the cheaper of buying and crafting from materials. An armor set is priced as its four armor pieces. Museum entries
            and XP from Hypixel&apos;s item data, as of {dataDate}.
          </p>
        </>
      ) : (
        <p className="muted">Live prices are still loading. Reload in a minute to see XP per coin.</p>
      )}
    </div>
  );
}
