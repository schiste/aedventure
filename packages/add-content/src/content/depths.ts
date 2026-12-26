import type { DepthsGear, DepthsNote, DepthsRoute, DepthsTile, Depths } from "@aedventure/add-protocol"

type Line = [en: string, fr: string]
type Route = { title: Line; opening: Line; short: Line; prize: DepthsGear; clears: number }

export const DEPTHS_ROUTES: Record<DepthsRoute, Route> = {
  drift: {
    title: ["Shifting drift", "Galerie mouvante"],
    short: ["A new passage every visit", "Un tracé différent à chaque visite"],
    opening: [
      "Water slips through the limestone. Your fork answers from the other side of a wall.",
      "L’eau suinte à travers le tuffeau. Ton diapason résonne derrière une paroi.",
    ],
    prize: "mallet",
    clears: 0,
  },
  bells: {
    title: ["Bell foundry", "Fonderie des cloches"],
    short: ["The moulders’ route", "Le chemin des mouleurs"],
    opening: [
      "Each bell is cast around a letter. Someone wanted these words to outlast the Silence.",
      "Chaque cloche a été coulée autour d’une lettre. Ces mots devaient survivre au Silence.",
    ],
    prize: "cloak",
    clears: 1,
  },
  well: {
    title: ["The singing well", "Le puits qui chante"],
    short: ["Two banks, one crossing", "Deux rives, une traversée"],
    opening: [
      "In the water, a second Hero takes a step before you do. A pebble breaks the spell.",
      "Dans l’eau, ton reflet fait un pas avant toi. Un caillou rompt le charme.",
    ],
    prize: "flask",
    clears: 2,
  },
}

export const DEPTHS_RELICS: Record<DepthsGear, { name: Line; effect: Line }> = {
  mallet: { name: ["Brass mallet", "Maillet de cuivre"], effect: ["attack", "attaque"] },
  cloak: { name: ["Felt mantle", "Cape en feutre"], effect: ["armour", "armure"] },
  flask: { name: ["Reed flask", "Flasque de roseau"], effect: ["tonics", "toniques"] },
}

export const DEPTHS_TILES: Record<DepthsTile, Line> = {
  floor: ["Walk", "Marcher"],
  wall: ["Limestone", "Tuffeau"],
  fork: ["Tuning fork", "Diapason"],
  gate: ["Bell warden", "Gardien"],
  open: ["Open gate", "Porte ouverte"],
  cache: ["Cache", "Réserve"],
  spring: ["Spring", "Source"],
  trap: ["Snare", "Piège"],
  rat: ["Giant rat", "Rat géant"],
  bat: ["Cave bat", "Chauve-souris"],
}

export const DEPTHS_NOTES: Record<Exclude<DepthsNote, "arrive">, Line> = {
  fork: [
    "The fork hums in your palm. The warden is listening.",
    "Le diapason vibre dans ta paume. Le gardien écoute.",
  ],
  cache: ["A dry satchel. +2 memories and a tonic.", "Une besace au sec. +2 souvenirs et un tonique."],
  spring: ["Cold water. Recover up to 10 HP.", "Eau fraîche. Récupère jusqu’à 10 PV."],
  sound: ["One note traces every passage.", "Une note dessine chaque passage."],
  trap: ["A taut wire sings.", "Un fil tendu résonne."],
  ambush: ["The shadows move. You have the first beat.", "Les ombres bougent. À toi de jouer."],
  strike: ["Strike", "Frappe"],
  guard: ["Parry", "Parade"],
  burst: ["Crescendo", "Crescendo"],
  heal: ["The tonic restores up to 14 HP.", "Le tonique rend jusqu’à 14 PV."],
  kill: [
    "One last rustle. A memory slips into your pack.",
    "Un dernier frisson. Un souvenir rejoint ta besace.",
  ],
  clear: [
    "The warden bows. A chain pulls another bell up from the river.",
    "Le gardien s’incline. Une chaîne hisse une autre cloche hors de la rivière.",
  ],
  locked: ["The gate needs the tuning fork.", "Il te faut le diapason pour ouvrir la porte."],
}

export const DEPTHS_REPORT: Record<Depths["result"], Line> = {
  none: [
    "Below the Bresme caves a bell rings upstream. Follow its note through the flooded works and bring a piece of it back to the Studio.",
    "Sous les grottes de la Bresme, une cloche sonne en amont. Suis sa note dans les ateliers inondés et rapporte un fragment au Studio.",
  ],
  bank: ["You return with the bell’s song.", "Tu rapportes le chant de la cloche."],
  withdraw: [
    "You followed the rope home. The pack stayed behind.",
    "Tu as suivi la corde du retour. La besace est restée en bas.",
  ],
  defeat: [
    "The crew pulled you out. The current took your pack.",
    "L’équipe t’a repêché. Le courant a pris ta besace.",
  ],
  scar: [
    "You survived. The pack is lost. +1 Echo Scar.",
    "Tu as survécu. La besace est perdue. +1 cicatrice d’écho.",
  ],
}
