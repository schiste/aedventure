// The first journey is history. The player is walking the valley for the
// second time, alone. Waypoints on this map are authored, not GPS fixes.
import type { ChapterSnapshot } from "@aedventure/add-protocol"

type Text = readonly [english: string, french: string]
interface Stop {
  name: Text
  title: Text
  scene: Text
  hint: Text
}

export const BRESME_ROAD: readonly Stop[] = [
  {
    name: ["Bresme caves", "Grottes de la Bresme"],
    title: ["The last door", "La dernière porte"],
    scene: [
      "The latch falls behind you. In the fog you can just make out the ford and the ridge. Both are marked on the map.",
      "Le verrou retombe. Dans le brouillard, tu distingues à peine le gué et la crête. Les deux figurent sur la carte.",
    ],
    hint: ["Follow the drums", "Suivre les tambours"],
  },
  {
    name: ["The ford", "Le gué"],
    title: ["A river without sound", "Une rivière muette"],
    scene: [
      "Water boils white below the broken arch. You feel it through the stone. At the far bank the last beat from the caves leaves your feet.",
      "L’eau écume sous l’arche brisée. La pierre tremble sous tes pieds. Sur l’autre rive, tu perds le dernier battement des grottes.",
    ],
    hint: ["Follow the river", "Longer la rivière"],
  },
  {
    name: ["The ridge", "La crête"],
    title: ["The size of the Silence", "La taille du Silence"],
    scene: [
      "From here you can see the towers of Tours. A whole city. Julien used to bet you could hear it from this hill if the drums ever stopped.",
      "D’ici, tu vois les tours de Tours. Une ville entière. Julien pariait qu’on l’entendrait de cette colline si les tambours s’arrêtaient un jour.",
    ],
    hint: ["Look for Tours", "Chercher Tours"],
  },
  {
    name: ["The marker", "La borne"],
    title: ["Three names", "Trois noms"],
    scene: [
      "Marie drew three little boxes on the return sheet. You sit on the milestone, unfold the paper and put your thumb over the two empty ones.",
      "Marie a tracé trois cases sur la feuille de retour. Tu t’assieds sur la borne et poses le pouce sur les deux cases vides.",
    ],
    hint: ["Read the marks", "Lire les marques"],
  },
  {
    name: ["The mill", "Le moulin"],
    title: ["The wheel still turns", "La roue tourne encore"],
    scene: [
      "A strand of copper hums against your teeth. You coil it around your wrist. Back at the Studio it can carry a second voice.",
      "Un fil de cuivre vibre contre tes dents. Tu l’enroules autour de ton poignet. Au Studio, il portera une deuxième voix.",
    ],
    hint: ["+2 Chorus", "+2 Chœur"],
  },
  {
    name: ["The orchard", "Le verger"],
    title: ["Under the roots", "Sous les racines"],
    scene: [
      "The old cable runs under the apple trees. You tap its casing with a stone. Something uphill taps back. You keep the rhythm in your heel.",
      "Un vieux câble passe sous les pommiers. Tu frappes la gaine avec une pierre. Là-haut, ça répond. Ton talon garde la cadence.",
    ],
    hint: ["+3 Bassline", "+3 Basses"],
  },
  {
    name: ["Studio Echo", "Studio Echo"],
    title: ["Room for a drum", "La place d’un tambour"],
    scene: [
      "The door still sticks. Inside, a whole wall of records. You turn Marie’s return sheet over on the console and write the first name on a new drum rota.",
      "La porte coince toujours. Dedans, tout un mur de vinyles. Tu retournes la feuille de Marie. Sur le dos, tu inscris le premier nom d’une nouvelle relève.",
    ],
    hint: ["To the farm", "Vers la ferme"],
  },
  {
    name: ["The tower", "Le pylône"],
    title: ["A line through the trees", "Un trait dans les arbres"],
    scene: [
      "You climb three rusted rungs. From here the orchard and the Studio line up. You draw the tower on the sheet so someone else can find the way.",
      "Tu montes trois échelons rouillés. Le verger et le Studio s’alignent. Tu dessines le pylône sur la feuille pour les suivants.",
    ],
    hint: ["Find a sight line", "Viser la ferme"],
  },
  {
    name: ["Hollow lane", "Chemin creux"],
    title: ["Footprints", "Empreintes"],
    scene: [
      "Under the bank three sets of boot marks survive the rain. You can still pick out Marie’s crooked heel.",
      "Sous le talus, trois traces de bottes ont survécu à la pluie. Tu reconnais le talon de travers de Marie.",
    ],
    hint: ["Follow the prints", "Suivre les traces"],
  },
  {
    name: ["Cart track", "Les ornières"],
    title: ["Two deep ruts", "Deux sillons"],
    scene: [
      "A cart once carried records this way. You find a sliver of black vinyl in the mud.",
      "Une charrette transportait des disques par ici. Tu retrouves un éclat de vinyle noir dans la boue.",
    ],
    hint: ["Follow the ruts", "Suivre la piste"],
  },
  {
    name: ["The gate", "La barrière"],
    title: ["One hour left", "Encore une heure"],
    scene: [
      "You lift the latch. A worn path runs straight to the farm, and the light in its window holds steady.",
      "Tu soulèves le loquet. Un sentier usé mène droit à la ferme. La lumière à la fenêtre reste fixe.",
    ],
    hint: ["Lift the latch", "Lever le loquet"],
  },
  {
    name: ["The yard", "La cour"],
    title: ["In the dust", "Dans la poussière"],
    scene: [
      "You scuff a mark into the yard for the way back. A whole family’s shoes stand in a row by the door.",
      "Tu traces un repère pour le retour. Les chaussures de toute une famille sont alignées devant la porte.",
    ],
    hint: ["Cross the yard", "Traverser la cour"],
  },
  {
    name: ["Stone wall", "Le muret"],
    title: ["Windfalls", "Les pommes"],
    scene: [
      "A split apple rolls down the bank. Behind the wall you see the first row of trees.",
      "Une pomme fendue dévale le talus. Derrière le muret tu distingues la première rangée d’arbres.",
    ],
    hint: ["Look over", "Voir au-delà"],
  },
]

// Use first-journey objects once, before the next cycle can reset supplies.
export function crossingArrival(c: ChapterSnapshot): Text | undefined {
  const trip = c.crossing
  if (c.scene !== "arrival" || c.cycle !== 1 || !trip || trip.active || trip.direct) return
  const wire = trip.visited.includes(4)
  const beat = trip.visited.includes(5)
  if (wire && beat)
    return [
      "You tap the orchard rhythm on the mill’s copper wire. The Crystal taps back.",
      "Tu frappes le rythme du verger sur le fil de cuivre du moulin. Le Cristal répond.",
    ]
  if (wire)
    return [
      "The copper wire from the mill hums against the console. You tap twice. The Crystal taps back.",
      "Le fil de cuivre du moulin vibre sur la console. Tu frappes deux coups. Le Cristal répond.",
    ]
  if (beat)
    return [
      "Your heel remembers the orchard. You tap twice on the floorboards. The Crystal taps back.",
      "Ton talon se souvient du verger. Tu frappes deux coups sur le parquet. Le Cristal répond.",
    ]
}

// Both pages precede the second expedition. The family sketch promises
// neither an inhabited farm nor a surviving Crystal.
export const LINDQUIST = {
  title: ["The drums never stop", "Les tambours ne s’arrêtent jamais"],
  memory: [
    "Three hundred and eleven years after the Silence, the drums still protect two thousand of us under Bresme. Last time I went up, Julien and Marie came with me. Eight hours later I came back alone.",
    "Trois cent onze ans après le Silence, les tambours protègent encore deux mille personnes sous la Bresme. À ma dernière sortie, Julien et Marie m’accompagnaient. Huit heures plus tard, je suis rentré seul.",
  ],
  titleMap: ["The Lindquist map", "La carte des Lindquist"],
  instruction: [
    "The caves are full. If Studio Echo still stands, we might have a second home. Six red marks lead west from Bresme. One hour between each.",
    "Les grottes sont pleines. Si le Studio Echo tient encore, on pourrait y vivre. Depuis la Bresme, six marques rouges filent vers l’ouest. Une heure entre chaque marque.",
  ],
  fear: ["Scared of everything", "Peur de tout"],
  rule: ["Stay on marked roads until you reach the Studio.", "Reste sur les routes tracées jusqu’au Studio."],
} as const
