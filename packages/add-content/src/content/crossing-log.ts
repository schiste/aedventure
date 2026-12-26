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
  shortcut: [
    "I folded the map here and went straight to the Studio.",
    "Ici, j’ai replié la carte pour filer droit au Studio.",
  ],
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

// Numeric keys follow the saved site IDs. A route may double back, stop
// early, or be absent altogether. These are memories, never item receipts.
export const SOLO_EXPEDITION: Record<number, { place: Copy; note: Copy }> = {
  0: {
    place: ["Bresme caves", "Grottes de la Bresme"],
    note: [
      "The drums came up through the soles of my boots. I knew who was on duty by the way the fourth beat dragged.",
      "Les tambours vibraient sous mes semelles. Au léger retard du quatrième temps, je savais qui était de garde.",
    ],
  },
  1: {
    place: ["The ford", "Le gué"],
    note: [
      "I put a hand in the Bresme to feel how fast the water was going.",
      "J’ai plongé la main dans la Bresme pour sentir la force du courant.",
    ],
  },
  2: {
    place: ["The ridge", "La crête"],
    note: [
      "From up here the fields look stitched together. Someone kept every hedge in its place for years.",
      "D’ici, les champs ont l’air cousus ensemble. Pendant des années, quelqu’un a entretenu chacune de ces haies.",
    ],
  },
  3: {
    place: ["The marker", "La borne"],
    note: [
      "The pale dust on my thumb is the same tuffeau that gets in our sheets at home.",
      "La poussière claire sur mon pouce, c’est le même tuffeau qui se glisse dans nos draps à la maison.",
    ],
  },
  4: {
    place: ["The mill", "Le moulin"],
    note: [
      "I ran a finger round the grooves of the millstone. Julien would have asked how big a needle it took.",
      "J’ai suivi du doigt les sillons de la meule. Julien aurait demandé quelle taille de diamant il fallait pour la lire.",
    ],
  },
  5: {
    place: ["The orchard", "Le verger"],
    note: [
      "I counted the trees to keep time. At home Marie took every other row of mushroom beds so we’d finish sooner.",
      "J’ai compté les arbres pour garder le rythme. Chez nous, à la champignonnière, Marie prenait un rang sur deux pour qu’on finisse plus vite.",
    ],
  },
  6: {
    place: ["Studio Echo", "Studio Echo"],
    note: [
      "One name on the new drum rota, on the back of Marie’s sheet. I left room for more.",
      "Un nom sur le nouveau tableau de garde, au dos de la feuille de Marie. J’ai laissé de la place pour les suivants.",
    ],
  },
  7: {
    place: ["The tower", "Le pylône"],
    note: [
      "I drew the tower in the margin. A line this tall ought to be easy to find on the way home.",
      "J’ai dessiné le pylône dans la marge. Un trait aussi haut, ça se repère de loin sur le chemin du retour.",
    ],
  },
}
