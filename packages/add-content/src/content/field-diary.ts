// Lindquist's first impressions, in the axial coordinates of the 3 km map.
// Place names follow the bundled Touraine survey (© OpenStreetMap contributors)
// and the campaign's settlement anchors. The observations are fiction.
type Note = readonly [english: string, french: string]

const notes: Readonly<Record<string, Note>> = {
  // Northern farms and the Loir
  "0,-6": [
    "At Moulin de Rotrou I meditated on the grooves of a millstone. The family would need a bigger needle.",
    "Au moulin de Rotrou, j’ai médité sur les sillons d’une meule. Il nous faudrait un plus gros diamant.",
  ],
  "1,-6": [
    "A duck stood on the platform at La Gare. I checked the sky to see what it was waiting for.",
    "Un canard attendait sur le quai de La Gare. J’ai levé les yeux pour voir ce qui allait arriver.",
  ],
  "2,-6": [
    "I crossed at Le Gué-de-Mézières with my boots tied round my neck. First time I’ve had wet ears and dry socks.",
    "Au Gué-de-Mézières, j’ai noué mes bottes autour du cou. Oreilles trempées, chaussettes sèches, une première.",
  ],
  "3,-6": [
    "Someone at Saint-Pierre carved a grape on every pew. By the back row they were doing peas.",
    "À Saint-Pierre, on a sculpté un raisin sur chaque banc. Au dernier rang, ça tenait plutôt du petit pois.",
  ],
  "4,-6": [
    "At Dissay I tried walking in the shadow of the steeple. I understand sundials better now.",
    "À Dissay, j’ai tenté de rester dans l’ombre du clocher en marchant. Je comprends mieux les cadrans solaires.",
  ],
  "5,-6": [
    "The wheat at Villebourg bowed in a wave. I did our family blessing and bowed back.",
    "À Villebourg, les blés ont fait une révérence en cascade. J’ai rendu le salut avec la bénédiction familiale.",
  ],
  "6,-6": [
    "Two churches in Bueil and neither is Voltage Cathedral. I checked under the ivy.",
    "Deux églises à Bueil et toujours pas de Voltage Cathedral. J’ai vérifié sous le lierre.",
  ],

  "-1,-5": [
    "At La Petite Porte I said “Sneepas” to an empty doorway. Raised right, doncha.",
    "À La Petite Porte, j’ai dit « Sneepas » à une embrasure vide. Question d’éducation, doncha.",
  ],
  "0,-5": [
    "Le Chenay and Le Petit Chenay share a field. Marie would have made me guess which end was smaller.",
    "Un champ entre Le Chenay et Le Petit Chenay. Marie m’aurait fait deviner quel bout était le plus petit.",
  ],
  "1,-5": [
    "A snail was polishing the saint’s bare foot at Saint-Aubin. I left them to it.",
    "À Saint-Aubin, un escargot astiquait le pied nu du saint. Je les ai laissés tranquilles.",
  ],
  "2,-5": [
    "I counted forty furrows before I realised I was keeping time with my old drum shift.",
    "À la quarantième raie de labour, j’ai reconnu le tempo de mon ancien tour de garde aux tambours.",
  ],
  "3,-5": [
    "Vaudésir has a staircase just for getting to another staircase. At home the landing would sleep nine.",
    "À Vaudésir, un escalier sert juste à rejoindre un autre escalier. Chez nous, on coucherait neuf personnes sur le palier.",
  ],
  "4,-5": [
    "A ratroach basked on the sign for La Souricière. I admire a creature that can read a warning as an invitation.",
    "Un rat-cafard se dorait au soleil sur le panneau de La Souricière. J’admire sa façon de prendre une menace pour une invitation.",
  ],
  "5,-5": [
    "The Plessis weather vane points straight down. Good news for the cellar.",
    "La girouette du Plessis pointe droit vers le bas. Beau temps à la cave.",
  ],
  "6,-5": [
    "From here the whole world looks ploughed. Whoever did it missed a bit under my left heel.",
    "D’ici, le monde entier semble labouré. On a oublié un bout sous mon talon gauche.",
  ],

  "-2,-4": [
    "The heath caught both my laces in one thorn. I miss floors.",
    "Dans la lande, une seule épine a pris mes deux lacets. Les planchers me manquent.",
  ],
  "-1,-4": [
    "I drew the spire of Chenu in the dust. A beetle added a very fine nave.",
    "J’ai dessiné le clocher de Chenu dans la poussière. Un scarabée a ajouté une nef superbe.",
  ],
  "0,-4": [
    "The first scarecrow wore its pot upside down. By the third I was wondering if we eat wrong.",
    "Le premier épouvantail portait sa marmite à l’envers. Au troisième, j’ai eu des doutes sur nos manières de table.",
  ],
  "1,-4": [
    "At the wood’s edge a ploughshare holds a little pool of sky. I got down low enough to put my face in it.",
    "En lisière, un soc de charrue retient une flaque de ciel. En me baissant, j’ai pu y glisser mon visage.",
  ],
  "2,-4": [
    "At Clarté-Dieu I tried a vow of silence. Broke it on a low beam with a perfectly formed Ope.",
    "À Clarté-Dieu, j’ai fait vœu de silence. Une poutre basse m’a tiré un « Ope » impeccable.",
  ],
  "3,-4": [
    "The chapel of Saint-Gilles has a tiny door inside a big door. Finally, a place that takes ratroaches seriously.",
    "La chapelle Saint-Gilles a une petite porte dans la grande. Enfin un endroit qui prend les rats-cafards au sérieux.",
  ],
  "4,-4": [
    "At L’Aitre aux Godets, rain filled a row of little cups in the clay. I toasted the two empty seats beside me.",
    "À L’Aitre aux Godets, la pluie a rempli de petits godets d’argile. J’ai levé le mien aux deux places vides à côté de moi.",
  ],
  "5,-4": [
    "A tractor tyre makes a splendid throne. Abdication requires both elbows.",
    "Un pneu de tracteur fait un trône splendide. Pour abdiquer, il faut les deux coudes.",
  ],
  "6,-4": [
    "At Neuvy-le-Roi I crowned the tallest stalk in the field. Its first act was to shed grain on me.",
    "À Neuvy-le-Roi, j’ai couronné le plus grand épi. Premier acte du règne, me couvrir de grains.",
  ],

  "-3,-3": [
    "A burr rode my trouser leg across a field. I only noticed when it tried to change legs.",
    "Une boule de bardane a traversé le champ sur mon pantalon. Je l’ai remarquée quand elle a voulu changer de jambe.",
  ],
  "-2,-3": [
    "The church at Villiers has a stone basin just the size of our Sunday mushroom casserole. I see the resemblance to an altar now.",
    "À Villiers, la vasque fait la taille de notre gratin de champignons du dimanche. Je comprends mieux le mot « autel ».",
  ],
  "-1,-3": [
    "Whoever lifted the capstone of the Pierre Levée dolmen must have said Oofda at least once.",
    "Pour soulever la table du dolmen de la Pierre Levée, il a bien fallu dire « Oofda » au moins une fois.",
  ],
  "0,-3": [
    "Two hedges meet at exactly the angle of Julien’s elbows when he was hiding a second helping.",
    "Deux haies font l’angle exact des coudes de Julien quand il cachait sa deuxième part.",
  ],
  "1,-3": [
    "I gave a fern at La Fougeraie the secret scratching sign. All thirty fingers answered.",
    "À La Fougeraie, j’ai fait le signe secret du scratch à une fougère. Elle a répondu de ses trente doigts.",
  ],
  "2,-3": [
    "At Le Breuil the grapevines climb each other to see over the wall. I sympathise.",
    "Au Breuil, les vignes se grimpent dessus pour voir par-dessus le mur. Je les comprends.",
  ],
  "3,-3": [
    "I leant against the standing stone near La Roche Racan. It felt good to let something else stand guard.",
    "J’ai pris appui sur le menhir près de La Roche Racan. Ça fait du bien de laisser quelqu’un d’autre monter la garde.",
  ],
  "4,-3": [
    "I tested the Marcilly dolmen for Sunday dinner. Plenty of table, a serious shortage of knees.",
    "J’ai essayé le dolmen de Marcilly pour le repas du dimanche. Belle table, mais il faudrait des genoux bien plus hauts.",
  ],
  "5,-3": [
    "Wind through an empty seed drill made every little tube shiver. I think I’ve seen a choir from the inside.",
    "Le vent faisait frémir chaque tube du semoir vide. Je crois que j’ai vu une chorale de l’intérieur.",
  ],
  "6,-3": [
    "A whole field had turned its face to the sun. We had one lamp for that in the sleeping gallery.",
    "Tout un champ tournait la tête vers le soleil. Dans le dortoir, on avait une seule lampe pour ça.",
  ],

  "-4,-2": [
    "Between Marcilly and Braye I practised my wedding procession. The bride’s side was mostly thistles.",
    "Entre Marcilly et Braye, j’ai répété mon cortège de mariage. Du côté de la mariée, surtout des chardons.",
  ],
  "-3,-2": [
    "L’Espérance is a clearing just wide enough to lie down in. Hope takes up surprisingly little space.",
    "L’Espérance tient dans une clairière juste assez large pour s’allonger. Il en faut peu, de la place, pour espérer.",
  ],
  "-2,-2": [
    "In Château-la-Vallière I tried nine doorbells. By number nine I was more afraid one would work.",
    "À Château-la-Vallière, j’ai essayé neuf sonnettes. À la neuvième, j’avais surtout peur qu’elle marche.",
  ],
  "-1,-2": [
    "A gargoyle at Couesmes has my aunt’s exact expression when the cracker crust is too thin.",
    "Une gargouille de Couesmes fait la même tête que ma tante quand la couche de biscuits écrasés est trop mince.",
  ],
  "0,-2": [
    "At Brèches a thorn grew right through a hymn board. I’ve seen gentler reviews.",
    "À Brèches, une épine a percé le panneau des cantiques. J’ai connu des critiques plus tendres.",
  ],
  "1,-2": [
    "Someone buried a whole bedstead in the hedge. An excellent place to put a nightmare.",
    "On a enterré un lit entier dans la haie. Un excellent endroit pour ranger un cauchemar.",
  ],
  "2,-2": [
    "Nothing but field in every direction. For the first time I had to choose where to put the horizon in a drawing.",
    "Des champs à perte de vue. Pour la première fois, j’ai dû choisir où mettre l’horizon dans un dessin.",
  ],
  "3,-2": [
    "A frog sat on the flooded fence post like a conductor. I waited respectfully for the downbeat.",
    "Une grenouille dirigeait l’orchestre du haut du piquet inondé. Par politesse, j’ai attendu le premier temps.",
  ],
  "4,-2": [
    "A mailbox full of straw and one warm egg. I closed the flap in case it was private.",
    "Dans la boîte aux lettres, de la paille et un œuf tiède. J’ai refermé le volet par discrétion.",
  ],
  "5,-2": [
    "I found a perfect circle pressed into the crop. Sacred record, I thought, until the cow stood up.",
    "Un cercle parfait dans les blés. J’ai pensé à un disque sacré jusqu’à ce que la vache se lève.",
  ],
  "6,-2": [
    "I stood nose to nose with the menhir at Montifray. I wondered if Pierre stood here on his last pilgrimage.",
    "Nez à nez avec le menhir de Montifray, je me suis demandé si Pierre était passé là lors de son dernier pèlerinage.",
  ],

  // Woods and farms north of the crossings
  "-5,-1": [
    "A stone lion at Plessis-Lionnet had moss on just one lip. I’ve spent years trying to grow that much.",
    "Le lion de pierre du Plessis-Lionnet a de la mousse sur une seule babine. Des années que j’essaie d’en faire pousser autant.",
  ],
  "-4,-1": [
    "So many mills on the Maulne. I wonder which one first thought to put the river to work on a Sunday.",
    "Tant de moulins sur la Maulne. Qui a eu l’idée de faire travailler la rivière le dimanche ?",
  ],
  "-3,-1": [
    "At the old forges a tree has grown around an iron hoop. It wears the wedding ring rather high.",
    "Aux anciennes forges, un arbre a poussé autour d’un cercle de fer. Il porte son alliance un peu haut.",
  ],
  "-2,-1": [
    "I saw Vaujours twice, once in the water. I liked the one that came apart when the duck went through.",
    "J’ai vu Vaujours deux fois, dont une dans l’eau. J’ai préféré celui qui s’est défait au passage du canard.",
  ],
  "-1,-1": [
    "A ratroach occupied the first pew at Saint-Nicolas. Our family always gets the one by the door.",
    "Un rat-cafard occupait le premier banc à Saint-Nicolas. Chez les Lindquist, on a toujours celui près de la porte.",
  ],
  "0,-1": [
    "At Le Jauneau the broom was so yellow I had to check my hands for paint.",
    "Au Jauneau, les genêts étaient si jaunes que j’ai cherché des traces de peinture sur mes mains.",
  ],
  "1,-1": [
    "A sign outside Sonzay promised Le Petit Souper. I consider this a breach of trust.",
    "À la sortie de Sonzay, un panneau promettait Le Petit Souper. Je considère ça comme un abus de confiance.",
  ],
  "2,-1": [
    "Water striders skate on the pond in sixes. Marie used to count their feet for them.",
    "Les gerris patinent par six sur l’étang. Marie leur comptait les pattes.",
  ],
  "3,-1": [
    "At Neuillé-Pont-Pierre a square of blue glass lit up my boot. Now I know what stained glass is for.",
    "À Neuillé-Pont-Pierre, un carré de verre bleu a illuminé ma botte. Je comprends enfin à quoi servent les vitraux.",
  ],
  "4,-1": [
    "Two crows were pulling a worm like a bell rope. They nearly announced supper.",
    "Deux corneilles tiraient un ver comme une corde de cloche. Un peu plus et elles sonnaient le dîner.",
  ],
  "5,-1": [
    "At La Maillotière the laundry line was hung with perfectly spaced icicles. Someone still cares.",
    "À La Maillotière, les glaçons pendaient à intervalles parfaits sur le fil à linge. Quelqu’un a gardé le goût du travail bien fait.",
  ],
  "6,-1": [
    "My reflection at the spring looked thirsty. We drank together.",
    "Mon reflet à la source avait soif. On a bu ensemble.",
  ],

  "-6,0": [
    "At La Chantepierre I pressed a stone against my throat. For a moment I could believe the name.",
    "À La Chantepierre, j’ai posé une pierre contre ma gorge. Un instant, j’ai cru au nom.",
  ],
  "-5,0": [
    "I asked the spring at Gros Puits “Coldenuff?” and dipped a toe in. Yabetja.",
    "J’ai demandé « Coldenuff ? » à la fontaine du Gros Puits avant d’y tremper un orteil. Yabetja.",
  ],
  "-4,0": [
    "I tried to work out where the Winter Mill stores summer. Probably in the sacks.",
    "J’ai cherché où le moulin d’Hiver rangeait l’été. Dans les sacs, sans doute.",
  ],
  "-3,0": [
    "Under the brambles, a bicycle still had both pedals. I took turns imagining where each had been.",
    "Sous les ronces, un vélo avait encore ses deux pédales. J’ai imaginé les voyages de chacune, à tour de rôle.",
  ],
  "-2,0": [
    "The trees at Les Chartries grow so close I had to turn sideways. All that sky and still a queue.",
    "Aux Chartries, les troncs sont si serrés que je passe de profil. Tout ce ciel et encore la queue.",
  ],
  "-1,0": [
    "The angel at Souvigné points at the ground. I checked for mushrooms on principle.",
    "À Souvigné, l’ange montre le sol. Par principe, j’ai vérifié s’il y avait des champignons.",
  ],
  "0,0": [
    "At Les Berges I drew a dot on the map for myself. It looked lonely, so I drew my boots separately.",
    "Aux Berges, j’ai marqué ma position d’un point. Il avait l’air seul, alors j’ai dessiné mes deux bottes séparément.",
  ],
  "1,0": [
    "I washed one sock at the Fontaine Baigne-Chien. If anybody asks, it was a very small dog.",
    "J’ai lavé une chaussette à la fontaine Baigne-Chien. Si on me demande, c’était un tout petit chien.",
  ],
  "2,0": [
    "In the Bois de Bresme the trunks line up like the pillars in our sleeping gallery. I knew just where my bed should go.",
    "Dans le bois de Bresme, les troncs s’alignent comme les piliers du dortoir. J’ai tout de suite su où mettre mon lit.",
  ],
  "3,0": [
    "Two châteaux in one stretch of woods. The people at La Gagnerie could have borrowed sugar with a catapult.",
    "Deux châteaux dans le même bois. À La Gagnerie, on pouvait emprunter du sucre par catapulte.",
  ],
  "4,0": [
    "At La Croix aux Renards, a fox and I each pretended to be on urgent business elsewhere.",
    "À La Croix aux Renards, un renard et moi avons fait semblant d’avoir chacun une urgence ailleurs.",
  ],

  // The shallow crossings and the woods around Studio Echo
  "-6,1": [
    "Boisset has a separate entrance for servants. How did the door know?",
    "À Boisset, il y a une entrée réservée aux domestiques. Comment la porte faisait-elle pour les reconnaître ?",
  ],
  "-5,1": [
    "I tried the steps of Saint-Quentin two at a time. At home you’d have to ask four families to move.",
    "J’ai gravi les marches de Saint-Quentin deux par deux. Chez nous, il faudrait déranger quatre familles.",
  ],
  "-4,1": [
    "At the old tannery I apologised to my boots for every puddle. I left out the one with the frog.",
    "À la Tannerie, j’ai demandé pardon à mes bottes pour chaque flaque. J’ai omis celle avec la grenouille.",
  ],
  "-3,1": [
    "A wall at Les Mortiers still bears a child’s palm print. My hand fits round it like a mitten.",
    "Aux Mortiers, un mur garde l’empreinte d’une main d’enfant. La mienne lui fait une moufle.",
  ],
  "-2,1": [
    "I saw La Fresnaye through a gap in the trees. One step to either side and the whole château disappeared.",
    "J’ai aperçu La Fresnaye entre deux troncs. Un pas de côté et tout le château disparaissait.",
  ],
  "-1,1": [
    "I christened the first ford by falling in. Family tradition starts somewhere.",
    "J’ai baptisé le gué en tombant dedans. Il faut bien que les traditions familiales commencent quelque part.",
  ],
  "0,1": [
    "An oak stretched one root all the way across the shallows. I shook it solemnly on behalf of Bresme.",
    "Un chêne tendait une racine à travers le gué. Je la lui ai serrée solennellement au nom de la Bresme.",
  ],
  "1,1": [
    "The paddles at Moulin Grolleau slap the water like a beginner on the night drum. I remember those wrists.",
    "Au moulin Grolleau, les pales battent l’eau comme un débutant au tambour de nuit. Mes poignets s’en souviennent.",
  ],
  "2,1": [
    "I followed the stones at Le Serrain and kept my feet dry. My pride went in up to its neck.",
    "Au Serrain, j’ai suivi les pierres du gué sans mouiller mes pieds. Mon amour-propre a bu la tasse.",
  ],
  "5,1": [
    "On the ridge at Notre-Dame I counted the buried bottles. A vineyard planted upside down, or a very patient orchestra.",
    "Sur la crête de Notre-Dame, j’ai compté les bouteilles enterrées. Une vigne à l’envers ou un orchestre très patient.",
  ],

  "-6,2": [
    "A heron at Pincemaille showed me how to rest on one leg. It kept the second half of the lesson to itself.",
    "À Pincemaille, un héron m’a montré comment se reposer sur une patte. Il a gardé pour lui la suite de la leçon.",
  ],
  "-5,2": [
    "A door at Courtabon had seven bolts and no wall. I went round for fear of waking anyone.",
    "À Courtabon, une porte avait sept verrous et plus de mur. J’ai fait le tour de peur de réveiller quelqu’un.",
  ],
  "-4,2": [
    "Chantilly has the turrets I dream of putting on the Sunday odiche. I’d need more mushrooms.",
    "Le château de Chantilly a les tours dont je rêve pour l’odiche du dimanche. Il me faudrait plus de champignons.",
  ],
  "-3,2": [
    "I counted eight towers at Sept Tours. One flew away.",
    "J’ai compté huit tours aux Sept Tours. Une s’est envolée.",
  ],
  "-2,2": [
    "The forest floor is covered in mushrooms. I knelt for Sunday prayers and came up with gravy on my mind.",
    "Le sous-bois est couvert de champignons. À genoux pour la prière du dimanche, je ne pensais qu’à la sauce.",
  ],
  "-1,2": [
    "On La Petite Chaussée I met my reflection in every puddle. All those Lindquists and I still got volunteered.",
    "À La Petite Chaussée, chaque flaque me renvoyait mon reflet. Tant de Lindquist et c’est encore moi qu’on désigne volontaire.",
  ],
  "0,2": [
    "At Le Petit Brousson a ratroach dragged away a cracker twice its size. Fercute, until I recognised the cracker.",
    "Au Petit Brousson, un rat-cafard tirait un biscuit deux fois plus gros que lui. Fercute, avant de reconnaître mon biscuit.",
  ],
  "3,2": [
    "At Moulin Moreau the millstones lie stacked like sacred records. I resisted the urge to turn one over for side B.",
    "Au moulin Moreau, les meules s’empilent comme des disques sacrés. J’ai résisté à l’envie d’en retourner une pour la face B.",
  ],
  "4,2": [
    "At the Grotte aux Fées I stuck to the formal greeting. Fairies might take a casual Coldenuff badly.",
    "À la grotte aux Fées, j’ai préféré le salut de cérémonie. Un « Coldenuff » trop familier aurait pu vexer les fées.",
  ],

  "-6,3": [
    "Rillé put a fortified gate near a spring. The water got out.",
    "À Rillé, on a bâti une porte fortifiée près de la source. L’eau s’est échappée.",
  ],
  "-5,3": [
    "I paced La Grande Cour to see how many dancers would fit. I allowed extra room for Lindquist elbows.",
    "J’ai mesuré La Grande Cour en pas de danse. J’ai prévu un supplément pour les coudes des Lindquist.",
  ],
  "-4,3": [
    "The clock at Savigné had lost both hands. The first public monument to being late.",
    "L’horloge de Savigné a perdu ses deux aiguilles. Premier monument public en hommage aux retardataires.",
  ],
  "-3,3": [
    "I watched a spring push a grain of sand uphill. I think it knew I was rooting for it.",
    "J’ai regardé une source pousser un grain de sable en montée. Je crois qu’elle savait que je l’encourageais.",
  ],
  "-2,3": [
    "At La Perray the pine needles made a soft bed. Somewhere under my ribs is the exception.",
    "À La Perray, les aiguilles de pin font un lit douillet. L’exception se trouve quelque part sous mes côtes.",
  ],
  "-1,3": [
    "At Ambillou six pear trees share a root. I drew our family tree that way and we finally fitted on one page.",
    "À Ambillou, six poiriers partagent une racine. En dessinant notre arbre comme ça, j’ai enfin fait tenir la famille sur une page.",
  ],
  "1,3": [
    "At Les Haies Rouges I brushed a hedge and came out with red cuffs. My first proper stage costume.",
    "Aux Haies Rouges, j’ai frôlé une haie et gagné deux manchettes rouges. Mon premier vrai costume de scène.",
  ],
  "2,3": [
    "I caught myself conducting the gate at Saint-Roch. Does the ban on DJing cover hinges?",
    "À Saint-Roch, j’ai dirigé le portail comme un orchestre. L’interdiction de faire le DJ s’applique aussi aux gonds ?",
  ],
  "3,3": [
    "At La Membrolle a guitar string held a flour sack shut. I checked the knot for a treble clef.",
    "À La Membrolle, une corde de guitare fermait un sac de farine. J’ai cherché une clé de sol dans le nœud.",
  ],

  // Southern slopes and the Loire. The blocked limestone cells are
  // observations from below, never accounts of climbing through the wall.
  "-6,4": [
    "Above the ledge, a sign points to Hommes. I waved in case any of them were looking.",
    "Au-dessus de la corniche, une flèche indique Hommes. J’ai fait signe au cas où certains regarderaient.",
  ],
  "-5,4": [
    "From below, the chimneys of La Boissière make a neat set of panpipes. Now for a giant with good lungs.",
    "Vu d’en bas, l’ensemble des cheminées de La Boissière forme une flûte de Pan. Manque un géant avec du souffle.",
  ],
  "-4,4": [
    "Half a roof shows above the chalk at La Gouëserie. I drew in the rest from memory of a house we once made of crackers.",
    "Un demi-toit dépasse de la craie à La Gouëserie. J’ai complété le dessin de mémoire, d’après notre maison en biscuits.",
  ],
  "-3,4": [
    "The pines above Cléré lean so far out I can see the soles of their feet.",
    "Les pins au-dessus de Cléré se penchent tant que je vois la plante de leurs pieds.",
  ],
  "-2,4": [
    "At La Sutière I tried to hug a tree wide enough to shelter three. For a second I missed having four more arms.",
    "À La Sutière, j’ai tenté d’enlacer un arbre assez large pour trois. Quatre bras de plus m’ont manqué un instant.",
  ],
  "-1,4": [
    "La Queue de Merluche is a long way inland for a fish tail. I worry about where the head ended up.",
    "La Queue de Merluche, si loin de la mer. Ça m’inquiète pour la tête.",
  ],
  "0,4": [
    "The spring is called La Pisseuse. I want to meet the person who had to read that out to the Council.",
    "La source s’appelle La Pisseuse. J’aimerais rencontrer la personne qui a dû lire ça devant le Conseil.",
  ],
  "1,4": [
    "At Malitourne a pear fell right into my open hand. I’ve been holding out the other one for a spoon.",
    "À Malitourne, une poire m’est tombée dans la main. Depuis, je tends l’autre pour la cuillère.",
  ],
  "2,4": [
    "At Fondettes the zinc roofs bear little crosses. I tried tapping out the pattern and accidentally asked for a shift change.",
    "À Fondettes, de petites croix marquent les toits en zinc. En battant leur rythme, j’ai demandé la relève sans faire exprès.",
  ],

  "-6,5": [
    "A window at Mas-Vaux caught the sun and winked down at me. I winked back before checking for witnesses.",
    "Une fenêtre des Mas-Vaux m’a fait un clin d’œil du haut de la pente. J’ai répondu avant de vérifier si on me voyait.",
  ],
  "-5,5": [
    "The bell tower of Saint-Symphorien peeks over the treetops like a child watching the adults dance.",
    "Le clocher de Saint-Symphorien dépasse des arbres comme un enfant qui regarde danser les grands.",
  ],
  "-4,5": [
    "The trees below Crémille grow out of bare rock. I’ve been making excuses about my window box.",
    "Sous Crémille, les arbres poussent à même le roc. Je vais manquer d’excuses pour ma jardinière.",
  ],
  "-3,5": [
    "A thin thread of water comes down from the Bellissière spring. I traced it up the rock until my neck said Oofda.",
    "Un filet d’eau descend de la fontaine de la Bellissière. Je l’ai suivi des yeux jusqu’à ce que ma nuque dise « Oofda ».",
  ],
  "-2,5": [
    "At Cave Bezard the air smelled of stone and damp wool. For one ridiculous moment I expected someone to call me in for supper.",
    "À la cave Bezard, une odeur de pierre et de laine humide. Un instant, j’ai cru qu’on allait m’appeler pour dîner.",
  ],
  "-1,5": [
    "A tree at La Brosse had shed its bark in one piece. I gave it a moment to get dressed.",
    "À La Brosse, un arbre avait perdu toute son écorce d’un coup. Je lui ai laissé le temps de se rhabiller.",
  ],
  "0,5": [
    "At Les Falaisières every house has a front step. I sat on one just to see what it felt like to own the street.",
    "Aux Falaisières, chaque maison a son perron. J’en ai essayé un pour voir ce que ça fait d’avoir la rue à soi.",
  ],
  "1,5": [
    "Saint-Symphorien casts a long thin shadow. It slipped between two houses without so much as a Sneepas.",
    "L’ombre effilée de Saint-Symphorien a glissé entre deux maisons sans même un « Sneepas ».",
  ],

  "-6,6": [
    "The roof of Raguin mill floats on the treetops. From here I could swear the wind has it under sail.",
    "Le toit du moulin de Raguin flotte sur la cime des arbres. D’ici, on dirait qu’il a mis les voiles.",
  ],
  "-5,6": [
    "From here the forest climbs the limestone in a single green pelt. I hope whatever’s underneath stays asleep.",
    "D’ici, la forêt couvre le calcaire d’une seule fourrure verte. J’espère que la bête dessous dort profondément.",
  ],
  "-4,6": [
    "La Brosse, Les Brosses, La Haute Brosse, all on the same slope. A whole hillside of brushes and my hair like this.",
    "La Brosse, Les Brosses, La Haute Brosse sur le même versant. Tant de brosses et moi, avec cette tête.",
  ],
  "-3,6": [
    "A flock rose above La Pigeonnière in one turn of the wrist. If that’s how the Mix begins, count me in.",
    "Un vol s’est levé sur La Pigeonnière en un seul tour de poignet. Si le Mix commence comme ça, j’en suis.",
  ],
  "-2,6": [
    "I tried the paving stones of Cinq-Mars with my heel. For once the whole square seemed pleased to have a Lindquist at the drums.",
    "À Cinq-Mars, j’ai essayé les pavés du talon. Pour une fois, la place entière semblait ravie d’avoir un Lindquist aux tambours.",
  ],
  "-1,6": [
    "The ferry at Savonnières takes buttons. I calculated how far I could go before my trousers fell down.",
    "À Savonnières, le bac se paie en boutons. J’ai calculé jusqu’où je pouvais aller avant de perdre mon pantalon.",
  ],
  "0,6": [
    "At Luynes a nest cradles the clapper of the market bell. I used to sleep with my hand on the drum like that.",
    "À Luynes, un nid berce le battant de la cloche du marché. Je dormais comme ça, la main sur le tambour.",
  ],
}

const unwritten: Note = ["", ""]

/** The seven opening cells keep their own scenes in the crossing journal. */
export function fieldDiary(q: number, r: number): Note {
  return notes[q + "," + r] ?? unwritten
}
