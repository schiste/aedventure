// Proposed Studio Echo households and their petitions. The adjudicator in
// campaign/town.rs owns every outcome, price, limit and work report.
import { TOWN_KEEPSAKES } from "./town-keepsakes"
import type {
  TownBuilding,
  TownCost,
  TownStatus,
  TownTech,
  TownCreed,
  TownPolitics,
  TownTrait,
  TownProject,
  TownTarget,
  TownDispatchHold,
  TownPostPrice,
  TownReturn,
} from "@aedventure/add-protocol"

type Copy = [en: string, fr: string]
interface Plan {
  title: Copy
  makes: keyof TownCost | "harmonics" | "beds"
  recipe: Copy
  partner: TownBuilding
}
export const TOWN_GOODS: Record<Plan["makes"] | "trust", Copy> = {
  bass: ["Bassline", "Basses"],
  chorus: ["Chorus", "Chœur"],
  harmonics: ["Harmonics", "Harmoniques"],
  food: ["Food", "Vivres"],
  scrap: ["Scrap", "Ferraille"],
  gears: ["Gears", "Rouages"],
  supplies: ["Packs", "Colis"],
  notes: ["Notes", "Notes"],
  beds: ["Beds", "Lits"],
  trust: ["Trust", "Confiance"],
}
export const TOWN_UNITS: typeof TOWN_GOODS = {
  ...TOWN_GOODS,
  gears: ["Gear", "Rouage"],
  supplies: ["Pack", "Colis"],
  notes: ["Note", "Note"],
  beds: ["Bed", "Lit"],
}
export const TOWN_PLANS: Record<TownBuilding, Plan> = {
  garden: {
    title: ["Roof garden", "Potager"],
    makes: "food",
    partner: "loft",
    recipe: [
      "Grows leeks in the old speaker cones. Feeds neighbours and supplies the depot.",
      "Des poireaux dans les vieux haut-parleurs. Nourrit le voisinage et approvisionne le dépôt.",
    ],
  },
  yard: {
    title: ["Salvage yard", "Recyclerie"],
    makes: "scrap",
    partner: "forge",
    recipe: [
      "Recovers metal for building, upgrades and the forge.",
      "Récupère du métal pour les chantiers, les améliorations et la forge.",
    ],
  },
  forge: {
    title: ["Forge", "Forge"],
    makes: "gears",
    partner: "yard",
    recipe: [
      "Uses 2 scrap each shift to cut gears for the depot and machines.",
      "Utilise 2 ferrailles par quart pour tailler les rouages du dépôt et des machines.",
    ],
  },
  depot: {
    title: ["Supply depot", "Dépôt"],
    makes: "supplies",
    partner: "forge",
    recipe: [
      "Packs road provisions using 2 food and 1 gear per shift.",
      "Prépare les colis de route avec 2 vivres et 1 rouage par quart.",
    ],
  },
  school: {
    title: ["Night school", "École du soir"],
    makes: "notes",
    partner: "belfry",
    recipe: [
      "Copies old scores into study notes for training and research.",
      "Recopie les partitions en notes pour la formation et la recherche.",
    ],
  },
  loft: {
    title: ["Bunkhouse", "Dortoir"],
    makes: "beds",
    partner: "garden",
    recipe: [
      "Adds beds while covered. Existing families stay if the Bubble recedes. No worker required.",
      "Ajoute des lits sous la Bulle. Les familles restent si elle recule. Sans personnel.",
    ],
  },
  belfry: {
    title: ["Bell tower", "Beffroi"],
    makes: "harmonics",
    partner: "school",
    recipe: [
      "The cracked bell lends Harmonics to the Crystal and strengthens the Bubble.",
      "La cloche fêlée fournit des Harmoniques au Cristal et renforce la Bulle.",
    ],
  },
}
export const TOWN_STATES: Record<TownStatus, Copy> = {
  empty: ["Open ground", "Terrain libre"],
  exposed: ["Outside the Bubble", "Hors de la Bulle"],
  paused: ["Paused", "En pause"],
  housing: ["Sheltered", "À l’abri"],
  vacant: ["Needs a worker", "Poste vacant"],
  resting: ["On break", "Au repos"],
  missing: ["Needs materials", "Manque de matières"],
  full: ["Stores full", "Réserves pleines"],
  running: ["Working", "En activité"],
}
export const TOWN_TECH: Record<TownTech, { title: Copy; description: Copy }> = {
  irrigation: {
    title: ["Rain harps", "Harpes de pluie"],
    description: [
      "+2 food per garden shift. Gutters strung like harps carry rain down from the roofs.",
      "+2 vivres par quart au potager. Les cordes des gouttières acheminent la pluie des toits.",
    ],
  },
  clockwork: {
    title: ["Clockwork", "Horlogerie"],
    description: [
      "Fit individual machines to work at half yield when staff rest or leave.",
      "Installe des machines qui tournent à demi-rendement quand le personnel se repose ou s’absente.",
    ],
  },
  apprenticeship: {
    title: ["Guild school", "Compagnonnage"],
    description: [
      "New arrivals start at skill 20. Masters can pass their craft to the next generation.",
      "Les recrues commencent à 20. Les maîtres peuvent transmettre leur métier à la génération suivante.",
    ],
  },
  reflectors: {
    title: ["Brass reflectors", "Réflecteurs en laiton"],
    description: [
      "Carry the first Bubble ring to every outer lot.",
      "Étends la couverture du premier anneau à toutes les parcelles.",
    ],
  },
}
export const TOWN_FAMILIES: { names: [string, string, string]; family: string; line: Copy }[] = [
  {
    names: ["Nève", "Elsa", "Paz"],
    family: "Moulins",
    line: [
      "“The onions do better when Jep sings. I wish I could say the same.”",
      "« Les oignons poussent mieux quand Jep chante. Moi, moins. »",
    ],
  },
  {
    names: ["Jep", "Yves", "Alba"],
    family: "Ravel",
    line: ["“A bent nail is a perfectly good hook.”", "« Un clou tordu, c’est un crochet tout neuf. »"],
  },
  {
    names: ["Rivet", "Cléo", "Tom"],
    family: "Borel",
    line: ["“My first hammer was a door knocker.”", "« Mon premier marteau, c’était un heurtoir. »"],
  },
  {
    names: ["Ada", "Miro", "Pia"],
    family: "Verrier",
    line: [
      "“Two socks per pack. They can argue about the colours on the road.”",
      "« Deux chaussettes par colis. Pour les couleurs, ils verront en chemin. »",
    ],
  },
  {
    names: ["Ténor", "Lina", "Côme"],
    family: "Vidal",
    line: [
      "“Every score has room in the margins.”",
      "« Il reste toujours de la place dans les marges d’une partition. »",
    ],
  },
  {
    names: ["Ros", "Téo", "Alma"],
    family: "Almada",
    line: ["“We tuned it by taking a chunk out of it.”", "« On l’a accordée en lui cassant un bout. »"],
  },
  {
    names: ["Lio", "Nico", "Elia"],
    family: "Cuivre",
    line: [
      "“Somebody has to teach the beans to climb.”",
      "« Il faut bien apprendre aux haricots à grimper. »",
    ],
  },
  {
    names: ["Mari", "Sofi", "Loïc"],
    family: "Dumas",
    line: [
      "“Watch for the colour of the dawn. Then strike.”",
      "« Attends la couleur de l’aube. Ensuite, frappe. »",
    ],
  },
]
export const TOWN_PETITIONS: {
  title: Copy
  text: Copy
  choices: [{ title: Copy; effect: Copy }, { title: Copy; effect: Copy }]
}[] = [
  {
    title: ["The long table", "La grande tablée"],
    text: [
      "The Ravel family has offered its workbench for supper. Someone will have to tell the smiths.",
      "Les Ravel proposent leur établi pour le souper. Il faudra prévenir les forgerons.",
    ],
    choices: [
      {
        title: ["Lay the table", "Mettre la table"],
        effect: ["+12 food and +15 trust.", "+12 vivres et +15 de confiance."],
      },
      {
        title: ["Keep the bench", "Garder l’établi"],
        effect: [
          "+1 output at forges and depots. Lose 10 trust.",
          "+1 à la forge et au dépôt. Perte de 10 de confiance.",
        ],
      },
    ],
  },
  {
    title: ["Writing on the walls", "Sur les murs"],
    text: [
      "There is one blackboard left in the valley. The teachers want it for old scores. The children want to take it apart.",
      "Il reste un tableau dans la vallée. L’école veut y copier les partitions. Les enfants veulent le démonter.",
    ],
    choices: [
      {
        title: ["Copy the scores", "Copier les partitions"],
        effect: ["+10 notes now and +1 per school shift.", "+10 notes et +1 par quart à l’école."],
      },
      {
        title: ["Learn by doing", "Apprendre en faisant"],
        effect: [
          "Everyone gains 10 skill. Shifts grant double skill.",
          "+10 en métier pour tous. Apprentissage doublé au travail.",
        ],
      },
    ],
  },
  {
    title: ["The second bell", "La seconde cloche"],
    text: [
      "The night shift made its own bell. They intend to hang it beyond the Studio and call their own hours.",
      "L’équipe de nuit a fondu sa cloche. Elle ira la suspendre au-delà du Studio pour sonner ses propres heures.",
    ],
    choices: [
      {
        title: ["Grant them a charter", "Accorder une charte"],
        effect: ["Gain an ally and 10 trust.", "Un allié et +10 de confiance."],
      },
      {
        title: ["Claim the bell", "Saisir la cloche"],
        effect: [
          "They rebel. Lose 15 trust. Only this choice adds 3 Harmonics per bell tower shift.",
          "Rébellion et perte de 15 de confiance. Seul ce choix rapporte 3 Harmoniques de plus par quart au beffroi.",
        ],
      },
    ],
  },
]

// Studio's neighbours remember the Unplugged around their own fire. These
// are new anecdotes. No record or needle leaves the original collection.
export const TOWN_CREEDS: Record<TownCreed, Copy> = {
  piaf: ["Piafist", "Piafiste"],
  brassens: ["Brassensiste", "Brassensiste"],
  trenet: ["Trenétiste", "Trenétiste"],
  brel: ["Breliste", "Bréliste"],
  lectromusic: ["Lectromusic", "Lectromusique"],
}
export const TOWN_POLITICS: Record<TownPolitics, Copy> = {
  opener: ["Openers", "Ouverture"],
  digger: ["Diggers", "Creuseurs"],
  earthbound: ["Earthbound", "Enracinés"],
  neutral: ["Unaffiliated", "Sans parti"],
  democrat: ["Democrats", "Démocrates"],
  traditionalist: ["Traditionalists", "Traditionalistes"],
}
export const TOWN_TRAITS: Record<TownTrait, { title: Copy; detail: Copy }> = {
  selection: {
    title: ["Survived Selection Day", "Rescapé de la Sélection"],
    detail: [
      "Last pick three times at eight. +20 on drills.",
      "À huit ans, trois fois le dernier choix. +20 en exercice.",
    ],
  },
  steady: {
    title: ["Steady hands", "Main sûre"],
    detail: [
      "Can thread a needle during a cave-in. +15 at the bench.",
      "Enfile une aiguille en plein éboulement. +15 à l’établi.",
    ],
  },
  pitch: {
    title: ["Perfect pitch", "Oreille absolue"],
    detail: [
      "The kettle is flat again. +15 on drills.",
      "La bouilloire chante encore trop bas. +15 en exercice.",
    ],
  },
  apology: {
    title: ["Apology veteran", "Excuses publiques"],
    detail: [
      "Made peace with all 47 days of it. +25 at the ballot.",
      "Quarante-sept jours à demander pardon. +25 au scrutin.",
    ],
  },
  service: {
    title: ["Service worker", "Prestataire de services"],
    detail: [
      "Filed a request for a shorter shovel. −15 at the bench.",
      "Réclame une pelle plus courte par écrit. −15 à l’établi.",
    ],
  },
  johnny: {
    title: ["Wrong about Johnny", "Tort sur Johnny"],
    detail: [
      "A nuanced view. Both camps object. −20 at the ballot.",
      "Un avis nuancé. Les deux camps s’y opposent. −20 au scrutin.",
    ],
  },
  arts: {
    title: ["Skips Mandatory Arts", "Sèche les arts obligatoires"],
    detail: [
      "Never sings on an empty stomach. Or a full one. −10 on drills.",
      "Ne chante jamais le ventre vide. Ni plein. −10 en exercice.",
    ],
  },
  lectured: {
    title: ["Survived The Lecture", "A survécu à la Leçon"],
    detail: [
      "Still flinches when someone clears their throat. −10 with the Martinet line.",
      "Sursaute au moindre raclement de gorge. −10 avec la lignée Martinet.",
    ],
  },
  essential: {
    title: ["Emergency essential", "Indispensable en crise"],
    detail: [
      "The Bouche curse. +50 on drills and −25 in peacetime.",
      "La malédiction des Bouche. +50 en exercice et −25 le reste du temps.",
    ],
  },
  owl: {
    title: ["Night owl", "Oiseau de nuit"],
    detail: [
      "Dawn is a breach of the peace. +15 at the bench, −10 on drills.",
      "L’aube est un trouble à l’ordre public. +15 à l’établi, −10 en exercice.",
    ],
  },
  debate: {
    title: ["Right of reply", "Droit de réponse"],
    detail: [
      "Still has the floor from last year. +25 at the ballot, −15 at the bench.",
      "A la parole depuis l’an dernier. +25 au scrutin, −15 à l’établi.",
    ],
  },
}

interface TownTale {
  title: Copy
  opening: Copy
  reward: Copy
  ending: Copy
  object: (typeof TOWN_KEEPSAKES)[keyof typeof TOWN_KEEPSAKES]
}
export const TOWN_TALES: Record<TownProject, TownTale> = {
  drill: {
    title: ["Blackout drill", "Exercice de panne"],
    opening: [
      "When the speakers died, Jérôme Bouche kept the beat by mouth for 58 minutes. How long could two neighbours last?",
      "Quand les enceintes ont lâché, Jérôme Bouche a tenu le rythme à la bouche pendant 58 minutes. Et deux voisins ?",
    ],
    reward: ["Up to 2 packs", "Jusqu’à 2 colis"],
    ending: [
      "We lasted eleven seconds. The kettle took the next fifty-seven minutes and forty-nine seconds. We gave it a whistle.",
      "On a tenu onze secondes. La bouilloire a assuré les cinquante-sept minutes et quarante-neuf secondes restantes. On lui a fait un sifflet.",
    ],
    object: TOWN_KEEPSAKES["item.bouche_whistle"],
  },
  stylus: {
    title: ["Needle bench", "Établi des pointes"],
    opening: [
      "The Guardian has seven spare needles. A practice tip for the Studio would let us make all our mistakes here.",
      "Le Gardien a sept pointes de rechange. Avec une pointe d’essai, on pourrait faire toutes nos bêtises ici, au Studio.",
    ],
    reward: ["Up to 2 gears and 3 notes", "Jusqu’à 2 rouages et 3 notes"],
    ending: [
      "We tried it on a tin lid. A faint crackle, then twelve minutes of preserved peas. Our first local pressing.",
      "On a essayé sur un couvercle. Un grésillement, puis douze minutes de petits pois en conserve. Notre premier pressage local.",
    ],
    object: TOWN_KEEPSAKES["item.needle_gauge"],
  },
  ballot: {
    title: ["Johnny ballot", "Scrutin Johnny"],
    opening: [
      "Is Johnny acceptable? The annual vote settles nothing. Ever. We need an urn, two slots and room for the ceremonial slaps.",
      "Johnny est-il acceptable ? Le vote annuel ne tranche jamais rien. Il nous faut une urne, deux fentes et de la place pour les gifles rituelles.",
    ],
    reward: ["1 memory", "1 souvenir"],
    ending: [
      "Unanimous again. Both sides won. On the way home, the people carrying the box asked why they couldn’t have their own village.",
      "Encore l’unanimité. Les deux camps ont gagné. Au retour, les porteurs de l’urne ont demandé pourquoi ils n’auraient pas leur propre village.",
    ],
    object: TOWN_KEEPSAKES["item.johnny_box"],
  },
}

// The marker and hollow lie on the walk the player has already made. The
// search parties have their own stories, not the Hero's arrival events.
interface ExpeditionStory {
  name: Copy
  premise: Copy
  yield: Copy
  returns: Copy[]
}
export const TOWN_EXPEDITIONS: Record<TownTarget, ExpeditionStory> = {
  local: {
    name: ["Studio sweep", "Abords du Studio"],
    premise: [
      "The Studio yard is six skips deep. Someone has labelled the top layer “tomorrow”.",
      "Dans la cour, six bennes se superposent. Sur celle du haut, quelqu’un a écrit « demain ».",
    ],
    yield: [
      "Stone, water, shards and wiring for your first listening post.",
      "Pierres, eau, éclats et câbles pour ton premier poste d’écoute.",
    ],
    returns: [
      [
        "Found a coil of copper under the stage. Its other end was still plugged into a toaster.",
        "Une bobine de cuivre sous la scène. L’autre bout était encore branché au grille-pain.",
      ],
      [
        "Three hundred empty bottles. One full one. Nobody has touched the full one.",
        "Trois cents bouteilles vides. Une pleine. Personne n’a touché à la pleine.",
      ],
      [
        "The label under the last paving slab said “This side up”. Someone owes us an apology.",
        "Sous la dernière dalle, il y avait écrit « haut ». Quelqu’un nous doit des excuses.",
      ],
    ],
  },
  watch: {
    name: ["Bresme road watch", "Guet sur la route de Bresme"],
    premise: [
      "At the halfway marker, a voice from the hollow is counting us back in. It starts at five.",
      "À la borne de mi-chemin, une voix dans le creux nous donne le départ. Elle commence à cinq.",
    ],
    yield: [
      "A lead, a map clue and the residue needed for the ruins. A wound can delay the return to work.",
      "Une piste, un indice sur la carte et le résidu pour les ruines. Une blessure peut retarder la reprise du travail.",
    ],
    returns: [
      [
        "A weatherproof list of all the people who needed to be indoors. The last name was ours.",
        "Une liste étanche des gens qui auraient dû rester à l’abri. On est tout en bas.",
      ],
      [
        "The stone points both ways. Someone scratched HOME on our side after we left.",
        "La borne indique les deux directions. Quelqu’un a gravé CHEZ NOUS de notre côté après notre départ.",
      ],
      [
        "We put our ear to the post. A small, furious voice asked us to move it.",
        "On a collé l’oreille au poteau. Une toute petite voix furieuse nous a priés de l’enlever.",
      ],
    ],
  },
  ruins: {
    name: ["Booth in the hollow", "La cabine du creux"],
    premise: [
      "A broken booth below the road is still on air. It broadcasts yesterday’s weather, accurately.",
      "Une cabine en ruine sous la route émet encore. Elle donne la météo d’hier, sans se tromper.",
    ],
    yield: [
      "More stone and rare materials, two clues and a lead. Risky. Expect one or two wounds and 60 s of rest per wound, or 30 s with a trained healer as guide.",
      "Plus de pierres et de matériaux rares, deux indices et une piste. Danger. Prévois une ou deux blessures et 60 s de repos par blessure, ou 30 s avec un guide formé aux soins.",
    ],
    returns: [
      [
        "The red light came on. Nobody spoke. For once the static sounded nervous.",
        "La lampe rouge s’est allumée. Personne n’a parlé. Pour une fois, les parasites avaient l’air nerveux.",
      ],
      [
        "A microphone under the rubble still had a sock on it. Ada has declared it part of a pair.",
        "Il restait une chaussette sur le micro sous les gravats. Ada affirme qu’elle va avec l’autre.",
      ],
      [
        "We found next Tuesday’s forecast. We’ve put it back until Wednesday.",
        "On a trouvé les prévisions de mardi prochain. On les a rangées jusqu’à mercredi.",
      ],
    ],
  },
}
export const TOWN_DISPATCH_HOLDS: Record<TownDispatchHold, Copy> = {
  exposure: ["Let the most exposed traveller recover or change the party.", "Laisse la personne la plus exposée récupérer ou change le groupe."],
  crew: ["Wait for the Crystal crew to return.", "Attends le retour de l’équipe du Cristal."],
  slots: [
    "No free route. Clockwork opens a second slot.",
    "Aucune place. L’Horlogerie en ouvre une deuxième.",
  ],
  packs: [
    "Prepare more packs at the depot or in stores.",
    "Prépare des colis au dépôt ou dans les réserves.",
  ],
  post: ["Build a listening post first.", "Installe d’abord un poste d’écoute."],
  cover: ["Restore a protected route from Studio Echo.", "Rétablis un trajet protégé depuis le Studio Echo."],
  power: ["The post needs Chorus to come back online.", "Le poste a besoin de Chœur pour redémarrer."],
  paused: ["Switch the listening post on.", "Rallume le poste d’écoute."],
  whistle: ["Finish a blackout drill at an evening gathering.", "Termine un exercice de panne en veillée."],
  clockwork: [
    "Research Clockwork and make a stylus gauge at a gathering.",
    "Étudie l’Horlogerie et fabrique un gabarit de pointe en veillée.",
  ],
  watch: ["Finish one watch on the Bresme road.", "Termine un guet sur la route de Bresme."],
  stores: [
    "Collect the missing goods. Leave 1 Chorus to switch on the post.",
    "Réunis les ressources manquantes. Garde 1 de Chœur pour allumer le poste.",
  ],
  timer: [
    "Too little time left. Upgrade the post or wait for it to expire.",
    "Il reste trop peu de temps. Renforce le poste ou attends son expiration.",
  ],
  busy: ["Crew already on the way.", "Équipe déjà en route."],
  fire: ["Restore Studio Echo and build the Fire Pit.", "Restaure le Studio Echo et construis le foyer."],
}
export const TOWN_RETURNS: Record<TownReturn, Copy> = {
  home: ["Mission complete", "Mission accomplie"],
  manual: ["Called back", "Rappel demandé"],
  cover: ["Recalled when the Bubble shrank", "Rappel au retrait de la Bulle"],
  power: ["Recalled when the signal died", "Rappel à la perte du signal"],
  expired: ["Recalled when the post expired", "Rappel à l’expiration du poste"],
}
export const TOWN_CARGO: Record<keyof TownPostPrice | "clues" | "dungeonLeads" | "vibes", Copy> = {
  supplies: TOWN_GOODS.supplies,
  gears: TOWN_GOODS.gears,
  notes: TOWN_GOODS.notes,
  chorus: TOWN_GOODS.chorus,
  stone: ["Stone", "Pierre"],
  water: ["Water", "Eau"],
  vibes: ["Vibes", "Ondes"],
  echoShards: ["Echo shards", "Éclats d’écho"],
  signalScrap: ["Wire", "Câble"],
  harmonicResidue: ["Residue", "Résidu"],
  clues: ["Clues", "Indices"],
  dungeonLeads: ["Leads", "Pistes"],
}

export * from "./town-crew-book"
export * from "./town-duets"
export * from "./town-stoppage"
export { REHEARSAL, RELAY_LETTERS } from "./town-learning"
