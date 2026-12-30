import type { DepthsGear } from "@aedventure/add-protocol"

// Lightweight pack labels. The expedition art and encounter scripts stay in the
// optional dungeon panel. The simulation owns the ranks, including after tuning.
export const CAVE_ITEMS = {
  "item.depths_shell": {
    name: ["Patrol shell", "Coquille de ronde"],
    detail: [
      "A patrol drum in miniature, carved in the shell beds at Doué. Equip for 1 more damage on a parry per rank.",
      "Un tambour de ronde miniature taillé dans les faluns de Doué. Équipe-le pour ajouter 1 dégât de parade par rang.",
    ],
  },
  "item.depths_whistle": {
    name: ["Keeper’s whistle", "Sifflet du soigneur"],
    detail: [
      "From a watch post near Beauval. The parrots have learnt to whistle it backwards. Equip to recover 3 HP per rank after each win.",
      "Trouvé à un poste de guet près de Beauval. Les perroquets savent le siffler à l’envers. Équipe-le pour récupérer 3 PV par rang après chaque victoire.",
    ],
  },
  "item.depths_ticket": {
    name: ["Hearing ticket", "Ticket d’audience"],
    detail: [
      "Issued by the Tribunal du Quai. My number came up two hundred years ago. Equip to add 1 memory per rank at every gate.",
      "Délivré par le Tribunal du Quai. Mon numéro est passé il y a deux cents ans. Équipe-le pour ajouter 1 souvenir par rang à chaque porte.",
    ],
  },
  "item.depths_cork": {
    name: ["Vintage cork", "Bouchon millésimé"],
    detail: [
      "From the Wine Cathedral. Every one of the two thousand bottles was empty. The cork is in excellent health. Equip in Bresme for 5 extra HP per rank.",
      "Cathédrale du vin. Deux mille bouteilles, toutes vides. Le bouchon, lui, se porte à merveille. Équipe-le à la Bresme pour gagner 5 PV par rang.",
    ],
  },
  "item.depths_spore": {
    name: ["Nightcap", "Chapeau de nuit"],
    detail: [
      "A cap from the Mushroom Garden. It glows when someone lies about liking mushrooms. Equip in Bresme to gain 1 focus per rank at the start of each fight.",
      "Un chapeau de la champignonnière. Il brille si on ment sur son amour des champignons. Équipe-le à la Bresme pour gagner 1 élan par rang à chaque début de combat.",
    ],
  },
  "item.depths_needle": {
    name: ["Diamond stylus", "Pointe de diamant"],
    detail: [
      "A spare from the workshop under Salle Piaf. Loud enough to summon a committee. Equip in Bresme for 4 extra Crescendo damage per rank.",
      "Une pointe de rechange de l’atelier sous la salle Piaf. Assez sonore pour convoquer une commission. Équipe-la à la Bresme pour ajouter 4 dégâts par rang au Crescendo.",
    ],
  },
  "item.depths_chalk": {
    name: ["Quarry chalk", "Craie des carriers"],
    detail: [
      "From Henri Marchand’s survey route. The marks lead around the forbidden chamber. Equip in Bresme to see one more stone along each passage per rank.",
      "Trouvée sur le tracé d’Henri Marchand. Les signes contournent la salle interdite. Équipe-la à la Bresme pour voir une dalle de plus par rang dans chaque couloir.",
    ],
  },
  "item.depths_muffler": {
    name: ["Felt earplugs", "Bouchons de feutre"],
    detail: [
      "Recovered outside the Echo Room. They also work at family meetings. Equip in Bresme to block 2 more damage per rank on parries and traps.",
      "Trouvés devant la salle de l’Écho. Efficaces aussi en famille. Équipe-les à la Bresme pour bloquer 2 dégâts de plus par rang sur les parades et les pièges.",
    ],
  },
} as const

export const CAVE_GEAR = {
  "item.depths_shell": "shell",
  "item.depths_whistle": "whistle",
  "item.depths_ticket": "ticket",
  "item.depths_cork": "cork",
  "item.depths_spore": "spore",
  "item.depths_needle": "needle",
  "item.depths_chalk": "chalk",
  "item.depths_muffler": "muffler",
} as const satisfies Record<keyof typeof CAVE_ITEMS, DepthsGear>
