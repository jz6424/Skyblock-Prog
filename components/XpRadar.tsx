import type { SbXp } from "@/lib/skyblock/sbxp";

const whole = new Intl.NumberFormat("en");
const SIZE = 360;
const CENTER = SIZE / 2;
const RADIUS = 112;

const point = (index: number, count: number, share: number) => {
  const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
  return [CENTER + Math.cos(angle) * RADIUS * share, CENTER + Math.sin(angle) * RADIUS * share] as const;
};
const ring = (count: number, share: number) =>
  Array.from({ length: count }, (_, index) => point(index, count, share).map((n) => n.toFixed(1)).join(",")).join(" ");

/**
 * SkyBlock XP by category as a radar: the outer ring is everything a
 * category offers, the filled shape is what we could count for the player.
 * The table beside it carries the same numbers and what was left out.
 */
export function XpRadar({ xp }: { xp: SbXp }) {
  const count = xp.categories.length;
  const shares = xp.categories.map((category) => (category.max ? category.counted / category.max : 0));
  const shape = shares.map((share, index) => point(index, count, share).map((n) => n.toFixed(1)).join(",")).join(" ");
  const missing = Math.max(0, xp.total - xp.counted);

  return (
    <div className="radar">
      <p>
        {`You have ${whole.format(xp.total)} SkyBlock XP. We could place ${whole.format(xp.counted)} of it in a category${
          missing > 0 ? `, so ${whole.format(missing)} sits in tasks the API doesn't let us measure` : ""
        }.`}
      </p>
      <p className="muted">
        The outer ring is all the XP a category offers. The shape is what we counted for you, so each point is a
        lower bound. Hover a point for its numbers.
      </p>
      <div className="radar-row">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="radar-chart" role="img" aria-label="SkyBlock XP counted in each category as a share of that category's maximum">
          {[0.25, 0.5, 0.75, 1].map((share) => (
            <polygon key={share} points={ring(count, share)} className={share === 1 ? "radar-edge" : "radar-grid"} />
          ))}
          {xp.categories.map((category, index) => {
            const [x, y] = point(index, count, 1);
            return <line key={category.id} x1={CENTER} y1={CENTER} x2={x} y2={y} className="radar-grid" />;
          })}
          <polygon points={shape} className="radar-shape" />
          {xp.categories.map((category, index) => {
            const [x, y] = point(index, count, shares[index]);
            const [lx, ly] = point(index, count, 1.2);
            const anchor = Math.abs(lx - CENTER) < 12 ? "middle" : lx > CENTER ? "start" : "end";
            return (
              <g key={category.id}>
                <text x={lx} y={ly} textAnchor={anchor} className="radar-label">
                  {category.label}
                </text>
                <text x={lx} y={ly + 14} textAnchor={anchor} className="radar-value">
                  {Math.round(shares[index] * 100)}%
                </text>
                <circle cx={x} cy={y} r="4" className="radar-dot" />
                <circle cx={x} cy={y} r="14" className="radar-hit">
                  <title>{`${category.label}: ${whole.format(category.counted)} of ${whole.format(category.max)} XP counted (${Math.round(shares[index] * 100)}%)`}</title>
                </circle>
              </g>
            );
          })}
        </svg>

        <table className="value radar-table">
          <thead>
            <tr>
              <th scope="col">Category</th>
              <th scope="col">Counted</th>
              <th scope="col">Available</th>
            </tr>
          </thead>
          <tbody>
            {xp.categories.map((category) => (
              <tr key={category.id}>
                <th scope="row">
                  {category.label}
                  <details className="steps">
                    <summary>
                      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                        <path d="m9 18 6-6-6-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      What was counted
                    </summary>
                    {category.parts.length > 0 ? (
                      <ul className="quest-tips">
                        {category.parts.map((part) => (
                          <li key={part.label}>
                            {part.label}: {whole.format(part.xp)}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="steps-note">Nothing in this category can be read from the API.</p>
                    )}
                    {category.notCounted.length > 0 && (
                      <p className="steps-note">Not counted: {category.notCounted.join(", ")}.</p>
                    )}
                  </details>
                </th>
                <td>{whole.format(category.counted)}</td>
                <td>{whole.format(category.max)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="goal-foot">
        Category maximums and task rules are from the wiki&apos;s SkyBlock Levels task list. The game shows your
        exact split under SkyBlock Menu, SkyBlock Leveling.
      </p>
    </div>
  );
}
