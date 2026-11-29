import type { GoalDetail } from "@/lib/guide/details";
import type { EvaluatedGoal } from "@/lib/guide/engine";
import { STAGES } from "@/lib/guide/roadmap";
import { Bar, SourceLinks, formatWhole } from "./ui";
import { Annotated } from "./Annotated";

function measureText(item: EvaluatedGoal) {
  const { current, target, unit } = item.measure;
  if (current === null) return `Target: ${formatWhole(target)} ${unit}`;
  return `${formatWhole(current)} of ${formatWhole(target)} ${unit}`;
}

/** The steps a goal opens up to when clicked. */
function Steps({ detail }: { detail?: GoalDetail }) {
  if (!detail || (detail.steps.length === 0 && detail.facts.length === 0 && !detail.list)) return null;
  return (
    <details className="steps">
      <summary>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="m9 18 6-6-6-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        How to do this
      </summary>
      {detail.facts.map((fact) => (
        <p key={fact} className="steps-fact">
          <Annotated text={fact} />
        </p>
      ))}
      {detail.steps.length > 0 && (
        <ol>
          {detail.steps.map((step) => (
            <li key={step}>
              <Annotated text={step} />
            </li>
          ))}
        </ol>
      )}
      {detail.list && (
        <>
          <p className="steps-list-title">{detail.list.title}</p>
          <ul className="steps-list">
            {detail.list.items.map((entry) => (
              <li key={entry.name} className={entry.rarity ? `rarity-${entry.rarity.toLowerCase()}` : undefined}>
                <span className="dot" />
                <span className="steps-item">{entry.name}</span>{" "}
                <span className="steps-meta">
                  <Annotated text={entry.meta} />
                </span>
              </li>
            ))}
          </ul>
          <p className="steps-note">{detail.list.note}</p>
        </>
      )}
    </details>
  );
}

/** The top recommendation, drawn like an in-game item tooltip. */
export function TooltipGoal({ item, detail }: { item: EvaluatedGoal; detail?: GoalDetail }) {
  const stage = STAGES[item.goal.stage];
  return (
    <article className={`tooltip stage-${stage.id}`}>
      <h3>{item.goal.title}</h3>
      <p className="tooltip-meta">
        <span className="dot" />
        {item.goal.area}, {stage.name.toLowerCase()}
      </p>
      <p>
        <Annotated text={item.goal.why} />
      </p>
      <p className="tooltip-how">
        <Annotated text={item.goal.how} />
      </p>
      <div className="tooltip-progress">
        <Bar value={item.progress} label={`${item.goal.title} progress`} />
        <span>{measureText(item)}</span>
      </div>
      <Steps detail={detail} />
      {item.goal.ruleOfThumb && <p className="tooltip-note">Community rule of thumb, not an in-game requirement.</p>}
      <p className="tooltip-note">
        <SourceLinks keys={item.goal.sources} />
      </p>
    </article>
  );
}

export function GoalItem({ item, detail }: { item: EvaluatedGoal; detail?: GoalDetail }) {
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
          <p>
            <Annotated text={item.goal.why} />
          </p>
          <p className="goal-how">
            <Annotated text={item.goal.how} />
          </p>
          <Steps detail={detail} />
          <p className="goal-foot">
            {item.goal.ruleOfThumb && "Rule of thumb. "}
            <SourceLinks keys={item.goal.sources} />
          </p>
        </>
      )}
    </li>
  );
}
