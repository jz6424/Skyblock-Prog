# Skyblock Prog

A website that looks up a Hypixel SkyBlock player and tells them what to do next. It reads the
player's live profile from the Hypixel API, works out which stage of the game they are in, and lists
goals in priority order. Each goal links to the community guide it came from.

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

## Host it privately on Render

The repository includes a `render.yaml` blueprint and an optional password gate.

1. Sign in at [render.com](https://render.com) with GitHub and give it access to this repository.
2. Choose **New**, then **Blueprint**, and pick this repository and the branch to deploy.
3. When asked, enter `HYPIXEL_API_KEY` (your Hypixel key) and `SITE_PASSWORD` (any password you choose).
4. Deploy. Render gives you an `onrender.com` address. The browser asks for a password; any username
   works with the password you set.

Every push to the deployed branch redeploys the site. Without `SITE_PASSWORD` the site is open to
anyone with the address. `/api/health` is left open so Render can check the server is up.

On Render's free plan the server sleeps after about 15 minutes without visits. The next visit then
takes up to a minute, and the price cache starts empty. A paid instance stays awake.

## Pages

- `/` name search
- `/player/<name>` the plan: stage, ordered next goals, blocked goals, gear, stats (`?profile=<name>` picks a profile, `?focus=<activity>` filters the next goals)
- `/roadmap` every goal by stage
- `/money` money-making methods ranked by coins an hour, setup cost or payback time
- `/about` data sources and key setup
- `/api/player/<name>` the same data as JSON

## How it is put together

| Path | Role |
| --- | --- |
| `lib/hypixel/client.ts` | Mojang name lookup and Hypixel API calls, with in-memory caching and typed errors |
| `lib/skyblock/constants.ts` | XP tables for skills, dungeons, slayers, HotM, Garden |
| `lib/skyblock/snapshot.ts` | Turns a raw profile member into a normalised `PlayerSnapshot` |
| `lib/skyblock/nbt.ts`, `items.ts` | Decode inventory blobs (base64, gzip, NBT) into owned gear |
| `lib/guide/gear.ts` | Gear ladders per slot and the per-player upgrade advice |
| `lib/guide/accessories.ts` | Compares the accessory bag with every accessory line: missing ones and available upgrades |
| `lib/data/accessories.json` | Bundled accessory list and upgrade chains; regenerate with `node scripts/update-accessories.mjs` |
| `lib/guide/fights.ts` | Boss-specific weapons per slayer and dungeon class: best owned and next up |
| `lib/guide/storage.ts` | Duplicate gear across inventory, wardrobe, ender chest and backpacks |
| `lib/guide/details.ts` | Steps behind each goal, plus per-player facts and the accessory shopping list |
| `lib/guide/money.ts`, `money-data.ts` | Money-making methods with reported rates, setup costs and build-up steps, and their ranking |
| `lib/hypixel/prices.ts`, `lib/guide/pricing.ts` | Live prices: Bazaar plus lowest Buy It Now per item from a full Auction House scan, cached 30 minutes |
| `lib/guide/museum.ts`, `lib/data/museum.json` | Museum entries not yet donated, free donations, and XP per coin; regenerate data with `node scripts/update-museum.mjs` |
| `lib/guide/accessory-quests.ts` | Quest and trial accessories (Ring of Love, Campfire badges): steps and tips from the wiki, with the player's current step |
| `lib/guide/crafting.ts`, `lib/data/recipes.json` | Craft-or-buy comparison from NotEnoughUpdates recipes at live prices; regenerate with `node scripts/update-recipes.mjs --neu-items <clone>/items` |
| `lib/guide/spending.ts` | Ordered spending plan: what the player's coins cover today and how long the rest takes to save for |
| `lib/guide/npcs.ts`, `lib/data/npcs.json` | NPC islands and coordinates, name matching in text, and the mini map; regenerate with `node scripts/update-npcs.mjs --neu-items <clone>/items` |
| `lib/guide/focus.ts` | Activity filters for the next-goals list (mining, fishing, making money and so on) |
| `lib/skyblock/sbxp.ts` | SkyBlock XP split by category, rebuilt from the tasks the API exposes, for the radar chart |
| `lib/guide/rift.ts`, `lib/data/rift.json` | The in-game Rift Guide (9 areas, 120 objectives) with per-player completion; regenerate with `node scripts/update-rift.mjs` |
| `lib/skyblock/pets.ts`, `lib/data/pets.json` | Pet level from pet XP; regenerate the tables with `node scripts/update-pets.mjs` |
| `lib/guide/roadmap.ts` | The guide itself as data: stages, goals, gear, sources |
| `lib/guide/engine.ts` | Evaluates goals against a snapshot and orders the plan |
| `lib/demo/profile.ts` | Sample profile in the raw API shape |

To change the advice, edit `lib/guide/roadmap.ts`. Each goal has a `measure` (current value and
target), an optional `blockedBy` prerequisite, a priority and its sources.

## What is verified and what is not

- Skill XP tables and level caps match the live `resources/skyblock/skills` endpoint.
- API field paths were first taken from the SkyCrypt source, then checked against one live
  profile. Heart of the Forest and Kuudra paths have not been seen with real data yet, because that
  profile had none.
- Gear item ids and requirements in `lib/guide/gear.ts` were checked against the live
  `resources/skyblock/items` endpoint, and the decoder was run against one real profile.
- The accessory list is Hypixel's item data (category `ACCESSORY`, minus Rift-only items) and
  the upgrade chains are from NotEnoughUpdates-REPO `constants/misc.json`. Power gains use the
  per-rarity table (3/5/8/12/16/22) and are estimates.
- Unlock requirements (skill gates, Catacombs level per floor, slayer chain, Kuudra reputation)
  come from wiki page summaries. Crystal Hollows at HotM 4 was checked against the wiki page itself.
- Prices are the lowest Buy It Now listing for the base item (or the Bazaar instant-buy price). A single odd
  listing can skew one, and reforges, stars and enchantments are not counted.
- The money-method videos were found by search. Nobody watched them, and the sandbox this was built in
  cannot reach YouTube, so playback is untested.
- The SkyBlock XP chart is a lower bound per category. The API gives only the total, so the split is
  rebuilt from tasks with exact wiki rules; bestiary, powder, essence shops and most event tasks are not counted.
- Money-making rates are reported figures read from search summaries of trackers and forum threads, not
  measured. No video could be opened. Most setup costs are our own estimates and are marked "est."
- Stage boundaries and Accessory Power targets are rules of thumb and are labelled that way in
  the UI.
- Gear picks carry no prices, because prices move daily.

## Not built yet

- Gear ladders cover combat armor, weapons, mining tools and combat pets only; no farming, fishing
  or mining armor, or equipment pieces
- Vampire slayer weapons (the Rift inventory is not read); armor and pets per fight
- Items in island chests, sacks and the Rift are not read (the personal vault and museum are)
- Net worth, collections tiers, museum, bestiary, Heart of the Forest goals
- Persistent cache or rate-limit handling beyond a 3 minute in-memory cache

Not affiliated with Hypixel or Mojang.
