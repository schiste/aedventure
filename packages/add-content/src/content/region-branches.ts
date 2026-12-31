import type { RegionEnd, RegionHold, RegionOrigin, RegionNeed } from "@aedventure/add-protocol"
type Copy = [en: string, fr: string]

export const REGION_NEEDS: Record<RegionNeed, Copy> = {
  bread: ["Supper for the night shift", "Repas pour l’équipe de nuit"],
  roof: ["Patch a leaking roof", "Réparer un toit"],
  letter: ["Teach the younger voices", "Former les jeunes voix"],
}
export const REGION_HOLDS: Record<RegionHold, Copy> = {
  road: [
    "Restore a protected road and a friendly trade link.",
    "Rétablis un chemin protégé et un relais ami.",
  ],
  full: ["Three favours earned. Decide how to use them.", "Trois faveurs acquises. À toi de les utiliser."],
  packs: ["Pack more supplies at the Studio.", "Prépare des colis au Studio."],
  reserve: [
    "Keep the convoy reserve intact. Pack more or lower it in orders.",
    "La réserve des convois est protégée. Prépare des colis ou réduis la réserve dans les ordres.",
  ],
  stores: [
    "Collect the missing goods in the yard. No substitute is taken.",
    "Rassemble les biens manquants dans la cour. Aucun autre bien ne sera pris.",
  ],
  trade: [
    "Build the flywheel and choose Hold or Trade to delegate.",
    "Installe le volant et choisis Veille ou Échange pour déléguer.",
  ],
  target: [
    "The convoy target points elsewhere. Change it in orders.",
    "La cible du convoi se trouve ailleurs. Change-la dans les ordres.",
  ],
  march: ["Stand down from March to send help.", "Suspends la Marche pour apporter ton aide."],
  busy: ["A delegation is already on the road.", "Une délégation est déjà en route."],
  envoy: [
    "Your three favours are safe. Send an envoy below to make peace and claim them.",
    "Tes trois faveurs restent acquises. Envoie un émissaire ci-dessous pour conclure la paix et en profiter.",
  ],
  occupation: [
    "Under Studio control. Grant independence to reopen talks.",
    "Sous contrôle du Studio. Accorde l’autonomie pour reprendre le dialogue.",
  ],
}
export const REGION_ENDS: Record<RegionEnd, Copy> = {
  done: ["All delivered", "Livraisons terminées"],
  cancel: ["Recalled", "Rappel"],
  road: ["The road broke", "Route coupée"],
  reserves: ["Reserve reached", "Réserve atteinte"],
  stores: ["Goods ran short", "Marchandises épuisées"],
  changed: ["Terms changed", "Accord modifié"],
}
export const REGION_ROOTS: Record<RegionOrigin, { title: Copy; free: Copy; rebel: Copy }> = {
  loft: {
    title: ["The loft keys", "Les clés du grenier"],
    free: [
      "You gave the loft duo their own key. They still knock before entering their own house.",
      "Tu as donné sa clé au duo du grenier. Ils frappent encore avant d’entrer chez eux.",
    ],
    rebel: [
      "When you seized the keys they took the door. It stands in a field. Knock twice.",
      "Quand tu as pris les clés, ils ont pris la porte. Elle est au milieu d’un champ. Frappe deux fois.",
    ],
  },
  bell: {
    title: ["The second bell", "La seconde cloche"],
    free: [
      "The night shift asked to keep its bell. Its first decree granted a lie-in to the whole valley.",
      "L’équipe de nuit a gardé sa cloche. Premier décret, grasse matinée dans toute la vallée.",
    ],
    rebel: [
      "You kept the bell. The night shift had ninety spoons, a pan and a very good ear.",
      "Tu as gardé la cloche. L’équipe de nuit avait quatre-vingt-dix cuillères, une casserole et une très bonne oreille.",
    ],
  },
  ballot: {
    title: ["The ballot couriers", "Le courrier du scrutin"],
    free: [
      "The six packs arrived with a ballot box. Somebody voted for the box. It came second.",
      "Les six colis sont arrivés avec l’urne. Quelqu’un a voté pour elle. Elle a fini deuxième.",
    ],
    rebel: [
      "The tally went one way, the carriers another. Their minutes are still in Johnny’s box.",
      "Le dépouillement a pris une direction, les porteurs une autre. Leur procès-verbal est encore dans la boîte de Johnny.",
    ],
  },
  charter: {
    title: ["A charter in the Studio’s hand", "Une charte signée au Studio"],
    free: [
      "The relay asked to keep its takings. You gave it the books, the stamp and a mostly honest pencil.",
      "Le relais a demandé ses recettes. Tu lui as donné les comptes, le tampon et un crayon presque honnête.",
    ],
    rebel: ["The relay broke away with its own ledgers.", "Le relais a fait sécession avec ses comptes."],
  },
  mutiny: {
    title: ["A watch that walked away", "Le guet qui s’en alla"],
    free: ["The watch chose its own captain.", "Le guet a choisi sa capitaine."],
    rebel: [
      "A wall fell on your watch. The survivors stacked the stones into a council table.",
      "Un mur est tombé pendant ta garde. Les survivants ont empilé les pierres pour en faire une table de conseil.",
    ],
  },
  governor: {
    title: ["The governor’s seal", "Le sceau du gouverneur"],
    free: [
      "You backed their independence. They returned the Studio flag, washed and two sizes smaller.",
      "Tu as soutenu leur indépendance. Le drapeau du Studio revient propre, deux tailles en moins.",
    ],
    rebel: [
      "They counted the votes, cut the line and elected the accordion player to guard the gate.",
      "Ils ont compté les voix, coupé la ligne et confié la porte à l’accordéoniste.",
    ],
  },
  daughter: {
    title: ["The travelling charter", "La charte voyageuse"],
    free: [
      "Two settlements signed this charter. Three infants added the fingerprints required by law.",
      "Deux villages ont signé cette charte. Trois nourrissons ont fourni les empreintes exigées par la loi.",
    ],
    rebel: [
      "A disagreement between generations split the settlement.",
      "Une querelle de générations a divisé le village.",
    ],
  },
}

// Branch life grows out of each place's existing discovery. No branch or
// correspondence is assigned to the off-map Dead City.
export const REGION_LETTERS: Record<number, { arrival: Copy; record: Copy }> = {
  1: {
    arrival: [
      "The whisper pipe is working. Please stop saying “testing”. We have thirty-two babies called Testing.",
      "Le tuyau à chuchoter fonctionne. Arrêtez de dire « essai ». Nous avons trente-deux bébés qui s’appellent Essai.",
    ],
    record: [
      "At night a second breath runs up the pipe. A child in the lowest gallery has learned to whistle back at the sky.",
      "La nuit, un deuxième souffle remonte le tuyau. Dans la dernière galerie, un enfant sait enfin répondre au ciel en sifflant.",
    ],
  },
  2: {
    arrival: [
      "The pears are ready. Each tree insists the other five owe it rent.",
      "Les poires sont mûres. Chaque arbre réclame un loyer aux cinq autres.",
    ],
    record: [
      "Inside the old ticket machine we found six bus passes in a single name. The orchard keeper had bought a ticket for each tree.",
      "Dans le distributeur, six abonnements au même nom. La gardienne du verger avait pris une carte de bus pour chaque poirier.",
    ],
  },
  3: {
    arrival: [
      "We have posted a notice on the square. No stamping before dawn, even for artistic reasons.",
      "Nouvel arrêté sur la place. Interdit de taper du pied avant l’aube, même pour des raisons artistiques.",
    ],
    record: [
      "The mason’s daughter walks the paving stones with a stick. One stone rings hollow. Inside, a first pair of shoes wrapped in a drawing of the square.",
      "La fille du maçon sonde les pavés avec sa canne. L’un sonne creux. Dedans, une première paire de chaussures enveloppée dans un dessin de la place.",
    ],
  },
  4: {
    arrival: [
      "The bird in the bell has filed a noise complaint against the market. We are forming a jury of birds.",
      "L’oiseau de la cloche porte plainte contre le marché pour tapage. Nous constituons un jury d’oiseaux.",
    ],
    record: [
      "A scrap of copper left the nest today. Two valleys away a boy found it woven into another bell. We think the birds are trading too.",
      "Un fil de cuivre a quitté le nid ce matin. Deux vallées plus loin, un garçon l’a retrouvé tressé dans une autre cloche. Les oiseaux font du commerce.",
    ],
  },
  5: {
    arrival: [
      "One fast roof was stolen last night. The thief can be heard coming from four kilometres away.",
      "On a volé un toit rapide cette nuit. On entend le voleur arriver à quatre kilomètres.",
    ],
    record: [
      "We ran the gutters together. Every house gets a bar of rain. The leakiest house gets a solo and a clean bucket.",
      "On a relié les gouttières. Chaque maison a sa mesure de pluie. Celle qui fuit le plus a un solo et un seau propre.",
    ],
  },
  6: {
    arrival: [
      "The sack plays a low E. The flour committee insists this is a weighing error.",
      "Le sac fait un mi grave. La commission des farines invoque une erreur de pesée.",
    ],
    record: [
      "At low water the miller ties his string to the wheel. The children can hear the Choisille rising from their beds.",
      "À l’étiage, le meunier tend sa corde sur la roue. Les enfants entendent la Choisille monter depuis leur lit.",
    ],
  },
  8: {
    arrival: [
      "One button each way. Nobody warned the return passengers to hold up their trousers.",
      "Un bouton par traversée. Personne n’a dit aux passagers du retour de tenir leur pantalon.",
    ],
    record: [
      "The ferryman gave me a jar of buttons. “Count the crossings,” he said. At the bottom were two knots of thread for the people who came with nothing.",
      "Le passeur m’a donné un bocal de boutons. « Compte les traversées. » Au fond, deux nœuds de fil pour les gens arrivés sans rien.",
    ],
  },
  9: {
    arrival: [
      "Since someone oiled the gate we are taking turns pretending to squeak. The second shift has lost its voice.",
      "Depuis qu’on a huilé le portail, on grince à tour de rôle. L’équipe du soir a perdu sa voix.",
    ],
    record: [
      "The founders cast a little bell from the hinges. They hung it at the exact height of a child’s hand. The first ring was an accident. The next eighty were not.",
      "Les fondeurs ont coulé une petite cloche avec les gonds. Ils l’ont suspendue à hauteur de main d’enfant. Le premier coup fut un accident. Les quatre-vingts suivants étaient parfaitement volontaires.",
    ],
  },
  10: {
    arrival: [
      "Please send empty bottles. The north wind has a new part and nowhere to put it.",
      "Envoyez des bouteilles vides. Le vent du nord a une nouvelle partie et ne sait où la mettre.",
    ],
    record: [
      "All winter the last bottle stayed silent. We turned it to the south. The first warm breeze brought a note that made everyone put down their shovels.",
      "La dernière bouteille s’est tue tout l’hiver. On l’a tournée vers le sud. À la première brise tiède, sa note a fait tomber toutes les pelles.",
    ],
  },
}
