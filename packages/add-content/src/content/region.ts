import type { RegionAction, RegionDispatch, RegionHolder, RegionPolicy } from "@aedventure/add-protocol"
import { TOURAINE } from "./campaign"

type Text = readonly [en: string, fr: string]
interface Place {
  name: string
  town: string
  lat: number
  lon: number
  faction: Text
  discovery: Text
}

// The first two marks refer to the campaign's modern commune anchors. Further
// proposed relays use real road junctions from the same OSM cut as the map.
// Keep the indices stable. Save data and Rust route edges address this list.
export const REGION_PLACES: readonly Place[] = [
  {
    name: "Studio Echo",
    town: TOURAINE[0].name,
    lat: TOURAINE[0].lat,
    lon: TOURAINE[0].lon,
    faction: ["The founding voices", "Les voix fondatrices"],
    discovery: [
      "Under the piano lid, someone has pinned a road map. A hole in the paper marks home.",
      "Sous le couvercle du piano, une carte routière est punaisée. Un trou dans le papier indique la maison.",
    ],
  },
  {
    name: "Bresme",
    town: TOURAINE[1].name,
    lat: TOURAINE[1].lat,
    lon: TOURAINE[1].lon,
    faction: ["The Limestone Choir", "Le Chœur du tuffeau"],
    discovery: [
      "At the cave mouth, a clay pipe carries a whisper all the way down to the sleeping galleries.",
      "À l’entrée des grottes, un tuyau de terre cuite porte un murmure jusqu’aux galeries où dorment les familles.",
    ],
  },
  {
    name: "Ambillou",
    town: "Place du 8 Mai 1945",
    lon: 0.4458572,
    lat: 47.4518081,
    faction: ["The Green Aprons", "Les Tabliers verts"],
    discovery: [
      "Six pear trees share a single root. The fruit dries on the old bus shelter roof.",
      "Six poiriers partagent une seule racine. Les fruits sèchent sur le toit de l’ancien abribus.",
    ],
  },
  {
    name: "Cinq-Mars",
    town: "Place de la Mairie",
    lon: 0.4615556,
    lat: 47.347434,
    faction: ["The Low Voices", "Les Voix graves"],
    discovery: [
      "A mason once cut a tuning fork into a stone here. The whole square rings when you stamp a foot.",
      "Un maçon a gravé un diapason dans une pierre. La place résonne au moindre coup de talon.",
    ],
  },
  {
    name: "Luynes",
    town: "Rue de la Fontaine",
    lon: 0.5536402,
    lat: 47.3854174,
    faction: ["The Hall Singers", "Les Voix des halles"],
    discovery: [
      "A market bell lies on its side. A nest of woven copper keeps its clapper still.",
      "Une cloche de marché repose sur le flanc. Un nid de cuivre tressé retient son battant.",
    ],
  },
  {
    name: "Fondettes",
    town: "Rue Eugène Goüin",
    lon: 0.6021466,
    lat: 47.4048975,
    faction: ["The Tinkers", "Les Rétameurs"],
    discovery: [
      "Rain on the zinc awnings sets a tempo. Someone marked the fast roofs with a cross.",
      "La pluie sur les auvents en zinc donne le tempo. Une croix marque les toits les plus rapides.",
    ],
  },
  {
    name: "La Membrolle",
    town: "Rue de la Choisille",
    lon: 0.6399183,
    lat: 47.4361882,
    faction: ["The Mill Hands", "Les Meuniers"],
    discovery: [
      "One wheel still turns on the Choisille. A sack of flour waits on the bank, tied with a guitar string.",
      "Une roue tourne encore sur la Choisille. Sur la rive, une corde de guitare ferme un sac de farine.",
    ],
  },
  {
    name: "Tours",
    town: "Place Jean Jaurès",
    lon: 0.6896439,
    lat: 47.3902026,
    faction: ["The Copper Section", "Les Cuivres"],
    discovery: [
      "Brass instruments hang under the plane trees. A gust can play the whole avenue.",
      "Des cuivres pendent sous les platanes. Une bourrasque suffit pour faire jouer toute l’avenue.",
    ],
  },
  {
    name: "Savonnières",
    town: "Route des Grottes Pétrifiantes",
    lon: 0.5430866,
    lat: 47.3477031,
    faction: ["The Ferrymen", "Les Passeurs"],
    discovery: [
      "A flat boat slips along a cable over the Cher. The fare box takes buttons.",
      "Un bac glisse sur un câble au-dessus du Cher. On paie le passage en boutons.",
    ],
  },
  {
    name: "Saint-Roch",
    town: "Rue de la Vallée",
    lon: 0.5861198,
    lat: 47.4406759,
    faction: ["The Bell Foundry", "Les Fondeurs"],
    discovery: [
      "Along the valley road, an iron gate swings in time with the Crystal. You oil it. A mistake.",
      "Sur la route de la vallée, un portail bat au rythme du Cristal. Tu le graisses. Erreur.",
    ],
  },
  {
    name: "Notre-Dame",
    town: "Rue du Vieux Bourg, Notre-Dame-d’Oé",
    lon: 0.7078982,
    lat: 47.4571176,
    faction: ["The North Wind", "Le Vent du nord"],
    discovery: [
      "A row of bottles is buried neck up along the ridge. Each winter one more finds its voice.",
      "Une rangée de bouteilles émerge du sol sur la crête. Chaque hiver, une de plus trouve sa voix.",
    ],
  },
]

export const REGION_HOLDERS: Record<RegionHolder, Text> = {
  studio: ["Home", "Foyer"],
  free: ["Open site", "Site libre"],
  relay: ["Relay", "Relais"],
  ally: ["Ally", "Alliés"],
  rebel: ["Rebels", "Rebelles"],
}

export const REGION_ACTIONS: Record<RegionAction, Text> = {
  survey: ["Chart site", "Cartographier"],
  settle: ["Build relay", "Bâtir un relais"],
  fortify: ["Fortify", "Fortifier"],
  charter: ["Grant autonomy", "Accorder l’autonomie"],
  envoy: ["Send envoy", "Négocier"],
  exchange: ["Trade", "Échanger"],
  strike: ["Assault", "Donner l’assaut"],
}
export const REGION_POLICIES: Record<RegionPolicy, { title: Text; detail: Text }> = {
  hold: {
    title: ["Hold", "Veille"],
    detail: [
      "Collect relay goods. Spend nothing. Sieges and automatic trade stay locked.",
      "Les relais produisent sans dépense. Les sièges et le commerce automatique restent fermés.",
    ],
  },
  trade: {
    title: ["Trade", "Échange"],
    detail: [
      "Trade 3 packs with one ally each turn (2 with the shared-evidence mandate). Gain 1 memory, then 2 at full trust.",
      "Livre 3 colis par tour à un allié (2 avec le mandat de partage). Gagne 1 souvenir, puis 2 au maximum de confiance.",
    ],
  },
  expand: {
    title: ["Expand", "Essor"],
    detail: [
      "Settle one charted site for 4 packs, then fortify relays for 3 or 4. Survey more sites by hand.",
      "Installe un relais par tour sur les sites relevés pour 4 colis, puis fortifie pour 3 ou 4. À toi de tracer les cartes.",
    ],
  },
  march: {
    title: ["March", "Marche"],
    detail: [
      "Besiege rebels for 4 packs. Without a target, patrol for 2 packs and 1 memory when no siege is possible.",
      "Assiège les rebelles pour 4 colis. Sans cible ni siège possible, patrouille pour 2 colis et 1 souvenir.",
    ],
  },
}
export const REGION_EVENTS: Record<RegionDispatch["event"], Text> = {
  chart: ["A route entered in the atlas", "Un trajet ajouté à l’atlas"],
  found: ["A relay comes online", "Un relais s’allume"],
  guard: ["The watch gains a wall", "Une enceinte de plus"],
  pact: ["A Studio branch takes the keys", "Une branche du Studio prend les clés"],
  truce: ["The branch makes peace", "La branche fait la paix"],
  parley: ["The rebels hear our envoy", "Les rebelles nous écoutent"],
  deal: ["The convoy brings memories", "Le convoi rapporte des souvenirs"],
  siege: ["The siege weakens the rebels", "Le siège affaiblit les rebelles"],
  capture: ["The Studio takes the relay", "Le Studio reprend le relais"],
  mutiny: ["A Studio branch rebels", "Une branche du Studio se révolte"],
  breach: ["The outer wall falls", "L’enceinte extérieure cède"],
  patrol: ["Patrol returns with a memory", "Un souvenir de patrouille"],
  parcel: ["A Studio parcel delivered", "Un colis du Studio livré"],
  archive: ["A local story recorded", "Un récit local enregistré"],
  appointed: ["The relay has a governor", "Le relais a sa gouvernance"],
  empowered: ["You granted the governor autonomy", "Tu as accordé l’autonomie au gouverneur"],
  limited: ["You restored supervision", "Tu as rétabli la tutelle"],
  awayBallot: ["You authorised a binding vote during Patrol, even while away", "Tu as autorisé un vote décisif en Patrouille, même en ton absence"],
  dance: [
    "They threw a ball for the governor. Three people proposed to the accordion.",
    "Bal en l’honneur du gouverneur. Trois demandes en mariage pour l’accordéon.",
  ],
  petition: ["The relay asks to govern itself", "Le relais réclame son autonomie"],
  ballot: ["You authorised a binding vote only in your presence", "Tu as autorisé un vote décisif en ta présence uniquement"],
  assembly: ["The assembly may amend the law in your presence", "L’assemblée peut modifier la loi en ta présence"],
  awayAssembly: ["Patrol may carry an amendment vote in your absence", "La Patrouille peut porter un amendement au vote en ton absence"],
  kitchen: ["The assembly gives the first bonus unit to the kitchens", "L’assemblée réserve la première part du bonus aux cuisines"],
  school: ["The assembly gives the first bonus unit to the school", "L’assemblée réserve la première part du bonus à l’école"],
  resettle: ["The teacher settled here", "Le professeur s’installe ici"],
  renewed: ["The relay renews its oath to the Studio", "Le relais renouvelle son serment au Studio"],
  hearing: ["The Studio listened to the people", "Le Studio a écouté les habitants"],
  recall: ["The relay keys came back", "Les clés du relais sont revenues"],
  secession: ["The relay voted to break away", "Le relais a voté la sécession"],
  lesson: ["The musicians traded techniques", "Les musiciens ont échangé leurs techniques"],
  scout: ["A scout reports on the corridor", "Un éclaireur fait son rapport"],
  claim: ["A claim goes on the map", "Une revendication entre sur la carte"],
  corridor: ["The corridor reopens", "Le passage rouvre"],
  convoy: ["The convoy brings supplies", "Le convoi ramène des vivres"],
  withdraw: ["The party returns without delivering", "Le groupe rentre sans avoir livré"],
  station: ["A letter comes back from Paris", "Une lettre revient de Paris"],
  embargo: ["Trade restrictions change", "Les restrictions commerciales changent"],
  federation: ["The branch joins the federation", "La branche rejoint la fédération"],
  daughter: ["A daughter settlement signs its charter", "Une colonie fille signe sa charte"],
}

// French Wikipedia commune infoboxes, consulted 2026-12-26. These are
// municipal elevation ranges, not the height at a particular map marker.
export const REGION_SOURCES = [
  { article: "Pernay", wikidata: TOURAINE[0].wikidata, height: "60–119" },
  { article: "Saint-Étienne-de-Chigny", wikidata: TOURAINE[1].wikidata, height: "37–108" },
  { article: "Ambillou", wikidata: "Q1136119", height: "68–117" },
  { article: "Cinq-Mars-la-Pile", wikidata: "Q671169", height: "37–101" },
  { article: "Luynes_(Indre-et-Loire)", wikidata: "Q693979", height: "39–105" },
  { article: "Fondettes", wikidata: "Q527676", height: "42–100" },
  { article: "La_Membrolle-sur-Choisille", wikidata: "Q1157708", height: "51–94" },
  { article: "Tours", wikidata: "Q288", height: "44–109" },
  { article: "Savonnières", wikidata: "Q748742", height: "37–96" },
  { article: "Saint-Roch", wikidata: "Q961984", height: "78–113" },
  { article: "Notre-Dame-d'Oé", wikidata: "Q737461", height: "85–109" },
] as const

export * from "./region-branches"
export * from "./region-network"
