/**
 * A made-up mid-game profile in the raw Hypixel API shape. It runs through
 * the same parser as live data, so the site works without an API key.
 */
import type { GearData, OwnedItem } from "../skyblock/items";

export const DEMO_UUID = "00000000000000000000000000000001";
export const DEMO_NAME = "DemoSteve";

export const DEMO_PROFILES = [
  {
    profile_id: "demo-profile-1",
    cute_name: "Mango",
    selected: true,
    banking: { balance: 61_250_000 },
    members: {
      [DEMO_UUID]: {
        leveling: { experience: 11_840 },
        player_data: {
          experience: {
            SKILL_FARMING: 3_900_000,
            SKILL_MINING: 9_400_000,
            SKILL_COMBAT: 6_100_000,
            SKILL_FORAGING: 20_000,
            SKILL_FISHING: 1_150_000,
            SKILL_ENCHANTING: 14_500_000,
            SKILL_ALCHEMY: 5_200_000,
            SKILL_TAMING: 2_700_000,
            SKILL_CARPENTRY: 620_000,
            SKILL_HUNTING: 4_000,
            SKILL_RUNECRAFTING: 1_900,
            SKILL_SOCIAL: 3_100,
          },
          crafted_generators: Array.from({ length: 87 }, (_, i) => `DEMO_MINION_${i}`),
        },
        currencies: { coin_purse: 4_380_000 },
        profile: { bank_account: 0 },
        fairy_soul: { total_collected: 168 },
        accessory_bag_storage: { highest_magical_power: 412 },
        slayer: {
          slayer_bosses: {
            zombie: { xp: 21_500, boss_kills_tier_0: 4, boss_kills_tier_1: 6, boss_kills_tier_2: 30, boss_kills_tier_3: 38 },
            spider: { xp: 6_200, boss_kills_tier_0: 3, boss_kills_tier_1: 5, boss_kills_tier_2: 22, boss_kills_tier_3: 9 },
            wolf: { xp: 1_650, boss_kills_tier_0: 5, boss_kills_tier_1: 8, boss_kills_tier_2: 14 },
            enderman: { xp: 0 },
            blaze: { xp: 0 },
            vampire: { xp: 0 },
          },
        },
        dungeons: {
          dungeon_types: {
            catacombs: {
              experience: 71_000,
              tier_completions: { "0": 12, "1": 25, "2": 31, "3": 44, "4": 61, "5": 37, total: 210 },
            },
            master_catacombs: { tier_completions: {} },
          },
          player_classes: {
            healer: { experience: 2_100 },
            mage: { experience: 58_000 },
            berserk: { experience: 19_000 },
            archer: { experience: 7_400 },
            tank: { experience: 900 },
          },
        },
        skill_tree: { experience: { mining: 41_000 } },
        mining_core: {
          powder_mithril: 220_000,
          powder_spent_mithril: 1_200_000,
          powder_mithril_total: -40_000,
          powder_gemstone: 610_000,
        },
        nether_island_player_data: { kuudra_completed_tiers: {}, mages_reputation: 0, barbarians_reputation: 0 },
        player_stats: { rift: { visits: 6 } },
        rift: { gallery: { secured_trophies: [{ type: "wyldly_supreme" }] }, enigma: { found_souls: ["a", "b", "c"] }, dead_cats: { found_cats: ["first"] } },
        objectives: {
          rift_accessory_1: { status: "COMPLETE" },
          rift_boat_1: { status: "COMPLETE" },
          rift_enigma_original: { status: "COMPLETE" },
          rift_bughunter: { status: "ACTIVE" },
        },
        pets_data: {
          pets: [
            { type: "TIGER", tier: "EPIC", exp: 9_200_000, active: true },
            { type: "RABBIT", tier: "RARE", exp: 1_100_000, active: false },
            { type: "SILVERFISH", tier: "EPIC", exp: 4_000_000, active: false },
          ],
        },
        collection: { COBBLESTONE: 412_000, WHEAT: 96_000, MITHRIL_ORE: 188_000, ENDER_PEARL: 51_000 },
      },
    },
  },
] as Record<string, unknown>[];

export const DEMO_GARDEN = { garden_experience: 1_350 } as Record<string, unknown>;

const item = (id: string, name: string, place: OwnedItem["place"], extra: Partial<OwnedItem> = {}): OwnedItem => ({
  id,
  name,
  place,
  recombobulated: false,
  stars: null,
  reforge: null,
  hotPotatoBooks: 0,
  ...extra,
});

/** Demo gear is given already decoded; live profiles go through the NBT reader. */
export const DEMO_GEAR: GearData = {
  items: [
    item("STRONG_DRAGON_HELMET", "Strong Dragon Helmet", "worn", { reforge: "fierce", hotPotatoBooks: 10, stars: 5 }),
    item("STRONG_DRAGON_CHESTPLATE", "Strong Dragon Chestplate", "worn", { reforge: "fierce", hotPotatoBooks: 10, stars: 3 }),
    item("STRONG_DRAGON_LEGGINGS", "Strong Dragon Leggings", "worn", { reforge: "fierce", stars: 3 }),
    item("STRONG_DRAGON_BOOTS", "Strong Dragon Boots", "worn", { stars: 5, hotPotatoBooks: 10 }),
    item("ASPECT_OF_THE_END", "Aspect of the End", "inventory", { reforge: "sharp", hotPotatoBooks: 10 }),
    item("MITHRIL_DRILL_1", "Mithril Drill SX-R226", "inventory", { reforge: "fleet" }),
    item("END_HELMET", "Ender Helmet", "wardrobe"),
    item("END_CHESTPLATE", "Ender Chestplate", "wardrobe"),
    item("END_LEGGINGS", "Ender Leggings", "wardrobe"),
    item("END_BOOTS", "Ender Boots", "wardrobe"),
  ],
  accessories: {
    unique: 9,
    recombobulated: 1,
    owned: [
      { id: "WOLF_TALISMAN", name: "Wolf Talisman", recombobulated: false },
      { id: "CANDY_RING", name: "Candy Ring", recombobulated: false },
      { id: "FEATHER_ARTIFACT", name: "Feather Artifact", recombobulated: true },
      { id: "POTION_AFFINITY_TALISMAN", name: "Potion Affinity Talisman", recombobulated: false },
      { id: "INTIMIDATION_RING", name: "Intimidation Ring", recombobulated: false },
      { id: "SPEED_TALISMAN", name: "Speed Talisman", recombobulated: false },
      { id: "ZOMBIE_RING", name: "Zombie Ring", recombobulated: false },
      { id: "FARMING_TALISMAN", name: "Farming Talisman", recombobulated: false },
      { id: "VILLAGE_TALISMAN", name: "Village Affinity Talisman", recombobulated: false },
    ],
  },
};
