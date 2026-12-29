import type { WildFamily } from "@aedventure/add-protocol"

type Line = readonly [string, string]
type Chamber = {
  title: Line
  lead: Line
  opening: Line
  warden: Line
  deep: Line
  tool: Line
  story: Line
  bonus: Line
  clear: Line
}
// Fictional interiors. The source survey establishes terrain and connections
// only. A specific building or animal is never asserted in the real atlas.
export const WILD_ROOMS: Record<WildFamily, Chamber> = {
  burrow: {
    title: ["The long furrow", "Le grand sillon"],
    lead: [
      "A warren runs through the open fields. My boot shifts. Every ear turns.",
      "Une garenne à ciel ouvert. Ma botte bouge. Toutes les oreilles pivotent.",
    ],
    opening: [
      "The Lapins Rouges hear through their feet. I take off my boots and theirs keep coming.",
      "Les lapins rouges écoutent par les pattes. Je retire mes bottes. Eux continuent d’avancer.",
    ],
    warden: ["Red sentinel", "Veilleur rouge"],
    deep: [
      "The next fields already heard the alarm. No free passage.",
      "Les champs suivants ont reçu l’alerte. Plus de passage discret.",
    ],
    tool: ["Soles of felt", "Semelles de feutre"],
    story: [
      "A scarecrow stuffed with a drummer’s Sunday suit. The tails can go round my boots.",
      "Un épouvantail porte le costume du dimanche d’un batteur. Les pans feront le tour de mes bottes.",
    ],
    bonus: ["Quiet entry slips past one more sentry.", "Un passage discret de plus à l’entrée."],
    clear: [
      "The last stamp dies away. I put my boots back on. Very slowly.",
      "Les coups cessent. Je remets mes bottes. Très lentement.",
    ],
  },
  roots: {
    title: ["The charcoal kiln", "La meule à charbon"],
    lead: [
      "The chimney is a rotten oak. A charcoal burner built sleeping shelves in its roots.",
      "Un chêne creux sert de cheminée. Un charbonnier a logé ses couchettes dans les racines.",
    ],
    opening: [
      "I count six pillows and seven dents. There’s a bat upside down above mine.",
      "Six oreillers, sept creux. Une chauve-souris pend au-dessus du mien.",
    ],
    warden: ["Kiln keeper", "Gardien de la meule"],
    deep: ["Spores replace every spring below.", "Les sources du dessous sont pleines de spores."],
    tool: ["Charcoal wrap", "Voile de charbon"],
    story: [
      "The sheets smell of smoke and damp earth. Excellent camouflage. Poor hospitality.",
      "Les draps sentent la fumée et la terre humide. Bon camouflage. Mauvais accueil.",
    ],
    bonus: ["One more chance to lie low.", "Une occasion de plus de se cacher."],
    clear: [
      "The last breath from the oak smells of blackberries. I remember jam.",
      "Le dernier souffle du chêne sent la mûre. Je me souviens de la confiture.",
    ],
  },
  pipes: {
    title: ["The caretaker’s shaft", "Le puits du concierge"],
    lead: [
      "A maintenance stair descends past six letter boxes. One says “Complaints”. It’s full of teeth.",
      "Six boîtes aux lettres bordent l’escalier de service. Celle des plaintes déborde de dents.",
    ],
    opening: [
      "A ratroach pays rent here. In teeth, apparently.",
      "Un rat-cafard paie son loyer ici. En dents, apparemment.",
    ],
    warden: ["Chitinback", "Dos de chitine"],
    deep: [
      "Armoured ratroaches have driven out the bats below.",
      "En bas, les rats-cafards cuirassés ont chassé les chauves-souris.",
    ],
    tool: ["Brass cuff", "Brassard de laiton"],
    story: [
      "The caretaker reinforced his sleeves with discarded doorplates. Mine now says “Push”.",
      "Le concierge cousait des plaques de porte à ses manches. Sur la mienne, il y a écrit « Poussez ».",
    ],
    bonus: ["+1 damage on a guard.", "+1 dégât en parade."],
    clear: [
      "I post the key through the slot. From inside, something signs for it.",
      "Je glisse la clé dans la fente. Quelque chose signe le reçu de l’intérieur.",
    ],
  },
  quarry: {
    title: ["The stone ladder", "L’échelle de pierre"],
    lead: [
      "Water has cut steps in the slope. The bottom step is covered with powdered stone and tiny bones.",
      "L’eau a taillé des marches dans la pente. La dernière est couverte de poudre de pierre et de petits os.",
    ],
    opening: [
      "The birds above are circling. I prefer to think they’re lost.",
      "Les oiseaux tournent en rond là-haut. Je préfère croire qu’ils sont perdus.",
    ],
    warden: ["Ridge echo", "Écho de la crête"],
    deep: [
      "Below, echoes with a heavy second beat replace rats.",
      "En bas, les échos remplacent les rats. Gare au deuxième temps.",
    ],
    tool: ["Quarry apron", "Tablier de carrier"],
    story: [
      "A stonecutter lined a leather apron with little scraps of slate. Each bears an initial.",
      "Un tailleur a doublé un tablier de cuir avec des éclats d’ardoise. Chacun porte une initiale.",
    ],
    bonus: ["+1 block against hazards and on guards.", "+1 protection contre les pièges et en parade."],
    clear: [
      "A name under each step. The ladder was a memorial.",
      "Un nom sous chaque marche. L’échelle était un monument aux morts.",
    ],
  },
  reed: {
    title: ["Reed organ", "L’orgue des joncs"],
    lead: [
      "A line of reeds feeds air down into the mud. The tallest one whistles whenever I lie. Lovely day.",
      "Une rangée de joncs ventile la vase. Le plus grand siffle quand je mens. Belle journée.",
    ],
    opening: [
      "Somebody tuned these pipes to a heartbeat. Mine is making a mess of it.",
      "On a accordé ces tuyaux à un battement de cœur. Le mien gâche tout.",
    ],
    warden: ["The bellows", "Le soufflet"],
    deep: [
      "There’s nowhere dry to lie low below. Cover drops to zero.",
      "En bas, aucun coin sec où se cacher. Plus aucun abri.",
    ],
    tool: ["Reed valve", "Soupape de roseau"],
    story: [
      "A reed split just so lets me catch my breath between blows.",
      "Un roseau fendu juste où il faut m’aide à reprendre mon souffle entre deux coups.",
    ],
    bonus: ["Recover 2 HP after a fight.", "+2 PV après un combat."],
    clear: [
      "The pipes fall silent. A frog plays the last note. Show-off.",
      "Les tuyaux se taisent. Une grenouille joue la dernière note. Frimeuse.",
    ],
  },
  cove: {
    title: ["The salt stair", "L’escalier de sel"],
    lead: [
      "The tide left a lantern high up a wall. It seems to think the stairs go up. I wish.",
      "La marée a laissé une lanterne en haut du mur. Elle croit que l’escalier monte. Si seulement.",
    ],
    opening: [
      "Salt in my mouth, salt in my sleeves. Gravel moves when the tide turns.",
      "Du sel dans la bouche, du sel dans les manches. Les pierres roulent au retour de l’eau.",
    ],
    warden: ["Third wave", "Troisième vague"],
    deep: [
      "The warden’s third beat gains 3 damage below.",
      "En bas, le troisième coup du gardien inflige 3 dégâts de plus.",
    ],
    tool: ["Prism lamp", "Lampe à prisme"],
    story: [
      "A wedge of thick green glass throws light around corners. The sea polished every side.",
      "Un éclat de verre vert dévie la lumière au coin des murs. La mer en a poli chaque face.",
    ],
    bonus: ["+1 light radius.", "+1 de portée de lumière."],
    clear: [
      "The tide backs out, taking all the footprints with it.",
      "La marée repart avec toutes les empreintes.",
    ],
  },
  press: {
    title: ["The dry press", "Le pressoir à sec"],
    lead: [
      "A crooked row of vines ends at a lever sunk in grass. Half the vintage is still on the floor.",
      "Un rang de vignes de travers mène à un levier enfoui. La moitié du millésime est encore au sol.",
    ],
    opening: [
      "I avoid the glass by walking on corks. Most of them roll.",
      "J’évite le verre en marchant sur les bouchons. La plupart roulent.",
    ],
    warden: ["Press screw", "Vis du pressoir"],
    deep: ["Broken glass raises noise by 2 below.", "En bas, le verre brisé ajoute 2 de bruit."],
    tool: ["Corked gourd", "Gourde bouchée"],
    story: [
      "The initials on the stopper belong to a wine judge. His highest score was for water.",
      "Le bouchon porte les initiales d’un dégustateur. Sa meilleure note est allée à l’eau.",
    ],
    bonus: ["+1 tonic on entry.", "+1 tonique à l’entrée."],
    clear: [
      "I save a label. Someone drew a drum kit in the coat of arms.",
      "Je garde une étiquette. Quelqu’un a dessiné une batterie dans les armoiries.",
    ],
  },
  ferry: {
    title: ["The lost landing", "La cale perdue"],
    lead: [
      "An old mooring rope leads under the bank. The bell at the other end still has its clapper.",
      "Une amarre file sous la berge. La cloche à l’autre bout a toujours son battant.",
    ],
    opening: [
      "The old crossing has a waiting room. The only chair floats.",
      "L’ancien passage a une salle d’attente. La seule chaise flotte.",
    ],
    warden: ["Drowned chime", "Carillon noyé"],
    deep: [
      "Sealed caches replace the springs below.",
      "En bas, des coffres étanches remplacent les sources.",
    ],
    tool: ["Bell lanyard", "Dragonne de cloche"],
    story: [
      "The boatman wound the bell cord round his wrist to count crossings. I try it with my pulse.",
      "Le passeur enroulait la corde autour de son poignet pour compter les traversées. J’essaie avec mon pouls.",
    ],
    bonus: ["+1 focus at the start of each fight.", "+1 élan au début de chaque combat."],
    clear: [
      "The bell drifts past me. For the first time I can see the other bank.",
      "La cloche dérive. Pour la première fois, j’aperçois l’autre rive.",
    ],
  },
  span: {
    title: ["The hollow arch", "La voûte creuse"],
    lead: [
      "The river vanishes under the road. Someone has swept the service ledge clean of footprints.",
      "La rivière disparaît sous la route. Quelqu’un a effacé les pas sur la corniche de service.",
    ],
    opening: [
      "Every step above me lands twice. I can never tell which one is mine.",
      "Chaque pas au-dessus de moi frappe deux fois. Je ne sais jamais lequel est le mien.",
    ],
    warden: ["Straining arch", "Voûte sous tension"],
    deep: ["The arch holds the noise between floors.", "La voûte retient le bruit d’un niveau à l’autre."],
    tool: ["Steel shim", "Cale d’acier"],
    story: [
      "The shim hums when I wedge it under the drum hoop. The bridge seems relieved to see it go.",
      "La cale bourdonne sous le cercle du tambour. Le pont semble soulagé de la voir partir.",
    ],
    bonus: ["+2 crescendo damage.", "+2 dégâts en crescendo."],
    clear: [
      "A pebble falls. Nothing else follows. The best review I ever got.",
      "Un caillou tombe. Rien d’autre. La meilleure critique de ma carrière.",
    ],
  },
  relay: {
    title: ["The wheel pit", "La fosse du relais"],
    lead: [
      "A trapdoor by the road has two wheel ruts in it and an arrow pointing at my feet.",
      "Une trappe au bord de la route porte deux ornières et une flèche qui vise mes pieds.",
    ],
    opening: [
      "Grease on the ladder. A bell over the door. Somebody cared about customer service.",
      "Du gras sur l’échelle. Une cloche à la porte. On tenait au service client.",
    ],
    warden: ["Brake drum", "Tambour de frein"],
    deep: [
      "An inspection trench lets me pass one more sentry below.",
      "Une fosse de visite me laisse éviter une sentinelle de plus en bas.",
    ],
    tool: ["Mileage wheel", "Roue de mesure"],
    story: [
      "A counter fixed to an old wheel still reads 999. One more turn and we begin again.",
      "Un compteur fixé à une vieille roue indique encore 999. Un tour de plus, et tout recommence.",
    ],
    bonus: ["+1 memory at each gate.", "+1 souvenir à chaque porte."],
    clear: [
      "I find a bill for four tyres. The driver paid in cymbals.",
      "Je trouve une facture pour quatre pneus. Le conducteur a payé en cymbales.",
    ],
  },
}
