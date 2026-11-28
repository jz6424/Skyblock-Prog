import type { ReactNode } from "react";
import type { LevelInfo } from "@/lib/skyblock/constants";
import { SOURCES, type SourceKey } from "@/lib/guide/roadmap";

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat("en");

export const formatCompact = (value: number) => compact.format(value);
export const formatWhole = (value: number) => whole.format(value);

export function Bar({ value, tone, label }: { value: number; tone?: string; label: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div
      className="bar"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
    >
      <div className="bar-fill" style={{ width: `${pct}%`, background: tone }} />
    </div>
  );
}

/** One row of the stats ledger: name, level, bar to the next level. */
export function LevelRow({ name, info, note }: { name: string; info: LevelInfo; note?: string }) {
  const maxed = info.level >= info.maxLevel;
  return (
    <div className="level-row">
      <span className="level-name">{name}</span>
      <span className="level-value">{info.level}</span>
      <Bar value={maxed ? 1 : info.current / info.needed} label={`${name} progress to next level`} />
      <span className="level-note">
        {note ?? (maxed ? "Maxed" : `${formatCompact(info.needed - info.current)} XP to ${info.level + 1}`)}
      </span>
    </div>
  );
}

export function SourceLinks({ keys }: { keys: readonly SourceKey[] }) {
  return (
    <span className="sources">
      From{" "}
      {keys.map((key, index) => (
        <span key={key}>
          {index > 0 && ", "}
          <a href={SOURCES[key].url} target="_blank" rel="noreferrer">
            {SOURCES[key].label}
          </a>
        </span>
      ))}
    </span>
  );
}

export function SearchForm({ defaultValue, autoFocus }: { defaultValue?: string; autoFocus?: boolean }) {
  return (
    <form action="/go" className="search">
      <label htmlFor="name">Minecraft name</label>
      <div className="search-row">
        <input
          id="name"
          name="name"
          required
          maxLength={36}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="Your in-game name"
          defaultValue={defaultValue}
          autoFocus={autoFocus}
        />
        <button type="submit">Show my plan</button>
      </div>
    </form>
  );
}

export function Panel({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
