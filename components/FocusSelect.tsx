"use client";

import { FOCUSES, type FocusId } from "@/lib/guide/focus";

/**
 * The "what do you feel like doing" filter. Choosing an option reloads the
 * page with `?focus=`; without JavaScript the Apply button does the same.
 */
export function FocusSelect({ action, focus, profile }: { action: string; focus: FocusId; profile?: string }) {
  return (
    <form action={action} method="get" className="focus">
      {profile && <input type="hidden" name="profile" value={profile} />}
      <label htmlFor="focus">Show goals for</label>
      <select id="focus" name="focus" defaultValue={focus} onChange={(event) => event.currentTarget.form?.requestSubmit()}>
        {FOCUSES.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      <noscript>
        <button type="submit">Apply</button>
      </noscript>
    </form>
  );
}
