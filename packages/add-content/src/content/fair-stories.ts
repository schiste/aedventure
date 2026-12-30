import prizes from "./fair.json"

export const FAIR_REWARD = {
  meals: ["+4 food", "+4 vivres"],
  timber: ["+3 settlement scrap", "+3 ferrailles au village"],
  study: ["+2 town notes", "+2 notes au village"],
  goods: ["+3 packs at home", "+3 colis"],
  pack: ["+2 travel packs", "+2 rations"],
  field: ["+2 field notes", "+2 notes de terrain"],
  repair: ["+2 scrap metal", "+2 ferrailles"],
  welcome: ["+1 food · +5 trust, max 100", "+1 vivre · +5 confiance, max. 100"],
} as const
type Pair = readonly [string, string]
type Story = {
  name: Pair
  question: Pair
  actions: readonly [{ label: Pair; result: Pair }, { label: Pair; result: Pair }]
}
const stories: Record<string, Story> = {
  greg_the_anxious_dinosaur: {
    name: ["The gap on the shelf", "Le trou sur l’étagère"],
    question: [
      "We have 22 Greg books. Volume 23 is missing. I’ve been staring at the gap so long I’m starting to worry about the dinosaur.",
      "On a 22 livres de Greg. Il manque le 23e. À force de regarder le trou, je commence à m’inquiéter pour ce dinosaure.",
    ],
    actions: [
      {
        label: ["Copy the other endings", "Recopier les autres fins"],
        result: [
          "All 22 end with Greg still here. The librarian sleeps a little better.",
          "Dans les 22, Greg est encore là à la fin. La bibliothécaire dort un peu mieux.",
        ],
      },
      {
        label: ["Leave Greg a seat", "Réserver une chaise à Greg"],
        result: [
          "Someone puts a little cushion on it. Nobody asks him to sit still.",
          "Quelqu’un y pose un coussin. Personne ne lui demande de se tenir tranquille.",
        ],
      },
    ],
  },
  how_to_apologize_to_your_cat: {
    name: ["The wrong species", "Erreur d’espèce"],
    question: [
      "I did all the apologies in Dr Huang’s book. My dog still won’t look at me. Is it the bit where I purr?",
      "J’ai fait toutes les excuses du livre du Dr Huang. Mon chien ne me regarde toujours pas. C’est le passage où je ronronne ?",
    ],
    actions: [
      {
        label: ["Take the dog for a walk", "Sortir le chien"],
        result: [
          "On the way back he shows us the best two sticks in Touraine.",
          "Au retour, il nous montre les deux meilleurs bâtons de Touraine.",
        ],
      },
      {
        label: ["Repair the dinner bowl", "Réparer la gamelle"],
        result: [
          "A nose pushes the bowl under the ladle. Negotiations resume.",
          "Une truffe pousse la gamelle sous la louche. Les pourparlers reprennent.",
        ],
      },
    ],
  },
  the_ikea_prophecies: {
    name: ["The last screw", "La dernière vis"],
    question: [
      "The Assemblers are arguing over the KALLAX diagram. Should the last screw be kept as a sign of humility?",
      "Les Assembleurs se disputent le dessin de la KALLAX. Faut-il garder la dernière vis en signe d’humilité ?",
    ],
    actions: [
      {
        label: ["Brace the shelf", "Consolider l’étagère"],
        result: [
          "The shelf no longer bows. The Assemblers do.",
          "L’étagère ne s’incline plus. Les Assembleurs, si.",
        ],
      },
      {
        label: ["Make a second diagram", "Dessiner un second plan"],
        result: [
          "We draw the shelf from behind. A committee forms to study the back of the paper.",
          "On dessine l’étagère de dos. Une commission étudie le dos du dessin.",
        ],
      },
    ],
  },
  bardiya: {
    name: ["A strip of waraq", "Un ruban de waraq"],
    question: [
      "A trader says Dr Hassan wrote on this roll. We can make out a shopping list and half of a very serious sentence.",
      "Un marchand dit que le Dr Hassan a écrit sur ce rouleau. On distingue une liste de courses et la moitié d’une phrase très grave.",
    ],
    actions: [
      {
        label: ["Check the handwriting", "Comparer les écritures"],
        result: [
          "Two different hands. We keep the attribution in pencil.",
          "Deux mains différentes. On garde l’attribution au crayon.",
        ],
      },
      {
        label: ["Follow the list", "Suivre la liste"],
        result: [
          "Onions, thread and a lid. Three mysteries solved by lunchtime.",
          "Oignons, fil et couvercle. Trois mystères résolus avant midi.",
        ],
      },
    ],
  },
  lindquist_agricultural_equipment: {
    name: ["Wayne’s blade", "La lame de Wayne"],
    question: [
      "A red knife in the ditch. My family wants to call it Big Wayne’s. Do all Lindquists lose the same knife?",
      "Un couteau rouge dans le fossé. La famille voudrait l’attribuer à Big Wayne. Tous les Lindquist perdent le même couteau ?",
    ],
    actions: [
      {
        label: ["Take it to the bench", "Le porter à l’établi"],
        result: [
          "The loose rivet gives up a sliver of steel. The blade opens again.",
          "Le rivet lâche un éclat d’acier. La lame s’ouvre de nouveau.",
        ],
      },
      {
        label: ["Mark the ditch", "Marquer le fossé"],
        result: [
          "Six families recognise the spot. Nobody recognises the knife.",
          "Six familles reconnaissent l’endroit. Aucune ne reconnaît le couteau.",
        ],
      },
    ],
  },
  crocs_formal: {
    name: ["Formal dress", "Tenue de cérémonie"],
    question: [
      "The only formal clog in the village is a left one. We have two guests of honour.",
      "Le seul sabot de cérémonie du village est un pied gauche. On a deux invités d’honneur.",
    ],
    actions: [
      {
        label: ["Alternate the speeches", "Alterner les discours"],
        result: [
          "The shoe passes under the table. Both speeches get shorter.",
          "Le sabot passe sous la table. Les deux discours raccourcissent.",
        ],
      },
      {
        label: ["Send for its mate", "Chercher son jumeau"],
        result: [
          "The runners take a tracing of the sole and enough lunch for both feet.",
          "Les coursiers partent avec le contour de la semelle et un déjeuner pour les deux pieds.",
        ],
      },
    ],
  },
  the_cottagecore_collapse: {
    name: ["The perfect farm", "La ferme parfaite"],
    question: [
      "Every picture in this little country album shows a white dress, a pie and immaculate hens. Who did the washing?",
      "Sur toutes les images de cet album champêtre, une robe blanche, une tarte et des poules impeccables. Qui lavait le linge ?",
    ],
    actions: [
      {
        label: ["Try making the pie", "Essayer la tarte"],
        result: [
          "The cook signs it with a floury thumb. The hens remain uncooperative.",
          "Le cuisinier signe d’un pouce fariné. Les poules refusent de coopérer.",
        ],
      },
      {
        label: ["Photograph the laundry", "Photographier la lessive"],
        result: [
          "The new album starts with the people who carried the water.",
          "Le nouvel album commence par les gens qui ont porté l’eau.",
        ],
      },
    ],
  },
  emotional_support_nuggets: {
    name: ["Comfort portions", "Portions de réconfort"],
    question: [
      "An old packet promises encouragement with every nugget. Our cook has run out of encouraging things to say.",
      "Un vieux sachet promet un encouragement par croquette. La cuisinière est à court de compliments.",
    ],
    actions: [
      {
        label: ["Cut hearts from the dough", "Découper des cœurs"],
        result: [
          "The offcuts become soup dumplings. They are loved too.",
          "Les chutes deviennent des boulettes pour la soupe. On les aime aussi.",
        ],
      },
      {
        label: ["Thank the cook", "Remercier la cuisinière"],
        result: [
          "She sits down for the first hot meal she’s had all week.",
          "Elle s’assied pour son premier repas chaud de la semaine.",
        ],
      },
    ],
  },
  fizzbomb_zero: {
    name: ["The forbidden fizz", "Le pétillement interdit"],
    question: [
      "A can of FizzBomb Zero. On the back someone underlined cumin three times. The Gas Priests want a fourth line.",
      "Une canette de FizzBomb Zero. Au dos, quelqu’un a souligné cumin trois fois. Les prêtres du Gaz demandent un quatrième trait.",
    ],
    actions: [
      {
        label: ["Copy the label", "Recopier l’étiquette"],
        result: [
          "We find a fourth line. It says to recycle.",
          "On trouve une quatrième ligne. Elle demande de trier les déchets.",
        ],
      },
      {
        label: ["Make a rattle", "Faire un hochet"],
        result: [
          "The empty can gets six peas and a job keeping time in the garden.",
          "La canette vide reçoit six pois et un emploi de métronome au jardin.",
        ],
      },
    ],
  },
  liquid_death_water: {
    name: ["The Final Water", "L’Eau ultime"],
    question: [
      "The ledger says 24 sealed cans. The guard counts six. The other eighteen have been listed as souls.",
      "Le registre dit 24 canettes scellées. La garde en compte six. Les dix-huit autres sont inscrites comme des âmes.",
    ],
    actions: [
      {
        label: ["Count the stores again", "Refaire l’inventaire"],
        result: [
          "Behind the shrine we find three more crates and a very relieved guard.",
          "Derrière le sanctuaire on trouve trois caisses et une garde très soulagée.",
        ],
      },
      {
        label: ["Pack fresh water", "Remplir les gourdes"],
        result: [
          "The cans keep their mystery. The walkers keep their breakfast.",
          "Les canettes gardent leur mystère. Les marcheurs gardent leur petit déjeuner.",
        ],
      },
    ],
  },
  uncle_terrys_apocalypse_sauce: {
    name: ["One drop left", "La dernière goutte"],
    question: [
      "We have one sealed bottle of Uncle Terry’s sauce and a pot of beans with no particular ambitions.",
      "On a une bouteille scellée de sauce de l’oncle Terry et une marmite de haricots sans ambition particulière.",
    ],
    actions: [
      {
        label: ["Recreate it with fresh peppers", "Imiter la sauce au piment frais"],
        result: [
          "The beans develop ambitions. Several people take up running.",
          "Les haricots trouvent leur vocation. Plusieurs convives se mettent à la course.",
        ],
      },
      {
        label: ["Study the seal", "Examiner le bouchon"],
        result: [
          "Under the wax is a tiny price tag. We have an argument about dollars.",
          "Sous la cire, une minuscule étiquette. On se dispute sur la valeur du dollar.",
        ],
      },
    ],
  },
  cumin_crisis: {
    name: ["The fleeing woman", "La femme qui court"],
    question: [
      "We’ve pieced together eleven pictures of a woman running away from the spice jar. Which way was she going?",
      "On a rassemblé onze images d’une femme qui fuit le pot à épices. Où allait-elle ?",
    ],
    actions: [
      {
        label: ["Put them in date order", "Classer par date"],
        result: [
          "The same footprint turns up eleven times. One picture, eleven captions.",
          "La même empreinte revient onze fois. Une image, onze légendes.",
        ],
      },
      {
        label: ["Try a foot race", "Organiser une course"],
        result: [
          "We change the finish line to the soup queue. The woman wins by several centuries.",
          "L’arrivée se fait à la soupe. La femme gagne avec plusieurs siècles d’avance.",
        ],
      },
    ],
  },
  dont_die_on_a_tuesday: {
    name: ["The Tuesday memo", "La note du mardi"],
    question: [
      "Gerald asked everyone to avoid dying on a Tuesday. The postal crew would like to know when Tuesday ends.",
      "Gerald a demandé à tout le monde d’éviter de mourir le mardi. La poste voudrait savoir quand finit mardi.",
    ],
    actions: [
      {
        label: ["Send the Wednesday mail early", "Avancer le courrier du mercredi"],
        result: [
          "The mail arrives safely and Wednesday gets a very long morning.",
          "Le courrier arrive entier et mercredi a une très longue matinée.",
        ],
      },
      {
        label: ["Find the footnote", "Chercher le renvoi"],
        result: [
          "It leads to a missing page. Someone has booked a search for Thursday.",
          "Il mène à une page manquante. Les recherches sont programmées jeudi.",
        ],
      },
    ],
  },
  sleepless_in_decibels: {
    name: ["The snore choir", "La chorale des ronfleurs"],
    question: [
      "Two households claim the old snoring recording as proof of ancestry. I can hear a third person rolling over.",
      "Deux foyers revendiquent un enregistrement de ronflements comme preuve de filiation. J’entends une troisième personne se retourner.",
    ],
    actions: [
      {
        label: ["Give them a joint credit", "Signer des deux noms"],
        result: [
          "A joint credit, no family tree. Tonight the whole street auditions.",
          "Deux noms, aucun arbre généalogique. Ce soir toute la rue passe l’audition.",
        ],
      },
      {
        label: ["Listen for the room", "Écouter la pièce"],
        result: [
          "We hear a loose shutter every nine breaths. At least the house has a voice.",
          "Un volet bat toutes les neuf respirations. Au moins, la maison a une voix.",
        ],
      },
    ],
  },
  the_crows_remember: {
    name: ["The crow’s key", "La clé des corneilles"],
    question: [
      "There is a key in the nest above the proposed extension. Do the crows own the loft already?",
      "Une clé dans le nid au-dessus du futur agrandissement. Les corneilles sont déjà propriétaires du grenier ?",
    ],
    actions: [
      {
        label: ["Build around the nest", "Contourner le nid"],
        result: [
          "We save a beam. A crow drops a second key into the foreman’s hood.",
          "On économise une poutre. Une corneille laisse tomber une seconde clé dans la capuche du contremaître.",
        ],
      },
      {
        label: ["Watch the delivery", "Observer la livraison"],
        result: [
          "The next gift is the foreman’s spoon. His coat has a hole in it.",
          "Le cadeau suivant est la cuillère du contremaître. Il a la poche percée.",
        ],
      },
    ],
  },
  beef_with_the_moon: {
    name: ["New Year’s Eve 1997", "Réveillon 1997"],
    question: [
      "The film ends with a man challenging the Moon. The children want to know whether the Moon ever replied.",
      "Le film finit sur un homme qui défie la Lune. Les enfants veulent savoir si elle a répondu.",
    ],
    actions: [
      {
        label: ["Read the old tide tables", "Lire les marées"],
        result: [
          "Two replies a day in some ports. We underline ‘in some ports’.",
          "Dans certains ports, deux réponses par jour. On souligne « dans certains ports ».",
        ],
      },
      {
        label: ["Organise a night watch", "Monter une veillée"],
        result: [
          "Everyone brings a blanket. The Moon comes very late and stays till breakfast.",
          "Chacun apporte une couverture. La Lune arrive très tard et reste pour le petit déjeuner.",
        ],
      },
    ],
  },
  goat_lawyer: {
    name: ["Counsel for the goat", "Défense de la chèvre"],
    question: [
      "The goat ate the minutes of the meeting. Gregory would have insisted on a proper hearing. Who speaks for the accused?",
      "La chèvre a mangé le procès-verbal. Gregory aurait exigé une audience. Qui parle pour l’accusée ?",
    ],
    actions: [
      {
        label: ["Hear the goat", "Entendre la chèvre"],
        result: [
          "One long objection. The clerk records it in full and keeps the original out of reach.",
          "Une longue objection. Le greffier la transcrit intégralement et met l’original hors de portée.",
        ],
      },
      {
        label: ["Inspect the evidence", "Examiner les preuves"],
        result: [
          "The minutes were wrapped around a cabbage. We find the rest of the crate.",
          "Le procès-verbal entourait un chou. On retrouve le reste de la caisse.",
        ],
      },
    ],
  },
  the_bus_that_couldnt_slow_down: {
    name: ["The rule of fifty", "La règle des cinquante"],
    question: [
      "An old bus stands in the field. The manual says it must never go below fifty. Nobody remembers fifty what.",
      "Un vieux bus est planté dans un champ. Le manuel dit de ne jamais descendre sous cinquante. Cinquante quoi, déjà ?",
    ],
    actions: [
      {
        label: ["Make a workshop of it", "En faire un atelier"],
        result: [
          "Fifty tools hang from the rails. The bus stays perfectly still.",
          "Cinquante outils sont suspendus aux barres. Le bus ne bouge pas d’un pouce.",
        ],
      },
      {
        label: ["Open a way station", "Ouvrir un relais"],
        result: [
          "We stamp a ticket for every walker. The bus reaches fifty before supper.",
          "On poinçonne un billet par marcheur. Le bus atteint cinquante avant le dîner.",
        ],
      },
    ],
  },
  the_quiet_hours: {
    name: ["Quiet hours", "Heures calmes"],
    question: [
      "The old rule says quiet from ten. At ten the watch needs the drum most. The babies next door have a different opinion.",
      "Le règlement exige le calme dès dix heures. À dix heures la garde a besoin du tambour. Les bébés d’à côté ont un autre avis.",
    ],
    actions: [
      {
        label: ["Move the bunks", "Déplacer les couchettes"],
        result: [
          "The watch keeps its beat. Behind the flour sacks a little fist finally opens.",
          "La garde tient le rythme. Derrière les sacs de farine, un petit poing se déplie enfin.",
        ],
      },
      {
        label: ["Take the first watch", "Prendre le premier tour"],
        result: [
          "We keep the drum going and give the parents a turn at sleeping.",
          "On garde le tambour et on donne aux parents leur tour de sommeil.",
        ],
      },
    ],
  },
  the_podcast_voice_phenomenon: {
    name: ["The sacred cadence", "La cadence sacrée"],
    question: [
      "I’ve been asked to introduce the council in the sacred voice of a podcast host. I have never met a podcast.",
      "On me demande de présenter le conseil avec la voix sacrée des animateurs de podcast. Je n’ai jamais rencontré de podcast.",
    ],
    actions: [
      {
        label: ["Rehearse the pauses", "Répéter les pauses"],
        result: [
          "The day’s business fits neatly between two breaths. The pauses take the afternoon.",
          "Les affaires du jour tiennent entre deux inspirations. Les pauses prennent l’après-midi.",
        ],
      },
      {
        label: ["Pass the microphone around", "Faire circuler le micro"],
        result: [
          "The quietest neighbour has the best idea. Everyone leans in.",
          "La meilleure idée vient de la personne la plus discrète. Tout le monde se penche.",
        ],
      },
    ],
  },
  the_revenge_bedtime_procrastination_study: {
    name: ["The hour I kept", "L’heure à moi"],
    question: [
      "I keep finding locked lunchboxes under the bunks. One contains a candle and a note asking for an hour alone.",
      "Je trouve des boîtes fermées sous les lits. L’une contient une bougie et un mot qui réclame une heure de solitude.",
    ],
    actions: [
      {
        label: ["Move supper earlier", "Avancer le dîner"],
        result: [
          "The plates come back clean and the last hour belongs to nobody else.",
          "Les assiettes reviennent propres et la dernière heure n’appartient plus qu’à soi.",
        ],
      },
      {
        label: ["Reserve a quiet walk", "Réserver une promenade"],
        result: [
          "A path inside the Bubble gets a bench with one very narrow place.",
          "Un sentier dans la Bulle reçoit un banc à une place très étroite.",
        ],
      },
    ],
  },
  the_sleep_divorce_study: {
    name: ["The Rotterdam rule", "La règle de Rotterdam"],
    question: [
      "Everyone’s been ordered to sleep apart for domestic harmony. In the next bunk a couple holds hands through the slats.",
      "On a ordonné de dormir séparément pour la paix des ménages. À côté, deux personnes se tiennent la main entre les lattes.",
    ],
    actions: [
      {
        label: ["Let them decide", "Les laisser choisir"],
        result: [
          "The bunks go back together by popular demand. The pillows retain their independence.",
          "Les lits se rapprochent à la demande générale. Les oreillers gardent leur indépendance.",
        ],
      },
      {
        label: ["Put the beds on runners", "Monter les lits sur glissières"],
        result: [
          "Now two people can move them without waking the entire floor.",
          "On peut les déplacer à deux sans réveiller tout l’étage.",
        ],
      },
    ],
  },
  cheese_rolling: {
    name: ["The substitute wheel", "La meule de secours"],
    question: [
      "The hill is ready. So are the runners. The cheese is our only cheese.",
      "La pente est prête. Les coureurs aussi. Le fromage est notre seul fromage.",
    ],
    actions: [
      {
        label: ["Roll a wooden wheel", "Faire rouler du bois"],
        result: [
          "The winner gets a slice. For safety we cut the cheese and put the saw away.",
          "Une tranche pour la personne qui gagne. On coupe le fromage et on range la scie.",
        ],
      },
      {
        label: ["Build a catch fence", "Poser une barrière"],
        result: [
          "The fence saves the cheese and catches four delighted adults.",
          "La barrière sauve le fromage et intercepte quatre adultes ravis.",
        ],
      },
    ],
  },
  competitive_flatulence: {
    name: ["The Wind Cup", "La coupe des Vents"],
    question: [
      "The Symphoniste’s cup is back. The committee wants a Wind Temple. The kitchen wants it downwind.",
      "La coupe du Symphoniste est de retour. Le comité veut un temple du Vent. La cuisine le veut sous le vent.",
    ],
    actions: [
      {
        label: ["Use the open field", "Choisir le champ"],
        result: [
          "The audience brings folding seats. The jury brings its own air.",
          "Le public apporte ses pliants. Le jury apporte son propre air.",
        ],
      },
      {
        label: ["Award the cup outdoors", "Remettre la coupe dehors"],
        result: [
          "A discreet little gust wins for technique. The flag gets an honourable mention.",
          "Une brise discrète gagne le prix de technique. Mention spéciale au drapeau.",
        ],
      },
    ],
  },
  extreme_apologizing: {
    name: ["The sorry finals", "Finale des excuses"],
    question: [
      "The finalists have been apologising to one another for three hours. One judge has missed the birth of a goat.",
      "Les finalistes se présentent leurs excuses depuis trois heures. Un juge a raté la naissance d’un chevreau.",
    ],
    actions: [
      {
        label: ["Record the technique", "Consigner la technique"],
        result: [
          "A tremor of the lip scores well. Returning the borrowed ladder scores better.",
          "Une lèvre qui tremble rapporte des points. Rendre l’échelle empruntée en rapporte davantage.",
        ],
      },
      {
        label: ["Call it a draw", "Déclarer un ex æquo"],
        result: [
          "They bow. The judge reaches the barn in time for the twin.",
          "Les deux s’inclinent. Le juge arrive à la grange pour le deuxième chevreau.",
        ],
      },
    ],
  },
  chatterbox_ai: {
    name: ["Ask the mirror", "Demander au miroir"],
    question: [
      "The last ChatterBox answers every question in your own words. A child wants to ask if we’re safe.",
      "Le dernier ChatterBox répond à chaque question avec vos propres mots. Un enfant veut savoir si on est en sécurité.",
    ],
    actions: [
      {
        label: ["Write down both sides", "Écrire les deux répliques"],
        result: [
          "On paper it’s easy to see who did the talking. The child asks the watch instead.",
          "Sur le papier on voit bien qui parle. L’enfant va poser sa question à la garde.",
        ],
      },
      {
        label: ["Open the box", "Ouvrir le boîtier"],
        result: [
          "A mirror, a spring and a very good hiding place for a younger brother.",
          "Un miroir, un ressort et une excellente cachette pour un petit frère.",
        ],
      },
    ],
  },
  the_microwave_of_shame: {
    name: ["The witnessing box", "La boîte témoin"],
    question: [
      "A NutriWave 3000 has arrived. One neighbour demands a public smashing. Another wants the history of the two o’clock cheese preserved.",
      "Un NutriWave 3000 vient d’arriver. On réclame sa démolition publique. D’autres veulent préserver la mémoire du fromage de deux heures du matin.",
    ],
    actions: [
      {
        label: ["Salvage the empty shell", "Récupérer la carcasse vide"],
        result: [
          "The little glass plate makes a fine turntable for painting bowls.",
          "Le plateau de verre fait un excellent tour pour peindre les bols.",
        ],
      },
      {
        label: ["Collect night recipes", "Recueillir les recettes de nuit"],
        result: [
          "Forty-three entries. Forty-three variations on bread and cheese.",
          "Quarante-trois recettes. Quarante-trois variantes du pain au fromage.",
        ],
      },
    ],
  },
  the_smart_fridge: {
    name: ["The honest fridge", "Le frigo honnête"],
    question: [
      "The last shopping list names the person who finished the milk. Someone has pinned it up in the square.",
      "La dernière liste de courses nomme la personne qui a fini le lait. On l’a punaisée sur la place.",
    ],
    actions: [
      {
        label: ["Keep the inventory private", "Ranger la liste à l’abri"],
        result: [
          "We count bottles instead of suspects. An entire shelf turns up behind the jam.",
          "On compte les bouteilles. Toute une rangée réapparaît derrière la confiture.",
        ],
      },
      {
        label: ["Start a milk round", "Organiser la tournée du lait"],
        result: [
          "The new list just says how many cups are needed at each door.",
          "La nouvelle liste indique simplement le nombre de tasses à chaque porte.",
        ],
      },
    ],
  },
  divorce_court_but_for_plants: {
    name: ["Custody of the bonsai", "La garde du bonsaï"],
    question: [
      "Two gardeners want custody of a two-hundred-year-old bonsai. The last episode of Judge Fern’s show is missing.",
      "Deux jardiniers réclament la garde d’un bonsaï de deux cents ans. Le dernier épisode de la juge Fern a disparu.",
    ],
    actions: [
      {
        label: ["Split the watering rota", "Partager les arrosages"],
        result: [
          "A third leaf opens. We enter it in the minutes as a vote of confidence.",
          "Une troisième feuille s’ouvre. On l’inscrit au procès-verbal comme vote de confiance.",
        ],
      },
      {
        label: ["Build a common stand", "Construire un support commun"],
        result: [
          "Rooted in one place, the tree can now receive visitors from both ends of the street.",
          "Bien installé, l’arbre reçoit désormais des visites des deux bouts de la rue.",
        ],
      },
    ],
  },
  is_it_a_cake: {
    name: ["Is it cake?", "C’est du gâteau ?"],
    question: [
      "At the festival the baker made a cake that looks exactly like our field compass. I put them down together.",
      "Pour la fête, le pâtissier a fait un gâteau identique à notre boussole. Je les ai posés ensemble.",
    ],
    actions: [
      {
        label: ["Follow the ants", "Suivre les fourmis"],
        result: [
          "They lead us to the icing. Two are promoted to scouts.",
          "Elles nous conduisent au glaçage. Deux passent éclaireuses.",
        ],
      },
      {
        label: ["Check which points north", "Chercher le nord"],
        result: [
          "Both. We turn the table a quarter turn and pack the one that changes its mind.",
          "Les deux. On tourne la table d’un quart de tour et on emporte celle qui change d’avis.",
        ],
      },
    ],
  },
  naked_and_afraid_corporate_retreat: {
    name: ["The leadership trial", "L’épreuve de direction"],
    question: [
      "The team building exercise has left the team on the wrong side of a stream. The word synergy is floating downstream on a plank.",
      "L’exercice de cohésion a laissé l’équipe du mauvais côté du ruisseau. Le mot synergie descend le courant sur une planche.",
    ],
    actions: [
      {
        label: ["Send a dry change of clothes", "Envoyer des habits secs"],
        result: [
          "A pair of socks achieves in thirty seconds what the retreat couldn’t in three days.",
          "Une paire de chaussettes réussit en trente secondes ce que le stage a tenté pendant trois jours.",
        ],
      },
      {
        label: ["Ask who found the ford", "Chercher qui a trouvé le gué"],
        result: [
          "The intern redraws the map. This time we leave space for the stream.",
          "La stagiaire refait la carte. Cette fois on laisse de la place au ruisseau.",
        ],
      },
    ],
  },
  the_algorithm_knows: {
    name: ["Ninety-nine per cent", "Quatre-vingt-dix-neuf pour cent"],
    question: [
      "The Oracle gives two neighbours a match of 99 per cent. Both say no. The elders keep pointing at the screen.",
      "L’Oracle voit une compatibilité de 99 % entre deux voisins. Les deux refusent. Les anciens montrent encore l’écran du doigt.",
    ],
    actions: [
      {
        label: ["File both refusals", "Consigner les deux refus"],
        result: [
          "A rare perfect score. Two people asked and two people heard.",
          "Score parfait, pour une fois. Deux personnes consultées, deux personnes entendues.",
        ],
      },
      {
        label: ["Retire the Oracle", "Retirer l’Oracle"],
        result: [
          "The case becomes a mirror. It gives the same answer every morning and nobody has to marry it.",
          "Le boîtier devient un miroir. Il donne la même réponse tous les matins et personne n’a besoin de l’épouser.",
        ],
      },
    ],
  },
}
export const FAIR = prizes.map(([key, first, second]) => ({
  ...stories[key]!,
  key,
  reward: [FAIR_REWARD[first as keyof typeof FAIR_REWARD], FAIR_REWARD[second as keyof typeof FAIR_REWARD]],
}))
