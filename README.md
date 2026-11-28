# Skyblock Prog

A website that looks up a Hypixel SkyBlock player and tells them what to do next. It reads the
player's live profile from the Hypixel API, works out which stage of the game they are in, and lists
goals in priority order, each linked to the community guide it came from.

## Run it

```bash
npm install
cp .env.example .env.local   # then paste your Hypixel API key
npm run dev                  # http://localhost:3000
```

Without a key the site still runs: `/player/demo` shows a bundled sample profile.

Get a key at [developer.hypixel.net](https://developer.hypixel.net). Development keys expire after a
few days; apply for a personal key for anything long-running. The key is only used server-side.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Unit tests (XP tables, profile parser, plan engine) |
| `npm run lint` | ESLint |

## Pages

- `/` name search
- `/player/<name>` the plan: stage, ordered next goals, blocked goals, gear, stats (`?profile=<name>` picks a profile)
- `/roadmap` every goal by stage
- `/about` data sources and key setup
- `/api/player/<name>` the same data as JSON

## How it is put together

| Path | Role |
| --- | --- |
| `lib/hypixel/client.ts` | Mojang name lookup and Hypixel API calls, with in-memory caching and typed errors |
| `lib/skyblock/constants.ts` | XP tables for skills, dungeons, slayers, HotM, Garden |
| `lib/skyblock/snapshot.ts` | Turns a raw profile member into a normalised `PlayerSnapshot` |
| `lib/guide/roadmap.ts` | The guide itself as data: stages, goals, gear, sources |
| `lib/guide/engine.ts` | Evaluates goals against a snapshot and orders the plan |
| `lib/demo/profile.ts` | Sample profile in the raw API shape |

To change the advice, edit `lib/guide/roadmap.ts`. Each goal has a `measure` (current value and
target), an optional `blockedBy` prerequisite, a priority and its sources.

## What is verified and what is not

This first version was built without network access to `api.hypixel.net` or the wikis, so:

- **API field paths** were taken from the SkyCrypt type definitions and backend, not from a live
  response. The parser has not yet been run against a real profile. Paths most likely to need a
  second look: `skill_tree.experience.mining` (HotM), `accessory_bag_storage.highest_magical_power`,
  `player_stats.rift.visits`.
- **Unlock requirements** (skill gates, Catacombs level per floor, slayer chain, Kuudra reputation)
  come from wiki page summaries. Two worth confirming in game: Crystal Hollows at HotM 4 and the
  Foraging level cap (set to 54 here; sources disagree).
- **Stage boundaries and Accessory Power targets** are rules of thumb and are labelled that way in
  the UI.
- Gear picks carry no prices, because prices move daily.

## Not built yet

- Inventory decoding (armor, weapons, accessories), so gear advice is per stage, not per player
- Net worth, collections tiers, museum, bestiary, Heart of the Forest goals
- Live Bazaar and Auction prices
- Persistent cache or rate-limit handling beyond a 3 minute in-memory cache

Not affiliated with Hypixel or Mojang.
