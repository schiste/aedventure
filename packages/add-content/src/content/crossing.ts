// The first expedition is a memory. The playable journey is Lindquist's
// return to the Studio, alone. Rust decides when each step is available.
import type { ChapterSnapshot } from "@aedventure/add-protocol"

type Text = readonly [english: string, french: string]

export const GROTTO: {
  name: Text
  scene: Text
  leave: Text
  refusals: Text[]
} = {
  name: ["Bresme grotto", "Grotte de la Bresme"],
  scene: [
    "Each drumbeat shakes dust from the vault. Two thousand people, no room left. The Council sends you back to Studio Echo to build a second home.",
    "Les tambours font trembler la voûte. Deux mille vies à l’étroit. Le Conseil te renvoie au Studio Echo pour y fonder un second foyer.",
  ],
  leave: ["Step into daylight", "Sortir au grand jour"],
  refusals: [
    [
      "I’m afraid I’ll lose someone else. I’ll stay on the road.",
      "J’ai peur de perdre encore quelqu’un. Je reste sur la route.",
    ],
    ["I promised the Council I’d reach Studio Echo.", "J’ai promis au Conseil d’atteindre le Studio Echo."],
    ["I can’t spare an hour. They’re waiting for me.", "Je ne peux pas perdre une heure. On m’attend."],
    ["If I get lost, they’ll send someone after me.", "Si je me perds, on enverra quelqu’un à ma recherche."],
    ["I’ll follow the red marks. One at a time.", "Je vais suivre les repères rouges. Un à la fois."],
  ],
}

interface Stop {
  name: Text
  title: Text
  scene: Text
  hint: Text
}

// Numbers are permanent stop IDs. The order here is the one printed on the
// family map, from the threshold through the six marks on the road west.
export const BRESME_ROUTE = [0, 1, 8, 3, 9, 10, 6] as const
export const BRESME_ROAD: Readonly<Record<number, Stop>> = {
  0: {
    name: ["Cave mouth", "Sortie de la grotte"],
    title: ["Daylight", "Le jour"],
    scene: [
      "Daylight stings. The drums fade behind you. You clutch the Lindquist map to stop your hands shaking. One road west to Studio Echo.",
      "Le jour te brûle les yeux. Les tambours s’éloignent. Tes mains tremblent sur la carte des Lindquist. Une seule route vers le Studio Echo.",
    ],
    hint: ["Leave Bresme", "Quitter la Bresme"],
  },
  1: {
    name: ["The ford", "Le gué"],
    title: ["A river without sound", "Une rivière muette"],
    scene: [
      "White water, no roar. Last time your cousins took a hand each to steady you. The Silence took Julien first, then Marie.",
      "L’eau écume sans un bruit. Ici, tes cousins te tenaient chacun par la main. Le Silence a pris Julien, puis Marie.",
    ],
    hint: ["Cross the ford", "Passer le gué"],
  },
  8: {
    name: ["Hollow lane", "Chemin creux"],
    title: ["Footprints", "Empreintes"],
    scene: [
      "Under the bank, three sets of boot prints. You know Marie’s crooked heel. Eight hours out that day, and only your name on the return sheet.",
      "Sous le talus, trois traces de pas. Tu reconnais le talon de travers de Marie. Huit heures dehors ce jour-là. Un seul nom sur la feuille de retour.",
    ],
    hint: ["Follow the prints", "Suivre les traces"],
  },
  3: {
    name: ["The marker", "La borne"],
    title: ["Three names", "Trois noms"],
    scene: [
      "Halfway. The doctors called you Resilient. Twenty-four hours outside, they reckon. Your thumb covers the two empty boxes on Marie’s sheet.",
      "À mi-chemin. « Résilience », ont dit les médecins. Vingt-quatre heures dehors. Ton pouce cache les deux cases vides sur la feuille de Marie.",
    ],
    hint: ["Read the marker", "Lire la borne"],
  },
  9: {
    name: ["Cart track", "Les ornières"],
    title: ["A black sliver", "Un éclat noir"],
    scene: [
      "A sliver of vinyl glints in a rut. For ten generations the Lindquists have passed down Kaylee Jo’s promise. Music waits in these hills.",
      "Du vinyle brille dans une ornière. Depuis dix générations, les Lindquist répètent la promesse de Kaylee Jo. La musique attend dans ces collines.",
    ],
    hint: ["Follow the ruts", "Suivre les ornières"],
  },
  10: {
    name: ["The gate", "La barrière"],
    title: ["One last mark", "Le dernier repère"],
    scene: [
      "Cold iron under your palm. Beyond the gate, the road vanishes into mist. You lift the latch for everyone still sleeping underground.",
      "Le fer est froid sous ta paume. La route se perd dans la brume. Tu lèves le loquet pour tous ceux qui dorment encore sous terre.",
    ],
    hint: ["Lift the latch", "Lever le loquet"],
  },
  6: {
    name: ["Studio Echo", "Studio Echo"],
    title: ["Room for a drum", "La place d’un tambour"],
    scene: [
      "The mist lifts. Studio Echo, ivy over the door. Inside, a wall of records and the Crystal. You tap twice on a floorboard. It taps back.",
      "La brume se lève sur le Studio Echo. Du lierre à la porte. Dedans, un mur de vinyles et le Cristal. Tu frappes deux coups au sol. Il répond.",
    ],
    hint: ["Reach Studio Echo", "Rejoindre le Studio Echo"],
  },
} satisfies Record<(typeof BRESME_ROUTE)[number], Stop>

export function crossingArrival(c: ChapterSnapshot): Text | undefined {
  const trip = c.crossing
  if (c.scene === "arrival" && c.cycle === 1 && trip && !trip.active && trip.visited.includes(6))
    return BRESME_ROAD[6].scene
}

export const LINDQUIST = {
  title: ["The drums never stop", "Les tambours ne s’arrêtent jamais"],
  memory: [
    "Three hundred and eleven years after the Silence, the drums still protect two thousand of us under Bresme. Last time I went up, Julien and Marie came with me. Eight hours later I came back alone.",
    "Trois cent onze ans après le Silence, les tambours protègent encore deux mille personnes sous la Bresme. À ma dernière sortie, Julien et Marie m’accompagnaient. Huit heures plus tard, je suis rentré seul.",
  ],
  titleMap: ["The Lindquist map", "La carte des Lindquist"],
  instruction: [
    "Follow the six red marks west from Bresme to Studio Echo. Each mark is one hour’s walk.",
    "Suis les six repères rouges vers l’ouest, de la Bresme au Studio Echo. Une heure de marche par étape.",
  ],
  fear: ["Scared of everything", "Peur de tout"],
  rule: ["Stay on this road until you reach the Studio.", "Reste sur cette route jusqu’au Studio."],
} as const
