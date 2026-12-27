import { BRESME_ROAD, BRESME_ROUTE } from "./crossing"

// Proposed journal in Lindquist's hand. Elapsed times belong to the first
// expedition. The paper, gestures and field observations are authored colour.
// Only the second journey has a route supplied by the saved game.
type Copy = readonly [english: string, french: string]

export const CROSSING_LOG = {
  button: ["Journal", "Carnet"],
  close: ["Close journal", "Fermer le carnet"],
  title: ["Expedition journal", "Carnet d’expédition"],
  year: ["Lindquist · Year 311 after the Silence", "Lindquist · An 311 après le Silence"],
  first: ["The three of us", "À trois"],
  second: ["On my own", "En solitaire"],
  later: ["The tests", "Les examens"],
} as const

export const FIRST_EXPEDITION: readonly { time: string | null; note: Copy }[] = [
  {
    time: "0 h",
    note: [
      "Three names on the hourly roll at Bresme. My cousins Julien, 25, and Marie, 20. Then me, 22. Marie left room for us to sign back in.",
      "Trois noms sur la feuille d’appel de la Bresme. Un pointage par heure. Mes cousins Julien, 25 ans, et Marie, 20 ans. Puis moi, 22 ans. Marie a laissé de la place pour nos signatures au retour.",
    ],
  },
  {
    time: "1 h",
    note: [
      "Halfway. Julien had already picked out the first record he’d play.",
      "À mi-chemin. Julien avait déjà choisi le premier disque qu’il passerait.",
    ],
  },
  {
    time: "2 h",
    note: [
      "Julien felt dizzy and sick. At half past, Marie couldn’t work the buckle on her pack.",
      "Julien avait le vertige et la nausée. À deux heures et demie, Marie n’arrivait plus à défaire la boucle de son sac.",
    ],
  },
  {
    time: "3 h",
    note: [
      "Both down. I kept waiting for my legs to give way too.",
      "Tous les deux à terre. J’attendais que mes jambes lâchent aussi.",
    ],
  },
  {
    time: "3 h 45",
    note: [
      "Julien died. Marie died a few minutes later.",
      "Julien est mort. Marie est morte quelques minutes plus tard.",
    ],
  },
  {
    time: "4 h",
    note: [
      "Our deadline to be home. I found Studio Echo under the ivy. A Crystal. Shelves of records. Which one did he mean?",
      "On aurait dû être de retour. Sous le lierre, j’ai trouvé Studio Echo. Un Cristal. Des rayons de vinyles. Lequel voulait-il passer ?",
    ],
  },
  {
    time: "8 h",
    note: [
      "Back at the caves. One signature. I kept the sheet.",
      "Retour aux grottes. Une signature. J’ai gardé la feuille.",
    ],
  },
  {
    time: null,
    note: [
      "Twelve hours outside without symptoms. At eighteen I could still walk. They put my limit at twenty-four. Resilient. The council sent me back alone.",
      "Douze heures dehors sans symptômes. À dix-huit heures, je marchais encore. Limite estimée à vingt-quatre heures. Résilience confirmée. Le conseil m’a confié le retour au Studio, en solitaire.",
    ],
  },
]

// A second voice for visits already recorded on the map. The original
// expedition's times above never count toward the six hours of this walk.
export const SOLO_EXPEDITION: Readonly<Record<number, { place: Copy; note: Copy }>> = {
  0: {
    place: BRESME_ROAD[0].name,
    note: [
      "The drums came up through the soles of my boots. I knew who was on duty by the way the fourth beat dragged.",
      "Les tambours vibraient sous mes semelles. Au léger retard du quatrième temps, je savais qui était de garde.",
    ],
  },
  1: {
    place: BRESME_ROAD[1].name,
    note: [
      "I put a hand in the Bresme to feel how fast the water was going.",
      "J’ai plongé la main dans la Bresme pour sentir la force du courant.",
    ],
  },
  8: {
    place: BRESME_ROAD[8].name,
    note: [
      "I stepped over Marie’s tracks. I wanted them to last a little longer.",
      "J’ai enjambé les traces de Marie. Je voulais qu’elles restent encore un peu.",
    ],
  },
  3: {
    place: BRESME_ROAD[3].name,
    note: [
      "The pale dust on my thumb is the same tuffeau that gets in our sheets at home.",
      "La poussière claire sur mon pouce, c’est le même tuffeau qui se glisse dans nos draps à la maison.",
    ],
  },
  9: {
    place: BRESME_ROAD[9].name,
    note: [
      "Even on a piece of vinyl that small, you could see the grooves. I wondered what Julien would have played first.",
      "Même sur ce petit éclat de vinyle, on voyait les sillons. Quel disque Julien aurait-il passé en premier ?",
    ],
  },
  10: {
    place: BRESME_ROAD[10].name,
    note: [
      "I left the gate open. It felt good to think someone else might use it.",
      "J’ai laissé la barrière ouverte. Ça m’a fait du bien de penser que d’autres pourraient passer.",
    ],
  },
  6: {
    place: BRESME_ROAD[6].name,
    note: [
      "One name on the new drum rota, on the back of Marie’s sheet. I left room for more.",
      "Un nom sur le nouveau tableau de garde, au dos de la feuille de Marie. J’ai laissé de la place pour les suivants.",
    ],
  },
} satisfies Record<(typeof BRESME_ROUTE)[number], { place: Copy; note: Copy }>
