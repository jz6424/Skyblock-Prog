import type { Metadata } from "next";
import { StageTrack } from "@/components/StageTrack";
import { SourceLinks } from "@/components/ui";
import { GOALS, STAGES } from "@/lib/guide/roadmap";

export const metadata: Metadata = { title: "Full roadmap" };

export default function RoadmapPage() {
  return (
    <div className="roadmap">
      <h1>The full roadmap</h1>
      <p className="lede">
        Every goal the planner checks, grouped by stage. Stage boundaries are our own rule of thumb based on
        SkyBlock level; the unlock requirements come from the wiki pages linked on each goal.
      </p>
      <StageTrack />
      {STAGES.map((stage) => (
        <section key={stage.id} className={`roadmap-stage stage-${stage.id}`}>
          <h2>
            {stage.name} <span className="muted">from SkyBlock level {stage.fromLevel}</span>
          </h2>
          <p>{stage.summary}</p>
          <table>
            <thead>
              <tr>
                <th scope="col">Goal</th>
                <th scope="col">Why it matters</th>
                <th scope="col">How</th>
              </tr>
            </thead>
            <tbody>
              {GOALS.filter((goal) => goal.stage === stage.index)
                .sort((a, b) => b.priority - a.priority)
                .map((goal) => (
                  <tr key={goal.id}>
                    <th scope="row">
                      {goal.title}
                      <span className="goal-foot">
                        {goal.area}
                        {goal.ruleOfThumb && ", rule of thumb"}
                      </span>
                    </th>
                    <td>{goal.why}</td>
                    <td>
                      {goal.how}
                      <span className="goal-foot">
                        <SourceLinks keys={goal.sources} />
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          <dl className="gear">
            {stage.gear.map((row) => (
              <div key={row.slot}>
                <dt>{row.slot}</dt>
                <dd>
                  {row.pick}
                  {row.note && <span className="muted"> ({row.note})</span>}
                </dd>
              </div>
            ))}
            <div>
              <dt>Money</dt>
              <dd>{stage.money.join("; ")}</dd>
            </div>
          </dl>
        </section>
      ))}
    </div>
  );
}
