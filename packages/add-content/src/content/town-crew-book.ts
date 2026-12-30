// Ordered with the crew intake list. These are new local lines, written for Studio Echo.
export const CREW_LINES: [string, string][] = [
  [
    "I can tell a loose tooth from a loose bolt by the echo. Please don’t test me.",
    "Je reconnais à l’écho une dent branlante et un boulon desserré. Pas de démonstration.",
  ],
  [
    "A clean bandage goes round twice. A good story, three times.",
    "Un pansement propre fait deux tours. Une bonne histoire, trois.",
  ],
  [
    "I’ve repaired the loft ladder. Whoever took the bottom rung is still up there.",
    "J’ai réparé l’échelle du grenier. La personne qui a pris le dernier barreau est encore là-haut.",
  ],
  [
    "There are two keys to this place. One is missing. Both are in my pocket.",
    "Il y a deux clés ici. Il en manque une. J’ai les deux en poche.",
  ],
  [
    "I brought seeds. They’ve seen exactly as much sunlight as I have.",
    "J’ai apporté des graines. Elles ont vu autant de soleil que moi.",
  ],
  ["The gate’s safe. I’ve asked it twice.", "J’ai demandé deux fois à la barrière si tout allait bien."],
  [
    "The map is accurate except for the great inland sea. That was soup.",
    "La carte est juste, sauf la grande mer intérieure. C’était de la soupe.",
  ],
  [
    "My father measured in elbows. His left arm ruined the north wall.",
    "Mon père mesurait tout en coudées. Son bras gauche a ruiné le mur nord.",
  ],
  [
    "When you say the wound sings, do you mean in tune?",
    "Quand tu dis que la plaie chante, elle chante juste ?",
  ],
  [
    "I teach the old numbers. Upstairs they’ve got one called a floor.",
    "J’enseigne les anciens nombres. En haut ils en ont un qui s’appelle rez-de-chaussée.",
  ],
  [
    "I’ve named the last onion. That makes dinner complicated.",
    "J’ai donné un nom au dernier oignon. Pour le dîner, ça complique tout.",
  ],
  [
    "Yesterday I got a motor to turn. Today I’ll try getting it to stop.",
    "Hier, j’ai fait tourner un moteur. Aujourd’hui, je tente de l’arrêter.",
  ],
  [
    "You can hear a boot a mile off. Two boots are sneakier.",
    "On entend une botte à un kilomètre. Deux, c’est plus discret.",
  ],
  [
    "You call this a basement? I haven’t even taken off my coat.",
    "Tu appelles ça une cave ? J’ai même pas encore tombé le manteau.",
  ],
  [
    "This nail has held four different houses together. It deserves a little privacy.",
    "Ce clou a fait tenir quatre maisons différentes. Il a droit à un peu d’intimité.",
  ],
  [
    "The family emergency number is a very long note. Don’t leave a message.",
    "Le numéro d’urgence de la famille, c’est une note très longue. Ne laisse pas de message.",
  ],
  [
    "The lesson on silence has been cancelled by unanimous request.",
    "À la demande générale, la leçon sur le silence est annulée.",
  ],
  [
    "I found a shortcut everyone knows. It’s longer in both directions.",
    "J’ai trouvé un raccourci que tout le monde connaît. Il rallonge dans les deux sens.",
  ],
  [
    "I still have a headache from the cure for headaches.",
    "J’ai encore mal à la tête à cause du remède contre les maux de tête.",
  ],
  [
    "A brief word on the definition of brief. Sit down.",
    "Un mot rapide sur le sens du mot rapide. Assieds-toi.",
  ],
  [
    "The door opens now. Stand well back while it decides which way.",
    "La porte s’ouvre. Recule un peu le temps qu’elle choisisse un côté.",
  ],
  [
    "The class asked what the sky is made of. I’ve sent someone for a sample.",
    "La classe a demandé en quoi était fait le ciel. J’ai envoyé chercher un échantillon.",
  ],
  [
    "If you’ve found a spare screw, please look away until I’ve counted.",
    "Si tu as trouvé une vis en trop, retourne-toi le temps que je compte.",
  ],
  [
    "The instrument has two settings. Both say maybe.",
    "Il y a deux positions sur le cadran. Sur les deux il y a écrit peut-être.",
  ],
  [
    "The radishes are all pointing west. They must know something.",
    "Tous les radis pointent à l’ouest. Ils savent quelque chose.",
  ],
  [
    "Please identify yourself. Take your time. It took me years.",
    "Décline ton identité. Prends ton temps. Moi, ça m’a pris des années.",
  ],
  [
    "If everyone could breathe normally, I’d like to try it too.",
    "Si tout le monde veut bien respirer normalement, j’aimerais essayer aussi.",
  ],
  [
    "We’ve crossed out the old border. The river keeps drawing it back.",
    "On a barré la vieille frontière. La rivière s’obstine à la redessiner.",
  ],
  [
    "The first child born up here is going to ask us why we came so late.",
    "Le premier enfant né là-haut va nous demander pourquoi on a tant tardé.",
  ],
  [
    "Grandfather knew the names of all the records. For his grandchildren he used numbers.",
    "Grand-père connaissait le nom de tous les disques. Pour ses petits-enfants, il avait des numéros.",
  ],
]

import type {
  TownTrack,
  TownPost,
  TownTrade,
  TownTrait,
  TownLeadership,
  TownGate,
  TownIntakeEnd,
} from "@aedventure/add-protocol"
type Copy = [en: string, fr: string]

export const CREW_TRACKS: Record<TownTrack, Copy> = {
  drummer: ["Drums", "Percussions"],
  vocalist: ["Voice", "Chant"],
  synth: ["Synth", "Synthé"],
}
export const CREW_POSTS: Record<TownPost, Copy> = {
  crystal: ["Crystal", "Cristal"],
  hearth: ["Fire Pit", "Foyer"],
  reserve: ["Reserve", "Réserve"],
}
export const CREW_TRADES: Record<TownTrade, Copy> = {
  digger: ["Excavation", "Creusement"],
  healer: ["Medicine", "Soins"],
  teacher: ["Teaching", "Enseignement"],
  engineer: ["Engineering", "Ingénierie"],
  builder: ["Masonry", "Maçonnerie"],
  farmer: ["Farming", "Agriculture"],
  midwife: ["Midwifery", "Obstétrique"],
  guard: ["Lookout", "Vigie"],
  cartographer: ["Mapmaking", "Cartographie"],
}
export const CREW_EFFECTS: Record<TownTrait, Copy> = {
  selection: ["+20% on drums", "+20 % aux percussions"],
  steady: ["+15% on synth", "+15 % au synthé"],
  pitch: ["+15% on voice", "+15 % au chant"],
  apology: ["+15% with a partner", "+15 % en duo"],
  service: ["−10% on drums", "−10 % aux percussions"],
  johnny: ["−15% with a Traditionalist", "−15 % avec un traditionaliste"],
  arts: ["−10% on voice", "−10 % au chant"],
  lectured: ["−10% with the Martinet family", "−10 % avec la famille Martinet"],
  owl: ["+15% on synth, −10% on drums", "+15 % au synthé, −10 % aux percussions"],
  essential: ["+25% at the fire, −5% elsewhere", "+25 % au foyer, −5 % ailleurs"],
  debate: ["+10% with a partner, −5% alone", "+10 % en duo, −5 % en solo"],
}
export const CREW_GATES: Record<TownGate, Copy> = {
  full: [
    "The last name on the list. Keep a place at the fire for the survivors we couldn’t bring home.",
    "Dernier nom sur la liste. Gardons une place au feu pour celles et ceux qu’on n’a pas pu ramener.",
  ],
  fire: ["Light the Fire Pit to build Vibes.", "Allume le foyer pour produire des Ondes."],
  route: [
    "Extend the Bubble along the road to Bresme. Keep it there until the new arrival is safe.",
    "Étends la Bulle sur la route de Bresme. Maintiens-la jusqu’à l’arrivée de la recrue.",
  ],
  travel: ["Walking from Bresme", "En route depuis la Bresme"],
  capacity: [
    "Open the next floor to store enough Vibes.",
    "Ouvre l’étage suivant pour stocker assez d’Ondes.",
  ],
  vibes: [
    "Put a musician at the fire to build Vibes faster.",
    "Affecte un musicien au foyer pour accumuler des Ondes plus vite.",
  ],
}
export const CREW_OATHS: Record<TownLeadership, { title: Copy; words: Copy; effect: Copy }> = {
  protector: {
    title: ["Protector", "Protection"],
    words: [
      "Nobody walks back alone. Nobody walks back at all.",
      "Personne ne repart seul. Personne ne repart tout court.",
    ],
    effect: [
      "+10% Vibes from the fire. Everybody stays. You can never send anyone back.",
      "+10 % d’Ondes au foyer. Tout le monde reste. Tu ne pourras renvoyer personne.",
    ],
  },
  judge: {
    title: ["Judge", "Jugement"],
    words: [
      "We owe each other a second hearing. The minutes will also be sung.",
      "On se doit une seconde audience. Le compte rendu sera également chanté.",
    ],
    effect: [
      "Set a trial. Enough XP secures a place for good. Otherwise you can send them back after the hearing.",
      "Fixe une période d’essai. Assez d’XP assure une place à vie. Sinon, tu peux prononcer le renvoi à la fin de l’essai.",
    ],
  },
  pragmatist: {
    title: ["Pragmatist", "Pragmatisme"],
    words: [
      "One less bed to find. One more name to explain to the families.",
      "Un lit de moins à trouver. Un nom de plus à expliquer aux familles.",
    ],
    effect: [
      "Send them back now. Each departure costs 10 Vibes and 2 trust.",
      "Renvoi immédiat. Chaque départ coûte 10 Ondes et 2 de confiance.",
    ],
  },
  manipulator: {
    title: ["Manipulator", "Manipulation"],
    words: [
      "It will be their idea. I’ve already written it down.",
      "L’idée viendra d’eux. Je l’ai déjà mise par écrit.",
    ],
    effect: [
      "Move them to reserve. Leave them there to force a departure costing 6 trust. A new post cancels the pressure.",
      "Mise en réserve. L’isolement forcé permet un départ qui coûte 6 de confiance. Redonner un poste met fin à la pression.",
    ],
  },
}

// Short dispatch notes are the guide's own account, read on a full return.
export const CREW_FIELD: Record<TownTrade, { benefit: Copy; note: Copy }> = {
  digger: {
    benefit: ["+25% stone before storage limits", "+25 % de pierre avant la limite des réserves"],
    note: [
      "I found a staircase going down into the sky. We turned the old city plan around.",
      "J’ai trouvé un escalier qui descendait dans le ciel. On a remis le plan de la ville à l’endroit.",
    ],
  },
  healer: {
    benefit: ["30 s recovery per wound instead of 60", "30 s de repos par blessure au lieu de 60"],
    note: [
      "Three blisters. Someone had lent a boot to the scarecrow.",
      "Trois ampoules. Quelqu’un avait prêté une botte à l’épouvantail.",
    ],
  },
  engineer: {
    benefit: ["+1 wire", "+1 câble"],
    note: [
      "The answering machine still works. It says the world is out and to leave a message.",
      "Le répondeur fonctionne. Le monde est absent, veuillez laisser un message.",
    ],
  },
  teacher: {
    benefit: ["+1 clue for a neighbouring hex", "+1 indice sur une case voisine"],
    note: [
      "My pupils drew the route from memory. Even the ones who weren’t born yet put the library in the right place.",
      "Mes élèves ont tracé le chemin de mémoire. Même ceux qui n’étaient pas encore nés ont bien placé la bibliothèque.",
    ],
  },
  farmer: {
    benefit: ["+1 water before storage limits", "+1 eau avant la limite des réserves"],
    note: [
      "A line of onions grows along the old drain. Every one points to water. Every one makes me cry.",
      "Les oignons s’alignent le long de la vieille rigole. Ils indiquent tous l’eau. Ils me font tous pleurer.",
    ],
  },
  guard: {
    benefit: ["−15% search time", "−15 % de temps de recherche"],
    note: [
      "The scarecrow knew the password. I have changed it. Twice.",
      "L’épouvantail connaissait le mot de passe. Je l’ai changé. Deux fois.",
    ],
  },
  cartographer: {
    benefit: ["+1 clue and +1 dungeon lead", "+1 indice et +1 piste de donjon"],
    note: [
      "All three maps disagree. The fourth, drawn on my sleeve, has a door under the road.",
      "Les trois cartes se contredisent. La quatrième, dessinée sur ma manche, montre une porte sous la route.",
    ],
  },
  builder: {
    benefit: ["+1 echo shard", "+1 éclat d’écho"],
    note: [
      "That wall has been standing for centuries without permission. I have promoted it to a monument.",
      "Ce mur tient depuis des siècles sans autorisation. Je l’ai promu monument.",
    ],
  },
  midwife: {
    benefit: ["+10 Vibes before storage limits", "+10 ondes avant la limite des réserves"],
    note: [
      "Someone carved a tiny hand on the milestone. Six fingers. It is the only hand here that knows all the chords.",
      "Une petite main est gravée sur la borne. Six doigts. C’est la seule main du coin qui connaît tous les accords.",
    ],
  },
}

export const CREW_ARRIVAL: Record<TownIntakeEnd, Copy> = {
  done: ["Everyone arrived", "Tout le monde est arrivé"],
  cancel: ["Invitations stopped", "Invitations suspendues"],
  road: ["Road lost. No further invitations.", "Route coupée. Fin des invitations."],
  authority: ["Flywheel or Clockwork lost", "Volant ou Horlogerie hors service"],
  beds: ["No more free beds", "Plus de lit disponible"],
  terms: ["The terms changed", "Les conditions ont changé"],
}

export const CREW_SUCCESSORS: Record<TownTrade, Copy> = {
  digger: [
    "The family pick fits my hand. In its handle, ten thumbprints and room for one more.",
    "La pioche de famille me va bien. Dix empreintes de pouce sur le manche et de la place pour la mienne.",
  ],
  healer: [
    "My first patient was a stethoscope. Too many hearts on its mind.",
    "Mon premier patient était un stéthoscope. Il avait trop de cœurs sur la conscience.",
  ],
  engineer: [
    "The diagram says ‘connect the blue wire’. It was drawn in charcoal.",
    "Le plan dit « brancher le fil bleu ». Le dessin est au charbon.",
  ],
  teacher: [
    "The register has a blank line for me. I’m still sharpening the pencil.",
    "Il reste une ligne pour moi dans le registre. Je taille encore le crayon.",
  ],
  farmer: [
    "These seeds passed from hand to hand in a sealed envelope. Someone wrote ‘open in spring’. Which one?",
    "Ces graines ont changé de main dans une enveloppe scellée. « Ouvrir au printemps. » Lequel ?",
  ],
  guard: [
    "The old watch left a written warning. Most of it concerns geese.",
    "Le dernier guet a laissé ses consignes par écrit. Il y est surtout question d’oies.",
  ],
  cartographer: [
    "The first map in my family shows one cave. I am adding a sky.",
    "La première carte de ma famille représente une grotte. J’y ajoute un ciel.",
  ],
  builder: [
    "I found our family signature in the mortar. It looks like a small, stubborn snail.",
    "J’ai trouvé la signature des miens dans le mortier. On dirait un petit escargot têtu.",
  ],
  midwife: [
    "We keep the names of those who came before us. We also keep the ones nobody dared give a child.",
    "On garde les noms de ceux qui nous ont précédés. Aussi ceux que personne n’a osé donner à un enfant.",
  ],
}
