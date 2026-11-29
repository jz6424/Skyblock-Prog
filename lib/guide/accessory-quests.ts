/**
 * Accessories earned through a quest or a repeated trial, with the steps
 * from the wiki and where this player stands in them.
 *
 * Sources: the wiki's "Romero and Juliette", "Trials of Fire" and
 * "Trial of Blue Flames" pages. The wiki marks its Trials of Fire item
 * list and final-trial methods as possibly outdated.
 */

export interface QuestGuide {
  id: string;
  title: string;
  /** Where the player is, e.g. "You have Exquisite Ring of Love, step 8 of 10". */
  progress: string;
  /** What to do next, most specific first. */
  next: string[];
  /** General advice for the whole line. */
  tips: string[];
  done: boolean;
  source: { label: string; url: string };
}

/** Romero and Juliette: step n rewards WEDDING_RING_(n-1). */
const ROMERO: { where: string; bring: string }[] = [
  { where: "a cave in the Savanna Woodland (-456, 100, 30)", bring: "a Yellow Rock, mined from gold ore in a savanna cave without Silk Touch" },
  { where: "the Village, near Marco's hut (89, 75, 15)", bring: "a Poppy" },
  { where: "the Emerald Altar in the Graveyard (-118, 74, -171)", bring: "an Emerald" },
  { where: "the entrance of the Crimson Isle (-389, 94, -479)", bring: "an Enchanted Red Mushroom Block" },
  { where: "a wood platform on the Mountain, Ruins side (-54, 169, 73)", bring: "a Rabbit VI Potion brewed on a coffee base" },
  { where: "the Gold Mine, down by the campfire (-22, 35, -339)", bring: "an Enchanted Lava Bucket" },
  { where: "the treehouse with a red and white roof in the Wilderness (145, 112, 114)", bring: "nothing, but you need 1,291 Intelligence (1,391 max mana) when you talk to him" },
  { where: "the right side of the Colosseum, near the small pool (130, 68, 37)", bring: "an Emerald Blade. One donated to the Museum also counts" },
  { where: "a small house in the Mushroom Desert (297, 87, -562)", bring: "a Flower Minion" },
  { where: "right beside Juliette", bring: "a Tuxedo from Seymour. The cheap one costs 3M and you keep it" },
];

/** Trials of Fire: damage per second for trials I to XXX (80% damage, 20% true damage). */
const FIRE_DPS = [
  1, 6, 11, 21, 31, 46, 61, 81, 101, 126, 151, 201, 251, 326, 401, 501, 651, 851, 1101, 1401, 1751, 2151, 2601, 3101,
  3651, 4251, 4901, 5601, 6351, 7151,
];
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI", "XXII", "XXIII", "XXIV", "XXV", "XXVI", "XXVII", "XXVIII", "XXIX", "XXX"];

const WIKI = "https://hypixelskyblock.minecraft.wiki/w/";
const fmt = new Intl.NumberFormat("en");

/** Highest numbered id the player holds for a line like `WEDDING_RING_7`; -1 when none. */
function highest(owned: ReadonlyMap<string, string>, prefix: string): { n: number; name: string } {
  let best = { n: -1, name: "" };
  for (const [id, name] of owned) {
    if (!id.startsWith(prefix)) continue;
    const n = Number(id.slice(prefix.length));
    if (Number.isInteger(n) && n > best.n) best = { n, name };
  }
  return best;
}

function ringOfLove(owned: ReadonlyMap<string, string>): QuestGuide {
  const have = highest(owned, "WEDDING_RING_");
  const stepsDone = have.n + 1;
  const done = stepsDone >= ROMERO.length;
  const next: string[] = [];
  if (stepsDone === 0) next.push("Start by talking to Juliette in The Park. Romero does not appear until you do");
  if (!done) {
    const step = ROMERO[stepsDone];
    next.push(`Step ${stepsDone + 1} of 10: find Romero at ${step.where}`);
    next.push(`Bring him ${step.bring}`);
    next.push("He gives you a gift. Take it to Juliette in The Park for the next ring");
  }
  return {
    id: "ring-of-love",
    title: "Ring of Love",
    progress: done
      ? `You have the ${have.name}, the last version`
      : stepsDone === 0
        ? "You have not started Romero and Juliette's quest"
        : `You have the ${have.name}, step ${stepsDone} of 10`,
    next,
    tips: [
      "The quest needs Combat 22 to complete",
      "Items you hand over are used up, except the Tuxedo and the gear you wear for the Intelligence check",
      "Later steps ask for costly items, so the wiki suggests finishing in the late game",
    ],
    done,
    source: { label: "wiki: Romero and Juliette", url: `${WIKI}Romero_and_Juliette` },
  };
}

const FIRE_TIPS = [
  "You stand in the campfire for 10 seconds. If the damage per second is higher than your max health, you fail at once",
  "The fire deals 80% normal damage and 20% true damage, so Health, Defense and True Defense all help",
  "Failing costs nothing: you keep your coins and potion effects, so retry freely",
  "Healing during the 10 seconds counts. The wiki lists a Wand of Healing, a Power Orb, a Zombie Sword and Healing or Regeneration potions",
  "Helmets with Vitality help healing: Zombie's Heart, Crystallized Heart, Revived Heart or Reaper Mask",
  "A True Resistance potion and the True Protection enchantment add True Defense",
  "Useful pets: Blue Whale for Health, Mithril Golem or Wolf for True Defense",
];

function campfire(owned: ReadonlyMap<string, string>): QuestGuide {
  // CAMPFIRE_TALISMAN_n is the reward for clearing trial n + 1.
  const have = highest(owned, "CAMPFIRE_TALISMAN_");
  const cleared = have.n < 0 ? 0 : have.n + 1;
  const done = cleared >= 30;
  const next: string[] = [];
  if (cleared === 0) {
    next.push("Finish the A Helping Hand quest, then talk to Ryan in the Dark Thicket of The Park (-359, 102, -90)");
  }
  if (!done) {
    const dps = FIRE_DPS[cleared];
    next.push(
      `Trial ${ROMAN[cleared]} deals ${fmt.format(dps)} damage a second, ${fmt.format(dps * 10)} over the 10 seconds`,
    );
    next.push(`You need more than ${fmt.format(dps)} max health just to avoid failing at once`);
    if (cleared >= 20) {
      next.push("For the last trials the wiki's first method is Ancient-reforged Mastiff armor, an Ender Dragon or Legendary Blue Whale pet and a God Potion");
      next.push("Its second method is a Wither Cloak Sword with Ultimate Wise V to absorb most of the damage, with mana potions");
    }
    const upgrade = [
      [3, "160 Dark Oak Logs to upgrade Initiate to Adept"],
      [7, "1,064 Spruce Logs to upgrade Adept to Cultist"],
      [12, "100 Enchanted Acacia Logs to upgrade Cultist to Scion"],
      [20, "1,500 Enchanted Jungle Logs to upgrade Scion to God"],
    ].find(([at]) => at === cleared);
    if (upgrade) next.push(`The badge also needs ${upgrade[1]}`);
  }
  return {
    id: "campfire",
    title: "Campfire Badge (Trials of Fire)",
    progress: done
      ? `You have the ${have.name}, the last version`
      : cleared === 0
        ? "You have not started the Trials of Fire"
        : `You have the ${have.name}, with trial ${ROMAN[cleared - 1]} of XXX cleared`,
    next,
    tips: FIRE_TIPS,
    done,
    source: { label: "wiki: Trials of Fire", url: `${WIKI}Trials_of_Fire` },
  };
}

function soulCampfire(owned: ReadonlyMap<string, string>): QuestGuide {
  const have = highest(owned, "SOUL_CAMPFIRE_TALISMAN_");
  const cleared = have.n < 0 ? 0 : have.n + 1;
  const done = cleared >= 30;
  const next: string[] = [];
  if (!done) {
    next.push(
      cleared === 0
        ? "Talk to Brian in the South Reaches of Galatea to start. Galatea needs Foraging 12"
        : `Talk to Brian in the South Reaches of Galatea for trial ${ROMAN[cleared]}`,
    );
    next.push("Stand in the soul campfire for 10 seconds while the damage rises");
  }
  return {
    id: "soul-campfire",
    title: "Soul Campfire Badge (Trial of Blue Flames)",
    progress: done
      ? `You have the ${have.name}, the last version`
      : cleared === 0
        ? "You have not started the Trial of Blue Flames"
        : `You have the ${have.name}, with trial ${ROMAN[cleared - 1]} of XXX cleared`,
    next,
    tips: [
      "If the damage per second is higher than your max health, you fail at once",
      "The same survival gear as the Trials of Fire applies: Health, healing items and Vitality helmets",
      "Unlike the Trials of Fire, you can stay on a mount inside the soul campfire",
      "Badge upgrades cost Enchanted Fig Logs (64, then 256) and Enchanted Mangrove Logs (256, then 512)",
      "The damage values were rescaled in June 2026, so older videos show different numbers",
    ],
    done,
    source: { label: "wiki: Trial of Blue Flames", url: `${WIKI}Trial_of_Blue_Flames` },
  };
}

/** Quest guides for a player, unfinished ones first. `owned` maps accessory id to display name. */
export function buildQuestGuides(owned: ReadonlyMap<string, string>): QuestGuide[] {
  return [ringOfLove(owned), campfire(owned), soulCampfire(owned)].sort((a, b) => Number(a.done) - Number(b.done));
}

/** The guide an accessory id belongs to, if any. */
export function questFor(id: string): string | null {
  if (id.startsWith("WEDDING_RING_")) return "Ring of Love";
  if (id.startsWith("SOUL_CAMPFIRE_TALISMAN_")) return "Soul Campfire Badge";
  if (id.startsWith("CAMPFIRE_TALISMAN_")) return "Campfire Badge";
  return null;
}
