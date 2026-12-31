import type { TownDuetStory } from "@aedventure/add-protocol"

type Copy = [en: string, fr: string]
interface Duet {
  title: Copy
  question: Copy
  meal: Copy
  lesson: Copy
}

// The canonical details are family traditions from major_families.md.
// Their encounters at the Studio and the two responses are original.
export const CREW_DUETS: Record<TownDuetStory, Duet> = {
  wristband: {
    title: ["Admit one", "Une entrée"],
    question: [
      "In the margin of Kaylee Jo’s story, a sketch of a festival wristband. Both Lindquists make one. Neither will let the other in without a ticket.",
      "Dans la marge du récit de Kaylee Jo, un bracelet de festival au crayon. Les deux Lindquist s’en fabriquent un. Chacun refuse de laisser entrer l’autre sans billet.",
    ],
    meal: [
      "We held the festival on the doorstep. Even the bouncer danced.",
      "On a tenu le festival sur le seuil. Même le videur a dansé.",
    ],
    lesson: [
      "We held a class on forgery. Attendance exceeded capacity by one hundred percent.",
      "On a donné un cours de contrefaçon. La fréquentation a dépassé la capacité de cent pour cent.",
    ],
  },
  needle: {
    title: ["A pulse in the groove", "Un pouls dans le sillon"],
    question: [
      "A Piafist calls the Beat a heresy. The Lindquist places two fingers on a wrist. « Then why do you have one too? » Neither moves for a full minute.",
      "Pour les fidèles de Piaf, le Battement est une hérésie. Deux doigts Lindquist se posent sur un poignet. « Pourquoi en as-tu un aussi, alors ? » Personne ne bouge pendant une minute.",
    ],
    meal: [
      "We ate until our pulses settled into different, quite respectable opinions.",
      "On a mangé jusqu’à ce que nos pouls retrouvent des avis différents et fort respectables.",
    ],
    lesson: [
      "Our students measured a heartbeat before and after a love letter. The letter won.",
      "Nos élèves ont pris le pouls avant et après une lettre d’amour. La lettre a gagné.",
    ],
  },
  spoons: {
    title: ["The seven missing spoons", "Les sept cuillères disparues"],
    question: [
      "The Martinet case report is already at campaign twelve. One spoon is missing. The other six were added for suspense.",
      "Le rapport Martinet en est déjà au chapitre douze. Une cuillère manque. On a ajouté les six autres pour le suspense.",
    ],
    meal: [
      "The spoon turned up in the stew. The Watch charged the stew with harbouring a fugitive.",
      "La cuillère était dans le ragoût. Le Guet a inculpé le ragoût pour recel.",
    ],
    lesson: [
      "The pupils voted to keep campaign twelve. Their first act of literary criticism.",
      "Les élèves ont voté le maintien du chapitre douze. Leur premier acte de critique littéraire.",
    ],
  },
  spare: {
    title: ["Minute fifty-nine", "La cinquante-neuvième minute"],
    question: [
      "Jérôme Bouche kept the caves alive for fifty-eight minutes with his voice. At practice his descendant points to the empty space on the rota. « Who takes minute fifty-nine? »",
      "Jérôme Bouche a gardé les grottes en vie cinquante-huit minutes avec sa voix. À la répétition, sa famille désigne un blanc sur le planning. « Qui prend la cinquante-neuvième ? »",
    ],
    meal: [
      "This evening the entire table covered one minute each. Even the cook.",
      "Ce soir, chaque convive a pris une minute de garde. Même la cuisinière.",
    ],
    lesson: [
      "We taught the changeover in pairs. A tired voice can leave before the next breath.",
      "On a appris à prendre le relais à deux. Une voix fatiguée peut partir avant le prochain souffle.",
    ],
  },
  sixHours: {
    title: ["The name in the margin", "Le nom dans la marge"],
    question: [
      "The Perez Book of Names has a space beside Margot Lindquist’s twins. One lived six hours. Asked what to call him, his mother whispered « Pas-encore ».",
      "Dans le Livre des noms des Perez, une place à côté des jumeaux de Margot Lindquist. L’un a vécu six heures. Quand on a demandé son nom à sa mère, elle a soufflé « Pas-encore ».",
    ],
    meal: [
      "We set a place and spoke the name Margot chose.",
      "On a mis un couvert et prononcé le nom choisi par Margot.",
    ],
    lesson: [
      "The new copy has no blank space. His name is on the line with his twin.",
      "Dans la nouvelle copie, il n’y a plus de blanc. Son nom est sur la même ligne que celui de son jumeau.",
    ],
  },
  rock: {
    title: ["A load-bearing quarrel", "Une dispute porteuse"],
    question: [
      "The Lefebvres say where to dig. The Ferrands say how. Both have pencilled « do not touch » on opposite sides of the same stone.",
      "Les Lefebvre disent où creuser. Les Ferrand disent comment. Chaque famille a écrit « ne pas toucher » de son côté de la même pierre.",
    ],
    meal: [
      "We put a tablecloth over it. The stone is working two jobs now.",
      "On l’a recouverte d’une nappe. La pierre cumule deux métiers.",
    ],
    lesson: [
      "We took the apprentices round to the other side. Nobody had thought of doing that before.",
      "On a emmené les apprentis voir l’autre côté. Personne n’y avait pensé.",
    ],
  },
  archive: {
    title: ["The one and only rescue", "L’unique sauvetage"],
    question: [
      "Guillaume Girard was rescued near Tours in Year Three. For the Openers this proves a journey saves lives. For the Earthbound it proves that one journey did.",
      "Guillaume Girard a été secouru près de Tours en l’an trois. Pour les Ouverturistes, les sorties sauvent des vies. Pour les Terriens, une sortie en a sauvé une.",
    ],
    meal: [
      "We put Guillaume at the head of the table. Everyone agreed he should have been there.",
      "On a mis Guillaume en bout de table. Tout le monde était d’accord pour l’y voir.",
    ],
    lesson: [
      "We wrote both arguments on the map. The seam between them is now a road.",
      "On a inscrit les deux thèses sur la carte. La pliure entre elles sert de route.",
    ],
  },
  light: {
    title: ["The spare switch", "L’interrupteur de secours"],
    question: [
      "A Brenner finds a switch that does absolutely nothing. « Please leave it alone. It took my family four generations to get it that reliable. »",
      "Un interrupteur ne fait strictement rien. « N’y touche pas, dit la voix des Brenner. Il a fallu quatre générations pour que ça marche aussi bien. »",
    ],
    meal: [
      "We wired it to the dinner bell. This was an error.",
      "On l’a relié à la cloche du dîner. C’était une erreur.",
    ],
    lesson: [
      "Every apprentice gets to switch it on once before touching the real one.",
      "Chaque apprenti l’actionne une fois avant de toucher au vrai.",
    ],
  },
  copy: {
    title: ["Claudine’s last instruction", "La dernière consigne de Claudine"],
    question: [
      "Claudine Vidal’s mushroom manual ends with « Keep in the dark ». The last copyist has added an arrow pointing at the council.",
      "Le manuel de culture de Claudine Vidal s’achève sur « Garder dans le noir ». La dernière copie porte une flèche qui désigne le conseil.",
    ],
    meal: [
      "We invited the council to taste the crop. We left the lights off.",
      "On a convié le conseil à goûter la récolte. On a laissé la lumière éteinte.",
    ],
    lesson: [
      "Two copies survive, one official and one accurate.",
      "Deux copies ont survécu, l’une officielle et l’autre exacte.",
    ],
  },
  loaf: {
    title: ["A loaf on four legs", "Le pain à quatre pattes"],
    question: [
      "The last loaf keeps walking out of the larder. A Duval crouches down and listens. « How long have you had this goat? »",
      "Le dernier pain s’en va tout seul du garde-manger. Un Duval se penche et tend l’oreille. « Depuis quand vous avez cette chèvre ? »",
    ],
    meal: [
      "We invited the goat to supper. It ate the invitation.",
      "On a invité la chèvre à dîner. Elle a mangé l’invitation.",
    ],
    lesson: [
      "Our first lesson in animal husbandry began with better hinges.",
      "Le premier cours d’élevage a commencé par de meilleures charnières.",
    ],
  },
  rota: {
    title: ["A spare for the spare", "La relève de la relève"],
    question: [
      "The Moreau drum rota requires a drummer, a backup and the backup’s backup. There are two chairs. Somebody has signed up the third chair.",
      "Le roulement Moreau exige un batteur, une relève et la relève de la relève. Il y a deux chaises. Quelqu’un a inscrit la troisième chaise.",
    ],
    meal: [
      "We made room on the bench. The third chair sent its apologies.",
      "On a fait de la place sur le banc. La troisième chaise s’est excusée.",
    ],
    lesson: [
      "The children can now deliver a perfect handover without missing lunch.",
      "Les enfants savent désormais assurer une relève parfaite sans rater le déjeuner.",
    ],
  },
  double: {
    title: ["Two signatures, one hand", "Deux signatures, une main"],
    question: [
      "A Delacroix and a Rousseau both claim the same branch of the family. In Year Twenty-Six Chloé and Bernard married. The wedding bill appears in both ledgers.",
      "Les Delacroix et les Rousseau revendiquent la même branche. En l’an vingt-six, Chloé et Bernard se sont mariés. La facture de la noce figure dans les deux registres.",
    ],
    meal: [
      "Both families brought dessert. We agreed to reopen the dispute next week.",
      "Les deux familles ont apporté le dessert. Le litige reprendra la semaine prochaine.",
    ],
    lesson: [
      "We drew the family tree on the blackboard. It grew straight through the ceiling.",
      "On a tracé l’arbre généalogique au tableau. Il a percé le plafond.",
    ],
  },
  school: {
    title: ["The first two first years", "Les deux premières années un"],
    question: [
      "Every Beaumont can recite the First Year. Today the story ends twice, once in a cave and once in a bakery.",
      "Tous les Beaumont savent réciter la Première Année. Aujourd’hui l’histoire finit deux fois, dans une grotte et dans une boulangerie.",
    ],
    meal: [
      "The bread was real enough. We kept both endings.",
      "Le pain était bien réel. On a gardé les deux fins.",
    ],
    lesson: [
      "The class asked who was there. We sat with that question until the bell.",
      "La classe a demandé qui était présent. On est restés avec cette question jusqu’à la cloche.",
    ],
  },
  debate: {
    title: ["The door votes last", "La porte vote en dernier"],
    question: [
      "One musician wants a vote. The other cites custom. Between them the door opens and closes in the wind, changing its mind with admirable regularity.",
      "L’un réclame un vote, l’autre invoque la coutume. Entre eux la porte bat au vent et change d’avis avec une admirable régularité.",
    ],
    meal: [
      "We propped it open with a chair and ate in a draught.",
      "On l’a calée avec une chaise et mangé dans le courant d’air.",
    ],
    lesson: [
      "We counted the votes. The door abstained for the first time in living memory.",
      "On a compté les voix. Pour la première fois de mémoire d’homme, la porte s’est abstenue.",
    ],
  },
  garden: {
    title: ["The service worker", "Le prestataire"],
    question: [
      "In the caves, calling someone a service worker starts a quarrel. Someone has pinned the word to the scarecrow. It has never lifted a finger.",
      "Dans les grottes, traiter quelqu’un de prestataire déclenche une dispute. Quelqu’un a épinglé le mot sur l’épouvantail. Il n’a jamais levé le petit doigt.",
    ],
    meal: [
      "We gave it a plate. It had been standing guard for three weeks.",
      "On lui a donné une assiette. Ça faisait trois semaines qu’il montait la garde.",
    ],
    lesson: [
      "Our class counted every crow that stayed away. The scarecrow was promoted.",
      "La classe a compté tous les corbeaux qui ne sont pas venus. L’épouvantail a eu une promotion.",
    ],
  },
}
