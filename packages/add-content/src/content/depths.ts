import { FRONTIER_WORLD } from "./frontier"
import type { DepthsGear, DepthsNote, DepthsRoute, DepthsTile, Depths } from "@aedventure/add-protocol"

import { CAVE_ITEMS } from "./depths-relics"
export { DEPTHS_SIGNS, DEPTHS_HITS } from "./depths-field"
export { WILD_ROOMS } from "./depths-wilderness"
export { BRESME_DUTIES } from "./depths-duties"
export { AIGUILLE } from "./depths-aiguille"

type Line = readonly [en: string, fr: string]
type Alcove = {
  story: Line
  use: Line
  spent: Line
  warden: Line
  clear: Line
}
type Site = {
  cell: number
  key: string
  name: Line
  lead: Line
  stake: Line
  location: Line
}
type Route = {
  site?: Site
  title: Line
  opening: Line
  short: Line
  prize: DepthsGear
  clears: number
  alcove?: Alcove
}

export const DEPTHS_ROUTES: Record<DepthsRoute, Route> = {
  faluns: {
    title: ["The burrowers", "Les fouisseurs"],
    short: ["Shadow leopard · 29 HP", "Léopard de l’Ombre · 29 PV"],
    opening: [
      "Twelve degrees all year. The lemurs click once to my left. Then behind me.",
      "Douze degrés toute l’année. Les lémuriens cliquettent à ma gauche. Puis derrière moi.",
    ],
    prize: "shell",
    clears: 0,
    site: {
      ...FRONTIER_WORLD.outposts.faluns,
      name: ["Shell in falun", "Coquillage du falun"],
      location: ["Doué-la-Fontaine", "Doué-la-Fontaine"],
      lead: [
        "The fossil fits the patrol map. Meerkats have tunnelled underneath it. Underneath the patrol, too.",
        "Le fossile s’emboîte dans le plan des rondes. Les suricates ont creusé sous le plan. Sous la patrouille aussi.",
      ],
      stake: [
        "High risk · Cave-ins cost 6 HP. Lure the leopard away with the patrol shell.",
        "Risque élevé · Un éboulement coûte 6 PV. La coquille de ronde peut éloigner le léopard.",
      ],
    },
    alcove: {
      story: [
        "Year 7. A drum drove the first leopard from Bresme. I tap the shell. Two eyes in the dark blink.",
        "An 7. Un tambour a chassé le premier léopard de la Bresme. Je frappe la coquille. Deux yeux clignent dans le noir.",
      ],
      use: ["Beat a warning · bypass this warden", "Sonner l’alarme · esquiver ce gardien"],
      spent: [
        "Two last blinks. The passage is clear. I still need the fork.",
        "Deux derniers clignements. Le passage est libre. La serrure demande toujours le diapason.",
      ],
      warden: ["Shadow leopard", "Léopard de l’Ombre"],
      clear: [
        "The patrol map ends here. The scratches in the stone keep going.",
        "Le plan des rondes s’arrête ici. Les griffures dans la pierre continuent.",
      ],
    },
  },
  beauval: {
    title: ["The watch post", "Le poste de guet"],
    short: ["Lion patrol · 32 HP", "Patrouille de lions · 32 PV"],
    opening: [
      "A parrot says hello. Another says it’s my turn to feed the pandas.",
      "Un perroquet me dit bonjour. Un autre dit que c’est à moi de nourrir les pandas.",
    ],
    prize: "whistle",
    clears: 0,
    site: {
      ...FRONTIER_WORLD.outposts.beauval,
      name: ["Keeper’s key", "Clé du soigneur"],
      location: ["Beauval · Perimeter", "Beauval · Lisière"],
      lead: [
        "The key opens the water tower. Beyond the fence, Asato’s descendants are watching us.",
        "La clé ouvre le château d’eau. Derrière le grillage, les descendants d’Asato nous guettent.",
      ],
      stake: [
        "Very high risk · Pandas hit for 8. The whistle delays each first hit.",
        "Risque très élevé · Pandas à 8 dégâts. Le sifflet annule la première attaque.",
      ],
    },
    alcove: {
      story: [
        "The keeper filed his whistle under “In case of visitors”. A very large panda has volunteered to visit.",
        "Le soigneur a classé son sifflet sous « En cas de visite ». Un très gros panda s’est porté volontaire.",
      ],
      use: [
        "Sound the recall · no first hit this run",
        "Sonner le rappel · annuler chaque première attaque de la descente",
      ],
      spent: [
        "They all stop to listen. One of the parrots answers in my voice.",
        "Tous s’arrêtent pour écouter. Un des perroquets répond avec ma voix.",
      ],
      warden: ["Lion patrol", "Patrouille de lions"],
      clear: [
        "From the tower I count twelve manes. The parrot counts thirteen. We leave.",
        "Du haut du château d’eau, je compte douze crinières. Le perroquet en compte treize. On s’en va.",
      ],
    },
  },
  quay: {
    title: ["The silent witness", "Le témoin muet"],
    short: ["Tribunal · 35 points", "Tribunal · 35 points"],
    opening: [
      "No weapons. No colours. No raised voices. My shoes are already under investigation.",
      "Ni armes ni insignes. Défense de hausser le ton. Mes chaussures font déjà l’objet d’une enquête.",
    ],
    prize: "ticket",
    clears: 0,
    site: {
      ...FRONTIER_WORLD.outposts.quay,
      name: ["Platform A pass", "Laissez-passer du quai A"],
      location: ["Le Carrefour · Paris", "Le Carrefour · Paris"],
      lead: [
        "Hearing on a stolen drum. The factions are keeping the Rhythm on one very tired table.",
        "Audience du tambour volé. Les factions entretiennent le Rythme sur une table très fatiguée.",
      ],
      stake: [
        "High stakes · No weapons. Argue at market volume. Keep your nerve to win.",
        "Risque élevé · Sans armes. Plaide au volume du marché et garde ton calme.",
      ],
    },
    alcove: {
      story: [
        "Ticket 147. On the back, a rubbing of the hidden drum’s serial number. The archives want it.",
        "Ticket 147. Au dos, le numéro du tambour disparu, relevé au crayon. Les archives le réclament.",
      ],
      use: ["File the ticket · 3 field notes on return", "Déposer le ticket · 3 notes de terrain au retour"],
      spent: [
        "The clerk stamps the receipt. Then stamps the stamp. It’s been a long day.",
        "Le greffier tamponne le reçu. Puis le tampon. La journée a été longue.",
      ],
      warden: ["Tribunal du Quai", "Tribunal du Quai"],
      clear: [
        "The drum was under the table. The table asks for a day off. Motion denied.",
        "Le tambour était sous la table. La table demande un jour de congé. Requête rejetée.",
      ],
    },
  },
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
  cellar: {
    title: ["Wine Cathedral", "Cathédrale du vin"],
    short: ["15 m · Broken bottles cut deep", "15 m · Le verre tranche"],
    opening: [
      "Two thousand empty bottles. Somewhere there’s a cellar master who deserves a medal. Or a trial.",
      "Deux mille bouteilles vides. Le maître de chai mérite une médaille. Ou un procès.",
    ],
    prize: "cork",
    clears: 1,
    alcove: {
      story: [
        "A cork marked “For Georges’s birthday”. It fits the leaking tonic barrel.",
        "Un bouchon marqué « Anniversaire de Georges ». Il irait bien sur ce fût de tonique qui fuit.",
      ],
      use: ["Seal the barrel · +2 tonics now", "Boucher le fût · +2 toniques"],
      spent: [
        "Two bottles full. The barrel owes me a birthday.",
        "Deux fioles pleines. Le fût me doit un anniversaire.",
      ],
      warden: ["Bottle choir", "Chorale de bouteilles"],
      clear: [
        "Two thousand bottles fall silent. One hiccups.",
        "Deux mille bouteilles se taisent. Une a le hoquet.",
      ],
    },
  },
  garden: {
    title: ["Mushroom Garden", "Champignonnière"],
    short: ["30 m · Spores drain focus", "30 m · Les spores coupent l’élan"],
    opening: [
      "A little placard asks visitors to stay off the beds. The ratroaches have eaten the other placards.",
      "Une pancarte prie les visiteurs de respecter les cultures. Les rats-cafards ont mangé les autres.",
    ],
    prize: "spore",
    clears: 2,
    alcove: {
      story: [
        "The nightcap trembles. Every pair of antennae turns towards it. We have a volunteer.",
        "Le chapeau tremble. Toutes les antennes se tournent vers lui. Nous avons un volontaire.",
      ],
      use: [
        "Use as bait · lure away this floor’s ratroaches",
        "Faire diversion · éloigner les rats-cafards du niveau",
      ],
      spent: [
        "The beds are quiet. Something is chewing the sign.",
        "Les cultures se taisent. Quelqu’un mâche la pancarte.",
      ],
      warden: ["The head gardener", "Le jardinier en chef"],
      clear: [
        "A final spore lands in my ear. I shall call it Georges.",
        "Une dernière spore se pose dans mon oreille. Je l’appellerai Georges.",
      ],
    },
  },
  piaf: {
    title: ["Under Salle Piaf", "Sous la salle Piaf"],
    short: ["20 m · Operation Aiguille", "20 m · Opération Aiguille"],
    opening: [
      "The old list counts seven needles and 347 records. Someone has added “One scratch away from civil war.”",
      "Le vieil inventaire compte sept aiguilles et 347 disques. Une main a ajouté « À une rayure de la guerre civile ».",
    ],
    prize: "needle",
    clears: 3,
    alcove: {
      story: [
        "A spare stylus in the repair bench. The Vinyl Guardian offers a week’s rations if I bring it back.",
        "Une pointe neuve dans l’établi. Le gardien des vinyles offre une semaine de rations si je la rapporte.",
      ],
      use: [
        "Pledge the needle · up to 7 supplies on return",
        "Promettre la pointe · jusqu’à 7 vivres au retour",
      ],
      spent: [
        "One ration voucher. Valid only above ground.",
        "Un bon de ravitaillement. Valable uniquement en surface.",
      ],
      warden: ["The red line", "La ligne rouge"],
      clear: [
        "The needle stays below the red line. The committee votes to let me breathe.",
        "L’aiguille reste sous la ligne rouge. Le comité m’autorise à respirer.",
      ],
    },
  },
  refuge: {
    title: ["Deep Refuge", "Refuge profond"],
    short: ["55 m · Find the quarry marks", "55 m · Les signes des carriers"],
    opening: [
      "Marchand surveyed four kilometres. His grandfather marked the safe turns. Somebody else wrote “Panic Room”.",
      "Marchand a relevé quatre kilomètres. Son grand-père a marqué les virages sûrs. Quelqu’un a écrit « Salle de panique ».",
    ],
    prize: "chalk",
    clears: 4,
    alcove: {
      story: [
        "A stick of chalk beside Henri’s tracing. Take it home to open the route around the Echo Room.",
        "Un bâton de craie près du calque d’Henri. Le rapporter ouvrira le chemin autour de la salle de l’Écho.",
      ],
      use: ["Mark safe paths · map and disarm this floor", "Baliser · révéler et désarmer ce niveau"],
      spent: [
        "No chalk left. All the dangerous stones are marked.",
        "Plus de craie. Toutes les dalles dangereuses sont balisées.",
      ],
      warden: ["Quarry gate", "Herse des carriers"],
      clear: [
        "On the other side, in the same hand, “You may now panic.”",
        "De l’autre côté, de la même main, « Vous pouvez paniquer ».",
      ],
    },
  },
  echo: {
    title: ["Echo Room rim", "Seuil de l’Écho"],
    short: ["25 m · The door stays sealed", "25 m · La porte reste murée"],
    opening: [
      "A skull. A warning. A drawing of an exploding head. I follow the chalk around the sealed room.",
      "Un crâne. Un avertissement. Une tête qui explose en dessin. Je suis la craie autour de la salle murée.",
    ],
    prize: "muffler",
    clears: 5,
    alcove: {
      story: [
        "Two felt plugs under the memorial. Thomas clapped once. Two rescuers never returned.",
        "Deux bouchons de feutre sous la plaque. Thomas a applaudi une fois. Deux sauveteurs ne sont jamais rentrés.",
      ],
      use: [
        "Plug the vents · halve warden hits this run",
        "Boucher les évents · moitié des dégâts des gardiens pour cette descente",
      ],
      spent: ["The stone whispers. The echo stays small.", "La roche murmure. L’écho reste minuscule."],
      warden: ["The second clap", "Le second claquement"],
      clear: [
        "I leave two stones by the names. The door stays shut.",
        "Je laisse deux pierres près des noms. La porte reste fermée.",
      ],
    },
  },
}

export const DEPTHS_RELICS: Record<DepthsGear, { name: Line; effect: Line; perRank?: number }> = {
  shell: { name: CAVE_ITEMS["item.depths_shell"].name, effect: ["parry damage", "dégâts de parade"] },
  whistle: {
    name: CAVE_ITEMS["item.depths_whistle"].name,
    effect: ["HP after victory", "PV après victoire"],
    perRank: 3,
  },
  ticket: { name: CAVE_ITEMS["item.depths_ticket"].name, effect: ["memory at gates", "souvenir aux portes"] },
  mallet: { name: ["Brass mallet", "Maillet de cuivre"], effect: ["attack", "attaque"] },
  cloak: { name: ["Felt mantle", "Cape en feutre"], effect: ["armour", "armure"] },
  flask: { name: ["Reed flask", "Flasque de roseau"], effect: ["tonics", "toniques"] },
  cork: { name: CAVE_ITEMS["item.depths_cork"].name, effect: ["max HP", "PV max."], perRank: 5 },
  spore: { name: CAVE_ITEMS["item.depths_spore"].name, effect: ["focus per fight", "élan par combat"] },
  needle: {
    name: CAVE_ITEMS["item.depths_needle"].name,
    effect: ["Crescendo damage", "dégâts du Crescendo"],
    perRank: 4,
  },
  chalk: { name: CAVE_ITEMS["item.depths_chalk"].name, effect: ["cave sight", "vision souterraine"] },
  muffler: {
    name: CAVE_ITEMS["item.depths_muffler"].name,
    effect: ["trap & parry block", "protection pièges et parades"],
    perRank: 2,
  },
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
  lemur: ["Clicking lemur", "Lémurien à clics"],
  panda: ["Panda Rouge", "Panda Rouge"],
  audit: ["Cross-examination", "Contre-interrogatoire"],
  rat: ["Giant rat", "Rat géant"],
  bat: ["Cave bat", "Chauve-souris"],
  niche: ["Hidden alcove", "Niche secrète"],
  ratroach: ["Ratroach", "Rat-cafard"],
  reverb: ["Stray echo", "Écho égaré"],
  glass: ["Bottle shards", "Tessons"],
  spores: ["Puff of spores", "Nuage de spores"],
  rubble: ["Loose stone", "Bloc instable"],
}

export const DEPTHS_NOTES: Record<Exclude<DepthsNote, "arrive">, Line> = {
  hide: ["I hold my breath. The noise fades.", "Je retiens mon souffle. Le bruit retombe."],
  skirt: ["I slip past. +1 memory.", "Je passe sans bruit. +1 souvenir."],
  fork: [
    "The fork hums in your palm. The warden is listening.",
    "Le diapason vibre dans ta paume. Le gardien écoute.",
  ],
  cache: ["A dry satchel. +2 memories and a tonic.", "Une besace au sec. +2 souvenirs et un tonique."],
  spring: ["Cold water. Recover up to 10 HP.", "Eau fraîche. Récupère jusqu’à 10 PV."],
  sound: ["One note traces every passage.", "Une note dessine chaque passage."],
  trap: ["A taut wire sings.", "Un fil tendu résonne."],
  glass: ["Glass underfoot.", "Du verre sous la botte."],
  spores: ["The air turns green.", "L’air vire au vert."],
  rubble: ["The ceiling gives way.", "La voûte cède."],
  niche: ["Something glints in an alcove.", "Une niche scintille."],
  packed: [
    "Wrapped and packed. Bank the haul to keep it.",
    "Bien emballé. Rapporte le butin pour le garder.",
  ],
  spent: ["Left behind.", "Laissé sur place."],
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
