import { STAGES, type Stage } from "@/lib/guide/roadmap";

/**
 * The five stages as one bar, coloured by item rarity (Common to Legendary),
 * with the player's SkyBlock level marked on it.
 */
export function StageTrack({ level, current }: { level?: number; current?: Stage }) {
  const top = 400;
  const position = level === undefined ? null : Math.min(100, (level / top) * 100);
  return (
    <div className="track" aria-label="Progression stages by SkyBlock level">
      <div className="track-bar">
        {STAGES.map((stage, index) => {
          const end = STAGES[index + 1]?.fromLevel ?? top;
          return (
            <div
              key={stage.id}
              className={`track-seg stage-${stage.id}${current?.id === stage.id ? " is-current" : ""}`}
              style={{ flexGrow: end - stage.fromLevel }}
            >
              <span className="track-name">
                <span className="dot" />
                {stage.name}
              </span>
              <span className="track-from">{stage.fromLevel}+</span>
            </div>
          );
        })}
        {position !== null && (
          <div className="track-marker" style={{ left: `${position}%` }}>
            <span>Level {Math.floor(level!)}</span>
          </div>
        )}
      </div>
    </div>
  );
}
