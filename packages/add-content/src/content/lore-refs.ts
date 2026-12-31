// Authored content -> lore canon links. See docs/lore-engine-content-bricks.md.
//
// This is the one edge between the lore brick and the content brick, and it
// points in one direction only: content cites lore. Lore never cites content;
// the navigation back from a lore page is generated, not authored.
//
// These links are authoring metadata. They are deliberately *not* part of any
// content definition and are never code-generated into Rust, because the
// engine must be able to run without knowing that lore exists.
//
// A reference is a repository-relative path to a lore page, optionally with a
// `#anchor` naming a heading inside it. `npm run lore:refs:check` fails on a
// path or anchor that does not resolve, and reports both sides of the gap:
// content with no canon behind it, and canon the game cannot yet show.

export interface LoreRef {
  /** A stable content ID, as `npm run content:explain -- <id>` resolves it. */
  readonly contentId: string
  /** Repository-relative lore page, optionally `path.md#heading-anchor`. */
  readonly loreRef: string
  /** Why this link is true, when the mapping is not obvious from the names. */
  readonly note?: string
}

/**
 * Content families where an unlinked ID is worth reporting.
 *
 * Deliberately narrow. A resource, creature, structure, tile, station, item,
 * area or story beat is a thing the world has an opinion about, so a missing
 * link is a real gap. A UI element, flag or entity schema is machinery, and
 * demanding canon for it would only manufacture busywork.
 */
export const LORE_LINKED_FAMILIES: readonly string[] = [
  "area",
  "narrative_entity",
  "creature",
  "dungeon",
  "item",
  "recorder",
  "resource",
  "station",
  "story_beat",
  "structure",
  "tile",
]

export const LORE_REFS: readonly LoreRef[] = [
  {
    contentId: "rat",
    loreRef: "lore/locations/touraine/studio_echo.md#loose-pages-from-the-first-inspection",
    note: "The draft cable-duct report records a common rat sighting in poor light.",
  },
  {
    contentId: "giant_rat",
    loreRef: "lore/locations/touraine/studio_echo.md#loose-pages-from-the-first-inspection",
    note: "A disputed local name for a larger threat. The report leaves the species open.",
  },
  {
    contentId: "item.echo_shard",
    loreRef: "lore/locations/touraine/studio_echo.md#loose-pages-from-the-first-inspection",
    note: "The chip in the envelope suggests an acoustic experiment. Its composition remains uncertain.",
  },
  {
    contentId: "station.research_booth",
    loreRef: "lore/locations/touraine/studio_echo.md#loose-pages-from-the-first-inspection",
    note: "The proposed bench reuses the acoustic separation of the hillside rooms.",
  },
  {
    contentId: "tile.mountain_wall",
    loreRef: "lore/locations/touraine/les_grottes_de_la_bresme.md#natural-formation",
    note: "The classic terrain class abstracts an impassable rock face. The local cliffs are tuffeau limestone.",
  },
  {
    contentId: "entity.sleepless",
    loreRef: "lore/factions/sleepless_in_decibels/README.md",
    note: "The Telegram group the faction descends from.",
  },
  {
    contentId: "entity.sleepless.sounding_five",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/sounding_five/README.md",
    note: "The private channel that became the inner crew.",
  },
  {
    contentId: "entity.vell",
    loreRef: "lore/characters/sleepless_members/david_chen_tiredintoulouse.md",
  },
  {
    contentId: "entity.joren",
    loreRef: "lore/characters/sleepless_members/kaylee_lindquist_the_raver.md",
  },
  {
    contentId: "entity.decibella",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/private/naptimeinja_x_decibella/README.md",
    note: "Her voice is archived in the private channels; no standalone page yet.",
  },
  {
    contentId: "entity.cribrocker",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/private/cribrocker_x_decibella/README.md",
    note: "As above: the archives are the canon source for this handle.",
  },
  {
    contentId: "entity.naptimeninja",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/private/naptimeinja_x_cribrocker/README.md",
    note: "As above.",
  },
  {
    contentId: "structure.base",
    loreRef: "lore/locations/touraine/studio_echo.md",
    note: "Studio Echo is the Hero's Base settlement.",
  },
  {
    contentId: "tile.base_core",
    loreRef: "lore/locations/touraine/studio_echo.md#quick-reference",
  },
  {
    contentId: "structure.crystal_circle",
    loreRef: "lore/locations/touraine/studio_echo.md#the-crystal",
    note: "The crystal formation the Base is built around.",
  },
  {
    contentId: "structure.cave",
    loreRef: "lore/locations/touraine/les_grottes_de_la_bresme.md",
    note: "Les Grottes de la Bresme is the Survivors Cave.",
  },
  {
    contentId: "tile.survivor_cave",
    loreRef: "lore/locations/touraine/les_grottes_de_la_bresme.md#game-reference-data",
  },

  // Classic catalog. These sources identify the places, materials, terms
  // and scene premises. Exact odds, timing, layout and passages are adaptations.
  {
    contentId: "area.studio_grounds",
    loreRef: "lore/locations/touraine/studio_echo.md#the-property",
    note: "The classic local map adapts the farm and outbuildings. Its four rings describe game space.",
  },
  {
    contentId: "dungeon.studio",
    loreRef: "lore/locations/touraine/studio_echo.md#building-status",
    note: "The condition of Studio Echo informs the ruined and repaired interiors. Their room geometry is original.",
  },
  {
    contentId: "dungeon.survivor_cave",
    loreRef: "lore/locations/touraine/les_grottes_de_la_bresme.md#cave-system-layout",
    note: "The classic dungeon represents Bresme. Its compact floor plan adapts a much larger system of galleries.",
  },

  {
    contentId: "item.field_kit",
    loreRef: "lore/worldbuilding/prologue-before-the-surface.md#7-equipment-and-preparation",
    note: "An adaptation of basic medical supplies in the draft expedition list. Finding a kit in a Studio crate and its recovery value are game rules.",
  },
  {
    contentId: "item.ration",
    loreRef: "lore/worldbuilding/prologue-before-the-surface.md#7-equipment-and-preparation",
    note: "The portable ration adapts the expedition’s compact food. The survival gain and stack limit are tuning choices.",
  },
  {
    contentId: "item.scrap_metal",
    loreRef: "lore/locations/touraine/studio_echo.md#what-survived",
    note: "The Studio has salvageable copper and metal fittings. The classic loot table groups metal salvage into a single stack.",
  },

  {
    contentId: "resource.bassline",
    loreRef: "lore/locations/touraine/les_grottes_de_la_bresme.md#the-recruitment-corridor",
    note: "The route account explicitly ties Bassline generated at the Crystal Circle to Bubble expansion.",
  },
  {
    contentId: "resource.chorus",
    loreRef: "lore/naming_conventions.md#resources",
    note: "The middle musical tier stands for power and shared effort. The catalog sets its capacity and consumption.",
  },
  {
    contentId: "resource.harmonics",
    loreRef: "lore/naming_conventions.md#resources",
    note: "The advanced tier evokes mastery of overtones. Its production and bonuses belong to the simulation.",
  },
  {
    contentId: "resource.stone",
    loreRef: "lore/locations/touraine/README.md#tuffeau-limestone",
    note: "Touraine’s building stone provides a regional basis for the generic material pool.",
  },
  {
    contentId: "resource.vibes",
    loreRef: "lore/thesaurus.md#vibes",
    note: "The glossary connects settlement morale, bunk space, crowding and efficiency.",
  },
  {
    contentId: "resource.water",
    loreRef: "lore/locations/touraine/studio_echo.md#building-status",
    note: "The well house remains a critical water source. Other collection methods and stock limits are gameplay details.",
  },

  {
    contentId: "station.crystal_circle",
    loreRef: "lore/locations/touraine/les_grottes_de_la_bresme.md#the-recruitment-corridor",
    note: "The Crystal Circle produces the Bassline that opens the route to Bresme.",
  },
  {
    contentId: "station.fire_pit",
    loreRef: "lore/naming_conventions.md#things",
    note: "The building guide identifies the Fire Pit as a shared gathering place and sound source.",
  },
  {
    contentId: "station.mix_console",
    loreRef: "lore/naming_conventions.md#things",
    note: "The guide names a Mix Console for control and efficiency. The catalog supplies its tuning costs.",
  },
  {
    contentId: "station.resonance_chamber",
    loreRef: "lore/naming_conventions.md#things",
    note: "The building list assigns amplification to the Resonance Chamber. Chorus upkeep is a game rule.",
  },
  {
    contentId: "station.workshop",
    loreRef: "lore/locations/touraine/studio_echo.md#building-status",
    note: "The surviving equipment shed is a candidate for a workshop. Crafting and upgrades build on that possibility.",
  },

  {
    contentId: "story.beat.await_survivor_arrival",
    loreRef: "lore/locations/touraine/les_grottes_de_la_bresme.md#game-reference-data",
    note: "The cave dossier names this beat for a recruit in transit. Its timing belongs to the classic campaign.",
  },
  {
    contentId: "story.beat.build_fire_pit",
    loreRef: "lore/locations/touraine/les_grottes_de_la_bresme.md#game-reference-data",
    note: "The cave dossier makes a built Fire Pit a prerequisite for recruitment. The classic scene puts that condition into words.",
  },
  {
    contentId: "story.beat.enter_the_bubble",
    loreRef: "lore/thesaurus.md#the-bubble",
    note: "A Crystal shelters nearby ground. The sensations of crossing the boundary are the classic narrator’s interpretation.",
  },
  {
    contentId: "story.beat.explore_base",
    loreRef: "lore/locations/touraine/studio_echo.md#what-survived",
    note: "The list of surviving hand tools, pump and salvage informs the search that opens repairs and water collection.",
  },
  {
    contentId: "story.beat.first_glimpse",
    loreRef: "lore/locations/touraine/studio_echo.md#why-this-crystal-was-unclaimed",
    note: "The damaged exterior and first recognition of the site ground this scene. The ridge view and blue halo are original details.",
  },
  {
    contentId: "story.beat.first_recruit",
    loreRef: "lore/locations/touraine/les_grottes_de_la_bresme.md#game-reference-data",
    note: "The dossier explicitly names this first crew milestone. The classic beat does not fix the size of Chapter I’s first household.",
  },
  {
    contentId: "story.beat.hero_exposed",
    loreRef: "lore/thesaurus.md#resilients",
    note: "The Hero has an exceptional but finite tolerance for silence. Static is the classic warning cue.",
  },
  {
    contentId: "story.beat.investigate_base",
    loreRef: "lore/locations/touraine/studio_echo.md#building-status",
    note: "The damage survey distinguishes usable spaces from hazards. The classic first sweep adapts that assessment.",
  },
  {
    contentId: "story.beat.reach_survivor_cave",
    loreRef: "lore/locations/touraine/les_grottes_de_la_bresme.md#game-reference-data",
    note: "The dossier names this beat at the recruitment threshold. The Bubble can open the journey before it covers the cave itself.",
  },
  {
    contentId: "story.beat.restore_studio",
    loreRef: "lore/locations/touraine/studio_echo.md#settlement-development",
    note: "The settlement plan includes repairs to the first floor. The classic game turns those repairs into one milestone.",
  },
  {
    contentId: "story.beat.road_to_base",
    loreRef: "lore/locations/touraine/studio_echo.md#why-the-hero-came-here",
    note: "Family maps and stories lead to a deliberate search for the Studio. The classic road’s guiding hum is an adaptation.",
  },
  {
    contentId: "story.beat.stabilize_base",
    loreRef: "lore/locations/touraine/studio_echo.md#settlement-development",
    note: "Shelter, Crystal tending and wider protection lead to recruitment. The classic game condenses several phases.",
  },

  {
    contentId: "tile.plains_open",
    loreRef: "lore/worldbuilding/geography/README.md#sound-zones",
    note: "The zone guide describes exposed open plains. The tile models them with no shelter.",
  },
  {
    contentId: "tile.ridge_line",
    loreRef: "lore/locations/touraine/README.md#canon-hex-assignments",
    note: "Ridges are named terrain on the Touraine plateau. Chapter I keeps its own 3 km grid.",
  },
  {
    contentId: "tile.river_shallows",
    loreRef: "lore/locations/touraine/les_grottes_de_la_bresme.md#the-recruitment-corridor",
    note: "The Bresme valley offers low impedance. The shallow-water tile generalizes that property without asserting a ford at a specific place.",
  },
  {
    contentId: "tile.scrub_patch",
    loreRef: "lore/locations/README.md#key-routes",
    note: "The Plateau Road crosses Touraine scrub and forest. The shelter fraction is a game rule.",
  },

  // Each object carries a copy made for its investigation. Cite the idea
  // behind that copy. Neither the object nor its map cell is historical evidence.
  {
    contentId: "item.bel_air_stamp",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/01_january.md",
    note: "The stress-relief suggestion inspired the fictional family drum order under the stamp.",
  },
  {
    contentId: "item.ferry_token",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/01_january.md",
    note: "The crossing bill imagines what transporting the proposed drums would cost.",
  },
  {
    contentId: "item.tours_fork",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/01_january.md",
    note: "The fictional library slip turns the percussion advice into a loan.",
  },
  {
    contentId: "item.punch_pliers",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/01_january.md",
    note: "The ticket inspector’s label treats the proposed morale measure as luggage.",
  },
  {
    contentId: "item.pigeon_ring",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/01_january.md",
    note: "The pigeon carries a fictional copy of the advice about rhythm and isolation.",
  },
  {
    contentId: "item.champagne_cage",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/01_january.md",
    note: "The twisted wire holds an invented footnote about the reason for ordering drums.",
  },

  {
    contentId: "item.pinion",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/08_august.md",
    note: "The moving model illustrates the shelter advice about rock overhead.",
  },
  {
    contentId: "item.span_rule",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/08_august.md",
    note: "The ruler diagram imagines a builder applying the reported vertical clearance.",
  },
  {
    contentId: "item.seed_bag",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/08_august.md",
    note: "The gardener’s instructions adapt the suggested rock depth to the land above a bed.",
  },
  {
    contentId: "item.mirror",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/08_august.md",
    note: "The backwards tracing is a fictional way of reading the overhead-cover advice.",
  },
  {
    contentId: "item.bell_clapper",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/08_august.md",
    note: "The knotted cord translates a proposed shelter measurement into a counting aid.",
  },
  {
    contentId: "item.horseshoe",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/08_august.md",
    note: "The rejected tunnel plan illustrates the difference between gallery length and cover.",
  },

  {
    contentId: "item.fossil",
    loreRef: "lore/characters/sleepless_members/david_chen_tiredintoulouse.md#the-jean-claude-saga",
    note: "The biography supplies David’s complaint. A copy as fossil wrapping is a Campaign invention.",
  },
  {
    contentId: "item.keeper_key",
    loreRef: "lore/characters/sleepless_members/david_chen_tiredintoulouse.md#the-jean-claude-saga",
    note: "The tag refers to the Toulouse rooster. Its appearance at Beauval is fictional.",
  },
  {
    contentId: "item.tapestry_thread",
    loreRef: "lore/characters/sleepless_members/david_chen_tiredintoulouse.md#the-jean-claude-saga",
    note: "The embroidered alarm adapts the hour of Jean-Claude’s crowing.",
  },
  {
    contentId: "item.bells_ledger",
    loreRef: "lore/characters/sleepless_members/david_chen_tiredintoulouse.md#the-jean-claude-saga",
    note: "The noise ranking in Poitiers is an imagined afterlife for David’s grievance.",
  },
  {
    contentId: "item.twin_bowl",
    loreRef: "lore/characters/sleepless_members/david_chen_tiredintoulouse.md#the-jean-claude-saga",
    note: "The bowls depict the troubled neighbour and the rooster in the biography.",
  },
  {
    contentId: "item.double_key",
    loreRef: "lore/characters/sleepless_members/david_chen_tiredintoulouse.md#the-jean-claude-saga",
    note: "The boarding form is an invented consequence of Jean-Claude’s early starts.",
  },

  {
    contentId: "item.ship_bell",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/public_main/2026/06_june.md",
    note: "The invented complaint inside the bell recalls the festival accordion.",
  },
  {
    contentId: "item.rivet",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/public_main/2026/06_june.md",
    note: "A fictional poster places the sleepless infant beside the player.",
  },
  {
    contentId: "item.tide_table",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/public_main/2026/06_june.md",
    note: "The almanac clipping retells how parents found one another after the festival.",
  },
  {
    contentId: "item.plumb",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/public_main/2026/06_june.md",
    note: "The flyer turns the father’s tally of interruptions into a clue.",
  },
  {
    contentId: "item.beacon_prism",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/public_main/2026/06_june.md",
    note: "The writing seen through the prism adapts the original festival grievance.",
  },
  {
    contentId: "item.signal_box",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/public_main/2026/06_june.md",
    note: "An invented signal flag brings several parents’ complaints together.",
  },

  {
    contentId: "item.biscuit",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/06_june.md",
    note: "The biscuit tin hides an invented receipt for the anonymous supply gift.",
  },
  {
    contentId: "item.tidal_book",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/06_june.md",
    note: "The tide book recasts the anonymous payment as a harbour account.",
  },
  {
    contentId: "item.tile",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/06_june.md",
    note: "The charcoal rubbing imagines the missing donor information on a stone copy.",
  },
  {
    contentId: "item.train_ticket",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/06_june.md",
    note: "The train ticket imagines a discarded copy of the anonymous donation slip.",
  },
  {
    contentId: "item.manifest",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/06_june.md",
    note: "This source supports the unsigned gift beneath the manifest. The cargo and sewing sample are original fiction.",
  },
  {
    contentId: "item.needle_book",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/06_june.md",
    note: "The embroidery exercise reuses the donation mystery. The needle comparison is a later adaptation.",
  },

  {
    contentId: "item.lap_watch",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2034/09_september.md",
    note: "The watch case contains an imagined note about the new household.",
  },
  {
    contentId: "item.rose",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2034/09_september.md",
    note: "The blue glass uncovers a fictional copy of the September admission.",
  },
  {
    contentId: "item.spiral",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2034/09_september.md",
    note: "The model arranges the reported welcome in Lyon along a staircase.",
  },
  {
    contentId: "item.marshal",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2034/09_september.md",
    note: "An invented roll call records the family’s admission.",
  },
  {
    contentId: "item.wax_seal",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2034/09_september.md",
    note: "The seal suggests a formal document for the welcome described in September.",
  },
  {
    contentId: "item.platform_a",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2034/09_september.md",
    note: "The unsigned witness slip recalls the welcome. The pass and its Paris setting are Campaign details.",
  },

  // The narrator records a new impression of each printout. These references
  // date the prompts, without claiming an original sound recording survived.
  {
    contentId: "recorder.reed",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/public_main/2026/06_june.md",
    note: "The father’s interrupted festival night inspired the counted encores.",
  },
  {
    contentId: "recorder.bedtime",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/public_main/2027/04_april.md",
    note: "The call for quiet hours inspired an imagined interruption by a bird.",
  },
  {
    contentId: "recorder.prize",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/public_main/2033/10_october.md",
    note: "The quiet-prize joke inspired the traveller’s improvised applause.",
  },
  {
    contentId: "recorder.spore",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2033/08_august.md",
    note: "The mushroom manual inspires the extra page imagined by the traveller.",
  },
  {
    contentId: "recorder.clinic",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2033/01_january.md",
    note: "The veterinarian’s offer inspired the drawing on the first-aid tin.",
  },
  {
    contentId: "recorder.crank",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2033/03_march.md",
    note: "A hand-power proposal inspires a recording made while turning a crank.",
  },
  {
    contentId: "recorder.antenna",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/public_main/2026/11_november.md",
    note: "The early satellite discussion inspires the traveller’s attempt to listen.",
  },
  {
    contentId: "recorder.figures",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/public_main/2027/08_august.md",
    note: "A projected price prompts the traveller to count pocket change.",
  },
  {
    contentId: "recorder.picnic",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/06_june.md",
    note: "The anonymous supply gift and camping joke inspire the tent scene.",
  },
  {
    contentId: "recorder.supper",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/09_september.md",
    note: "The logistics discussion supplies the countries heard over imagined mess tins.",
  },
  {
    contentId: "recorder.grit",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/the_unplugged/2032/02_february.md",
    note: "Early cave advice inspired the boot-scraper aside. The later roof clues use a different month.",
  },
  {
    contentId: "recorder.june",
    loreRef: "lore/factions/sleepless_in_decibels/telegram_archives/channels/public_main/2034/06_june.md",
    note: "A festival farewell inspired the traveller’s recording of the present landscape.",
  },
]

export function loreRefForContentId(contentId: string): LoreRef | undefined {
  return LORE_REFS.find((entry) => entry.contentId === contentId)
}
