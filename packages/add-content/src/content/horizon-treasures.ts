import survey from "./horizon-sites.json"

// The stamp is a find. The diary voice and the relics are authored fiction.
// IDs, physical addresses, puzzle families and dangers are shared with Rust.
const effects = [
  ["+1 village supply on exploration.", "+1 provision au village par exploration."],
  ["+5% survey speed.", "+5 % de vitesse de fouille."],
  ["+1 village supply after a confrontation.", "+1 provision au village après un affrontement."],
  ["Local stock returns 30 min sooner.", "Les réserves locales reviennent 30 min plus tôt."],
  ["+1 pack per harvest.", "+1 ration par récolte."],
  ["+10% rest speed.", "+10 % de vitesse de repos."],
] as const

const finds = {
  "item.bel_air_stamp": ["Bel-Air · Fondettes", ["Postmark of Bel-Air", "Cachet de Bel-Air"], ["I stamped the last envelope. The line for “recipient, if extinct” was longer than the line for the address.", "J’ai tamponné la dernière enveloppe. Il y avait plus de place pour « destinataire si disparu » que pour l’adresse."]],
  "item.ferry_token": ["Saint-Cyr-sur-Loire", ["Ferryman’s token", "Jeton du passeur"], ["One fare, both banks. Someone scratched a third bank on the edge. For those of us still deciding.", "Un trajet, deux rives. On en a gravé une troisième sur la tranche. Pour les indécis."]],
  "item.tours_fork": ["Tours · Pont Wilson", ["Library tuning fork", "Diapason de la bibliothèque"], ["The music librarian stamped SHH on it. I struck it anyway. For one perfect second the whole bridge answered in A.", "La bibliothécaire a gravé CHUT dessus. Je l’ai frappé quand même. Pendant une seconde, le pont entier a donné le la."]],
  "item.punch_pliers": ["Saint-Pierre-des-Corps", ["Conductor’s punch", "Pince du contrôleur"], ["Three tiny holes for the living. Four for the luggage. The third class had to make its own arrangements.", "Trois petits trous pour les vivants. Quatre pour les bagages. La troisième classe se débrouillait."]],
  "item.pigeon_ring": ["Rochecorbon", ["Pigeon’s ring", "Bague de pigeon"], ["From a cliff loft. The pigeon delivered the same love letter to both sides of a family feud. Efficient bird.", "Dans le pigeonnier de la falaise, un seul oiseau livrait la même déclaration d’amour aux deux familles ennemies. Quel rendement."]],
  "item.champagne_cage": ["Vouvray", ["Six-turn wire cage", "Muselet à six tours"], ["The school orchestra used corks for percussion. A good vintage could take out a clarinettist at ten paces.", "L’orchestre de l’école jouait des percussions au bouchon. Un bon millésime pouvait abattre une clarinette à dix pas."]],
  "item.pinion": ["Amboise · Clos Lucé", ["Wing pinion", "Pignon d’aile"], ["The flight manual stops at “jump”. I’ve put the little wheel back in my pocket for scientific reasons.", "Le manuel de vol s’arrête à « sautez ». J’ai remis la petite roue dans ma poche pour des raisons scientifiques."]],
  "item.span_rule": ["Chenonceau", ["Mason’s folding rule", "Mètre du maçon"], ["It measures the arches over the Cher in elbows. Halfway across, the elbows change owners.", "Il mesure les arches du Cher en coudées. À mi-chemin, les coudes changent de propriétaire."]],
  "item.seed_bag": ["Villandry", ["Seed library", "Grainothèque"], ["An envelope for each square of the garden. There is a whole square for emergency parsley.", "Une enveloppe par carré du potager. Tout un carré était réservé au persil de secours."]],
  "item.mirror": ["Azay-le-Rideau", ["Water mirror", "Miroir d’eau"], ["A silver shard doubles the château in the Indre. There are curtains in the reflection. The real windows are bare.", "Un éclat d’argent dédouble le château dans l’Indre. Il y a des rideaux dans le reflet. Les fenêtres sont nues."]],
  "item.bell_clapper": ["Chinon", ["Loose clapper", "Battant de cloche"], ["Somebody hid the bell’s tongue down a well and taught the children to imitate it. They still do the cracked bit.", "On a caché la langue de la cloche au fond d’un puits. Les enfants ont appris à l’imiter, fêlure comprise."]],
  "item.horseshoe": ["Saumur", ["Small iron shoe", "Petit fer"], ["Four hoofbeats, then a fifth. The riding school had a percussionist in the straw.", "Quatre coups de sabot, puis un cinquième. Le manège cachait un percussionniste dans la paille."]],
  "item.fossil": ["Doué-la-Fontaine", ["Shell in falun", "Coquillage du falun"], ["This used to be a seabed. Then a quarry. Then a zoo. The leopards below appear happy to end the discussion there.", "Une mer, une carrière, puis un zoo. Les léopards du dessous semblent tenir à ce que l’histoire s’arrête là."]],
  "item.keeper_key": ["Saint-Aignan · Beauval", ["Keeper’s key", "Clé du soigneur"], ["A bird just said “Bonjour” in the keeper’s voice. I found his key in the lock. On my side of the cage.", "Un oiseau a dit « Bonjour » avec la voix du soigneur. Sa clé était dans la serrure. De mon côté de la cage."]],
  "item.tapestry_thread": ["Angers", ["Apocalypse thread", "Fil de l’Apocalypse"], ["The weaver ran out of red halfway through the end of the world. The rest is in a very agreeable pink.", "La lissière a manqué de rouge en pleine fin du monde. La suite est d’un rose très doux."]],
  "item.ship_bell": ["Nantes", ["Shipyard bell", "Cloche des chantiers"], ["The night shift is still on the board. The last person to clock out signed for the river as well.", "L’équipe de nuit est encore au tableau. Le dernier à partir a aussi pointé pour la Loire."]],
  "item.rivet": ["Saint-Nazaire", ["Warm rivet", "Rivet tiède"], ["One side bears a ship’s number. On the other a welder drew a tiny, very accurate bottom.", "D’un côté, le numéro d’un navire. De l’autre, un soudeur a gravé des fesses minuscules et très ressemblantes."]],
  "item.tide_table": ["Vannes", ["Harbour almanac", "Almanach du port"], ["I can tell you exactly when the water was high on 14 October 2034. I can tell you even more exactly where it is in my boots.", "Je sais à quelle heure la mer était haute le 14 octobre 2034. Je sais encore plus précisément où elle en est dans mes bottes."]],
  "item.plumb": ["Carnac", ["Crooked plumb line", "Fil à plomb tordu"], ["The little lead weight insists that every stone is upright and all of Brittany is leaning.", "Le petit poids soutient que chaque pierre est droite et que toute la Bretagne penche."]],
  "item.beacon_prism": ["Brest", ["Dock prism", "Prisme du bassin"], ["We split a lantern into seven lights. For the first time in years there were enough candles for a birthday.", "On a divisé une lanterne en sept lumières. Pour la première fois depuis des années, il y avait assez de bougies pour un anniversaire."]],
  "item.signal_box": ["Rennes", ["Signal box", "Boîte à signaux"], ["The red flag means wait. The green means go. The third is a pair of underpants and I urgently need the manual.", "Rouge, on attend. Vert, on passe. Le troisième drapeau est un slip. Il me faut la notice au plus vite."]],
  "item.biscuit": ["Saint-Malo", ["Ship’s biscuit", "Biscuit de mer"], ["I tried it on a loose tooth. Both are now in the same pocket.", "Je l’ai essayé sur une dent qui bougeait. Ils sont dans la même poche à présent."]],
  "item.tidal_book": ["Mont-Saint-Michel", ["Tide book", "Livre des marées"], ["The last page simply says RUN. Beneath that, in a different hand, THANK YOU.", "La dernière page dit simplement COURS. Et dessous, d’une autre main, MERCI."]],
  "item.lap_watch": ["Le Mans", ["Lap watch", "Chronomètre"], ["A scratched dial. Someone timed the fall of the last grandstand to a hundredth of a second.", "Un cadran rayé. Quelqu’un a chronométré l’effondrement de la dernière tribune au centième près."]],
  "item.rose": ["Chartres", ["Blue petal", "Pétale bleu"], ["Hold this sliver to the sun and a blue saint walks across your palm. He seems very keen to get off.", "Au soleil, un saint bleu me traverse la paume. Il a l’air très pressé de descendre."]],
  "item.double_key": ["Blois", ["Double key", "Clé double"], ["One bit opens the cabinet. The other locks it. I salute the inventor’s commitment to steady work.", "Un panneton ouvre le meuble, l’autre le referme. Je salue ce souci de l’emploi."]],
  "item.spiral": ["Chambord", ["Spiral model", "Double hélice"], ["Two people can climb without meeting. Somebody carved a tiny door between the flights, at kissing height.", "Deux personnes montent sans se croiser. Quelqu’un a taillé une petite porte entre les volées, à hauteur de baiser."]],
  "item.marshal": ["Orléans", ["Parade baton", "Bâton de parade"], ["The procession was meant to turn left at the river. Three centuries later the arrows are still arguing.", "Le cortège devait tourner à gauche devant le fleuve. Trois siècles plus tard, les flèches se disputent encore."]],
  "item.wax_seal": ["Versailles", ["Wax seal", "Sceau de cire"], ["I pressed it onto a ration card. For ten glorious seconds I was King of Half an Onion.", "Je l’ai pressé sur ma carte de rationnement. Pendant dix secondes glorieuses, j’ai régné sur un demi-oignon."]],
  "item.platform_a": ["Paris · Le Carrefour", ["Platform A pass", "Laissez-passer du quai A"], ["Year 82, day 147. They ended a war here. So many hands have touched the paper that the words are gone and the fold is silk.", "An 82, jour 147. Ici une guerre a pris fin. À force de passer de main en main, le papier a perdu ses mots. Le pli est devenu de la soie."]],
  "item.bells_ledger": ["Poitiers", ["Bell ledger", "Registre des cloches"], ["Between two baptisms the bell-ringer recorded the exact number of times he’d been asked to keep it down.", "Entre deux baptêmes, le sonneur a compté le nombre exact de fois où on lui a demandé de faire moins de bruit."]],
  "item.twin_bowl": ["Bourges", ["Paired bowls", "Écuelles jumelles"], ["In the marsh gardens, knocking one bowl against the other called the boats home for soup.", "Dans les jardins des marais, on cognait ces deux écuelles pour rappeler les barques à l’heure de la soupe."]],
  "item.tile": ["Caen", ["Pale stone tile", "Dalle de pierre blonde"], ["A child scratched a hopscotch game into the stone. The last square is marked “tomorrow”.", "Un enfant a gravé une marelle dans la pierre. Dans la dernière case, il a écrit « demain »."]],
  "item.train_ticket": ["Rouen", ["Platform ticket", "Ticket de quai"], ["Valid until midnight. There’s an appeal form for people who have missed the last train by three hundred years.", "Valable jusqu’à minuit. Il existe un recours pour les gens qui ont raté le dernier train de trois cents ans."]],
  "item.manifest": ["Le Havre", ["Cargo manifest", "Manifeste de cargaison"], ["Six crates of needles for the record players. The Vinyl Guardian would have declared a national holiday. I opened the first crate. Sewing needles.", "Six caisses de pointes pour les platines. Le Gardien du Vinyle aurait décrété un jour férié. J’ai ouvert la première caisse. Des aiguilles à coudre."]],
  "item.needle_book": ["Bayeux", ["Needle book", "Carnet d’aiguilles"], ["Someone stitched an extra panel on linen. The horses are gone. The ordinary people have names this time.", "On a brodé une scène de plus sur le lin. Les chevaux ont disparu. Cette fois, les gens ordinaires ont des noms."]],
} as const
export type SurveyItem = keyof typeof finds
export interface Waymark {
  cell: number
  item: SurveyItem
  name: string
  page: readonly [string,string]
  danger: number
}
export const WAYMARKS = new Map<number,Waymark>()
type Line=readonly [string,string]
const pack = {} as Record<SurveyItem,{ name:Line; detail:Line; note:Line; inscription:Line }>
for (const [at,key,kind,danger] of survey) {
  const item=key as SurveyItem
  const cell=Number(at)
  const [name,label,page] = finds[item]
  WAYMARKS.set(cell,{cell,item,name,page,danger:Number(danger)})
  pack[item] = {name:label,detail:effects[Number(kind)],inscription:[name,name],note:page}
}

export const ROAD_ITEMS = {
  "item.postal_roll": {
    name:["Post road atlas","Atlas des postes"],
    detail:["Zoom out to read the old routes. Unvisited places are ink on paper. Walk there to see what’s left.","Dézoome pour lire les anciennes routes. Les lieux inconnus sont à l’encre. Va sur place pour voir ce qui reste."],
  },
  ...pack,
} as const
