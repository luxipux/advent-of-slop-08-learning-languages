// Every word here is documented Warcraft Orcish. Meanings and sources follow the "Orcish (language)" articles on
// Warcraft Wiki (warcraft.wiki.gg) and Wowpedia, plus the Warcraft II / III unit quote pages for who says what.
// Nothing is invented: where the lore gives no firm translation, `status` says so and `note` explains why.

/** official: translated by Blizzard material (games, novels, guides, developer tweets).
 *  uncertain: documented word, but the meaning is unconfirmed, partial or only from the non-canon RPG.
 *  fan: a community reading, not an official translation. */
export type Status = 'official' | 'uncertain' | 'fan';

export interface Entry {
  id: string;
  /** The Orcish word or phrase, in its usual in-game spelling. */
  orcish: string;
  /** Other spellings accepted when typing. */
  alts?: string[];
  /** Full meaning shown on cards. */
  meaning: string;
  /** Short, clean English used for answer options and word tiles. */
  short: string;
  /** Who says it, or where it appears. */
  context: string;
  /** Where the translation comes from, as cited by the wikis. */
  source: string;
  status: Status;
  note?: string;
  /** Words with the same group are too alike to be wrong options for each other (two greetings, say). */
  group?: string;
}

export interface Unit {
  id: string;
  title: string;
  blurb: string;
  icon: string;
  entries: Entry[];
}

export const UNITS: Unit[] = [
  {
    id: 'greetings',
    title: 'Greetings & Horde phrases',
    blurb: 'What every peon says before breakfast.',
    icon: '🪓',
    entries: [
      {
        id: 'zug-zug',
        group: 'ack',
        orcish: 'Zug zug',
        alts: ['Zug-zug'],
        meaning: 'Okay / will do (acknowledgement and agreement)',
        short: 'Okay, will do',
        context:
          'The peon and grunt acknowledgement in Warcraft II, still a grunt "yes" line in Warcraft III. The first thing any orc worker says.',
        source: "Horde Player's Guide p. 134; Quotes of Warcraft II & III",
        status: 'official',
      },
      {
        id: 'throm-ka',
        group: 'greeting',
        orcish: 'Throm-ka',
        alts: ["Throm'ka"],
        meaning: 'A greeting',
        short: 'Greetings',
        context: 'Used by Warlord Krogg and orcs in quests such as "The Farseer Awaits" and "Landfall".',
        source: 'Warcraft Wiki: Orcish (language), untranslated phrases',
        status: 'uncertain',
        note: 'Official sources only call it a greeting. The popular "Well met" comes from the non-canon Warcraft RPG.',
      },
      {
        id: 'aka-magosh',
        orcish: "Aka'magosh",
        meaning: 'A blessing on you and yours',
        short: 'A blessing on you and yours',
        context: 'An orc NPC greeting in World of Warcraft; also the name of a quest and said by Mogrin.',
        source: "Horde Player's Guide p. 134; WoW quests \"Aka'magosh\" and \"Weed Whacker\"",
        status: 'official',
      },
      {
        id: 'mok-rah',
        group: 'greeting',
        orcish: 'Mok-rah',
        meaning: 'A greeting (no literal translation)',
        short: 'Hello',
        context: 'Orc NPCs greet players with it in World of Warcraft. Spelling from the patch 5.4 sound files.',
        source: 'Warcraft Wiki: Orcish (language), untranslated phrases',
        status: 'uncertain',
        note: 'Known to be a greeting; its literal meaning was never given.',
      },
      {
        id: 'lok-tar',
        orcish: "Lok'tar!",
        alts: ['Lok-tar', 'Loktar'],
        meaning: 'Victory! (a war cry, also a greeting in combat)',
        short: 'Victory',
        context: 'Warcraft II peons and grunts say it to acknowledge orders; orcs shout it in battle.',
        source: "Horde Player's Guide p. 134",
        status: 'official',
        note: 'Games write Lok\'tar; books write Lok-tar, which the wiki calls the canonical spelling.',
      },
    ],
  },
  {
    id: 'battle',
    title: 'Battle cries',
    blurb: 'Shout these. Loudly. Preferably while charging.',
    icon: '⚔️',
    entries: [
      {
        id: 'lok-tar-ogar',
        orcish: "Lok'tar ogar!",
        alts: ['Lok-tar ogar'],
        meaning: 'Victory or death!',
        short: 'Victory or death',
        context: 'The Horde war cry, shouted by Thrall in the Battle for the Undercity.',
        source: "Horde Player's Guide p. 134; quest \"The Battle for the Undercity\"",
        status: 'official',
      },
      {
        id: 'lok-narash',
        orcish: 'Lok-Narash!',
        alts: ["Lok'narash"],
        meaning: 'To arms! / Arm yourselves!',
        short: 'To arms',
        context: 'A rallying cry in the story "A Good War", and the name of an orc ability.',
        source: '"A Good War" p. 59; Lok-Narash ability flavor text',
        status: 'official',
      },
      {
        id: 'gol-kosh',
        orcish: "Gol'kosh!",
        alts: ['Gol kosh'],
        meaning: 'By my axe! (an exclamation)',
        short: 'By my axe',
        context: 'An orcish oath, used in the novel "Bloodsworn".',
        source: "Horde Player's Guide p. 134; Bloodsworn p. 105",
        status: 'official',
      },
      {
        id: 'mok-thorin-ka',
        orcish: 'Mok-thorin ka!',
        meaning: 'Engage the enemy!',
        short: 'Engage the enemy',
        context: 'Shouted by Commander Kolurg in Northrend.',
        source: 'Loreology (Blizzard lore account) tweet',
        status: 'official',
        note: 'The cited tweet is now a dead link, so the translation cannot be re-checked.',
      },
      {
        id: 'kagh',
        orcish: 'Kagh!',
        meaning: 'Run!',
        short: 'Run',
        context: 'Shouted in the novel "Lord of the Clans".',
        source: "Horde Player's Guide p. 134; Lord of the Clans p. 138",
        status: 'official',
      },
    ],
  },
  {
    id: 'peons',
    title: 'Trade & peons',
    blurb: 'Taking orders, keeping promises, hauling gold.',
    icon: '⛏️',
    entries: [
      {
        id: 'dabu',
        group: 'ack',
        orcish: 'Dabu',
        meaning: 'Yes / I obey (agreement)',
        short: 'I obey',
        context: 'A "yes" line of Warcraft II peons and grunts and Warcraft III grunts; also heard in the quest "The Battle of Thunder Pass".',
        source: 'Warcraft Wiki: Orcish (language); Quotes of Warcraft II & III',
        status: 'uncertain',
        note: 'Appears to express agreement. "I obey" comes from the non-canon Warcraft RPG.',
      },
      {
        id: 'swobu',
        group: 'ack',
        orcish: 'Swobu',
        meaning: 'As you command (unconfirmed)',
        short: 'As you command',
        context: 'An acknowledgement of Warcraft II peons and grunts and Warcraft III grunts.',
        source: 'Quotes of Warcraft II & III',
        status: 'uncertain',
        note: 'Untranslated in canon; "As you command" is the non-canon Warcraft RPG reading.',
      },
      {
        id: 'lok-regar',
        group: 'ack',
        orcish: 'Lok-Regar',
        meaning: 'Ready for orders',
        short: 'Ready for orders',
        context: 'Flavor text of the Lok-Regar ability; what a worker says when idle.',
        source: 'Lok-Regar ability flavor text',
        status: 'official',
      },
      {
        id: 'bin-mog',
        orcish: "Bin mog g'thazag cha",
        alts: ['Bin mog gthazag cha'],
        meaning: 'I will protect you',
        short: 'I will protect you',
        context: 'Spoken in the novel "Lord of the Clans", Thrall\'s origin story.',
        source: 'Lord of the Clans p. 138',
        status: 'official',
      },
    ],
  },
  {
    id: 'taunts',
    title: 'Insults & taunts',
    blurb: 'For when the Alliance gets mouthy.',
    icon: '😤',
    entries: [
      {
        id: 'ur-gora',
        orcish: "Ur'gora",
        meaning: 'Not-honor (the worst insult an orc can use)',
        short: 'Not-honor',
        context: 'Appears in "Afterlives: Maldraxxus"; Christie Golden confirmed the meaning.',
        source: 'Afterlives: Maldraxxus; Christie Golden tweet',
        status: 'official',
      },
      {
        id: 'mak-gora',
        orcish: "Mak'gora",
        meaning: 'Duel of honor',
        short: 'Duel of honor',
        context: 'The ritual one-on-one duel; Thrall and Garrosh fought one in Cataclysm.',
        source: 'Loreology (Blizzard lore account) tweets',
        status: 'official',
      },
      {
        id: 'mak-rogahn',
        orcish: "Mak'rogahn",
        meaning: 'Duel of will',
        short: 'Duel of will',
        context: 'From the short story "Hellscream".',
        source: '"Hellscream" short story',
        status: 'official',
      },
      {
        id: 'dae-mon',
        orcish: "Dae'mon",
        meaning: 'Twisted soul (archaic) / demon',
        short: 'Twisted soul',
        context: 'Used in "Rise of the Horde" much like the draenei word man\'ari.',
        source: 'Rise of the Horde ch. 19; Sean Copeland tweet',
        status: 'uncertain',
        note: 'The cited developer tweet is a dead link, so part of this reading cannot be re-checked.',
      },
      {
        id: 'kek',
        orcish: 'Kek',
        meaning: '"lol" (fan reading)',
        short: 'lol',
        context: 'What Alliance players often see when a Horde player types "lol" through the language filter.',
        source: 'Warcraft Wiki: Orcish (language), fan-accepted vocabulary',
        status: 'fan',
        note: 'Not an official translation: several other three-letter words also come out as "kek".',
      },
    ],
  },
  {
    id: 'honor',
    title: 'Honor & clans',
    blurb: 'Rites, clans and the words orcs live by.',
    icon: '🛡️',
    entries: [
      {
        id: 'mag-har',
        orcish: "Mag'har",
        meaning: 'Uncorrupted',
        short: 'Uncorrupted',
        context: 'The name for orcs who never drank demon blood, like Garadar\'s Mag\'har in Nagrand.',
        source: 'Beyond the Dark Portal p. 355',
        status: 'official',
      },
      {
        id: 'om-gora',
        orcish: "Om'gora",
        meaning: 'Rite of honor',
        short: 'Rite of honor',
        context: 'From the quest "A People in Need of Healing" and the orc Heritage Armor.',
        source: 'Quest "A People in Need of Healing"; Blizzard news, Heritage Armor 2023',
        status: 'official',
      },
      {
        id: 'dra-gora',
        orcish: "Dra'gora",
        meaning: "Draenor's honor",
        short: "Draenor's honor",
        context: 'From the short story "Weapon in Hand".',
        source: '"Weapon in Hand"',
        status: 'official',
      },
      {
        id: 'am-osh',
        orcish: "Am'osh",
        meaning: 'A term of affection (no literal translation)',
        short: 'Dear one',
        context: 'What Aggralan calls Thrall in "Trials" and "Heartlands".',
        source: '"Trials"; "Heartlands" ch. 3-4',
        status: 'uncertain',
        note: 'Known only as a term of affection; "dear one" is our loose gloss, not a translation.',
      },
      {
        id: 'blood-thunder',
        orcish: "No'ku kil zil'nok ha tar",
        alts: ['Noku kil zilnok ha tar'],
        meaning: 'Blood and thunder, my son.',
        short: 'Blood and thunder my son',
        context: 'Varok Saurfang\'s farewell in his Battle for Azeroth outro (Alliance side).',
        source: "Varok Saurfang's outro cinematic",
        status: 'official',
      },
    ],
  },
  {
    id: 'homelands',
    title: 'Heroes & homelands',
    blurb: 'Names with meaning, places worth fighting for.',
    icon: '🏔️',
    entries: [
      {
        id: 'grommash',
        orcish: 'Grommash',
        meaning: "Giant's heart",
        short: "Giant's heart",
        context: 'The name of Grom Hellscream, on his monument in Ashenvale.',
        source: 'Monument to Grom Hellscream; quest "Honoring a Hero"',
        status: 'official',
      },
      {
        id: 'garrosh',
        orcish: 'Garrosh',
        meaning: "Warrior's heart",
        short: "Warrior's heart",
        context: 'The name of Garrosh Hellscream, son of Grom.',
        source: 'Micky Neilson and Sean Copeland tweets',
        status: 'official',
      },
      {
        id: 'dranosh',
        orcish: 'Dranosh',
        meaning: 'Heart of Draenor',
        short: 'Heart of Draenor',
        context: 'The name of Dranosh Saurfang, the Deathbringer of Icecrown.',
        source: 'Deathbringer Saurfang quotes',
        status: 'official',
      },
      {
        id: 'nagrand',
        orcish: 'Nagrand',
        meaning: 'Land of Winds',
        short: 'Land of winds',
        context: 'The grassland of Draenor, home of the Warsong and Mag\'har.',
        source: 'Rise of the Horde p. 21',
        status: 'official',
      },
      {
        id: 'oshu-gun',
        orcish: "Oshu'gun",
        meaning: 'Mountain of Spirits',
        short: 'Mountain of spirits',
        context: 'The crystal mountain in Nagrand where orcs speak with their ancestors.',
        source: 'Rise of the Horde p. 21; Chronicle Vol. 2 p. 55',
        status: 'official',
      },
      {
        id: 'wor-gol',
        orcish: "Wor'gol",
        meaning: 'Wolf Home',
        short: 'Wolf home',
        context: 'A Frostwolf home in Draenor, defended in the quest "Save Wolf Home".',
        source: 'Draka quotes; quests "Back to Bladespire Citadel", "Save Wolf Home"',
        status: 'official',
      },
      {
        id: 'lok-tra',
        orcish: "Lok'tra",
        meaning: 'A traditional song about a battle',
        short: 'Battle song',
        context: 'One of the orc song forms, alongside lok\'amon and lok\'vadnod.',
        source: 'Cycle of Hatred p. 34; Trials p. 26',
        status: 'official',
      },
    ],
  },
];

export const ALL_ENTRIES: Entry[] = UNITS.flatMap((unit) => unit.entries);

export const ENTRY_BY_ID: ReadonlyMap<string, Entry> = new Map(ALL_ENTRIES.map((entry) => [entry.id, entry]));

export const LESSONS_PER_UNIT = 3;
