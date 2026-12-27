// Proposed journal in Lindquist's hand. Elapsed times belong to the first
// expedition. The paper, gestures and field observations are authored colour.
// Only the second journey has a route supplied by the saved game.
type Copy = readonly [english: string, french: string]

export const CROSSING_LOG = {
  button: ["My diary", "Mon carnet"],
  close: ["Close journal", "Fermer le carnet"],
  title: ["Lindquist’s diary", "Carnet de Lindquist"],
  year: ["Lindquist · Year 311 after the Silence", "Lindquist · An 311 après le Silence"],
  first: ["The three of us", "À trois"],
  second: ["My journey", "Ma route"],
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
