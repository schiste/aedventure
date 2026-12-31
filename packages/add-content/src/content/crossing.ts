// The first expedition is a memory. The playable journey is Lindquist's
// return to the Studio, alone. Rust decides when each step is available.
import type { CampaignSnapshot } from "@aedventure/add-protocol"

type Text = readonly [english: string, french: string]

export const GROTTO: {
  name: Text
  scene: Text
  leave: Text
  refusals: Text[]
} = {
  name: ["Bresme grotto", "Grotte de la Bresme"],
  scene: [
    "Two thousand of us under one roof of rock. The Council asked for a volunteer to make Studio Echo a second home. They’d already packed my lunch.",
    "Deux mille sous la même voûte. Le Conseil cherchait un volontaire pour faire du Studio Echo un second foyer. Mon casse-croûte était déjà prêt.",
  ],
  leave: ["Step into daylight", "Sortir au grand jour"],
  refusals: [
    [
      "I’m afraid I’ll lose someone else. I’ll stay on the road.",
      "J’ai peur de perdre encore quelqu’un. Je reste sur la route.",
    ],
    ["I promised the Council I’d reach Studio Echo.", "J’ai promis au Conseil d’atteindre le Studio Echo."],
    [
      "The Council needs a second home. I need a second pair of trousers.",
      "Le Conseil veut un deuxième foyer. Moi, un deuxième pantalon.",
    ],
    ["If I get lost, they’ll send someone after me.", "Si je me perds, on enverra quelqu’un à ma recherche."],
    [
      "That bush moved. The road and I have agreed to stay together.",
      "Ce buisson a bougé. La route et moi, on a décidé de rester ensemble.",
    ],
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
      "The drums fade. I unfold the Lindquist map. Six red marks to the Studio. My hands are shaking so hard I count eleven.",
      "Les tambours s’éloignent. Je déplie la carte des Lindquist. Six repères rouges jusqu’au Studio. Je tremble tellement que j’en compte onze.",
    ],
    hint: ["Leave Bresme", "Quitter la Bresme"],
  },
  1: {
    name: ["The ford", "Le gué"],
    title: ["A river without sound", "Une rivière muette"],
    scene: [
      "Last time, Julien stood waist-deep here and gave the sacred family greeting. “Coldenuff?” I’ve just answered “Yabetja” to a trout.",
      "La dernière fois, de l’eau jusqu’à la taille, Julien m’a lancé le salut sacré des Lindquist. « Coldenuff ? » Je viens de répondre « Yabetja » à une truite.",
    ],
    hint: ["Cross the ford", "Passer le gué"],
  },
  8: {
    name: ["Hollow lane", "Chemin creux"],
    title: ["Footprints", "Empreintes"],
    scene: [
      "Three sets of prints under the bank. Marie’s crooked heel. Julien’s two left boots. There was a whole meeting about letting him go like that.",
      "Trois pistes sous le talus. Le talon de travers de Marie. Les deux bottes gauches de Julien. On a tenu toute une réunion pour le laisser partir comme ça.",
    ],
    hint: ["Follow the prints", "Suivre les traces"],
  },
  3: {
    name: ["The marker", "La borne"],
    title: ["Three names", "Trois noms"],
    scene: [
      "The Silence took Julien first. Then Marie. Eight hours out and I came home fine. The doctors wrote “Resilient”. I wish they’d asked me.",
      "Le Silence a pris Julien, puis Marie. Huit heures dehors et je suis rentré en pleine forme. Les médecins ont écrit « Résilient ». J’aurais aimé qu’on me demande.",
    ],
    hint: ["Read the marker", "Lire la borne"],
  },
  9: {
    name: ["Cart track", "Les ornières"],
    title: ["A black sliver", "Un éclat noir"],
    scene: [
      "A chip of vinyl in the mud. Ten generations of Lindquists have prayed to hear lectromusic. I put it to my ear. I’ve got mud in my ear.",
      "Un éclat de vinyle dans la boue. Depuis dix générations, on prie chez nous pour entendre de la lectromusique. Je l’approche de mon oreille. J’ai de la boue dans l’oreille.",
    ],
    hint: ["Follow the ruts", "Suivre les ornières"],
  },
  10: {
    name: ["The gate", "La barrière"],
    title: ["One last mark", "Le dernier repère"],
    scene: [
      "I hold the gate for Marie. It takes me a moment. I prop it open with a stone. Two thousand people will need this road.",
      "Je tiens la barrière à Marie. Il me faut un moment. Je la cale avec une pierre. Deux mille personnes vont avoir besoin de cette route.",
    ],
    hint: ["Lift the latch", "Lever le loquet"],
  },
  6: {
    name: ["Studio Echo", "Studio Echo"],
    title: ["Room for a drum", "La place d’un tambour"],
    scene: [
      "The mist lifts. Studio Echo. The Crystal, the records, all here. “Coldenuff?” I ask. Two knocks under the floorboards. That’s exactly how Julien used to say yes.",
      "La brume se lève. Studio Echo. Le Cristal, les disques, tout y est. « Coldenuff ? » Deux coups sous le plancher. C’est comme ça que Julien disait oui.",
    ],
    hint: ["Reach Studio Echo", "Rejoindre le Studio Echo"],
  },
} satisfies Record<(typeof BRESME_ROUTE)[number], Stop>

export function crossingArrival(c: CampaignSnapshot): Text | undefined {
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
