// Proposed Studio Echo households and their petitions. The adjudicator in
// chapter/town.rs owns every outcome, price, limit and work report.
import type { TownBuilding, TownCost, TownStatus, TownTech } from "@aedventure/add-protocol"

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
  supplies: ["Packs", "Sacs"],
  notes: ["Notes", "Notes"],
  beds: ["Beds", "Lits"],
  trust: ["Trust", "Confiance"],
}
export const TOWN_UNITS: typeof TOWN_GOODS = {
  ...TOWN_GOODS,
  gears: ["Gear", "Rouage"],
  supplies: ["Pack", "Sac"],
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
      "Prépare les sacs de route avec 2 vivres et 1 rouage par quart.",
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
      "« Deux chaussettes par sac. Pour les couleurs, ils verront en chemin. »",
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
