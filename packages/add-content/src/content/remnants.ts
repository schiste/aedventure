// A municipal counter run by an increasingly unreliable volunteer. These
// objects and their transmission are inventions. See docs/expedition-relics.md
// for the source of each account and what the Hero can reasonably know.
type Line = readonly [en: string, fr: string]
interface Folio {
  id: string
  land: Line
  name: Line
  detail: Line
  trace: Line
  pages: readonly [Line, Line, Line]
}
export const LOST_COUNTER = [
  {
    id: "item.paper_boat",
    land: ["Fields crossed by rivers", "Champs traversés par un cours d’eau"],
    name: ["The paper ferry", "Le bac en papier"],
    detail: [
      "Rest without spending a pack in riverside fields.",
      "Repos gratuit dans les champs au bord de l’eau.",
    ],
    trace: ["The silt holds a blue wax seal.", "Un cachet de cire bleue dépasse du limon."],
    pages: [
      [
        "One blue envelope, addressed to the other bank. Inside, a map folded into a boat. I ought to unfold it. I launch it instead.",
        "Une enveloppe bleue, adressée à l’autre rive. Dedans, une carte pliée en bateau. Je devrais la déplier. Je la mets à l’eau.",
      ],
      [
        "Another little fleet. Children of the Unplugged used to race these to the pumps. The winner got to turn the handle. I begin to understand the adults.",
        "Encore une flottille. Les enfants des Débranchés faisaient la course jusqu’aux pompes. Le gagnant avait le droit de tourner la manivelle. Je commence à comprendre les adultes.",
      ],
      [
        "Three creases meet at a spring. The pumps are still here. A tin mug hangs from each, with the winner’s name scratched inside.",
        "Trois plis se croisent sur une source. Les pompes sont encore là. À chacune pend un quart en fer, le nom du gagnant gravé au fond.",
      ],
    ],
  },
  {
    id: "item.rooster_clock",
    land: ["Farmland", "Cultures"],
    name: ["Jean-Claude, portable edition", "Jean-Claude de poche"],
    detail: [
      "Gathering on farmland yields one extra pack and one extra supply.",
      "Dans les cultures, chaque récolte rapporte une ration et une provision de plus.",
    ],
    trace: ["A tiny brass comb sticks out of the grain.", "Une crête en laiton émerge du grain."],
    pages: [
      [
        "The dial is jammed at half past four. The farmer kept a written complaint from a David Chen of Toulouse. Half past four appears fourteen times.",
        "Le cadran est bloqué sur quatre heures et demie. Le fermier a conservé la plainte d’un certain David Chen, de Toulouse. Quatre heures et demie revient quatorze fois.",
      ],
      [
        "It had a snooze button. The button made a second, slightly smaller rooster come out.",
        "Il y avait une touche pour dormir cinq minutes de plus. Elle faisait sortir un deuxième coq, légèrement plus petit.",
      ],
      [
        "David survived. Somebody in the Tarn made these in his honour. Mine wakes me in time to get to the grain before the birds.",
        "David a survécu. Dans le Tarn, on a fabriqué ces réveils en son honneur. Le mien me lève assez tôt pour passer avant les oiseaux.",
      ],
    ],
  },
  {
    id: "item.woods_compass",
    land: ["Woodland", "Bois"],
    name: ["Compass for a child", "Boussole d’enfant"],
    detail: [
      "Investigate, explore and gather 25% faster in woodland.",
      "Enquête, exploration et récolte accélérées de 25 % dans les bois.",
    ],
    trace: ["Pine resin has set around a brass hinge.", "Une charnière de laiton prise dans la résine."],
    pages: [
      [
        "A compass case on a loop short enough for a child’s wrist. Inside someone drew a cave, a pine and a grandfather with magnificent ears.",
        "Un étui de boussole avec une dragonne pour poignet d’enfant. Dedans, un dessin de grotte, un pin et un grand-père aux oreilles magnifiques.",
      ],
      [
        "In 1994 little Henri Marchand spent three hours lost in the caves. When Georges found him he was listening to the water drip.",
        "En 1994, le petit Henri Marchand s’est perdu trois heures dans les grottes. Quand Georges l’a retrouvé, il écoutait tomber les gouttes d’eau.",
      ],
      [
        "The needle swings north. A second arrow etched on the lid points straight at me. Under it a small child has written HOME.",
        "L’aiguille file au nord. Une seconde flèche gravée sur le couvercle me désigne. Dessous, une main d’enfant a écrit MAISON.",
      ],
    ],
  },
  {
    id: "item.red_deck",
    land: ["Towns", "Bourgs"],
    name: ["Exhibit No. 7", "Pièce à conviction n° 7"],
    detail: [
      "Each first exploration in a town earns an extra note.",
      "Une note de plus à la première exploration de chaque bourg.",
    ],
    trace: [
      "A red cable leads under a council counter.",
      "Un fil rouge disparaît sous un guichet de mairie.",
    ],
    pages: [
      [
        "A noise complaint. My ancestor Kaylee attempted to mix records in the third week underground. Even the people who liked her filed one.",
        "Une plainte pour tapage. La troisième semaine sous terre, mon aïeule Kaylee a tenté de mixer des disques. Même les gens qui l’aimaient ont porté plainte.",
      ],
      [
        "Article 7 of the Bresme Cave Code. Drumming, yes. Singing, yes. DJing in common rooms, absolutely never again. The clerk has underlined ‘again’ through four sheets of paper.",
        "Article 7 du code des grottes de la Bresme. Tambour, oui. Chant, oui. Mixer en salle commune, plus jamais. Le greffier a souligné « jamais » à travers quatre feuilles.",
      ],
      [
        "The red turntable works. I lower the needle with the volume off. One by one the clerks lean in. For the first time in three centuries a Lindquist has a waiting audience.",
        "La platine rouge marche. Je pose le diamant, volume à zéro. Un à un, les employés se penchent. Pour la première fois en trois siècles, on attend qu’un Lindquist joue.",
      ],
    ],
  },
  {
    id: "item.georges_pick",
    land: ["Uplands", "Hauteurs"],
    name: ["The quarry lesson", "La leçon du carrier"],
    detail: [
      "Each first exploration in the uplands yields one scrap for the workbench.",
      "Un débris pour l’établi à la première exploration de chaque case des hauteurs.",
    ],
    trace: ["A row of small blows in the limestone.", "Une rangée de petits coups dans le calcaire."],
    pages: [
      [
        "A chipped hammer. The first page in the quarry primer shows the same grip Georges taught his grandson. Thumb out of the way. A thumb is drawn separately.",
        "Un marteau ébréché. Le manuel du carrier montre la prise que Georges enseignait à son petit-fils. Écartez le pouce. Un pouce est dessiné à part.",
      ],
      [
        "A section of roof. The old diggers measured the thickness of rock above their heads. A long way in could still be a very short way up.",
        "Une coupe du plafond. Les anciens mesuraient la roche au-dessus de leur tête. On pouvait s’enfoncer très loin et rester tout près de la surface.",
      ],
      [
        "One tap for stone. Two for a hollow. A bright little ping for the metal my bench eats by the handful.",
        "Un coup pour la pierre. Deux pour le vide. Un petit tintement clair pour le métal que mon établi dévore à pleines poignées.",
      ],
    ],
  },
  {
    id: "item.stray_boots",
    land: ["Marsh", "Marais"],
    name: ["The other pair", "L’autre paire"],
    detail: [
      "See one extra ring while standing in a marsh. This gives no protection.",
      "Un anneau de vue en plus dans les marais, sans protection supplémentaire.",
    ],
    trace: ["Two different soles pressed into the peat.", "Deux semelles différentes dans la tourbe."],
    pages: [
      [
        "One boot has a red lace, the other yellow. Marie used to sort our boots this way. Julien still managed to leave with two left ones.",
        "Un lacet rouge, un jaune. Marie triait nos bottes comme ça. Julien a quand même réussi à partir avec deux gauches.",
      ],
      [
        "At the water line I find a survey mark at Marie’s eye level. When my cousins died I told the doctors every symptom. Nobody asked how tall they were.",
        "Au bord de l’eau, une marque de relevé à la hauteur des yeux de Marie. Quand mes cousins sont morts, j’ai décrit chaque symptôme aux médecins. Personne ne m’a demandé leur taille.",
      ],
      [
        "These boots belong to someone else. I leave the laces as I found them. From the top of the measuring post I can see the next bank.",
        "Ces bottes sont à quelqu’un d’autre. Je laisse les lacets comme je les ai trouvés. Du haut de la borne, je vois la rive suivante.",
      ],
    ],
  },
  {
    id: "item.bell_buoy",
    land: ["Coast", "Littoral"],
    name: ["The bell under the palm", "La cloche sous la paume"],
    detail: [
      "Coastal stores replenish 90 seconds sooner per use.",
      "Sur la côte, les réserves se renouvellent 90 secondes plus tôt par unité.",
    ],
    trace: ["The rope twitches with the tide.", "Le cordage tressaute avec la marée."],
    pages: [
      [
        "The buoy has no clapper. A handprint shows where to touch it. I wait. The tide knocks twice against my palm.",
        "La bouée n’a pas de battant. Une empreinte indique où poser la main. J’attends. La marée frappe deux fois dans ma paume.",
      ],
      [
        "The Filter took the long cry of bells over water. A hand on metal still feels the boat on the other end of the line.",
        "Le Filtre a pris la longue plainte des cloches sur l’eau. La main posée sur le métal sent encore le bateau au bout du fil.",
      ],
      [
        "The last tide table tells me when the baskets come back. Somebody drew a fish on every Sunday. I draw one on Tuesday to see what happens.",
        "Le dernier annuaire des marées donne l’heure de retour des paniers. Quelqu’un a dessiné un poisson chaque dimanche. J’en ajoute un le mardi pour voir.",
      ],
    ],
  },
  {
    id: "item.wedding_cups",
    land: ["Vines", "Vignes"],
    name: ["Wedding service for two", "Service de noces pour deux"],
    detail: [
      "Rest among vines heals two wound units instead of one.",
      "Dans les vignes, le repos soigne deux points de blessure au lieu d’un.",
    ],
    trace: ["A strip of scarlet ribbon among the tendrils.", "Un ruban écarlate accroché aux vrilles."],
    pages: [
      [
        "In the fourth year after the Silence, Kaylee married Théo Marchand. The guest list has a column for ‘Attending under protest’.",
        "En l’an quatre après le Silence, Kaylee a épousé Théo Marchand. La liste des invités prévoit une colonne « Présent sous réserve ».",
      ],
      [
        "Two cups tied together. I try drinking. I pour half my water down my shirt. This explains the expression on the groom’s face.",
        "Deux tasses attachées ensemble. J’essaie de boire. La moitié de l’eau finit dans ma chemise. Ça explique la tête du marié.",
      ],
      [
        "Théo died in a tunnel collapse in year twelve. At every wedding since, the second cup has gone to the person sitting alone.",
        "Théo est mort dans un éboulement en l’an douze. Depuis, à chaque noce, la deuxième tasse va à la personne assise seule.",
      ],
    ],
  },
] as const satisfies readonly Folio[]
type ObjectId = (typeof LOST_COUNTER)[number]["id"]
export const LOST_ITEMS = {
  "item.missing_property": {
    name: ["Lost property book", "Registre des objets trouvés"],
    detail: [
      "Three finds in the same kind of ground restore one object. I have appointed myself chief clerk.",
      "Trois trouvailles en terrain semblable rendent vie à un objet. Je m’autoproclame chef du service.",
    ],
  },
  ...(Object.fromEntries(
    LOST_COUNTER.map(({ id, name, detail }, art) => [id, { name, detail, art }]),
  ) as Record<ObjectId, { name: Line; detail: Line; art: number }>),
} as const
