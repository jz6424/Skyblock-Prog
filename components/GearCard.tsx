import { stageName, type GearAdvice } from "@/lib/guide/gear";
import { SourceLinks } from "./ui";
import { Annotated } from "./Annotated";

const orList = (names: string[]) =>
  names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}`;

/** One gear slot: what the player owns, cheap fixes, and the next upgrade. */
export function GearCard({ advice }: { advice: GearAdvice }) {
  const { ladder, have, next, polish } = advice;
  return (
    <li className="gear-card">
      <h3>{ladder.title}</h3>
      <p className="gear-have">
        {have ? (
          <>
            You have {have.name}
            {have.place && have.place !== "worn" && <span className="muted"> (in your {have.place})</span>}
            {have.place === "worn" && <span className="muted"> (wearing it now)</span>}
          </>
        ) : (
          "Nothing from the guides' list yet"
        )}
      </p>
      {polish.length > 0 && (
        <ul>
          {polish.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      <div className="gear-next">
        {next ? (
          <>
            <p>
              <strong>Next: {next.rung.label}.</strong> {next.picks.length > 0 && `Get ${orList(next.picks)}.`}
            </p>
            {next.blockedBy && <p className="goal-blocked">{next.blockedBy}</p>}
            {next.rung.note && (
              <p className="goal-how">
                <Annotated text={next.rung.note} />
              </p>
            )}
            {next.ahead && !next.blockedBy && (
              <p className="muted">Guides list this as {stageName(next.rung.stage)} gear.</p>
            )}
          </>
        ) : (
          <p className="muted">You have the last item on this list.</p>
        )}
        <p className="goal-foot">
          <SourceLinks keys={ladder.sources} />
        </p>
      </div>
    </li>
  );
}
