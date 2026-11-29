import type { SkillId, SlayerId } from "../skyblock/constants";
import type { PlayerSnapshot } from "../skyblock/types";

/**
 * The roadmap: stages, goals and gear, distilled from community guides.
 *
 * This file is data on purpose. When the game changes, edit a number or a
 * sentence here; the engine and the pages don't need to change. Every goal
 * names the guide page it came from, and anything that is a rule of thumb
 * rather than a hard in-game requirement is marked `ruleOfThumb`.
 */

export const SOURCES = {
  levels: { label: "SkyBlock Levels", url: "https://wiki.hypixel.net/SkyBlock_Levels" },
  locations: { label: "Locations", url: "https://hypixelskyblock.minecraft.wiki/w/Locations" },
  catacombs: { label: "Catacombs", url: "https://wiki.hypixel.net/Catacombs" },
  slayer: { label: "Slayer", url: "https://hypixelskyblock.minecraft.wiki/w/Slayer" },
  hotm: { label: "Heart of the Mountain", url: "https://hypixelskyblock.minecraft.wiki/w/Heart_of_the_Mountain" },
  glacite: { label: "Glacite Tunnels", url: "https://hypixelskyblock.minecraft.wiki/w/Glacite_Tunnels" },
  galatea: { label: "Galatea", url: "https://wiki.hypixel.net/Galatea" },
  rift: { label: "Rift Dimension", url: "https://wiki.hypixel.net/Rift_Dimension" },
  kuudra: { label: "Kuudra", url: "https://hypixelskyblock.minecraft.wiki/w/Kuudra" },
  minions: { label: "Minions", url: "https://wiki.hypixel.net/Minions" },
  fairy: { label: "Fairy Souls", url: "https://wiki.hypixel.net/Fairy_Souls" },
  accessories: { label: "Accessory Bag", url: "https://hypixelskyblock.minecraft.wiki/w/Accessory_Bag" },
  ultimate: { label: "Ultimate Guide", url: "https://hypixelskyblock.minecraft.wiki/w/Tutorial:Ultimate_Guide" },
  armor: { label: "Armor Guide", url: "https://hypixelskyblock.minecraft.wiki/w/Tutorial:Armor_Guide" },
  mining: { label: "Mining Guide", url: "https://hypixelskyblock.minecraft.wiki/w/Tutorial:Mining_Guide" },
  farming: { label: "Farming Guide", url: "https://hypixelskyblock.minecraft.wiki/w/Tutorial:Farming_Guide" },
  fishing: { label: "Fishing Guide", url: "https://hypixelskyblock.minecraft.wiki/w/Tutorial:Fishing_Guide" },
  bayou: { label: "Backwater Bayou", url: "https://hypixelskyblock.minecraft.wiki/w/Backwater_Bayou" },
  atoll: { label: "Lotus Atoll", url: "https://hypixelskyblock.minecraft.wiki/w/Lotus_Atoll" },
  mage: { label: "Right-Click Mage Guide", url: "https://hypixelskyblock.minecraft.wiki/w/Tutorial:Right-Click_Mage_Guide" },
} as const;

export type SourceKey = keyof typeof SOURCES;

export interface Stage {
  index: number;
  id: "early" | "early-mid" | "mid" | "late" | "end";
  name: string;
  /** SkyBlock level at which this stage starts (a rule of thumb). */
  fromLevel: number;
  summary: string;
  gear: { slot: string; pick: string; note?: string }[];
  money: string[];
  gearSources: SourceKey[];
}

export const STAGES: readonly Stage[] = [
  {
    index: 0,
    id: "early",
    name: "Early game",
    fromLevel: 0,
    summary:
      "Skill levels unlock the first islands, so the fastest progress is reaching the Bazaar, the Dwarven Mines and The End.",
    gear: [
      { slot: "Armor", pick: "Farm Suit, then Glacite armor, then Ender armor once you reach The End" },
      { slot: "Weapon", pick: "Undead Sword, then Aspect of the End", note: "its teleport is also how you move around" },
      { slot: "Mining", pick: "Prospecting armor while levelling Mining" },
      { slot: "Farming", pick: "Farmhand, then Haymaker tools with a Rabbit pet" },
      { slot: "Utility", pick: "Grappling Hook" },
    ],
    money: ["Sand, wheat and Park logs sold on the Bazaar", "Starter minions left running", "Early mob drops"],
    gearSources: ["armor", "ultimate", "mining", "farming"],
  },
  {
    index: 1,
    id: "early-mid",
    name: "Early-mid game",
    fromLevel: 25,
    summary:
      "Start Catacombs, Heart of the Mountain, the Garden, slayers and Galatea. You keep levelling all five for the rest of the game.",
    gear: [
      { slot: "Armor", pick: "Unstable Dragon, then Strong Dragon", note: "Zombie Soldier or Adaptive inside dungeons" },
      { slot: "Weapon", pick: "Aspect of the End or a dungeon sword from early floors" },
      { slot: "Mining", pick: "Mithril or Titanium pickaxe, then a Mithril or Ruby drill" },
      { slot: "Pet", pick: "Epic Tiger for damage" },
    ],
    money: ["Garden farming", "Forging Refined Mithril", "Mithril commissions", "Bazaar flipping"],
    gearSources: ["armor", "mining", "ultimate"],
  },
  {
    index: 2,
    id: "mid",
    name: "Mid game",
    fromLevel: 80,
    summary:
      "Clear floors 5 and 6, unlock the remaining slayers and start the Crimson Isle. Floor 5 unlocks Shadow Assassin armor, the standard mid-game set.",
    gear: [
      { slot: "Armor", pick: "Shadow Assassin", note: "needs a floor 5 completion" },
      { slot: "Weapon", pick: "Livid Dagger (berserk), Spirit Sceptre (mage) or Juju Shortbow (archer)" },
      { slot: "Mining", pick: "Titanium Drill DR-X355 or DR-X555 at HotM 5" },
      { slot: "Farming", pick: "Cropie, Squash, then Fermento armor at Farming 30, 35 and 40; Mooshroom Cow or Elephant pet" },
    ],
    money: ["Floor 5 and 6 runs", "Garden farming and pest farming", "Gemstone mining in the Crystal Hollows"],
    gearSources: ["armor", "ultimate", "mining", "farming"],
  },
  {
    index: 3,
    id: "late",
    name: "Late game",
    fromLevel: 180,
    summary:
      "Clear floor 7, reach the Glacite Tunnels and beat higher Kuudra tiers. Raise each slayer to level 7 to unlock the tier 5 bosses and their gear.",
    gear: [
      { slot: "Armor", pick: "Necron, Storm or Goldor from floor 7; Kuudra sets (Crimson, Aurora, Terror, Fervor)" },
      { slot: "Weapon", pick: "Giant's Sword; Terminator for archers; Hyperion as the mage goal", note: "Terminator needs Enderman Slayer 7" },
      { slot: "Mining", pick: "DR-X655, then Divan's Drill; Divan armor" },
    ],
    money: ["Kuudra runs", "Glacite and gemstone mining", "Hunting on Galatea"],
    gearSources: ["armor", "ultimate", "mining"],
  },
  {
    index: 4,
    id: "end",
    name: "End game",
    fromLevel: 300,
    summary: "Clear Master Mode 5 to 7 and Infernal Kuudra, then max Heart of the Mountain, slayers and skills.",
    gear: [
      { slot: "Armor", pick: "Infernal Crimson, Aurora or Terror", note: "Infernal sets need Combat 42" },
      { slot: "Weapon", pick: "Hyperion, Terminator" },
      { slot: "Extras", pick: "Warden Helmet, Golden Dragon or Ender Dragon pet" },
    ],
    money: ["Infernal Kuudra", "Master Mode 7", "Maxed farming or mining setups"],
    gearSources: ["ultimate", "mage"],
  },
];

export type GoalArea =
  | "Unlocks"
  | "Skills"
  | "Dungeons"
  | "Slayers"
  | "Mining"
  | "Crimson Isle"
  | "Account";

export interface Measure {
  /** Current value; null means the API didn't tell us. */
  current: number | null;
  target: number;
  /** Shown as "current / target unit". */
  unit: string;
}

export interface Goal {
  id: string;
  stage: number;
  area: GoalArea;
  title: string;
  /** What finishing this gives you. */
  why: string;
  /** How to get there. */
  how: string;
  measure: (s: PlayerSnapshot) => Measure;
  /** Unmet prerequisite, or null when the player can start now. */
  blockedBy?: (s: PlayerSnapshot) => string | null;
  /** Higher sorts first within a stage. */
  priority: number;
  /** True when the target is community advice, not an in-game gate. */
  ruleOfThumb?: boolean;
  /**
   * A side activity. It is left out of the main "do these next" list and
   * only appears when the player filters for it.
   */
  side?: boolean;
  sources: SourceKey[];
}

const skill = (id: SkillId, target: number) => (s: PlayerSnapshot): Measure => ({
  current: s.skills ? s.skills[id].level : null,
  target,
  unit: "level",
});

const slayerLevel = (id: SlayerId, target: number) => (s: PlayerSnapshot): Measure => ({
  current: s.slayers[id].level,
  target,
  unit: "level",
});

const slayerTier = (id: SlayerId, target: number) => (s: PlayerSnapshot): Measure => ({
  current: Math.min(s.slayers[id].highestTierKilled, target),
  target,
  unit: "tier",
});

const lowestSlayer = (ids: SlayerId[], target: number) => (s: PlayerSnapshot): Measure => ({
  current: Math.min(...ids.map((id) => s.slayers[id].level)),
  target,
  unit: "level on your lowest slayer",
});

const cata = (target: number) => (s: PlayerSnapshot): Measure => ({
  current: s.dungeons.catacombs.level,
  target,
  unit: "level",
});

const floor = (target: number) => (s: PlayerSnapshot): Measure => ({
  current: Math.max(0, Math.min(s.dungeons.highestFloor, target)),
  target,
  unit: "floor",
});

const master = (target: number) => (s: PlayerSnapshot): Measure => ({
  current: Math.min(s.dungeons.highestMasterFloor, target),
  target,
  unit: "master floor",
});

const hotm = (target: number) => (s: PlayerSnapshot): Measure => ({
  current: s.mining.hotm.level,
  target,
  unit: "tier",
});

const sbLevel = (target: number) => (s: PlayerSnapshot): Measure => ({
  current: Math.floor(s.skyblockLevel),
  target,
  unit: "level",
});

const power = (target: number) => (s: PlayerSnapshot): Measure => ({
  current: s.accessoryPower,
  target,
  unit: "Accessory Power",
});

const kuudra = (target: number) => (s: PlayerSnapshot): Measure => ({
  current: Math.min(s.crimsonIsle.kuudraTier, target),
  target,
  unit: "tier",
});

const needSkill = (id: SkillId, level: number, label: string) => (s: PlayerSnapshot) =>
  s.skills && s.skills[id].level < level ? `Needs ${label} ${level}` : null;

const needCata = (level: number) => (s: PlayerSnapshot) =>
  s.dungeons.catacombs.level < level ? `Needs Catacombs ${level}` : null;

const needFloor = (n: number) => (s: PlayerSnapshot) =>
  s.dungeons.highestFloor < n ? `Clear floor ${n} first` : null;

const COMBAT_SLAYERS: SlayerId[] = ["zombie", "spider", "wolf", "enderman", "blaze"];

export const GOALS: readonly Goal[] = [
  // ── Early game ─────────────────────────────────────────────────────────
  {
    id: "sb-7",
    stage: 0,
    area: "Unlocks",
    title: "Reach SkyBlock level 7",
    why: "Level 3 opens the Community Shop, level 5 the Garden and Wardrobe, and level 7 the Bazaar, where you sell most items.",
    how: "Skill levels, collections, fairy souls, new minions and museum donations all give SkyBlock XP.",
    measure: sbLevel(7),
    priority: 100,
    sources: ["levels"],
  },
  {
    id: "mining-12",
    stage: 0,
    area: "Unlocks",
    title: "Mining 12 for the Dwarven Mines",
    why: "The Dwarven Mines hold commissions, the Forge and the Heart of the Mountain. Mining 5 opens the Deep Caverns on the way.",
    how: "Mine in the Gold Mine, then the Deep Caverns. Talk to Rhys at the bottom of the Deep Caverns at Mining 12.",
    measure: skill("mining", 12),
    priority: 90,
    sources: ["locations", "mining"],
  },
  {
    id: "combat-12",
    stage: 0,
    area: "Unlocks",
    title: "Combat 12 for The End",
    why: "The End is the best early combat XP and sells Ender armor, which doubles its stats there.",
    how: "Fight in the Spider's Den and the graveyard, then zealots and endermen once you're in.",
    measure: skill("combat", 12),
    priority: 85,
    sources: ["locations", "ultimate"],
  },
  {
    id: "minions-15",
    stage: 0,
    area: "Account",
    title: "Craft 15 unique minions",
    why: "5, 15 and 30 unique crafts each add a minion slot. Minions keep earning while you are offline.",
    how: "Craft tier I of every minion you have the collection for. Each tier of each minion counts once.",
    measure: (s) => ({ current: Math.min(s.minions.uniqueCrafts, 15), target: 15, unit: "unique crafts" }),
    priority: 70,
    sources: ["minions"],
  },
  {
    id: "souls-100",
    stage: 0,
    area: "Account",
    title: "Collect 100 fairy souls",
    why: "Every 5 souls traded with Tia gives 10 SkyBlock XP, and some exchanges add backpack slots.",
    how: "Collect the Hub souls first, then each island as you unlock it. A fairy soul map or waypoint mod shows where they are.",
    measure: (s) => ({ current: Math.min(s.fairySouls, 100), target: 100, unit: "souls" }),
    priority: 50,
    sources: ["fairy"],
  },
  {
    id: "power-100",
    stage: 0,
    area: "Account",
    title: "Reach 100 Accessory Power",
    why: "Accessories give permanent stats for few coins. Older guides call this Magical Power.",
    how: "Buy every cheap common and uncommon talisman on the Auction House. Each unique accessory counts.",
    measure: power(100),
    priority: 60,
    ruleOfThumb: true,
    sources: ["accessories"],
  },

  {
    id: "fishing-5",
    stage: 0,
    area: "Unlocks",
    side: true,
    title: "Fishing 5 for the Backwater Bayou",
    why: "The Backwater Bayou is the first fishing island and where most early Fishing XP comes from.",
    how: "Fish anywhere with a basic rod. At Fishing 5, take the Ship Navigator to the Bayou.",
    measure: skill("fishing", 5),
    priority: 30,
    sources: ["bayou", "fishing"],
  },

  // ── Early-mid game ─────────────────────────────────────────────────────
  {
    id: "fishing-10",
    stage: 1,
    area: "Unlocks",
    side: true,
    title: "Fishing 10 for the Lotus Atoll",
    why: "The Lotus Atoll is the second fishing island, and its sea creatures give more Fishing XP.",
    how: "Fish in the Backwater Bayou. At Fishing 10, take the Ship Navigator to the Atoll.",
    measure: skill("fishing", 10),
    priority: 20,
    sources: ["atoll", "fishing"],
  },
  {
    id: "combat-15",
    stage: 1,
    area: "Unlocks",
    title: "Combat 15 to enter the Catacombs",
    why: "Most gear and coins after this point come from dungeons.",
    how: "Keep killing endermen in The End.",
    measure: skill("combat", 15),
    priority: 100,
    sources: ["catacombs"],
  },
  {
    id: "floor-1",
    stage: 1,
    area: "Dungeons",
    title: "Clear Catacombs floor 1",
    why: "Your first completion starts Catacombs XP and class levels.",
    how: "Run the Entrance until Catacombs 1, then join a floor 1 party through the Party Finder.",
    measure: floor(1),
    blockedBy: needSkill("combat", 15, "Combat"),
    priority: 90,
    sources: ["catacombs"],
  },
  {
    id: "floor-4",
    stage: 1,
    area: "Dungeons",
    title: "Clear Catacombs floor 4",
    why: "Floors 2, 3 and 4 open at Catacombs 3, 5 and 9. Floor 5 comes next and unlocks better armor.",
    how: "Zombie Soldier or Adaptive armor is enough. Play one class so its level keeps up with your Catacombs level.",
    measure: floor(4),
    blockedBy: needCata(9),
    priority: 60,
    sources: ["catacombs", "armor"],
  },
  {
    id: "cata-9",
    stage: 1,
    area: "Dungeons",
    title: "Reach Catacombs 9",
    why: "Catacombs 9 is the entry requirement for floor 4.",
    how: "Repeat the highest floor you can clear with an S rank.",
    measure: cata(9),
    blockedBy: needSkill("combat", 15, "Combat"),
    priority: 65,
    sources: ["catacombs"],
  },
  {
    id: "hotm-4",
    stage: 1,
    area: "Mining",
    title: "Heart of the Mountain tier 4",
    why: "Tier 4 opens the Crystal Hollows, where gemstones are mined.",
    how: "Do Dwarven Mines commissions. Each one gives HotM XP and powder.",
    measure: hotm(4),
    blockedBy: needSkill("mining", 12, "Mining"),
    priority: 80,
    sources: ["hotm"],
  },
  {
    id: "combat-22",
    stage: 1,
    area: "Unlocks",
    title: "Combat 22 for the Crimson Isle",
    why: "The Crimson Isle has Kuudra, faction reputation and the Blaze slayer.",
    how: "Zealots and dungeon runs both give Combat XP.",
    measure: skill("combat", 22),
    priority: 55,
    sources: ["locations"],
  },
  {
    id: "foraging-12",
    stage: 1,
    area: "Unlocks",
    title: "Foraging 12 for Galatea",
    why: "Galatea starts the Hunting skill and the Heart of the Forest tree.",
    how: "Work through The Park's zones in order. The boat to Galatea is in the last one.",
    measure: skill("foraging", 12),
    priority: 50,
    sources: ["galatea"],
  },
  {
    id: "rift",
    stage: 1,
    area: "Unlocks",
    title: "Enter the Rift",
    why: "The Rift is a separate dimension with its own accessories, the Vampire slayer and permanent rewards.",
    how: "At SkyBlock level 12, buy a Dimensional Infusion and use the Wizard Portal in the Hub.",
    measure: (s) => ({ current: s.rift.visited ? 1 : 0, target: 1, unit: "visit" }),
    blockedBy: (s) => (s.skyblockLevel < 12 ? "Needs SkyBlock level 12" : null),
    priority: 40,
    sources: ["rift", "levels"],
  },
  {
    id: "garden-5",
    stage: 1,
    area: "Skills",
    title: "Garden level 5",
    why: "The Garden is where you level Farming, and it earns coins at every stage.",
    how: "Talk to Sam on your Private Island at SkyBlock level 5, then serve visitors and hit crop milestones.",
    measure: (s) => ({ current: s.garden ? Math.min(s.garden.level, 5) : 0, target: 5, unit: "level" }),
    blockedBy: (s) => (s.skyblockLevel < 5 ? "Needs SkyBlock level 5" : null),
    priority: 45,
    ruleOfThumb: true,
    sources: ["levels", "farming"],
  },
  {
    id: "sven-unlock",
    stage: 1,
    area: "Slayers",
    title: "Kill a tier 2 Tarantula Broodfather",
    why: "That kill unlocks the Sven Packmaster, the next slayer boss.",
    how: "Tier 2 needs Combat 5. Start quests with Maddox in the Hub tavern.",
    measure: slayerTier("spider", 2),
    priority: 58,
    sources: ["slayer"],
  },
  {
    id: "minions-30",
    stage: 1,
    area: "Account",
    title: "Craft 30 unique minions",
    why: "30 unique crafts adds another minion slot.",
    how: "Upgrade cheap minions through their low tiers. Each new tier counts as a unique craft.",
    measure: (s) => ({ current: Math.min(s.minions.uniqueCrafts, 30), target: 30, unit: "unique crafts" }),
    priority: 35,
    sources: ["minions"],
  },
  {
    id: "power-250",
    stage: 1,
    area: "Account",
    title: "Reach 250 Accessory Power",
    why: "Your power stone's stats grow with Accessory Power.",
    how: "Fill in rare and epic accessories and upgrade talismans to rings and artifacts.",
    measure: power(250),
    priority: 42,
    ruleOfThumb: true,
    sources: ["accessories"],
  },

  // ── Mid game ───────────────────────────────────────────────────────────
  {
    id: "floor-5",
    stage: 2,
    area: "Dungeons",
    title: "Clear Catacombs floor 5",
    why: "A floor 5 completion lets you wear Shadow Assassin armor, the standard mid-game set.",
    how: "Floor 5 opens at Catacombs 14.",
    measure: floor(5),
    blockedBy: needCata(14),
    priority: 100,
    sources: ["catacombs", "armor"],
  },
  {
    id: "cata-14",
    stage: 2,
    area: "Dungeons",
    title: "Reach Catacombs 14",
    why: "Catacombs 14 is the entry requirement for floor 5.",
    how: "Run floor 4, or pay for carries on higher floors, which give more XP.",
    measure: cata(14),
    priority: 95,
    sources: ["catacombs"],
  },
  {
    id: "floor-6",
    stage: 2,
    area: "Dungeons",
    title: "Clear Catacombs floor 6",
    why: "Floor 6 drops stronger gear and its runs earn coins.",
    how: "Floor 6 opens at Catacombs 19.",
    measure: floor(6),
    blockedBy: needCata(19),
    priority: 70,
    sources: ["catacombs"],
  },
  {
    id: "voidgloom-unlock",
    stage: 2,
    area: "Slayers",
    title: "Kill a tier 4 Sven Packmaster",
    why: "That kill unlocks the Voidgloom Seraph in The End.",
    how: "Tier 4 needs Combat 15 and the tier 3 kill first.",
    measure: slayerTier("wolf", 4),
    blockedBy: (s) => (s.slayers.spider.highestTierKilled < 2 ? "Kill a tier 2 Tarantula first" : null),
    priority: 80,
    sources: ["slayer"],
  },
  {
    id: "blaze-unlock",
    stage: 2,
    area: "Slayers",
    title: "Kill a tier 3 Voidgloom Seraph",
    why: "That kill unlocks the Inferno Demonlord on the Crimson Isle.",
    how: "Final Destination armor and a Voidedge Katana are the usual tier 3 setup.",
    measure: slayerTier("enderman", 3),
    blockedBy: (s) => (s.slayers.wolf.highestTierKilled < 4 ? "Kill a tier 4 Sven first" : null),
    priority: 60,
    sources: ["slayer"],
  },
  {
    id: "kuudra-basic",
    stage: 2,
    area: "Crimson Isle",
    title: "Beat Basic Kuudra",
    why: "Kuudra drops the Crimson, Aurora, Terror and Fervor sets used through the end game.",
    how: "Finish Elle's questline on the Crimson Isle to open the fight.",
    measure: kuudra(1),
    blockedBy: needSkill("combat", 22, "Combat"),
    priority: 65,
    sources: ["kuudra"],
  },
  {
    id: "hotm-6",
    stage: 2,
    area: "Mining",
    title: "Heart of the Mountain tier 6",
    why: "Tiers 5 and 6 unlock the Titanium drills and the Sorrow and Divan armor sets.",
    how: "Do commissions and Crystal Hollows nucleus runs.",
    measure: hotm(6),
    priority: 55,
    sources: ["hotm", "mining"],
  },
  {
    id: "farming-35",
    stage: 2,
    area: "Skills",
    title: "Farming 35",
    why: "Cropie, Squash and Fermento armor unlock at Farming 30, 35 and 40.",
    how: "Farm in the Garden and enter Jacob's contests for medals.",
    measure: skill("farming", 35),
    priority: 40,
    sources: ["farming"],
  },
  {
    id: "skill-avg-30",
    stage: 2,
    area: "Skills",
    title: "Skill average 30",
    why: "Skill levels are permanent stats and SkyBlock XP, and parties check them.",
    how: "Level your lowest skills first. Early levels need far less XP than late ones.",
    measure: (s) => ({ current: s.skillAverage, target: 30, unit: "average" }),
    priority: 45,
    ruleOfThumb: true,
    sources: ["ultimate"],
  },
  {
    id: "power-500",
    stage: 2,
    area: "Account",
    title: "Reach 500 Accessory Power",
    why: "At this stage accessories usually add more stats per coin than armor upgrades.",
    how: "Buy the missing epics and legendaries, then recombobulate the cheap ones.",
    measure: power(500),
    priority: 50,
    ruleOfThumb: true,
    sources: ["accessories"],
  },

  {
    id: "fishing-19",
    stage: 2,
    area: "Skills",
    side: true,
    title: "Fishing 19 for lava fishing",
    why: "Fishing 17 unlocks the Starter Lava Rod and Fishing 19 the Topaz Rod, which open lava fishing.",
    how: "The wiki's fastest routes are filling out The Fish Family at Coral, fishing the Lotus Atoll, and the Backwater Bayou.",
    measure: skill("fishing", 19),
    priority: 20,
    sources: ["fishing"],
  },

  // ── Late game ──────────────────────────────────────────────────────────
  {
    id: "fishing-27",
    stage: 3,
    area: "Skills",
    side: true,
    title: "Fishing 27 for the Magma Rod",
    why: "The wiki calls Fishing 27 the point where levelling speeds up: it unlocks the Magma Rod and the first lava sea creatures.",
    how: "Lava fish for Stridersurfers in the Moonglade Marsh, which works even with a Starter Lava Rod.",
    measure: skill("fishing", 27),
    priority: 20,
    sources: ["fishing"],
  },
  {
    id: "cata-24",
    stage: 3,
    area: "Dungeons",
    title: "Reach Catacombs 24",
    why: "Catacombs 24 opens floor 7 and Master Mode 1.",
    how: "Run floor 6. Parties usually ask for more than the minimum, so keep going past 24.",
    measure: cata(24),
    priority: 100,
    sources: ["catacombs"],
  },
  {
    id: "floor-7",
    stage: 3,
    area: "Dungeons",
    title: "Clear Catacombs floor 7",
    why: "Floor 7 drops Necron, Storm and Goldor armor and the Wither blades.",
    how: "Learn the terminal and Necron phases before joining public parties.",
    measure: floor(7),
    blockedBy: needCata(24),
    priority: 95,
    sources: ["catacombs", "armor"],
  },
  {
    id: "hotm-7",
    stage: 3,
    area: "Mining",
    title: "Heart of the Mountain tier 7",
    why: "Tier 7 opens the Glacite Tunnels and mineshafts.",
    how: "You'll also need a Breaking Power 9 tool and Dulin's quest at the Dwarven Base Camp.",
    measure: hotm(7),
    priority: 70,
    sources: ["glacite", "hotm"],
  },
  {
    id: "combat-25",
    stage: 3,
    area: "Slayers",
    title: "Combat 25",
    why: "Tier 5 slayer bosses need Combat 25 and slayer level 7 of that type.",
    how: "Slayer quests and dungeon runs both give Combat XP.",
    measure: skill("combat", 25),
    priority: 60,
    sources: ["slayer"],
  },
  {
    id: "slayers-7",
    stage: 3,
    area: "Slayers",
    title: "Every combat slayer at level 7",
    why: "Level 7 unlocks tier 5 bosses and the best slayer gear.",
    how: "Level whichever slayer is lowest. Tier 4 bosses give the most XP per coin.",
    measure: lowestSlayer(COMBAT_SLAYERS, 7),
    priority: 65,
    sources: ["slayer"],
  },
  {
    id: "terminator",
    stage: 3,
    area: "Slayers",
    title: "Enderman Slayer 7",
    why: "Enderman Slayer 7 is the requirement for the Terminator, the end-game bow.",
    how: "Fight tier 4 Voidgloom in Necron or Crimson armor with an Atomsplit Katana.",
    measure: slayerLevel("enderman", 7),
    blockedBy: (s) => (s.slayers.wolf.highestTierKilled < 4 ? "Unlock Voidgloom first" : null),
    priority: 55,
    sources: ["ultimate"],
  },
  {
    id: "kuudra-fiery",
    stage: 3,
    area: "Crimson Isle",
    title: "Beat Fiery Kuudra",
    why: "Higher tiers drop higher-tier armor. Hot, Burning and Fiery need 1,000, 3,000 and 7,000 reputation.",
    how: "Do daily faction quests for reputation and clear each tier in order.",
    measure: kuudra(4),
    blockedBy: (s) => (s.crimsonIsle.kuudraTier < 1 ? "Beat Basic Kuudra first" : null),
    priority: 50,
    sources: ["kuudra"],
  },
  {
    id: "master-3",
    stage: 3,
    area: "Dungeons",
    title: "Clear Master Mode 3",
    why: "Master Mode gives much more Catacombs XP and its own drops.",
    how: "Master floors 1, 2 and 3 open at Catacombs 24, 26 and 28.",
    measure: master(3),
    blockedBy: needFloor(7),
    priority: 45,
    sources: ["catacombs"],
  },
  {
    id: "power-900",
    stage: 3,
    area: "Account",
    title: "Reach 900 Accessory Power",
    why: "Late-game damage guides assume you own most accessories and have recombobulated them.",
    how: "Finish the dungeon, slayer and Rift accessory lines.",
    measure: power(900),
    priority: 40,
    ruleOfThumb: true,
    sources: ["accessories"],
  },

  // ── End game ───────────────────────────────────────────────────────────
  {
    id: "master-7",
    stage: 4,
    area: "Dungeons",
    title: "Clear Master Mode 7",
    why: "Master Mode 7 is the hardest dungeon floor and gives the most Catacombs XP.",
    how: "Master floors 5, 6 and 7 open at Catacombs 32, 34 and 36. The mage guide suggests 1,600 Accessory Power by this point.",
    measure: master(7),
    blockedBy: needCata(36),
    priority: 100,
    sources: ["catacombs", "mage"],
  },
  {
    id: "cata-36",
    stage: 4,
    area: "Dungeons",
    title: "Reach Catacombs 36",
    why: "Catacombs 36 is the entry requirement for Master Mode 7.",
    how: "Run the highest Master Mode floor your party clears reliably.",
    measure: cata(36),
    priority: 90,
    sources: ["catacombs"],
  },
  {
    id: "kuudra-infernal",
    stage: 4,
    area: "Crimson Isle",
    title: "Beat Infernal Kuudra",
    why: "Infernal is the top Kuudra tier and the source of Infernal armor.",
    how: "You need 12,000 faction reputation and a Fiery clear.",
    measure: kuudra(5),
    blockedBy: (s) => (s.crimsonIsle.kuudraTier < 4 ? "Beat Fiery Kuudra first" : null),
    priority: 80,
    sources: ["kuudra"],
  },
  {
    id: "hotm-10",
    stage: 4,
    area: "Mining",
    title: "Heart of the Mountain tier 10",
    why: "Tier 10 unlocks the last perks in the tree.",
    how: "Glacite commissions and mineshafts give the most HotM XP.",
    measure: hotm(10),
    priority: 60,
    sources: ["hotm"],
  },
  {
    id: "slayers-9",
    stage: 4,
    area: "Slayers",
    title: "Every combat slayer at level 9",
    why: "Slayer levels give permanent stats, Magic Find and SkyBlock XP.",
    how: "Fight tier 5 bosses where a slayer has one, and tier 4 otherwise.",
    measure: lowestSlayer(COMBAT_SLAYERS, 9),
    priority: 55,
    sources: ["slayer"],
  },
  {
    id: "skill-avg-50",
    stage: 4,
    area: "Skills",
    title: "Skill average 50",
    why: "The last skill levels still give stats and SkyBlock XP.",
    how: "Farming goes past 50 with Jacob's contest medals. The other skills only need more XP.",
    measure: (s) => ({ current: s.skillAverage, target: 50, unit: "average" }),
    priority: 50,
    ruleOfThumb: true,
    sources: ["farming"],
  },
  {
    id: "power-1400",
    stage: 4,
    area: "Account",
    title: "Reach 1,400 Accessory Power",
    why: "Guides treat 1,400 as the end-game mark. Past it, each accessory costs far more.",
    how: "Recombobulate everything and finish the long accessory upgrade lines.",
    measure: power(1400),
    priority: 45,
    ruleOfThumb: true,
    sources: ["accessories", "mage"],
  },
];
