import { hotmAt, skillAt, type MoneyMethod } from "./money-types";

/** When the figures below were last gathered. */
export const MONEY_DATA_DATE = "2026-11-28";

const WIKI_MINING = {
  label: "wiki Mining Guide",
  url: "https://hypixelskyblock.minecraft.wiki/w/Tutorial:Mining_Guide",
};

export const MONEY_METHODS: readonly MoneyMethod[] = [
  {
    id: "quartz-mining",
    name: "Quartz mining on the Crimson Isle",
    stage: 3,
    kind: "active",
    rate: [30, 40],
    setup: [60, 200],
    confidence: "medium",
    what: "Circle three Quartz veins on the Crimson Isle and sell the Quartz on the Bazaar.",
    requires: [skillAt("combat", 22, "Combat"), hotmAt(5)],
    buildUp: [
      "Reach Combat 22 for the Crimson Isle",
      "Raise a Scatha pet to level 100. Any rarity works, Epic or better is preferable",
      "Get any mining armor, Mineral Boots and a drill or Gemstone Gauntlet",
      "Circle the three veins near -436 57 -662, -419 57 -696 and -440 57 -687",
      "Kill the magma cubes on the veins, or push them off with an Aspect of the Dragons",
    ],
    caveat: "The wiki gives the rate and notes it depends on Bazaar prices. The setup cost is our estimate.",
    sources: [WIKI_MINING],
  },
  {
    id: "opal-mining",
    name: "Opal mining in the Smoldering Tomb",
    stage: 3,
    kind: "active",
    rate: [20, 30],
    setup: [60, 200],
    confidence: "medium",
    what: "Mine Opal gemstone veins in the Smoldering Tomb on the Crimson Isle.",
    requires: [skillAt("combat", 22, "Combat"), hotmAt(5)],
    buildUp: [
      "Reach Combat 22 for the Crimson Isle",
      "Raise a Scatha pet to level 100",
      "Get any mining armor and a drill or Gemstone Gauntlet that can break gemstones",
      "Follow an Opal route through the Smoldering Tomb",
    ],
    caveat: "The wiki gives the rate and notes it depends on Bazaar prices. The setup cost is our estimate.",
    sources: [WIKI_MINING],
  },
];
