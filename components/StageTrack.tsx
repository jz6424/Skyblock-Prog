import { STAGES, type Stage } from "@/lib/guide/roadmap";

/** The last stage has no upper bound, so it is drawn as running to this level. */
const TOP_LEVEL = 400;

/**
 * The five stages as one bar, coloured by item rarity (Common to Legendary),
 * with the player's SkyBlock level marked on it.
 *
 * Segments are not drawn to scale (each has a minimum width), so the marker
 * is placed inside the segment the level falls in, as a share of that
 * stage's own level range.
 */
export function StageTrack({ level, current }: { level?: number; current?: Stage }) {
  return (
    <div className="track" aria-label="Progression stages by SkyBlock level">
      <div className="track-bar">
        {STAGES.map((stage, index) => {
          const end = STAGES[index + 1]?.fromLevel ?? TOP_LEVEL;
          const last = index === STAGES.length - 1;
          const here = level !== undefined && level >= stage.fromLevel && (level < end || last);
          const share = here ? Math.min(1, (level - stage.fromLevel) / (end - stage.fromLevel)) : 0;
          return (
            <div
              key={stage.id}
              className={`track-seg stage-${stage.id}${current?.id === stage.id ? " is-current" : ""}`}
              style={{ flexGrow: end - stage.fromLevel }}
            >
              <span className="track-text">
                <span className="track-name">
                  <span className="dot" />
                  {stage.name}
                </span>
                <span className="track-from">{stage.fromLevel}+</span>
              </span>
              {here && (
                <div className="track-marker" style={{ left: `${(share * 100).toFixed(2)}%` }}>
                  <span>Level {Math.floor(level)}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
