import type { DepthsHit, DepthsSubject } from "@aedventure/add-protocol"

type Line = readonly [en: string, fr: string]
type Folio = {
  name: Line
  lead: Line
  careful: Line
  risk: Line
  outcome: Line
  fact: Line
  perRank: Line
}

// The creature table sets the odds. The notebook keeps the first-person
// testimony, field advice and concrete reward legible in either language.
export const DEPTHS_SIGNS: Record<DepthsSubject, Folio> = {
  chitin: {
    name: ["Ratroach", "Rat-cafard"],
    lead: [
      "Someone ate my biscuit through the tin. The tin was the expensive part. A trail of chitin leads under a packing case.",
      "On a mangé mon biscuit à travers la boîte. C’est la boîte qui coûtait cher. Une traînée de chitine file sous une caisse.",
    ],
    careful: ["Sketch the moult", "Dessiner la mue"],
    risk: ["Recover the tin", "Récupérer la boîte"],
    outcome: [
      "It bolts. I keep two plates of chitin and a biscuit-shaped hole.",
      "Il détale. Je garde deux plaques de chitine et un trou en forme de biscuit.",
    ],
    fact: [
      "Leave it a way out. If cornered, it calls its family. Light hits wear down the plates.",
      "Laisse-lui une issue. Acculé, il appelle sa famille. De petits coups usent ses plaques.",
    ],
    perRank: ["+1 field armour", "+1 armure de terrain"],
  },
  hare: {
    name: ["Lapin Rouge", "Lapin rouge"],
    lead: [
      "Outside, a knee-high rabbit stamps. Three more answer. Someone crossed out “fluffle” in the old glossary with a very shaky hand.",
      "Dehors, un lapin haut comme mon genou tape du pied. Trois autres répondent. Le mot « mignon » a été rayé du lexique d’une main très tremblante.",
    ],
    careful: ["Map the warren", "Relever le terrier"],
    risk: ["Save the seed box", "Sauver les semences"],
    outcome: [
      "The sentinel runs for cover. I retrieve the seeds, minus every last carrot.",
      "La sentinelle se replie. Je récupère les semences. Sauf les carottes. Toutes les carottes.",
    ],
    fact: [
      "The warning travels through the ground. Once the warren joins in, watch for repeated heavy hits.",
      "L’alarme passe par le sol. Quand la colonie s’en mêle, les attaques lourdes s’enchaînent.",
    ],
    perRank: ["+1 accuracy rating in the field", "+1 précision sur la piste"],
  },
  lemur: {
    name: ["The clicking troop", "La troupe à clics"],
    lead: [
      "Click. Click. I try clicking back. Judging by the number of eyes on me, I just ordered dinner.",
      "Clic. Clic. Je réponds. Au nombre d’yeux braqués sur moi, je viens de commander le dîner.",
    ],
    careful: ["Count the replies", "Compter les réponses"],
    risk: ["Reach the patrol bell", "Atteindre la cloche de ronde"],
    outcome: [
      "The bell scatters the troop. Someone clicks once, very rudely.",
      "La cloche disperse la troupe. Quelqu’un émet un dernier clic, franchement grossier.",
    ],
    fact: [
      "The colony hunts by echo. Save the sidestep for the heavy reply after the alarm.",
      "La colonie chasse à l’écho. Garde ton esquive pour la riposte lourde après l’alerte.",
    ],
    perRank: ["+2 evasion rating in the field", "+2 esquive sur la piste"],
  },
  leopard: {
    name: ["Shadow leopard", "Léopard de l’Ombre"],
    lead: [
      "Two reflections blink. Our Year 7 patrol drove one off with drums. I have a spoon and a bruised opinion of my odds.",
      "Deux reflets clignent. En l’an 7, des tambours ont suffi à nos patrouilleurs. J’ai une cuillère et des doutes.",
    ],
    careful: ["Mark its range", "Délimiter son territoire"],
    risk: ["Fetch the lost drum", "Récupérer le tambour"],
    outcome: [
      "The drum rolls downhill. So do I. Only one of us sounds good.",
      "Le tambour dévale la pente. Moi aussi. Un seul de nous deux sonne juste.",
    ],
    fact: [
      "The first leap is heavy. An early sidestep can spare the lining.",
      "Le premier bond est lourd. Une esquive immédiate peut sauver la doublure.",
    ],
    perRank: ["+1 heavy strike charge", "+1 charge de frappe lourde"],
  },
  panda: {
    name: ["Panda Rouge", "Panda Rouge"],
    lead: [
      "Two hundred kilos of black and white fur, tinged red. The old sign says “Adopt me”. Someone has added “Bring references”.",
      "Deux cents kilos de fourrure noire et blanche teintée de rouge. L’écriteau dit « Adoptez-moi ». On a ajouté « Références exigées ».",
    ],
    careful: ["Sketch from the tower", "Dessiner depuis la tour"],
    risk: ["Rescue the medical case", "Sauver la trousse médicale"],
    outcome: [
      "The case contains a scale for very small mammals. I leave a note for the next expedition.",
      "La trousse contient un pèse-souris. Je laisse un mot pour l’expédition suivante.",
    ],
    fact: [
      "It attacks in pairs. A heavy strike can break a thick plate, but a critical hit ignores it.",
      "Ils attaquent par deux. Une frappe lourde brise une plaque épaisse. Un coup critique la contourne.",
    ],
    perRank: ["+2% field critical chance", "+2 % de critiques sur la piste"],
  },
  piranha: {
    name: ["The Cher shoal", "Le banc du Cher"],
    lead: [
      "The aquarium filters stopped. The fish went looking for a bigger tank. They chose the Cher.",
      "Quand les filtres ont lâché, les poissons ont cherché un aquarium plus grand. Ils ont choisi le Cher.",
    ],
    careful: ["Trace the outlet", "Tracer l’exutoire"],
    risk: ["Haul up the intake net", "Relever le filet de prise d’eau"],
    outcome: [
      "The net holds a single boot. I still have two. This counts as a success.",
      "Dans le filet, une seule botte. J’en ai encore deux. C’est un succès.",
    ],
    fact: [
      "A single bite loads the filter by 22%. Keep the lining repaired.",
      "Une morsure charge le filtre de 22 %. Maintiens la doublure en état.",
    ],
    perRank: ["+1 bandage per encounter", "+1 pansement par rencontre"],
  },
  guardian: {
    name: ["The Vinyl Guardian", "Le gardien des vinyles"],
    lead: [
      "“Seven needles. Three hundred and forty-seven records. Nobody sneezes.” The Guardian offers me a chair facing the wall.",
      "« Sept aiguilles. Trois cent quarante-sept disques. Personne n’éternue. » Le gardien m’offre une chaise face au mur.",
    ],
    careful: ["Copy the duty roster", "Copier le tableau de garde"],
    risk: ["Cover the needle watch", "Assurer la garde des aiguilles"],
    outcome: [
      "I spend my entire shift wanting to sneeze. The Guardian writes “promising”.",
      "Je passe toute ma garde à retenir un éternuement. Le gardien note « prometteur ».",
    ],
    fact: [
      "The Guardian is elected by mixtape. There is no rule against humming. There is a precedent.",
      "Le gardien est élu sur cassette. Rien n’interdit de fredonner. Il y a un précédent.",
    ],
    perRank: ["−1 Chorus for a cave map", "−1 Chœur pour la carte"],
  },
  bouche: {
    name: ["The Bouche relief", "La relève Bouche"],
    lead: [
      "A Disciple lifts a finger. Somewhere behind me a family starts a replacement rhythm with their mouths. Their baby takes the offbeat.",
      "Un Disciple lève un doigt. Derrière moi, une famille reprend le rythme à la bouche. Le bébé assure le contretemps.",
    ],
    careful: ["Write down the signals", "Relever les signaux"],
    risk: ["Join the relief shift", "Prendre la relève"],
    outcome: [
      "I last eleven seconds. The baby offers constructive criticism.",
      "Je tiens onze secondes. Le bébé me fait une critique constructive.",
    ],
    fact: [
      "The Bouches keep the caves sounding if the player fails. Every child learns.",
      "Les Bouche prennent le relais quand la platine lâche. Chaque enfant apprend.",
    ],
    perRank: ["+1 parry and trap protection", "+1 protection, parades et pièges"],
  },
  curator: {
    name: ["Marie-Claire Fontaine", "Marie-Claire Fontaine"],
    lead: [
      "At the old FNAC, Marie-Claire has catalogued 847 CDs. She says she once heard a working player. The committee wants two witnesses.",
      "À l’ancienne FNAC, Marie-Claire a classé 847 CD. Elle dit avoir entendu un lecteur en état de marche. Le comité exige deux témoins.",
    ],
    careful: ["Read the catalogue", "Lire le catalogue"],
    risk: ["Rebuild the missing index", "Refaire l’index disparu"],
    outcome: [
      "Disc 848 is a drinks coaster. She keeps it. The museum’s glass collection doubles.",
      "Le disque 848 est un sous-verre. Elle le garde. La collection de verrerie du musée double.",
    ],
    fact: [
      "The archive holds written memories of sound. Oral accounts have to be filed quietly.",
      "Les archives recueillent des souvenirs sonores par écrit. Les témoignages oraux se déposent à voix basse.",
    ],
    perRank: ["+1 memory per gate", "+1 souvenir par porte"],
  },
  porter: {
    name: ["The fourth drummer", "Le quatrième batteur"],
    lead: [
      "Four people must keep the central platform sounding. Number four needs the lavatory. There are treaties shorter than the substitution form.",
      "Le quai central exige quatre batteurs. Le quatrième doit aller aux toilettes. Certains traités sont plus courts que le formulaire de remplacement.",
    ],
    careful: ["Copy the timetable", "Copier le roulement"],
    risk: ["Hold the fourth seat", "Tenir le quatrième siège"],
    outcome: [
      "He returns with the correct stamp. We both pretend this was the difficult part.",
      "Il revient avec le bon tampon. Nous faisons semblant que c’était ça, le plus dur.",
    ],
    fact: [
      "Every faction owes drum shifts at La Place Souterraine. Even rivals take adjacent seats.",
      "Chaque faction doit des heures de percussion à la Place souterraine. Même les rivaux jouent côte à côte.",
    ],
    perRank: ["+1 focus on entry", "+1 élan à l’entrée"],
  },
  parrot: {
    name: ["The keeper’s voice", "La voix du soigneur"],
    lead: [
      "A perfect “Bonjour” comes from the treetops. Then “Hello?”. Then what sounds very much like the closing time.",
      "Un « Bonjour » parfait monte des cimes. Puis « Hello ? ». Puis ce qui ressemble fort à l’heure de fermeture.",
    ],
    careful: ["Log the call", "Noter l’appel"],
    risk: ["Walk the old rounds", "Refaire la ronde"],
    outcome: [
      "The parrot leads me to a spring. It announces that drinks are extra.",
      "Le perroquet me mène à une source. Il précise que les boissons sont en supplément.",
    ],
    fact: [
      "Some escaped birds still repeat words their keepers used before the Silence.",
      "Des oiseaux échappés répètent encore les mots des soigneurs d’avant le Silence.",
    ],
    perRank: ["+1 HP from springs", "+1 PV aux sources"],
  },
  vulture: {
    name: ["The patient circle", "La ronde patiente"],
    lead: [
      "A dark vulture follows a limping surveyor. The surveyor has named it Optimism.",
      "Un vautour sombre suit un arpenteur qui boîte. L’arpenteur l’a baptisé Optimisme.",
    ],
    careful: ["Note the roost", "Relever le perchoir"],
    risk: ["Help the surveyor home", "Raccompagner l’arpenteur"],
    outcome: [
      "Optimism waits outside. We patch a boot and ruin its afternoon.",
      "Optimisme attend dehors. On répare une botte et on lui gâche son après-midi.",
    ],
    fact: [
      "The birds make almost no sound. They follow injured travellers for days.",
      "Ces oiseaux sont presque muets. Ils suivent les voyageurs blessés pendant des jours.",
    ],
    perRank: ["+1 glue per encounter", "+1 colle par rencontre"],
  },
}

export const DEPTHS_HITS: Record<DepthsHit, Line> = {
  quiet: ["Wait", "Attente"],
  miss: ["Miss", "Raté"],
  block: ["Armour", "Armure"],
  light: ["Light wound", "Blessure légère"],
  major: ["Major wound", "Blessure grave"],
  critical: ["Critical", "Critique"],
  dodge: ["Sidestep", "Esquive"],
}
