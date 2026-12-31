import type { RegionNetworkAction, RegionTactic } from "@aedventure/add-protocol"

type Text = readonly [en: string, fr: string]

export const REGION_NETWORK_ACTIONS: Record<RegionNetworkAction, Text> = {
  scout: ["Send a scout", "Envoyer un éclaireur"],
  claim: ["Record a land claim", "Inscrire une revendication"],
  found: ["Found a supplied relay", "Fonder un relais ravitaillé"],
  treaty: ["Negotiate passage", "Négocier le passage"],
  convoy: ["Trade for provisions", "Échanger des provisions"],
  research: ["Study local methods", "Étudier les méthodes locales"],
  guard: ["Escort supplies through the blockade", "Escorter des vivres à travers le blocus"],
  neutral: ["Carry a neutral account", "Porter un témoignage neutre"],
  allied: ["Carry the trading partner’s account", "Porter le témoignage du partenaire"],
  federate: ["Negotiate federation", "Négocier une fédération"],
  support: ["Provision the peace petitioners", "Ravitailler les partisans de la paix"],
  spy: ["Seek intelligence covertly", "Se renseigner en secret"],
  sanction: ["Suspend trade", "Suspendre le commerce"],
  lift: ["Lift trade restrictions", "Lever les restrictions commerciales"],
}

export const REGION_TACTICS: Record<RegionTactic, Text> = {
  take: ["Take command", "Prendre le commandement"],
  delegate: ["Return to escort", "Rendre le commandement"],
  move: ["Advance", "Avancer"],
  hold: ["Hold", "Tenir"],
  screen: ["Screen the wagon", "Couvrir le chariot"],
  column: ["Form column", "Former la colonne"],
  defend: ["Defend and advance", "Avancer à couvert"],
  focus: ["Disperse opposition", "Disperser l’opposition"],
  rally: ["Rally the escort", "Rassembler l’escorte"],
  retreat: ["Recall party", "Rappeler le groupe"],
}

// Correspondence on the Touraine side of the Paris road. These six episodes
// stage the hooks in lore/factions/paris_underground/factions/ as accounts,
// keeping the original claims and mysteries open to later investigation.
export const PARIS_LETTERS: readonly { title: Text; question: Text; neutral: Text; allied: Text }[] = [
  {
    title: ["Rhythm Theft", "Le vol du rythme"],
    question: [
      "A drum is missing from Le Carrefour. Two porters remember seeing its carrying case on different platforms.",
      "Il manque un tambour au Carrefour. Deux porteurs se souviennent d’avoir vu son étui sur des quais différents.",
    ],
    neutral: ["Le Carrefour takes both statements and suspends reprisals.", "Le Carrefour recueille les deux témoignages et suspend les représailles."],
    allied: ["Your partner pays the porters to check the freight route.", "Ton partenaire paie les porteurs pour vérifier la route du fret."],
  },
  {
    title: ["Water War", "La guerre de l’eau"],
    question: [
      "Two communities claim the same fountain. One draws water for homes. The other refills the public cistern.",
      "Deux communautés revendiquent la même fontaine. L’une y puise pour ses foyers. L’autre y remplit la citerne publique.",
    ],
    neutral: ["The station posts a shared pumping schedule.", "La station affiche un calendrier de pompage commun."],
    allied: ["Your partner carries spare pump seals in exchange for a night allotment.", "Ton partenaire apporte des joints de pompe en échange d’un allotissement de nuit."],
  },
  {
    title: ["Lost Cassette", "La cassette perdue"],
    question: [
      "L’Est Profond traces a cassette of musicians from before the Silence to a trade with Les Ossuaires.",
      "L’Est Profond retrouve la trace d’une cassette de musiciens d’avant le Silence dans un échange avec les Ossuaires.",
    ],
    neutral: ["An open listening session brings in two witnesses.", "Une écoute publique attire deux témoins."],
    allied: ["Your partner obtains a listening copy for the freight crew.", "Ton partenaire obtient une copie pour l’équipe du fret."],
  },
  {
    title: ["Lost Constitution", "La Constitution perdue"],
    question: [
      "The founding copy of the Constitution has vanished. Le Palais Profond receives two copies of its disputed amendments.",
      "La copie fondatrice de la Constitution a disparu. Le Palais Profond reçoit deux copies de ses amendements contestés.",
    ],
    neutral: ["The archive exhibits both copies beside the empty frame.", "Les archives exposent les deux copies près du cadre vide."],
    allied: ["Your partner secures provisional recognition for the freight permits.", "Ton partenaire obtient la reconnaissance provisoire des permis de fret."],
  },
  {
    title: ["Lost Warren", "Le clan perdu"],
    question: [
      "Scouts find the Ossuaires’ warren empty. There is no sign of a fight. One map shows a side passage the other leaves blank.",
      "Les éclaireurs trouvent le terrier des Ossuaires désert. Rien ne signale un combat. Une seule des deux cartes indique un passage latéral.",
    ],
    neutral: ["The families compare the maps and leave a signal at the junction.", "Les familles comparent les cartes et laissent un signal à la jonction."],
    allied: ["Your partner sends rope and receives a marked freight bypass.", "Ton partenaire envoie des cordes et reçoit le tracé d’un détour pour le fret."],
  },
  {
    title: ["Mediterranean Expedition", "L’expédition méditerranéenne"],
    question: [
      "At Gare du Sud the 234 AS manifest lists a return cargo. The return signatures are missing.",
      "À la Gare du Sud, le manifeste de 234 AS indique un chargement de retour. Les signatures de retour manquent.",
    ],
    neutral: ["The copies travel south asking for news of the missing crew.", "Des copies partent vers le sud pour demander des nouvelles de l’équipage."],
    allied: ["Your partner provisions a courier to test the first leg of the old route.", "Ton partenaire ravitaille un courrier chargé de reconnaître la première étape de l’ancienne route."],
  },
]
