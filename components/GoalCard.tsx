import type { EvaluatedGoal } from "@/lib/guide/engine";
import { STAGES } from "@/lib/guide/roadmap";
import { Bar, SourceLinks, formatWhole } from "./ui";

function measureText(item: EvaluatedGoal) {
  const { current, target, unit } = item.measure;
  if (current === null) return `Target: ${formatWhole(target)} ${unit}`;
  return `${formatWhole(current)} of ${formatWhole(target)} ${unit}`;
}

/** The top recommendation, drawn like an in-game item tooltip. */
export function TooltipGoal({ item }: { item: EvaluatedGoal }) {
  const stage = STAGES[item.goal.stage];
  return (
    <article className={`tooltip stage-${stage.id}`}>
      <h3>{item.goal.title}</h3>
      <p className="tooltip-meta">
        <span className="dot" />
        {item.goal.area}, {stage.name.toLowerCase()}
      </p>
      <p>{item.goal.why}</p>
      <p className="tooltip-how">{item.goal.how}</p>
      <div className="tooltip-progress">
        <Bar value={item.progress} label={`${item.goal.title} progress`} />
        <span>{measureText(item)}</span>
      </div>
      {item.goal.ruleOfThumb && <p className="tooltip-note">Community rule of thumb, not an in-game requirement.</p>}
      <p className="tooltip-note">
        <SourceLinks keys={item.goal.sources} />
      </p>
    </article>
  );
}

export function GoalItem({ item }: { item: EvaluatedGoal }) {
  const stage = STAGES[item.goal.stage];
  return (
    <li className={`goal stage-${stage.id} is-${item.status}`}>
      <div className="goal-head">
        <h3>
          <span className="dot" title={stage.name} />
          {item.goal.title}
        </h3>
        <span className="goal-measure">{item.status === "done" ? "Done" : measureText(item)}</span>
      </div>
      {item.status !== "done" && (
        <>
          <Bar value={item.progress} label={`${item.goal.title} progress`} />
          {item.blockedBy && <p className="goal-blocked">{item.blockedBy}</p>}
          <p>{item.goal.why}</p>
          <p className="goal-how">{item.goal.how}</p>
          <p className="goal-foot">
            {item.goal.ruleOfThumb && "Rule of thumb. "}
            <SourceLinks keys={item.goal.sources} />
          </p>
        </>
      )}
    </li>
  );
}
