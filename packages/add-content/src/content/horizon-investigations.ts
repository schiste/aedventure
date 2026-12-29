import map from "./horizon-investigations.json"
import { WAYMARKS } from "./horizon-treasures"

// These are original fragments from the hero's copies. They point toward
// the private correspondence without furnishing that missing primary source.
type Line = readonly [en: string, fr: string]
interface Case {
  title: Line
  question: Line
  options: [Line, Line, Line]
  hint: Line
  link: Line
  coda: Line
  fragments: [Line, Line, Line, Line, Line, Line]
}

const cases: Record<string, Case> = {
  drums: {
    title: ["Drums in the post", "Tambours par la poste"],
    question: [
      "What excuse got the drums into the caves?",
      "Quel prétexte a fait entrer les tambours dans les grottes ?",
    ],
    options: [
      ["To scare off animals", "Faire fuir les bêtes"],
      ["To stop the Filter", "Arrêter le Filtre"],
      ["To calm the families", "Rassurer les familles"],
    ],
    hint: [
      "It’s an order for a nervous household in 2032. The Silence is two years away.",
      "C’est une commande pour des familles inquiètes en 2032. Le Silence aura lieu deux ans plus tard.",
    ],
    link: [
      "January 2032. Someone called @QuietDad_FR suggested a steady rhythm to ease the stress underground. I’ve played that rhythm for most of my life.",
      "Janvier 2032. Un certain @QuietDad_FR proposait un rythme continu contre le stress sous terre. J’ai joué ce rythme presque toute ma vie.",
    ],
    coda: [
      "Six copies, one delivery list. Henri signed for the drums. Somebody added a seventh for a child who hated being left out.",
      "Six copies du même bon. Henri a signé pour les tambours. Quelqu’un en a ajouté un septième pour un enfant qui voulait participer.",
    ],
    fragments: [
      [
        "The stamp holds an envelope shut. Inside, a 2032 order for drums. Filed under ‘family morale’.",
        "Le cachet ferme une enveloppe. Dedans, une commande de tambours de 2032, classée « moral des familles ».",
      ],
      [
        "The token was wrapped in a ferry bill. ‘Six drums for anxious families.’ They charged each drum an adult fare.",
        "Le jeton était dans une facture du bac. « Six tambours pour familles anxieuses. » Chaque tambour a payé le tarif adulte.",
      ],
      [
        "A 2032 lending slip in the fork’s case. ‘Percussion for stress relief.’ Someone owes the library three centuries’ rent.",
        "Dans l’étui du diapason, un prêt de 2032. « Percussions contre le stress. » On doit trois siècles de loyer à la bibliothèque.",
      ],
      [
        "The punch still grips a baggage tag. ‘Morale kit. Six drums.’ No one punched the return ticket.",
        "La pince mord encore une étiquette à bagage. « Trousse de réconfort. Six tambours. » Le retour n’est pas composté.",
      ],
      [
        "I unroll a copy from the ring. ‘Rhythm to ease the isolation.’ I wonder how the pigeon felt about that.",
        "Je déroule le billet de la bague. « Du rythme contre la solitude. » Je me demande ce qu’en pensait le pigeon.",
      ],
      [
        "Twisted in the wire, a footnote to the drum order. ‘For peace of mind.’ Our ancestors had very strange minds.",
        "Le muselet retient une note sur les tambours. « Pour la tranquillité d’esprit. » Nos ancêtres avaient de drôles d’esprits.",
      ],
    ],
  },
  stone: {
    title: ["A roof fifty metres thick", "Cinquante mètres de toit"],
    question: ["What did the surveyors measure?", "Que mesuraient les géomètres ?"],
    options: [
      ["Rock above the sleepers", "La roche au-dessus des dormeurs"],
      ["Distance from the door", "La distance depuis l’entrée"],
      ["Water under the bunks", "L’eau sous les lits"],
    ],
    hint: [
      "Somebody drew a bed under a cliff. Follow the arrow up.",
      "Un lit est dessiné sous la falaise. Suis la flèche vers le haut.",
    ],
    link: [
      "On 8 August 2032, @QuietDad_FR advised at least fifty metres of rock overhead. A long tunnel alone wasn’t enough. He gave no reason.",
      "Le 8 août 2032, @QuietDad_FR conseillait au moins cinquante mètres de roche au-dessus des têtes. Une longue galerie ne suffisait pas. Aucune explication.",
    ],
    coda: [
      "Six plans use the marks Georges taught Henri in the Bresme quarries. The instruction came from a stranger. Knowing where to dig came from Grandpa.",
      "Les six plans portent les signes que Georges a enseignés à Henri dans les carrières de la Bresme. La consigne venait d’un inconnu. Le savoir venait de Papi.",
    ],
    fragments: [
      [
        "The pinion turns a paper hill. A bed slides in until fifty metres of hillside sit between it and the sky.",
        "Le pignon fait tourner une colline de papier. Un lit se glisse sous cinquante mètres de roche.",
      ],
      [
        "Unfold the rule and there’s a little cross-section. Fifty metres from pillow to pasture. Straight up.",
        "Sur le mètre déplié, une coupe de terrain. Cinquante mètres de l’oreiller au pré. À la verticale.",
      ],
      [
        "A tiller’s note in the seed bag. ‘Above the shelter, leave 50 m of stone in place.’ Bold request for a gardener.",
        "Dans les graines, une note au jardinier. « Laisser 50 m de roche au-dessus du refuge. » Quelqu’un surestime sa pelle.",
      ],
      [
        "In the mirror I can read the tracing backwards. ‘Measure the roof above every cot.’ Mine used to leak.",
        "Dans le miroir, je déchiffre le calque à l’envers. « Mesurer le toit au-dessus de chaque lit. » Le mien prenait l’eau.",
      ],
      [
        "A string tied to the clapper has fifty knots. The label says ‘minimum cover above the dormitory’.",
        "Une ficelle au battant compte cinquante nœuds. L’étiquette indique « épaisseur minimale au-dessus du dortoir ».",
      ],
      [
        "The shoe pins down a rejected plan. A hundred metres of gallery, barely ten of rock above the beds.",
        "Le fer retient un plan refusé. Cent mètres de galerie, à peine dix de roche au-dessus des lits.",
      ],
    ],
  },
  rooster: {
    title: ["The saint with spurs", "Le saint aux ergots"],
    question: [
      "Who woke David Chen at half past four?",
      "Qui réveillait David Chen à quatre heures et demie ?",
    ],
    options: [
      ["A bell-ringer", "Un sonneur"],
      ["His neighbour’s rooster", "Le coq du voisin"],
      ["The first shift below ground", "La relève du matin"],
    ],
    hint: [
      "These copies come from a Toulouse flat. Look for feathers.",
      "Ces copies viennent d’un appartement de Toulouse. Cherche les plumes.",
    ],
    link: [
      "Jean-Claude was a rooster in a studio flat. David wrote two thousand words about him for Sleepless in Decibels. I have read shorter constitutions.",
      "Jean-Claude était un coq dans un studio. David lui a consacré deux mille mots dans Sleepless in Decibels. J’ai lu des constitutions plus courtes.",
    ],
    coda: [
      "The copies trace back to the Tarn. David saved his sister Sarah’s acoustics papers too. We inherited two sacred texts and one is a noise complaint.",
      "Les copies remontent au Tarn. David a aussi sauvé les travaux d’acoustique de sa sœur Sarah. Deux textes sacrés, dont une plainte pour tapage.",
    ],
    fragments: [
      [
        "The fossil was packed in a copy of David’s complaint. ‘My neighbour’s poultry has given up sleeping.’ A tiny comb in the margin.",
        "Le fossile était emballé dans la plainte de David. « La volaille de mon voisin a renoncé au sommeil. » Une petite crête dans la marge.",
      ],
      [
        "The key has a bird tag. Somebody copied a Toulouse address under ‘Jean-Claude, escaped rooster’. An apartment. Third floor.",
        "Sur la clé, une fiche d’oiseau. « Jean-Claude, coq en fuite. » On a recopié son adresse à Toulouse. Un appartement. Troisième étage.",
      ],
      [
        "The thread leads to a crowing bird over a bed. Beneath it the weaver stitched ‘David Chen, Toulouse, 4.30 am’.",
        "Le fil mène à un coq qui chante au-dessus d’un lit. La légende brodée dit « David Chen, Toulouse, 4 h 30 ».",
      ],
      [
        "The ledger ranks the bells by volume. In first place, a rooster. From Toulouse. David’s handwriting gets angrier each line.",
        "Le registre classe les cloches par volume. Premier, un coq. De Toulouse. L’écriture de David s’énerve de ligne en ligne.",
      ],
      [
        "On the bowls, a cockerel and a man with two pillows over his head. ‘Jean-Claude and David.’ I hope I’ve got them the right way round.",
        "Sur les bols, un coq et un homme sous deux oreillers. « Jean-Claude et David. » J’espère avoir compris dans quel ordre.",
      ],
      [
        "A boarding form for a rooster, folded round the key. ‘Jean-Claude sings at 4.30.’ Somebody has written ‘He absolutely does.’",
        "Autour de la clé, une fiche de pension pour coq. « Jean-Claude chante à 4 h 30. » On a ajouté « Ça, je confirme. »",
      ],
    ],
  },
  accordion: {
    title: ["The last encore", "Le rappel de trop"],
    question: [
      "What brought Sleepless in Decibels together?",
      "Qu’est-ce qui a réuni Sleepless in Decibels ?",
    ],
    options: [
      ["An evacuation exercise", "Un exercice d’évacuation"],
      ["A music festival keeping parents up", "La Fête de la musique empêchait les parents de dormir"],
      ["A weather bulletin", "Un bulletin météo"],
    ],
    hint: [
      "The date on the festival posters is 21 June 2026. Listen for a baby.",
      "Sur les affiches de la fête, on lit le 21 juin 2026. Écoute le bébé.",
    ],
    link: [
      "A sleepless father complained about an accordion on the night of the Fête de la musique. Other parents joined him online. He signed @NapTimeNinja.",
      "Un père épuisé s’est plaint d’un accordéon le soir de la Fête de la musique. D’autres parents l’ont rejoint en ligne. Il signait @NapTimeNinja.",
    ],
    coda: [
      "Five years later Henri asked that same group if anyone had looked at caves. Forty-seven replies. Mostly laughter. Enough serious answers to start the Unplugged.",
      "Cinq ans après, Henri a demandé à ce même groupe qui avait repéré des grottes. Quarante-sept réponses. Beaucoup de rires. Assez de réponses sérieuses pour fonder les Débranchés.",
    ],
    fragments: [
      [
        "An old complaint taped inside the bell. ‘Festival night, baby awake again. Could the accordionist take five?’",
        "Une plainte collée dans la cloche. « Soir de fête, bébé encore réveillé. L’accordéoniste peut faire une pause ? »",
      ],
      [
        "The rivet held a poster for 21 June. Somebody drew a furious baby on the accordion player’s knee.",
        "Le rivet tenait une affiche du 21 juin. Quelqu’un a dessiné un bébé furieux sur les genoux de l’accordéoniste.",
      ],
      [
        "A clipping in the almanac. ‘New group for parents kept awake on festival night.’ It has tiny bags under its eyes.",
        "Un article dans l’almanach. « Nouveau groupe de parents privés de sommeil le soir de la fête. » Même le titre a des cernes.",
      ],
      [
        "The plumb line’s paper sleeve is an old festival flyer. A father has counted the encores since his daughter woke up. Six.",
        "La gaine du fil à plomb est un tract de la fête. Un père a compté les rappels depuis le réveil de sa fille. Six.",
      ],
      [
        "Through the prism I can read the tiny print. ‘June festival. Accordion. Baby awake. Is anyone else up?’",
        "Le prisme grossit les petites lettres. « Fête de juin. Accordéon. Bébé réveillé. Qui d’autre est debout ? »",
      ],
      [
        "A signal flag made from a festival banner. On the back, a chorus of parents demanding a lullaby and a lie-in.",
        "Un drapeau taillé dans la banderole d’une fête. Au dos, des parents réclament en chœur une berceuse et une grasse matinée.",
      ],
    ],
  },
  fund: {
    title: ["An unsigned gift", "Un don sans signature"],
    question: ["What can I prove about the payment?", "Que puis-je prouver sur le versement ?"],
    options: [
      ["It paid a musician", "Il a payé un musicien"],
      ["Henri sent it", "Henri l’a envoyé"],
      ["The donor left no name", "Le donateur est resté anonyme"],
    ],
    hint: [
      "Check the space for a signature. A recipient’s name doesn’t identify the sender.",
      "Regarde la case de la signature. Le nom du bénéficiaire ne dit rien sur l’expéditeur.",
    ],
    link: [
      "On 25 June 2032 somebody gave the Unplugged fifteen thousand euros for supplies. I know what they bought. The sender left no name.",
      "Le 25 juin 2032, quelqu’un a donné quinze mille euros aux Débranchés pour acheter des provisions. Je sais ce qu’ils ont acheté. J’ignore qui a payé.",
    ],
    coda: [
      "Put all six together and a margin note appears. Henri thought at worst they’d be left with a lot of camping gear. My family still calls this place the campsite.",
      "En réunissant les six bouts, je peux lire la marge. Au pire, pensait Henri, il nous resterait du matériel de camping. Chez nous, on dit encore « le camping ».",
    ],
    fragments: [
      [
        "The biscuit tin holds a receipt for provisions. ‘Gift, June 2032.’ An empty line where the donor should be. I checked for crumbs.",
        "La boîte à biscuits contient un reçu pour des vivres. « Don, juin 2032. » Rien sur la ligne du donateur. J’ai vérifié sous les miettes.",
      ],
      [
        "Between the tides, fifteen thousand euros came in. Under ‘From’ someone drew a pair of empty pockets.",
        "Entre deux marées, quinze mille euros sont entrés. Sous « De la part de », quelqu’un a dessiné deux poches vides.",
      ],
      [
        "I rub the tile with charcoal. ‘June supplies.’ The amount comes through. The box for the donor was left clean.",
        "Je frotte la dalle au charbon. « Vivres de juin. » Le montant apparaît. La case du donateur est vierge.",
      ],
      [
        "The ticket is printed on the back of a donation slip. Amount, date and recipient all there. The giver’s name is missing.",
        "Le ticket est imprimé au dos d’un reçu de don. Montant, date, bénéficiaire. Il manque le nom du donateur.",
      ],
      [
        "Under the cargo manifest a thin copy reads ‘Provisions paid in full, benefactor anonymous’. I count four different spellings of anonymous.",
        "Sous le manifeste, un double dit « Provisions réglées, bienfaiteur anonyme ». Je compte quatre orthographes du mot anonyme.",
      ],
      [
        "Someone used a donation form to practise stitches. The sender’s box is perfectly empty. Even the needle missed it.",
        "On a appris à broder sur une fiche de don. La case du donateur est restée vide. Même l’aiguille l’a évitée.",
      ],
    ],
  },
  promise: {
    title: ["The second name", "Le deuxième nom"],
    question: ["What did Marc do before the Silence?", "Qu’a fait Marc avant le Silence ?"],
    options: [
      ["He joined Henri’s group", "Il a rejoint le groupe d’Henri"],
      ["He closed the shelters", "Il a fermé les abris"],
      ["He founded Le Carrefour", "Il a fondé le Carrefour"],
    ],
    hint: [
      "Compare the registers dated 15 September with the date of the Silence.",
      "Compare les registres du 15 septembre avec la date du Silence.",
    ],
    link: [
      "In Lyon on 15 September 2034, Marc Delacroix joined Henri’s group. Beside his name, another hand pencilled @QuietDad_FR. Who added that?",
      "À Lyon, le 15 septembre 2034, Marc Delacroix a rejoint le groupe d’Henri. Près de son nom, une autre main a écrit @QuietDad_FR au crayon. Qui a ajouté ça ?",
    ],
    coda: [
      "All six copies carry the same pencilled mark. A traveller swore Marc was @NapTimeNinja too. I have six copies of a rumour and no letter in his hand.",
      "Les six copies portent la même marque au crayon. Un voyageur jurait que Marc signait aussi @NapTimeNinja. J’ai six copies d’une rumeur et pas une lettre de sa main.",
    ],
    fragments: [
      [
        "A scrap in the watch case. ‘Lyon. 15 September. Add Marc and family to Henri’s list.’ The minute hand points at a pencilled name.",
        "Un papier dans le chronomètre. « Lyon. 15 septembre. Ajouter Marc et sa famille à la liste d’Henri. » L’aiguille pointe un nom au crayon.",
      ],
      [
        "Through the blue glass, a register entry darkens. ‘Delacroix, Marc. Admitted with family to the Unplugged. September 2034.’",
        "À travers le verre bleu, une inscription se précise. « Delacroix, Marc. Admis chez les Débranchés avec sa famille. Septembre 2034. »",
      ],
      [
        "Two names run up the spiral. A note at the top reads ‘Henri welcomed Marc on the fifteenth, in Lyon’.",
        "Deux noms remontent l’escalier. En haut, une note dit « Henri a accueilli Marc le quinze, à Lyon ».",
      ],
      [
        "A roll call inside the baton. In September 2034 Henri added a new household. ‘M. Delacroix and family.’",
        "Un rôle d’appel dans le bâton. En septembre 2034, Henri a ajouté un foyer. « M. Delacroix et sa famille. »",
      ],
      [
        "The wax lifts a corner of the carbon copy. ‘Membership accepted. Marc Delacroix. Lyon, September 2034.’",
        "La cire soulève un coin du papier carbone. « Adhésion acceptée. Marc Delacroix. Lyon, septembre 2034. »",
      ],
      [
        "The pass came with a witness slip. ‘Marchand took the Delacroix family in before the Silence.’ Nobody signed the second line.",
        "Avec le laissez-passer, une déposition. « Marchand a accueilli la famille Delacroix avant le Silence. » Personne n’a signé la deuxième ligne.",
      ],
    ],
  },
}

// File order is stable in the save. The cells below point at real keys in
// the same 3 km grid used by the expedition, irrespective of viewing zoom.
export const HORIZON_CASES = map.map(({ name, cells }, file) => {
  const story = cases[name]
  if (!story || story.fragments.length !== cells.length) throw Error("Incomplete dossier " + name)
  const clues = cells.map((cell, index) => {
    const site = WAYMARKS.get(cell)
    if (!site) throw Error("Missing investigation site " + cell)
    return { cell, item: site.item, place: site.name, fragment: story.fragments[index] }
  })
  return { ...story, name, file, clues }
})
