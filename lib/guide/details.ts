import { DUNGEON_XP_STEPS, HOTM_XP_STEPS, SKILL_XP_STEPS, type SkillId, type SlayerId } from "../skyblock/constants";
import type { PlayerSnapshot } from "../skyblock/types";
import type { AccessoryReport, Rarity } from "./accessories";
import type { FightAdvice } from "./fights";
import { formatCoins } from "./pricing";
import type { Goal } from "./roadmap";

/**
 * What a goal opens up to when clicked: ordered steps, plus lines and lists
 * worked out for this player (XP still needed, which weapon to use, which
 * accessories to buy). Kuudra steps follow the wiki's Kuudra page.
 */

export interface DetailItem {
  name: string;
  meta: string;
  rarity?: Rarity;
}

export interface GoalDetail {
  /** Facts about this player's distance to the goal. */
  facts: string[];
  steps: string[];
  list?: { title: string; note: string; items: DetailItem[] };
}

const STEPS: Record<string, string[]> = {
  "sb-7": [
    "Level every skill a little. Each skill level gives SkyBlock XP, and the first levels take minutes",
    "Collect the fairy souls in the Hub and trade them with Tia the Fairy",
    "Craft tier I of each minion you unlock",
    "Unlock new collection tiers by gathering a little of every resource",
    "Level 3 opens the Community Shop, level 5 the Garden and Wardrobe, and level 7 the Bazaar",
  ],
  "mining-12": [
    "Mine in the Gold Mine, which is open from Mining 1",
    "At Mining 5, take the lift into the Deep Caverns and mine the deepest layer you can reach",
    "Wear Prospecting armor and use the best pickaxe you can afford",
    "At Mining 12, talk to Rhys at the bottom of the Deep Caverns to enter the Dwarven Mines",
  ],
  "combat-12": [
    "Fight in the Hub graveyard and the Spider's Den, which is open from Combat 1",
    "Use an Undead Sword against zombies, then save for an Aspect of the End",
    "At Combat 12, enter The End through the portal at the top of the Spider's Den",
    "Buy Ender armor once you are there. It needs Combat 12",
  ],
  "minions-15": [
    "Open your collections and craft tier I of every minion you have unlocked",
    "Upgrade the cheapest minions through tiers II to IV. Each new tier counts as one unique craft",
    "Place your new slots as soon as they unlock at 5, 15 and 30 unique crafts",
  ],
  "souls-100": [
    "Install a fairy soul waypoint mod, or open a fairy soul map for each island",
    "Clear the Hub first, then the islands you already have access to",
    "Trade souls with Tia the Fairy in the Hub. Every 5 souls gives 10 SkyBlock XP",
  ],
  "combat-15": [
    "Kill endermen in The End. Zealots in the Dragon's Nest give the most Combat XP there",
    "Wear Ender armor, which doubles its stats in The End",
    "At Combat 15, talk to Mort in the Dungeon Hub to enter the Catacombs",
  ],
  "floor-1": [
    "Go to the Dungeon Hub and talk to Mort",
    "Run the Entrance until you reach Catacombs 1",
    "Pick one class and keep playing it so its level rises with your Catacombs level",
    "Join a floor 1 group through the Party Finder next to Mort",
  ],
  "cata-9": [
    "Run the highest floor you can finish with an S rank. Higher floors and better scores give more XP",
    "Floors 2 and 3 open at Catacombs 3 and 5",
    "Find secrets and clear every room. Both raise the score",
  ],
  "floor-4": [
    "Reach Catacombs 9, the entry requirement for floor 4",
    "Wear Zombie Soldier or Adaptive armor",
    "Join a floor 4 group through the Party Finder",
  ],
  "hotm-4": [
    "In the Dwarven Mines, take commissions from the King or a commission board",
    "Finish commissions one after another. Each gives Heart of the Mountain XP and Mithril Powder",
    "Spend your tokens in the Heart of the Mountain menu each time a tier unlocks",
    "At tier 4, talk to Gwendolyn past the Dwarven Village to enter the Crystal Hollows",
  ],
  "combat-22": [
    "Keep killing zealots in The End and running dungeon floors",
    "At Combat 22, take the launch pad from the Spider's Den to the Crimson Isle",
  ],
  "foraging-12": [
    "Chop trees in The Park, starting in the Birch Park",
    "Move to the next zone of The Park as each one unlocks",
    "At Foraging 12, take the boat from The Park to Galatea",
  ],
  rift: [
    "Reach SkyBlock level 12",
    "Get a Dimensional Infusion. It costs 200 Bits or 32 Grand Experience Bottles",
    "Use the Wizard Portal in the Hub's Wizard Tower",
  ],
  "garden-5": [
    "At SkyBlock level 5, talk to Sam on your Private Island to unlock the Garden",
    "Clear plots and plant crops",
    "Serve the visitors who arrive. Accepted offers give Garden XP and Copper",
    "Farm each crop to reach its crop milestones, which also give Garden XP",
  ],
  "sven-unlock": [
    "Talk to Maddox the Slayer in the Hub tavern and start a Tarantula Broodfather quest",
    "Kill spiders in the Spider's Den until the boss spawns, then kill it",
    "Clear tier 1 first. Tier 2 also needs Combat 5",
  ],
  "minions-30": [
    "Craft tier I of every minion you can",
    "Upgrade cheap minions such as Cobblestone, Wheat and Oak through tiers II to V",
    "Check the unique craft count in your crafted minions menu",
  ],
  "cata-14": [
    "Run floor 4, or pay for carries on higher floors, which give more XP",
    "Aim for S or S+ scores by clearing every room and finding secrets",
  ],
  "floor-5": [
    "Reach Catacombs 14, the entry requirement for floor 5",
    "Join a floor 5 group through the Party Finder",
    "After your first clear you can wear Shadow Assassin armor and use the Livid Dagger",
  ],
  "floor-6": [
    "Reach Catacombs 19, the entry requirement for floor 6",
    "Wear Shadow Assassin armor with a weapon for your class",
    "Join a floor 6 group through the Party Finder",
  ],
  "voidgloom-unlock": [
    "Start Sven Packmaster quests with Maddox and kill wolves in the Howling Cave or the Park's Ruins",
    "Clear tiers 1 to 3 in order. Tier 3 needs Combat 10",
    "Tier 4 needs Combat 15. Killing it unlocks the Voidgloom Seraph",
  ],
  "blaze-unlock": [
    "Start Voidgloom Seraph quests and kill endermen in The End",
    "Clear tiers 1 and 2 first",
    "For tier 3 the wiki's setup is Final Destination armor with a Voidedge Katana. Tier 3 needs Combat 10",
    "Killing tier 3 unlocks the Inferno Demonlord on the Crimson Isle",
  ],
  "kuudra-basic": [
    "Reach Combat 22 and travel to the Crimson Isle",
    "Follow Elle's quest until she takes you to Kuudra. That is the only requirement for the Basic tier",
    "Bring a lava fishing rod. Without one, buy Elle's Lava Rod from the perk shop inside the fight",
    "Phase 1: fish supply crates out of the lava and carry them to the centre. Stand still until the pickup meter reaches 100%",
    "Phase 2: sneak and left-click the supply piles to build the Ballista, and kill the mobs that attack it",
    "Phase 3: fish up all 4 Fuel Cells, then mount the Ballista and fire at Kuudra",
    "Join a group through the Kuudra Party Finder if you have no party",
  ],
  "hotm-6": [
    "Keep finishing Dwarven Mines commissions for Heart of the Mountain XP",
    "Run the Crystal Nucleus in the Crystal Hollows by collecting and placing the five crystals",
    "Tier 5 unlocks the first Titanium Drills and tier 6 the DR-X655",
  ],
  "farming-35": [
    "Farm in the Garden with a crop-specific tool",
    "Enter Jacob's Farming Contests for medals",
    "Wear the best farming armor your level allows. Cropie needs Farming 30 and Squash Farming 35",
  ],
  "skill-avg-30": [
    "Open your skills menu and find your lowest skills",
    "Level those first. A level in the 20s needs a small share of the XP a level in the 40s needs",
    "Alchemy, Enchanting and Carpentry can be levelled with coins. The others need play time",
  ],
  "cata-24": [
    "Run floor 6 for XP",
    "Parties usually ask for more than the minimum, so keep going past 24",
  ],
  "floor-7": [
    "Reach Catacombs 24, the entry requirement for floor 7",
    "Learn the terminals and the Necron phases from a guide before joining public parties",
    "Join a floor 7 group through the Party Finder",
    "After your first clear you can wear Necron, Storm and Goldor armor and use the Wither blades",
  ],
  "hotm-7": [
    "Keep finishing commissions and Crystal Nucleus runs for Heart of the Mountain XP",
    "At tier 7, do Dulin's quest at the Dwarven Base Camp to enter the Glacite Tunnels",
    "Bring a tool with Breaking Power 9, such as Divan's Drill",
  ],
  "combat-25": [
    "Slayer quests and dungeon runs both give Combat XP",
    "Combat 25 is needed for tier 5 slayer bosses, together with slayer level 7 of that type",
  ],
  "slayers-7": [
    "Find your lowest combat slayer in the slayer panel",
    "Run its tier 4 boss, which gives the most slayer XP per coin until tier 5 unlocks",
    "Level 7 needs 100,000 slayer XP",
  ],
  terminator: [
    "Run tier 4 Voidgloom Seraph. Tier 4 needs Combat 15",
    "The usual setup is Necron or Crimson armor with an Atomsplit Katana",
    "Enderman Slayer 7 needs 100,000 slayer XP and unlocks the Terminator recipe",
  ],
  "kuudra-fiery": [
    "Do your faction's daily quests on the Crimson Isle for reputation",
    "Hot needs 1,000 reputation, Burning 3,000 and Fiery 7,000. Each tier also needs a clear of the one before",
    "From Burning up, Kuudra must be stunned before the Ballista does real damage",
    "To stun it, enter its stomach with a Human Cannonball or by standing in the Consumption Zone",
    "Break the orbs inside with a pickaxe. Elle's Pickaxe is sold in the perk shop, and the wiki suggests the Pickobulus ability",
  ],
  "master-3": [
    "Clear floor 7 to unlock Master Mode",
    "Master floors 1, 2 and 3 open at Catacombs 24, 26 and 28",
    "Join groups through the Party Finder and check their requirements first",
  ],
  "cata-36": [
    "Run the highest Master Mode floor your party clears reliably",
    "Master floors 5 and 6 open at Catacombs 32 and 34",
  ],
  "master-7": [
    "Reach Catacombs 36, the entry requirement for Master Mode 7",
    "The mage guide suggests 1,600 Accessory Power by this point",
    "Join a Master Mode 7 group through the Party Finder",
    "A clear unlocks the Dark Claymore",
  ],
  "kuudra-infernal": [
    "Reach 12,000 reputation in your faction and clear Fiery Kuudra",
    "The fight adds a fifth phase when Kuudra reaches 25% health. The arena collapses to a lower lair",
    "Dodge the tentacles and fire at Kuudra's head until its health reaches 0",
    "Deaths in that phase are final unless a teammate on the Support route revives you",
  ],
  "hotm-10": [
    "Run Glacite Tunnels commissions and mineshafts for Heart of the Mountain XP",
    "Tier 10 needs 1,247,000 XP in total",
  ],
  "slayers-9": [
    "Run tier 5 bosses where a slayer has one, and tier 4 otherwise",
    "Level 9 needs 1,000,000 slayer XP per slayer",
  ],
  "fishing-5": [
    "Buy a fishing rod from the Fish Merchant in the Hub and fish in any water",
    "At Fishing 5, use the Ship Navigator to reach the Backwater Bayou",
  ],
  "fishing-10": [
    "Fish in the Backwater Bayou. Its sea creatures give useful items and decent XP",
    "Fishing and Lily Pad minions add passive Fishing XP",
    "At Fishing 10, take the Ship Navigator to the Lotus Atoll",
  ],
  "fishing-19": [
    "Fill out The Fish Family at Coral. The wiki says 20 of the fish items reach Fishing 19",
    "Fish at the Lotus Atoll, whose sea creatures give more XP than the Bayou's",
    "Fishing 17 unlocks the Starter Lava Rod, which Odger gives for free, and Fishing 19 the Topaz Rod",
  ],
  "fishing-27": [
    "Lava fish next to Sawyer in the Moonglade Marsh on Galatea for Stridersurfers",
    "A Starter Lava Rod is enough for Stridersurfers",
    "Flaming Worms and the Backwater Bayou pool around 48, 75, 28 are the wiki's next-best options",
    "At Fishing 27 you unlock the Magma Rod and can fish the Crimson Isle",
  ],
  "skill-avg-50": [
    "Level your lowest skills first",
    "Farming goes past 50 by buying level cap upgrades from Anita with Jacob's contest medals",
    "Taming goes past 50 by sacrificing pets to George",
  ],
};

/** Exposed so tests can check the text links the NPCs it names. */
export const STEPS_FOR_TEST: Readonly<Record<string, string[]>> = STEPS;

const POWER_STEPS = [
  "Move any accessory that is outside your accessory bag into it",
  "Buy the missing accessories below from the Auction House or craft them from collections",
  "Upgrade accessories that have a better version",
  "Recombobulating an accessory raises it one rarity, which adds power",
];

const sum = (steps: readonly number[], to: number) => steps.slice(0, to).reduce((a, b) => a + b, 0);
const fmt = new Intl.NumberFormat("en");

const SKILL_GOALS: Record<string, [SkillId, number]> = {
  "mining-12": ["mining", 12],
  "combat-12": ["combat", 12],
  "combat-15": ["combat", 15],
  "combat-22": ["combat", 22],
  "combat-25": ["combat", 25],
  "foraging-12": ["foraging", 12],
  "farming-35": ["farming", 35],
  "fishing-5": ["fishing", 5],
  "fishing-10": ["fishing", 10],
  "fishing-19": ["fishing", 19],
  "fishing-27": ["fishing", 27],
};
const CATA_GOALS: Record<string, number> = { "cata-9": 9, "cata-14": 14, "cata-24": 24, "cata-36": 36 };
const HOTM_GOALS: Record<string, number> = { "hotm-4": 4, "hotm-6": 6, "hotm-7": 7, "hotm-10": 10 };
const SLAYER_GOALS: Record<string, SlayerId> = {
  "sven-unlock": "spider",
  "voidgloom-unlock": "wolf",
  "blaze-unlock": "enderman",
  terminator: "enderman",
};

const RARITY_ORDER: Rarity[] = ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY", "MYTHIC"];

/** With live prices: the purchases with the lowest coins per power that cover the gap. */
function pricedList(report: AccessoryReport, needed: number): DetailItem[] {
  const picked: DetailItem[] = report.toMove.map((entry) => ({
    name: entry.name,
    meta: `in your ${entry.where}, move it to your bag`,
    rarity: entry.rarity,
  }));
  let total = report.toMove.reduce((sum, entry) => sum + entry.power, 0);
  for (const buy of report.bestValue) {
    if (total >= needed || picked.length >= 30) break;
    picked.push({
      name: buy.name,
      meta: `+${buy.gain} power for ${formatCoins(buy.price)}, ${formatCoins(buy.coinsPerPower)} per power${buy.from ? `, upgrade from ${buy.from}` : ""}. ${buy.via === "buy" && buy.obtain ? buy.obtain : buy.route}`,
      rarity: buy.rarity,
    });
    total += buy.gain;
  }
  return picked;
}

/** Without prices: lowest rarity first as a stand-in for cost. */
function shoppingList(report: AccessoryReport, needed: number): DetailItem[] {
  const candidates: (DetailItem & { gain: number; order: number })[] = [];
  for (const entry of report.toMove) {
    candidates.push({ name: entry.name, meta: `in your ${entry.where}, move it to your bag`, rarity: entry.rarity, gain: entry.power, order: -1 });
  }
  for (const entry of report.missing) {
    candidates.push({
      name: entry.name,
      meta: `+${entry.power} power${entry.obtain ? `. ${entry.obtain}` : ""}`,
      rarity: entry.rarity,
      gain: entry.power,
      order: RARITY_ORDER.indexOf(entry.rarity),
    });
  }
  for (const entry of report.owned) {
    const next = entry.upgrades[0];
    if (!next || next.power <= entry.power) continue;
    candidates.push({
      name: next.name,
      meta: `+${next.power - entry.power} power, upgrade from ${entry.name}`,
      rarity: next.rarity,
      gain: next.power - entry.power,
      order: RARITY_ORDER.indexOf(next.rarity),
    });
  }
  candidates.sort((a, b) => a.order - b.order || b.gain - a.gain || a.name.localeCompare(b.name));
  const picked: DetailItem[] = [];
  let total = 0;
  for (const candidate of candidates) {
    if (total >= needed || picked.length >= 30) break;
    picked.push({ name: candidate.name, meta: candidate.meta, rarity: candidate.rarity });
    total += candidate.gain;
  }
  return picked;
}

export function goalDetail(
  goal: Goal,
  s: PlayerSnapshot,
  context: { accessories: AccessoryReport | null; fights: FightAdvice[] | null },
): GoalDetail {
  const facts: string[] = [];
  let steps = STEPS[goal.id] ?? [];
  let list: GoalDetail["list"];

  const skillGoal = SKILL_GOALS[goal.id];
  if (skillGoal && s.skills) {
    const left = sum(SKILL_XP_STEPS, skillGoal[1]) - s.skills[skillGoal[0]].totalXp;
    if (left > 0) facts.push(`You need ${fmt.format(Math.ceil(left))} more ${skillGoal[0]} XP`);
  }
  if (CATA_GOALS[goal.id]) {
    const left = sum(DUNGEON_XP_STEPS, CATA_GOALS[goal.id]) - s.dungeons.catacombs.totalXp;
    if (left > 0) facts.push(`You need ${fmt.format(Math.ceil(left))} more Catacombs XP`);
  }
  if (HOTM_GOALS[goal.id]) {
    const left = sum(HOTM_XP_STEPS, HOTM_GOALS[goal.id]) - s.mining.hotm.totalXp;
    if (left > 0) facts.push(`You need ${fmt.format(Math.ceil(left))} more Heart of the Mountain XP`);
  }

  const boss = SLAYER_GOALS[goal.id];
  const fight = boss && context.fights?.find((advice) => advice.fight.id === boss);
  if (fight) {
    if (fight.best) facts.push(`Your best weapon for this boss is ${fight.best.name}, in your ${fight.best.where}`);
    else if (fight.next && !fight.next.blockedBy) facts.push(`You own none of this boss's weapons. You qualify for ${fight.next.name}`);
    else if (fight.fallback) facts.push(`You own none of this boss's weapons. Your strongest general weapon is ${fight.fallback}`);
  }
  if (goal.id === "slayers-7" || goal.id === "slayers-9") {
    const target = goal.id === "slayers-7" ? 7 : 9;
    const behind = (["zombie", "spider", "wolf", "enderman", "blaze"] as const)
      .filter((id) => s.slayers[id].level < target)
      .map((id) => `${id} ${s.slayers[id].level}`);
    if (behind.length) facts.push(`Below level ${target}: ${behind.join(", ")}`);
  }
  if (goal.id.startsWith("kuudra") && s.crimsonIsle.reputation > 0) {
    facts.push(`Your faction reputation is ${fmt.format(s.crimsonIsle.reputation)}`);
  }

  if (goal.id.startsWith("power-")) {
    steps = POWER_STEPS;
    const measure = goal.measure(s);
    if (measure.current !== null && context.accessories) {
      const needed = measure.target - measure.current;
      facts.push(`You need ${fmt.format(needed)} more Accessory Power`);
      const priced = context.accessories.bestValue.length > 0;
      const items = priced ? pricedList(context.accessories, needed) : shoppingList(context.accessories, needed);
      if (items.length) {
        list = {
          title: `Accessories that would cover it (${items.length})`,
          note: priced
            ? "Cheapest coins per power first. Each price is the cheaper of buying and crafting at live prices. Power values are estimates."
            : "Lowest rarity first, as a stand-in for price. Power values are estimates, so check the Auction House before buying.",
          items,
        };
      }
    } else if (!context.accessories) {
      facts.push("Your accessory bag is hidden by API settings, so we can't list what to buy");
    }
  }

  return { facts, steps, list };
}
