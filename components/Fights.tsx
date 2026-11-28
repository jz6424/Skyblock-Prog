import type { FightAdvice } from "@/lib/guide/fights";
import type { DuplicateGear } from "@/lib/guide/storage";

/** Boss-specific weapons: the best one owned and the next one up. */
export function Fights({ advice }: { advice: FightAdvice[] }) {
  return (
    <table className="fights">
      <thead>
        <tr>
          <th scope="col">Fight</th>
          <th scope="col">Your best</th>
          <th scope="col">Next up</th>
        </tr>
      </thead>
      <tbody>
        {advice.map(({ fight, best, halfPair, next, fallback }) => (
          <tr key={fight.id}>
            <th scope="row">
              {fight.title}
              <span className="goal-foot">{fight.note}</span>
            </th>
            <td>
              {best ? (
                <>
                  {best.name} <span className="muted">({best.where})</span>
                </>
              ) : (
                <span className="muted">None of its weapons</span>
              )}
              {fallback && <span className="goal-foot">Your strongest general weapon is {fallback}.</span>}
              {halfPair && <span className="goal-foot">You hold only one of the {halfPair}.</span>}
            </td>
            <td>
              {next ? (
                <>
                  {next.name}
                  {next.blockedBy && <span className="goal-blocked">{next.blockedBy}.</span>}
                </>
              ) : (
                <span className="muted">You have the top one</span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Duplicates({ items }: { items: DuplicateGear[] }) {
  if (items.length === 0) return <p className="muted">No duplicate gear found in your storage.</p>;
  return (
    <ul className="dupes">
      {items.map((item) => (
        <li key={item.id}>
          <span className="dupe-name">
            {item.name} ×{item.count}
          </span>{" "}
          <span className="muted">{item.places.join(", ")}</span>
        </li>
      ))}
    </ul>
  );
}
