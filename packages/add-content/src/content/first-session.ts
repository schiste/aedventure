import type { OpeningCommand } from "@aedventure/add-protocol"

type Passage = { title: [string, string]; line: [string, string] }

export const FIRST_SESSION: Record<OpeningCommand | "recruit" | "returning", Passage> = {
  investigate: {
    title: ["Investigate the base", "Examiner la base"],
    line: [
      "You tap twice on a loose floorboard. After 311 years of Silence, something underneath taps back.",
      "Tu frappes deux coups sur une latte du parquet. Après 311 ans de Silence, quelque chose te répond sous tes pieds.",
    ],
  },
  explore: {
    title: ["Explore the base", "Explorer la base"],
    line: [
      "A copper wire runs under the boards and out into the yard. Beyond the door, the Silence bites again.",
      "Un fil de cuivre passe sous les lattes et traverse la cour. Dehors, le Silence mord à nouveau.",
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
    title: ["Clear the Crystal", "Nettoyer le Cristal"],
    line: [
      "Moss chokes the Crystal. Free its lower edge and a faint Bassline will keep the Bubble alive even while you work elsewhere.",
      "La mousse étouffe le Cristal. Dégage sa base pour que les Basses entretiennent la Bulle même quand tu travailles ailleurs.",
    ],
  },
  gatherStone: {
    title: ["Gather Stone", "Ramasser des pierres"],
    line: [
      "The collapsed wall is full of good stone. Leave the drum for a while to carry it inside.",
      "Le mur écroulé regorge de pierres intactes. Laisse le tambour un instant pour les rentrer.",
    ],
  },
  restore: {
    title: ["Restore Studio Echo", "Restaurer le Studio Echo"],
    line: [
      "The stones fit. With a roof over the Crystal, the Studio can carry a voice and shelter the first survivors.",
      "Les pierres s’emboîtent. Un toit au-dessus du Cristal, et le Studio pourra porter une voix et abriter les premiers survivants.",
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
      "Three hours outside the Bubble they can survive. A fourth would kill them. Keep the first three hexes lit to bring them home.",
      "Ils peuvent passer trois heures hors de la Bulle. La quatrième leur serait fatale. Éclaire les trois premières cases pour les accueillir.",
    ],
  },
}
