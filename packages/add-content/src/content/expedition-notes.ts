// A diary fragment after recording tracks at a particular 500 m location.
// Coordinates in comments are story parent q,r and zero-based section.
// Source IDs select real sites from the compiled OSM survey. The entries
// themselves are invented. The seven unmarked approaches use an address.
type Note = readonly [english: string, french: string]

export const SURVEY_NOTES: Readonly<Record<string, Note>> = {
  // 0,3,5 · La Belle Étoile
  "node/903736615": [
    "The sky has a hole the size of my thumbnail. Through it I can see one more sky.",
    "Le ciel est troué, juste de la taille de mon ongle. Derrière, encore un ciel.",
  ],
  // 0,3,11 · La Filonnière
  "node/903769129": [
    "A length of tape runs under the hedge. I followed it to the other side of a song.",
    "Une bande file sous la haie. Je l’ai suivie jusqu’à l’autre bout d’une chanson.",
  ],
  // 0,3,19 · Bois Gaultier
  "node/3143563181": [
    "The trees have the same red slash as our map. Here it means “cut here”.",
    "Sur les arbres, le même trait rouge que sur notre carte. Ici, ça veut dire « couper ».",
  ],
  // 0,3,20 · Les Fourneaux
  "node/10008148268": [
    "Six cold ovens. One warm brick. I gave it a full report on the state of my feet.",
    "Six fours froids. Une brique tiède. Je lui ai fait un rapport complet sur mes pieds.",
  ],
  // 0,3,22 · Pernay
  "node/1426459844": [
    "I drew the Studio around an old pinhole. There’s room on the paper for a whole town.",
    "J’ai dessiné le Studio autour du trou d’épingle. Il reste sur le papier de quoi bâtir une ville.",
  ],

  // 6,0,22 · Approach
  "6,0,22": [
    "The hourly roll is still here. I signed the space Marie left me. Just the one line.",
    "La feuille d’appel est toujours là. J’ai signé à l’endroit prévu par Marie. Une seule ligne.",
  ],

  // -6,2,39 · Soumeau
  "node/10169327318": [
    "Tracks go down to the pond in pairs. Whatever came out had hired a third foot.",
    "Les traces vont par deux vers l’étang. Au retour, la bête a loué un troisième pied.",
  ],
  // -6,2,40 · La Pente Arrault
  "node/10169314514": [
    "My pencil rolled down the slope. On the way back I drew a contour line behind it.",
    "Mon crayon a dévalé la pente. En remontant, j’ai tracé sa courbe de niveau.",
  ],
  // -6,2,42 · La Pouble
  "node/10583835932": [
    "A reed got stuck in my boot. Now it plays whenever I take a wrong step.",
    "Un roseau s’est coincé dans ma botte. Il joue chaque fois que je fais un faux pas.",
  ],
  // -6,2,44 · Le Perré
  "node/1233425683": [
    "On the stone bank, waves turn the pages of a book one at a time.",
    "Sur la berge empierrée, les vagues tournent les pages d’un livre une à une.",
  ],

  // -6,3,2 · Porte Fortifiée
  "node/5243005421": [
    "I went through the gate sideways. The fee is per shoulder.",
    "J’ai passé la porte de profil. On fait payer à l’épaule.",
  ],
  // -6,3,15 · Calvaire de Bourgneuf
  "node/10169314501": [
    "Someone left a dry pair of socks at the foot of the cross. I understand pilgrimage.",
    "On a posé des chaussettes sèches au pied de la croix. Je comprends les pèlerinages.",
  ],

  // -5,3,15 · La Fuye
  "node/1238166722": [
    "A pigeonhole for every house. The postmaster has feathers up to his eyebrows.",
    "Une case par maison dans le pigeonnier. Le receveur a des plumes jusqu’aux sourcils.",
  ],
  // -5,3,17 · Les Beilleaux
  "node/1073831844": [
    "Three rooftops in a row have arrows pointing to a fourth. The fourth took off.",
    "Sur trois toits, des flèches désignent le quatrième. Le quatrième s’est envolé.",
  ],
  // -5,3,18 · La Pichonnière
  "node/1073832953": [
    "A nest lined with old request slips. Every dancer asked for the same slow number.",
    "Un nid tapissé de dédicaces. Tout le bal réclamait le même slow.",
  ],
  // -5,3,33 · La Grande Vignellerie
  "node/1239562206": [
    "Each vine has a metal tag. The wind has just read out the entire wine list.",
    "Une étiquette en métal par cep. Le vent vient de lire toute la carte des vins.",
  ],
  // -5,3,35 · La Grande Métairie
  "node/1239562212": [
    "I found a long table set for swallows. One place left for a guest with hands.",
    "Une longue table est dressée pour les hirondelles. Une place pour un invité à mains.",
  ],

  // -3,1,22 · Approach
  "-3,1,22": [
    "The furrows end at the trees. The last ploughman turned back and planted his boots.",
    "Les sillons s’arrêtent au bois. Le dernier laboureur a fait demi-tour et planté ses bottes.",
  ],

  // -2,-1,22 · Menhir de Vaujours
  "node/3103666115": [
    "I asked the standing stone how long it had been waiting. It made room beside it.",
    "J’ai demandé au menhir depuis quand il attendait. Il m’a fait une place.",
  ],
  // -2,-1,42 · Vaujours
  "node/3101847581": [
    "The castle’s shadow reaches the lane. A child has drawn a second castle in it.",
    "L’ombre du château va jusqu’au chemin. Un enfant y a dessiné un autre château.",
  ],

  // -2,1,45 · Château de la Fresnaye
  "node/1501667422": [
    "My whole view of the château fits through a single broken tooth in the gate.",
    "Je vois tout le château dans la brèche d’une seule dent de la grille.",
  ],

  // -2,6,34 · Les Bordebures
  "node/9995210153": [
    "Each fence post has a fork cut into it. My heel finds the note on the way back.",
    "Un diapason gravé sur chaque piquet. Au retour, mon talon retrouve la note.",
  ],

  // -1,1,22 · Approach
  "-1,1,22": [
    "The trees grow so close I had to fold the map down to the width of one decision.",
    "Les arbres sont si serrés que j’ai dû replier la carte à la largeur d’une décision.",
  ],

  // -1,2,8 · Croix Zizi
  "node/1449865171": [
    "Marie would have made me read the name of this cross aloud. So I did.",
    "Marie m’aurait fait lire le nom de cette croix à voix haute. Alors je l’ai fait.",
  ],
  // -1,2,38 · La Petite Bruyère
  "node/3138791380": [
    "Only the tips of the heather move. Underneath, a whole lane of sleeping bees.",
    "Seules les pointes des bruyères bougent. Dessous, toute une rue d’abeilles endormies.",
  ],

  // -1,3,8 · Ambillou
  "node/908159774": [
    "The six pear trees share one root and six very different opinions on autumn.",
    "Les six poiriers ont une seule racine et six avis bien arrêtés sur l’automne.",
  ],
  // -1,3,9 · Les Chevaupy
  "node/10081420396": [
    "They’ve shod the ladder in the orchard. The top rung has a little saddle.",
    "On a ferré l’échelle du verger. Sur le dernier barreau, une petite selle.",
  ],
  // -1,3,10 · L'Harteloire
  "node/3138760984": [
    "A row of hooks at waist height. Every green apron has a pocket for a pear.",
    "Une rangée de patères à hauteur de taille. Sur chaque tablier vert, une poche à poire.",
  ],
  // -1,3,11 · La Glaume
  "node/3138760985": [
    "One pear has been wrapped in a page of music. The wasps are learning to read.",
    "Une poire enveloppée dans une partition. Les guêpes apprennent à lire.",
  ],
  // -1,3,12 · La Malerie
  "node/3138760986": [
    "An infirmary for bruised fruit. Today the bed nearest the window is free.",
    "Une infirmerie pour fruits talés. Aujourd’hui le lit près de la fenêtre est libre.",
  ],
  // -1,3,18 · La Mitauderie
  "node/3138760987": [
    "The drying rack casts six stripes on my shirt. Just enough lines for guitar music.",
    "La claie dessine six rayures sur ma chemise. De quoi écrire une tablature.",
  ],
  // -1,3,19 · Boyères
  "node/3138760983": [
    "The sign says Boyères, plural. I counted the houses twice to be sure.",
    "Le panneau dit Boyères, au pluriel. J’ai compté les maisons deux fois pour vérifier.",
  ],
  // -1,3,20 · Hameau des Canteries
  "node/11932552556": [
    "In the canteen a ladle hangs from every hook. I made a small, unpopular scale.",
    "À la cantine, une louche par crochet. J’ai joué une petite gamme très impopulaire.",
  ],
  // -1,3,25 · Boyère
  "node/9992487739": [
    "Boyère, singular. Somebody has brought the missing S back here in a wheelbarrow.",
    "Boyère, au singulier. Quelqu’un a ramené le S qui manque dans une brouette.",
  ],
  // -1,3,28 · La Giberdière
  "node/906585706": [
    "A game bag hangs on the hedge. The rabbits use it as a swing.",
    "Une gibecière pend à la haie. Les lapins s’en servent de balançoire.",
  ],
  // -1,3,29 · Lançon
  "node/906588797": [
    "The old bus timetable tells you exactly when to turn the pears over.",
    "L’ancien horaire du car indique à quelle minute retourner les poires.",
  ],
  // -1,3,30 · Fontaine
  "node/906664347": [
    "A stone cup fills drop by drop. My shadow got there first and drank the lot.",
    "Une tasse de pierre se remplit goutte à goutte. Mon ombre a tout bu avant moi.",
  ],
  // -1,3,37 · Bois Voisin
  "node/10737332173": [
    "The neighbouring wood has put up a fence. All its roots live on this side.",
    "Le bois voisin a monté une clôture. Toutes ses racines habitent de ce côté.",
  ],
  // -1,3,44 · Landes des Poulaillers
  "node/9992487745": [
    "There’s a pulpit in the henhouse. A speckled hen is preaching against omelettes.",
    "Une chaire au poulailler. Une poule rousse prêche contre les omelettes.",
  ],

  // -1,4,22 · Approach
  "-1,4,22": [
    "Marks on the trunks show where the water used to come. One is above my ears.",
    "Des encoches aux troncs disent jusqu’où montait l’eau. La plus haute me dépasse.",
  ],

  // -1,6,6 · Les Planches
  "node/8402032234": [
    "The planks remember every pair of feet. The short one remembers my knee.",
    "Les planches se rappellent chaque paire de pieds. La plus courte se rappelle mon genou.",
  ],
  // -1,6,11 · Le Moulin Glabert
  "node/840150024": [
    "An eel twists through the wheel. The miller has marked it down as night staff.",
    "Une anguille passe entre les pales. Le meunier l’a inscrite à l’équipe de nuit.",
  ],
  // -1,6,12 · La Butte
  "node/838833397": [
    "From the mound I can see the ferry wake long after the boat has gone.",
    "Du haut de la butte, je distingue encore le sillage du bac longtemps après son départ.",
  ],
  // -1,6,18 · La Closerie
  "node/9901832392": [
    "Behind the wall, grass grows in the shape of the boat that wintered here.",
    "Derrière le mur, l’herbe a pris la forme du bateau qui a passé l’hiver ici.",
  ],
  // -1,6,19 · Le Pont de Grenouille
  "node/838853330": [
    "The frog bridge takes buttons too. The frogs insist on the little white ones.",
    "Au pont des grenouilles aussi, on paie en boutons. Elles exigent les petits blancs.",
  ],
  // -1,6,22 · Andigny
  "node/840183438": [
    "Half a coat is nailed to the landing stage. Someone bought a season ticket.",
    "Un demi-manteau cloué au débarcadère. Quelqu’un a pris un abonnement.",
  ],
  // -1,6,26 · La Maurière
  "node/840483048": [
    "All the nets are hanging inside out. The fish must have been on shore leave.",
    "Tous les filets sèchent à l’envers. Les poissons ont dû descendre à terre.",
  ],
  // -1,6,30 · La Grange de Lournay
  "node/3152254183": [
    "The barn doors open towards the Loire. A flood has left a nest in the latch.",
    "Les portes de la grange donnent sur la Loire. Une crue a laissé un nid dans le loquet.",
  ],
  // -1,6,33 · Le Perré
  "node/840489773": [
    "Each flat stone has two holes. It must take quite a river to wear a coat that big.",
    "Deux trous dans chaque pierre plate. Il faut un sacré fleuve pour porter un tel manteau.",
  ],
  // -1,6,37 · Toulifault
  "node/890085435": [
    "A row of bare coat hooks faces the landing. I held on to mine.",
    "Une rangée de patères vides face à l’embarcadère. J’ai serré mon manteau.",
  ],
  // -1,6,38 · La Fond
  "node/890085448": [
    "Here the river keeps a second copy of the sky. I stepped on the moon.",
    "Ici, le fleuve garde un double du ciel. J’ai marché sur la lune.",
  ],
  // -1,6,42 · Berthenay
  "node/1350040240": [
    "The bell tower points down from the bank. For once I could reach the bell.",
    "Depuis la berge, le clocher pointe vers le fond. Pour une fois, la cloche est à ma portée.",
  ],
  // -1,6,45 · Les Négrières
  "node/890055029": [
    "I turned my sleeve inside out. One last button, still sewn to its card.",
    "J’ai retourné ma manche. Un dernier bouton, encore cousu à son carton.",
  ],

  // 0,1,22 · Approach
  "0,1,22": [
    "The ford has two depth marks. One says “boots” and the other “Julien”.",
    "Deux repères au gué. Sur l’un, « bottes ». Sur l’autre, « Julien ».",
  ],

  // 0,6,0 · Le Château
  "node/9901832384": [
    "The latch is high enough for a rider. I climbed onto a very patient stump.",
    "Le loquet est à hauteur de cavalier. J’ai enfourché une souche très patiente.",
  ],
  // 0,6,1 · Calvaire
  "node/6005432560": [
    "The cross has a copper cap. Somebody wanted it to ring in the hail.",
    "La croix porte un chapeau de cuivre. Quelqu’un voulait la faire sonner sous la grêle.",
  ],
  // 0,6,2 · Le Moulin Doré
  "node/9901832385": [
    "A whole wheel sheathed in yellow pollen. I finally know how they gild a mill.",
    "Une roue entière gainée de pollen jaune. Je sais enfin comment on dore un moulin.",
  ],
  // 0,6,4 · Les Vignes du Prieuré
  "node/9901559010": [
    "The vines climb a broken trellis. Someone has tied them back with bell rope.",
    "Les vignes grimpent sur une treille cassée. On les a liées avec une corde de cloche.",
  ],
  // 0,6,10 · Les Granges
  "node/8400828224": [
    "Each grange has its own pitch. The little one at the back is the bass.",
    "Chaque grange donne sa note. La petite du fond fait la basse.",
  ],
  // 0,6,11 · La Romaine
  "node/8400828219": [
    "On the old stones I found a price in Roman numerals. Six onions, I think.",
    "Un prix en chiffres romains sur une vieille pierre. Six oignons, je crois.",
  ],
  // 0,6,12 · La Croix Verte
  "node/8400841167": [
    "A green cross in the hedge. I’ve marked it twice. The second time was a lizard.",
    "Une croix verte dans la haie. Je l’ai notée deux fois. La seconde était un lézard.",
  ],
  // 0,6,16 · Le Port de Luynes
  "node/6402423318": [
    "The mooring ring fits my wrist. I introduced myself to the port as a small barge.",
    "L’anneau d’amarrage me va au poignet. Je me suis déclaré au port comme petite péniche.",
  ],
  // 0,6,21 · La Rue Jeanote
  "node/9913147171": [
    "The street narrows until the houses can trade recipes through the windows.",
    "La rue se resserre jusqu’à ce que les maisons échangent des recettes par les fenêtres.",
  ],
  // 0,6,25 · Les Chaumelleries
  "node/7017485095": [
    "The thatch has been combed into a parting. A stork is sitting on the wrong side.",
    "On a fait une raie dans le chaume. Une cigogne est assise du mauvais côté.",
  ],
  // 0,6,29 · Le Grand Moreau Picoult
  "node/890143747": [
    "The big house orders five loaves. The delivery slip says to leave four next door.",
    "La grande maison commande cinq pains. Le bon précise d’en laisser quatre à côté.",
  ],
  // 0,6,30 · Le Petit Moreau Picoult
  "node/9906600629": [
    "Four loaves on the small doorstep. The knife has a scale for sharing them fairly.",
    "Quatre pains sur le petit seuil. Le couteau est gradué pour les partager équitablement.",
  ],
  // 0,6,32 · Les Montils
  "node/890187910": [
    "I put my ear to the hill. Someone in the next field was peeling an apple.",
    "J’ai collé l’oreille à la colline. Dans le champ voisin, on pelait une pomme.",
  ],
  // 0,6,37 · Les Nouies
  "node/890243225": [
    "The wet meadow keeps a print so well I can read the name under my own boot.",
    "Le pré mouillé garde si bien l’empreinte que je lis la marque sous ma botte.",
  ],
  // 0,6,40 · La Moutinerie
  "node/7616844890": [
    "The wind has taken one end of the washing line. The shirts are going dancing.",
    "Le vent a décroché un bout du fil à linge. Les chemises partent au bal.",
  ],
  // 0,6,41 · La Serre Auberge de la Tuilerie
  "node/461687363": [
    "The museum has a glass case for a lost sound. My nose has left a print on it.",
    "Le musée a une vitrine pour un son disparu. J’y ai laissé l’empreinte de mon nez.",
  ],
  // 0,6,42 · Le Montliveau
  "node/7605215290": [
    "The bell rope runs into a burrow. A field mouse has missed the morning market.",
    "La corde de cloche s’enfonce dans un terrier. Un mulot a raté le marché du matin.",
  ],
  // 0,6,44 · Le Bray
  "node/9906600628": [
    "In the clay, a child’s palm beside a bird’s foot. It looks like a signed treaty.",
    "Dans l’argile, une petite main près d’une patte d’oiseau. On dirait un traité signé.",
  ],

  // 1,-6,15 · Le Grand Perray
  "node/12944596625": [
    "The station clock has one hand. It points across the road at the château.",
    "L’horloge de la gare a une seule aiguille. Elle indique le château d’en face.",
  ],
  // 1,-6,21 · Château du Grand Perray
  "node/12944578366": [
    "A duck has nested in the family crest. I’m fairly sure she outranks me.",
    "Une cane niche dans les armoiries. Je suis presque sûr qu’elle me dépasse en grade.",
  ],
  // 1,-6,22 · Maison Rouge
  "node/12944471880": [
    "Someone painted over the door numbers in red. I counted by letter boxes instead.",
    "On a peint les numéros en rouge. J’ai compté les boîtes aux lettres à la place.",
  ],
  // 1,-6,24 · Le Joncheray
  "node/12944573034": [
    "The rushes have been folded into a timetable. First departure with the south wind.",
    "Les joncs sont pliés en tableau d’horaires. Premier départ par vent du sud.",
  ],
  // 1,-6,28 · Les Pavillons d'Auteuil
  "node/12944603913": [
    "The ticket windows are low here. A duck could buy a return without stretching.",
    "Les guichets sont bas. Un canard peut prendre un aller-retour sans se hausser.",
  ],
  // 1,-6,29 · Villeneuve
  "node/12944578423": [
    "“New town” is carved into a beam that’s older than the last ten Lindquists.",
    "« Ville neuve » est gravé dans une poutre plus vieille que les dix derniers Lindquist.",
  ],
  // 1,-6,30 · La Halgrière
  "node/3264544416": [
    "The waiting room has a fireplace. The soot goes up in the shape of a question mark.",
    "La salle d’attente a une cheminée. La suie y dessine un point d’interrogation.",
  ],
  // 1,-6,31 · Le Petit Bois
  "node/12944565287": [
    "I found the tracks in a little wood. Two parallel lines of very straight birches.",
    "J’ai retrouvé la voie dans un bosquet. Deux rangs parallèles de bouleaux très droits.",
  ],
  // 1,-6,32 · La Tétardière
  "node/12944587209": [
    "The tadpoles have formed a queue at the bank. They’re waiting for legs.",
    "Les têtards font la queue sur la berge. Ils attendent des jambes.",
  ],
  // 1,-6,33 · Le Gravier
  "node/12944602958": [
    "A pocketful of gravel in the signal box. Every stone has a town written on it.",
    "Une poignée de gravier dans la cabine d’aiguillage. Une ville inscrite sur chaque caillou.",
  ],
  // 1,-6,36 · PN 140
  "node/12944587205": [
    "At crossing 140 I lifted the barrier for a duck. Behind her, carriage after carriage.",
    "Au passage 140, j’ai levé la barrière pour une cane. Derrière elle, des wagons de canetons.",
  ],
  // 1,-6,39 · La Piesse
  "node/12944560512": [
    "I found a coin flattened on the rail. At last a record in my price range.",
    "Une pièce écrasée sur le rail. Enfin un disque dans mes moyens.",
  ],
  // 1,-6,43 · Vernaudet
  "node/12944563766": [
    "The last passenger left a suitcase of feathers. I can guess which platform.",
    "Le dernier voyageur a oublié une valise de plumes. Je crois savoir sur quel quai.",
  ],

  // 1,1,18 · Brifarou
  "node/10169242679": [
    "The roof has slipped down over the windows. The house is trying to sleep.",
    "Le toit a glissé sur les fenêtres. La maison essaie de dormir.",
  ],
  // 1,1,19 · La Hérissière
  "node/10169242678": [
    "I marked a hedgehog’s crossing. For the sake of accuracy I’m still waiting.",
    "J’ai relevé la traversée d’un hérisson. Par souci de précision, j’attends toujours.",
  ],
  // 1,1,38 · La Tonnerie
  "node/9992111476": [
    "The empty barrels amplify my stomach. I’ve had to sit down outside.",
    "Les tonneaux vides amplifient mon estomac. J’ai dû m’asseoir dehors.",
  ],

  // 2,-1,22 · Approach
  "2,-1,22": [
    "What I took for a clearing on the map was a patch where the ink rubbed off.",
    "La clairière sur la carte, c’était un endroit où l’encre était partie.",
  ],

  // 2,1,7 · Bresme
  "node/1097193304": [
    "Bresme on the sign, daylight on both sides. I checked for the cave all the same.",
    "Bresme sur le panneau, du jour des deux côtés. J’ai quand même cherché la grotte.",
  ],
  // 2,1,33 · Bellevue
  "node/9992111475": [
    "The view is magnificent if you ask the people on the other side of the hedge.",
    "La vue est magnifique, à entendre les gens de l’autre côté de la haie.",
  ],
  // 2,1,35 · Le Mortier de la Roue
  "node/9992111472": [
    "A cartwheel lay flat in the moss. I gave it a spin with one finger. Strictly surveying.",
    "Une roue à plat dans la mousse. Je l’ai fait tourner d’un doigt. À des fins topographiques.",
  ],

  // 2,2,22 · Approach
  "2,2,22": [
    "Between the oak roots I found the shadow of a staircase. I drew it in pencil.",
    "Entre les racines d’un chêne, j’ai trouvé l’ombre d’un escalier. Je l’ai tracée au crayon.",
  ],

  // 2,3,40 · Les Ruaux
  "node/8394044378": [
    "Past the last iron gate I found the name of its maker. He signed with a hinge.",
    "Au dernier portail, j’ai trouvé le nom du forgeron. Il a signé d’un gond.",
  ],

  // 2,4,8 · La Haute Justerie
  "node/9895678624": [
    "The gutter is level to a hair. Every drop falls on the same unfortunate daisy.",
    "La gouttière est de niveau au poil près. Chaque goutte tombe sur la même pâquerette.",
  ],
  // 2,4,9 · Les Cartes-Sud
  "node/9895678625": [
    "The south end of this map has been used to light a stove. I drew it back in ash.",
    "Le sud de ce plan a servi à allumer le poêle. Je l’ai redessiné à la cendre.",
  ],
  // 2,4,10 · Le Grand Barré
  "node/949740164": [
    "The lane is barred by a beam with a handle at each end. It takes two to go alone.",
    "Une poutre à deux poignées barre le chemin. Il faut être deux pour passer seul.",
  ],
  // 2,4,13 · La Pinsonnière
  "node/8394044377": [
    "A finch pecks at the zinc. He’s got one more beat in his bar than the rain.",
    "Un pinson picore le zinc. Il a un temps de plus à sa mesure que la pluie.",
  ],
  // 2,4,14 · La Baste
  "node/3259602047": [
    "The house has a dented roof and flawless pots. I think I know where the tin went.",
    "Le toit est cabossé, les casseroles impeccables. Je crois savoir où est passé l’étain.",
  ],
  // 2,4,16 · Le Grand Beauchêne
  "node/949740106": [
    "The big oak is wearing a tin collar. In a storm it must be a very grand dog.",
    "Le grand chêne porte un collier en fer-blanc. Quel beau chien ça doit faire sous l’orage.",
  ],
  // 2,4,18 · Haut-Criabé
  "node/9895649416": [
    "Above Criabé the rain starts on the roofs a little before it starts on my head.",
    "En haut de Criabé, la pluie commence sur les toits un peu avant de commencer sur ma tête.",
  ],
  // 2,4,19 · Criabé
  "node/951402934": [
    "By the time the rain reaches the lower roofs, even my sleeves know the rhythm.",
    "Quand la pluie atteint les toits du bas, même mes manches connaissent le rythme.",
  ],
  // 2,4,21 · Les Chairières
  "node/950080197": [
    "A row of chairs faces the shed. The best seats go to whoever brings a saucepan.",
    "Des chaises face au hangar. Les bonnes places vont à ceux qui apportent une casserole.",
  ],
  // 2,4,22 · Le Petit Beauchêne
  "node/950080191": [
    "The little oak has a collar too. Someone left two holes for growing.",
    "Le petit chêne aussi a son collier. On lui a laissé deux trous pour grandir.",
  ],
  // 2,4,23 · La Bruère
  "node/950080040": [
    "Warm rain ticks on an old milk churn. I tipped it to hear the other side.",
    "La pluie tiède crépite sur un bidon de lait. Je l’ai retourné pour écouter l’autre face.",
  ],
  // 2,4,24 · Les Renardières
  "node/951402918": [
    "The fox has lined her den with bits of shiny roof. The cubs have a ballroom.",
    "La renarde a tapissé son terrier de bouts de toit brillants. Les petits ont une salle de bal.",
  ],
  // 2,4,25 · Les Berruries
  "node/9895649413": [
    "A strip of zinc holds a broken gate together. The repair bears three signatures.",
    "Une bande de zinc tient le portail fendu. La réparation porte trois signatures.",
  ],
  // 2,4,26 · Les Baudes
  "node/8395144259": [
    "On the roof a pink cross, half washed away. I counted the drops to test the tempo.",
    "Une croix rose à demi effacée sur le toit. J’ai compté les gouttes pour vérifier le tempo.",
  ],
  // 2,4,27 · La Grande Fosse
  "node/8395144258": [
    "A stone takes two seconds to hit the bottom. I used the next two to apologise.",
    "La pierre met deux secondes à toucher le fond. J’ai pris les deux suivantes pour m’excuser.",
  ],
  // 2,4,28 · La Brosse
  "node/950079937": [
    "The brush by the door has a copper back. I can see what the rain did to my hair.",
    "La brosse près de la porte a un dos de cuivre. J’y vois l’œuvre de la pluie sur mes cheveux.",
  ],
  // 2,4,30 · La Croix Galifer
  "node/951403060": [
    "The arms of the cross hold two cups. When one fills, it tips into the other.",
    "Deux godets sur les bras de la croix. Quand l’un est plein, il verse dans l’autre.",
  ],
  // 2,4,32 · Le Tison
  "node/951402872": [
    "I found a single ember under the ash. The kettle and I have agreed to wait.",
    "Sous la cendre, une seule braise. La bouilloire et moi avons décidé d’attendre.",
  ],
  // 2,4,34 · La Bourdonnière
  "node/9536209249": [
    "A bumblebee got into the downpipe. For a moment I thought the Studio had moved.",
    "Un bourdon est entré dans la descente d’eau. Un instant, j’ai cru que le Studio avait déménagé.",
  ],
  // 2,4,35 · La Barre
  "node/950083659": [
    "There’s a straight iron bar across three awnings. They finish every shower together.",
    "Une barre de fer relie trois auvents. Ils terminent chaque averse ensemble.",
  ],
  // 2,4,37 · La Thibaudière
  "node/4263046380": [
    "Someone stitched a split tarpaulin with fishing line. It’s caught half the sky.",
    "Une bâche recousue au fil de pêche. Elle a pris la moitié du ciel.",
  ],
  // 2,4,38 · Les Longues Raies
  "node/9987097161": [
    "Each furrow ends under a different spout. I could tell the crops apart blindfolded.",
    "Chaque sillon finit sous un bec différent. Je reconnaîtrais les cultures les yeux fermés.",
  ],
  // 2,4,40 · Les Ruettes
  "node/8395237002": [
    "In the narrow lanes all the roofs touch. A drop can get home without getting wet.",
    "Dans les ruelles, tous les toits se touchent. Une goutte peut rentrer au sec.",
  ],

  // 3,3,3 · Moulin Robert
  "node/10155104062": [
    "At Robert’s mill I laid my cheek on the beam. The wheel has a limp on the third turn.",
    "Au moulin Robert, la joue sur la poutre, j’ai senti la roue boiter tous les trois tours.",
  ],
  // 3,3,6 · La Forterie
  "node/3314749967": [
    "A sack wedged in the door holds back the whole building. I left it alone.",
    "Un sac coincé dans la porte retient tout le bâtiment. Je l’ai laissé tranquille.",
  ],
  // 3,3,11 · Les Bordes
  "node/6272551657": [
    "A trail of flour crosses the yard and ends at a very white cat.",
    "Une piste de farine traverse la cour et s’arrête à un chat très blanc.",
  ],
  // 3,3,12 · La Gagnerie
  "node/6272551638": [
    "They weigh the grain on one side and the promises on the other. The grain wins.",
    "On pèse le grain d’un côté et les promesses de l’autre. Le grain gagne.",
  ],
  // 3,3,16 · La Vellerie
  "node/9895678629": [
    "Every sack has a number except the one holding the miller’s lunch.",
    "Tous les sacs portent un numéro sauf celui du déjeuner du meunier.",
  ],
  // 3,3,17 · Moulin Malveau
  "way/63642406": [
    "At Malveau the water runs through a gap in the wheel. It leaves a rest in each bar.",
    "À Malveau, l’eau passe par un trou dans la roue. Un soupir à chaque mesure.",
  ],
  // 3,3,19 · Le Clos des Brosseaux
  "node/10081420377": [
    "The hedge is white on the mill side. On the other side, the bread is rising.",
    "La haie est blanche côté moulin. De l’autre côté, le pain lève.",
  ],
  // 3,3,23 · Le Mortier Rimonneau
  "node/9895678630": [
    "I traced the shape of the old millstone. Marie could draw a circle without string.",
    "J’ai tracé le contour de la vieille meule. Marie savait faire un cercle sans ficelle.",
  ],
  // 3,3,25 · Le Petit Coutay
  "node/10081420375": [
    "This loaf is scored like a map. The baker has put a crossroads in the crust.",
    "Ce pain est grigné comme une carte. Le boulanger a mis un carrefour dans la croûte.",
  ],
  // 3,3,27 · Lavaray-Nord
  "node/10081420380": [
    "The sacks facing north still have their labels. I copied the handwriting for practice.",
    "Les sacs orientés au nord ont gardé leurs étiquettes. J’ai copié l’écriture pour m’exercer.",
  ],
  // 3,3,28 · La Basse Chainaye
  "node/9895678626": [
    "A chain dips into the millpond. One link at a time comes up wearing a little crown.",
    "Une chaîne trempe dans le bief. Chaque maillon en ressort coiffé d’une petite couronne.",
  ],
  // 3,3,30 · Mazagran
  "node/3240085942": [
    "I found the miller’s coffee cup. The handle is worn thin where his thumb went.",
    "J’ai trouvé la tasse à café du meunier. L’anse est usée à l’endroit du pouce.",
  ],
  // 3,3,32 · Les Ponceaux
  "node/9992617051": [
    "The bridges have just enough room for a wheelbarrow. The driver takes the ford.",
    "Les ponts ont juste la largeur d’une brouette. Pour le conducteur, il y a le gué.",
  ],
  // 3,3,33 · Le Chêneau
  "node/8394603293": [
    "A wooden channel splits the stream in two. One half works. The other grows mint.",
    "Un chenal en bois partage le ruisseau. Une moitié travaille. L’autre fait pousser de la menthe.",
  ],
  // 3,3,38 · L'Aubrière
  "node/10081320741": [
    "A floury handprint on the door. I tried mine over it. Nearly the same size.",
    "Une empreinte de farine sur la porte. J’ai posé ma main dessus. Presque la même taille.",
  ],
  // 3,3,42 · La Martinière
  "node/3257797517": [
    "The wheelwright has strung a broken spoke like a bow. I plucked it for Julien.",
    "Le charron a tendu un rayon cassé comme un arc. J’en ai pincé la corde pour Julien.",
  ],

  // 5,1,13 · Les Bruyères
  "node/10313069618": [
    "Under the heather, bottle necks poke up in rows. I left a gap for my feet on the map.",
    "Sous la bruyère, des goulots par rangées. Sur la carte j’ai laissé un passage pour mes pieds.",
  ],
  // 5,1,23 · Les Grisse-Dents
  "node/9917448489": [
    "A line of bottles set my teeth on edge. A relief to find the place so well named.",
    "Une rangée de bouteilles m’a fait grincer des dents. Quel soulagement de voir le panneau.",
  ],
  // 5,1,28 · Calvaire
  "node/7083678987": [
    "The wind stops at the foot of the cross. I’ve marked a rest here for the North Wind.",
    "Le vent tombe au pied de la croix. J’ai noté une pause ici pour le Vent du nord.",
  ],
  // 5,1,34 · La Vincendière
  "node/9992405438": [
    "A cork on a string knocks against the glass. This is how the wind asks to come in.",
    "Un bouchon au bout d’une ficelle cogne sur le verre. C’est le vent qui demande à entrer.",
  ],
  // 5,1,36 · Le Gué des Prés
  "node/658981160": [
    "Across the ford a green bottle floats on its side. It’s the first one to leave the choir.",
    "De l’autre côté du gué, une bouteille verte fait la planche. La première à quitter la chorale.",
  ],
}
