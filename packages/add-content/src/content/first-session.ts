import type { OpeningCommand } from "@aedventure/add-protocol"

type Passage = { title: [string, string]; line: [string, string] }

export const FIRST_SESSION: Record<OpeningCommand | "recruit" | "returning", Passage> = {
  investigate: {
    title: ["Lift the floorboard", "Soulever la latte"],
    line: [
      "You tap twice on a loose floorboard. After 311 years of Silence, something underneath taps back.",
      "Tu frappes deux coups sur une latte du parquet. Après 311 ans de Silence, quelque chose te répond sous tes pieds.",
    ],
  },
  explore: {
    title: ["Follow the wire", "Suivre le fil"],
    line: [
      "A copper wire runs into the yard. Someone tied a label to it. “Do not follow.” Finally, directions.",
      "Un fil de cuivre file dans la cour. Une étiquette dit « Ne pas suivre ». Enfin, des indications.",
    ],
  },
  returning: {
    title: ["Back to the Studio", "Retour au Studio"],
    line: [
      "You follow the wire back with a waterskin and a handful of green moss.",
      "Tu remontes le fil, une outre à la ceinture et une poignée de mousse verte à la main.",
    ],
  },
  clean: {
    title: ["Clear the moss", "Retirer la mousse"],
    line: [
      "The wire ends in a lump of moss. I tap it. Something hard underneath taps back.",
      "Le fil finit dans une boule de mousse. Je tapote dessus. Quelque chose de dur me répond.",
    ],
  },
  gatherStone: {
    title: ["Gather Stone", "Ramasser des pierres"],
    line: [
      "The Crystal hums on its own. Each drumbeat feeds the Bubble. That gives me time to salvage the fallen wall.",
      "Le Cristal vibre tout seul. Chaque coup de tambour étend la Bulle. Je peux aller récupérer les pierres du mur.",
    ],
  },
  restore: {
    title: ["Restore Studio Echo", "Restaurer le Studio Echo"],
    line: [
      "The Crystal keeps humming. I have enough stone for a roof. I’ve always wanted one of those.",
      "Le Cristal vibre encore. J’ai de quoi me faire un toit. J’en ai toujours rêvé.",
    ],
  },
  chorus: {
    title: ["Sing the Chorus", "Chanter le Chœur"],
    line: [
      "Your first note comes back twice. The Chorus powers the Studio. If it runs dry, the Bubble weakens.",
      "Ta première note résonne deux fois. Le Chœur alimente le Studio. S’il s’épuise, la Bulle faiblit.",
    ],
  },
  firePit: {
    title: ["Build the Fire Pit", "Construire le foyer"],
    line: [
      "Two voices answer from Bresme. You have beds for them. A fire in the yard will tell them this is a place to stay.",
      "Deux voix répondent de la Bresme. Tu as des lits pour elles. Un feu dans la cour leur dira qu’ici, on peut rester.",
    ],
  },
  vibes: {
    title: ["Tend the fire", "Entretenir le feu"],
    line: [
      "The fire gives off good Vibes. Feed it to draw the survivors closer. The embers keep giving warmth when you leave.",
      "Le feu dégage de bonnes ondes. Entretiens-le pour attirer les survivants. Les braises continuent de chauffer en ton absence.",
    ],
  },
  bass: {
    title: ["Play the Bassline", "Jouer les Basses"],
    line: [
      "Each beat stretches the Bubble farther along the road. Spend the Bassline too fast and the light retreats.",
      "Chaque battement étend la Bulle le long de la route. Si tu dépenses trop de Basses, la lumière recule.",
    ],
  },
  recruit: {
    title: ["Invite both survivors", "Inviter les deux survivants"],
    line: [
      "They can survive three hours in the Silence. I need to shelter the other half of the road.",
      "Ils tiendront trois heures dans le Silence. À moi de protéger l’autre moitié du chemin.",
    ],
  },
}
