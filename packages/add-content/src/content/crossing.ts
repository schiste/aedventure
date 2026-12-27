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
      "The drums shelter two thousand under Bresme. The caves are full. The Council sends you back to Studio Echo to build a second home. Alone.",
      "Les tambours protègent deux mille vies. Les grottes sont pleines. Le Conseil te renvoie au Studio Echo pour y fonder un second foyer. En solitaire.",
    ],
    hint: ["Back to the drums", "Vers les tambours"],
  },
  {
    name: ["The ford", "Le gué"],
    title: ["A river without sound", "Une rivière muette"],
    scene: [
      "White water, no roar. Last time your cousins Julien and Marie took a hand each to steady you. Both died in the Silence before you reached the Studio.",
      "L’eau écume sans un bruit. Ici, tes cousins Julien et Marie te tenaient la main. Le Silence les a tués avant ton arrivée au Studio.",
    ],
    hint: ["Follow the river", "Longer la rivière"],
  },
  {
    name: ["The ridge", "La crête"],
    title: ["The towers of Tours", "Les tours de Tours"],
    scene: [
      "Julien bet you could hear Tours from here if the drums stopped. On your first expedition the Silence took both your cousins. Julien first, then Marie.",
      "Julien pariait qu’on entendrait Tours d’ici si les tambours cessaient. Lors de ta première expédition, le Silence a emporté tes deux cousins. Julien, puis Marie.",
    ],
    hint: ["Look for Tours", "Chercher Tours"],
  },
  {
    name: ["The marker", "La borne"],
    title: ["Three names", "Trois noms"],
    scene: [
      "You sit on the milestone. The doctors called you Resilient. Twenty-four hours outside, they reckon. You keep your thumb over the two empty boxes on Marie’s sheet.",
      "« Résilience », ont dit les médecins. Vingt-quatre heures dehors. Sur la borne, ton pouce cache les deux cases vides de la feuille de Marie.",
    ],
    hint: ["Read the marks", "Lire les marques"],
  },
  {
    name: ["The mill", "Le moulin"],
    title: ["The wheel still turns", "La roue tourne encore"],
    scene: [
      "Copper wire hums against your teeth. You coil it round your wrist. A second voice for the Crystal you found in the Studio.",
      "Un fil de cuivre vibre contre tes dents. Tu l’enroules à ton poignet. Une seconde voix pour le Cristal que tu as trouvé au Studio.",
    ],
    hint: ["+2 Chorus", "+2 Chœur"],
  },
  {
    name: ["The orchard", "Le verger"],
    title: ["Under the roots", "Sous les racines"],
    scene: [
      "You tap the cable under the apple trees. Something uphill taps back. Your heel keeps the rhythm. Could it protect a house the way the drums protect the caves?",
      "Tu frappes le câble sous les pommiers. Là-haut, ça répond. Ton talon garde le rythme. Pourrait-il protéger une maison comme les tambours protègent les grottes ?",
    ],
    hint: ["+3 Bassline", "+3 Basses"],
  },
  {
    name: ["Studio Echo", "Studio Echo"],
    title: ["Room for a drum", "La place d’un tambour"],
    scene: [
      "The door still sticks. Beyond it, the Crystal and a wall of records. You turn Marie’s sheet over and start a drum rota. One name. Room for more.",
      "La porte coince toujours. Derrière, le Cristal et un mur de vinyles. Au dos de la feuille de Marie, tu notes les tours de tambour. Un nom. De la place pour d’autres.",
    ],
    hint: ["To the farm", "Vers la ferme"],
  },
  {
    name: ["The tower", "Le pylône"],
    title: ["A line through the trees", "Un trait dans les arbres"],
    scene: [
      "From the third rung you can see the caves. When you came back alone after eight hours, you had to give your name twice to get in.",
      "Du troisième échelon, tu vois les grottes. À ton retour en solitaire après huit heures dehors, tu as dû répéter ton nom pour qu’on t’ouvre.",
    ],
    hint: ["Find a sight line", "Viser la ferme"],
  },
  {
    name: ["Hollow lane", "Chemin creux"],
    title: ["Footprints", "Empreintes"],
    scene: [
      "Three sets of prints under the bank. Marie’s crooked heel. You were due home in four hours. After eight you signed the return sheet alone.",
      "Trois traces de bottes sous le talus. Le talon de travers de Marie. Retour prévu sous quatre heures. Au bout de huit, une seule signature sur la feuille. La tienne.",
    ],
    hint: ["Follow the prints", "Suivre les traces"],
  },
  {
    name: ["Cart track", "Les ornières"],
    title: ["Two deep ruts", "Deux sillons"],
    scene: [
      "A black sliver in the rut. Vinyl. For ten generations the Lindquists kept Kaylee Jo’s promise that music waited in these hills. You’ve seen the shelves.",
      "Un éclat noir dans l’ornière. Du vinyle. Depuis dix générations, les Lindquist répètent la promesse de Kaylee Jo. La musique attend dans ces collines. Tu as vu les rayons de disques.",
    ],
    hint: ["Follow the ruts", "Suivre la piste"],
  },
  {
    name: ["The gate", "La barrière"],
    title: ["Counting windows", "Les fenêtres"],
    scene: [
      "The latch lifts. You count windows in the farmhouse. How many families could sleep here if you got the Crystal working?",
      "Le loquet se lève. Tu comptes les fenêtres de la ferme. Combien de familles pourraient dormir ici si tu remettais le Cristal en marche ?",
    ],
    hint: ["Lift the latch", "Lever le loquet"],
  },
  {
    name: ["The yard", "La cour"],
    title: ["In the dust", "Dans la poussière"],
    scene: [
      "Dust fills your boot prints. After the tests, a doctor wrote in the dust on the table. Resilient. Twenty-four hours outside instead of four.",
      "Tu traces du doigt ce que le médecin a écrit dans la poussière après les tests. Résilience. Vingt-quatre heures dehors au lieu de quatre.",
    ],
    hint: ["Cross the yard", "Traverser la cour"],
  },
  {
    name: ["Stone wall", "Le muret"],
    title: ["Windfalls", "Les pommes"],
    scene: [
      "An apple rolls off the wall. Beyond the trees, ivy hides the farmhouse where you found the Crystal. You can still see the gap you tore in it.",
      "Une pomme roule du muret. Derrière les arbres, le lierre cache la ferme où tu as trouvé le Cristal. Tu distingues encore la trouée que tu y as faite.",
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

// Written at the caves after the first expedition. The field journal
// records only the stops reached on the second, playable journey.
export const LINDQUIST = {
  title: ["The drums never stop", "Les tambours ne s’arrêtent jamais"],
  memory: [
    "Three hundred and eleven years after the Silence, the drums still protect two thousand of us under Bresme. Last time I went up, Julien and Marie came with me. Eight hours later I came back alone.",
    "Trois cent onze ans après le Silence, les tambours protègent encore deux mille personnes sous la Bresme. À ma dernière sortie, Julien et Marie m’accompagnaient. Huit heures plus tard, je suis rentré seul.",
  ],
  titleMap: ["The Lindquist map", "La carte des Lindquist"],
  instruction: [
    "Six red marks lead west from Bresme to Studio Echo, an hour apart. Dotted lines show side trails.",
    "Six repères rouges vers l’ouest, de la Bresme au Studio Echo. Une heure par étape. Les sentiers sont en pointillé.",
  ],
  fear: ["Scared of everything", "Peur de tout"],
  rule: ["Stay on marked roads until you reach the Studio.", "Reste sur les routes tracées jusqu’au Studio."],
} as const
