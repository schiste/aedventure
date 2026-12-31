import type { DiscoveryVerb, LocationSource } from "@aedventure/add-protocol"
import raw from "./discovery-sites.json"
type Line = readonly [string, string]
// Keep the diary out of the opening journey until the Hero charts a site.
export const loadSurveyNotes = () => import("./expedition-notes").then((m) => m.SURVEY_NOTES)
// Contemporary names are resolved separately from the map's OSM source IDs.
// Everything that happens at these places is Chapter I fiction.
export const FIELD_SCENES = {
  salvage: [
    ["Cable cart", "Charrette à câbles"],
    [
      "A copper thread runs out of the mud. The reel still turns.",
      "Un fil de cuivre sort de la boue. La bobine tourne encore.",
    ],
  ],
  mill: [
    ["Watermill", "Moulin"],
    [
      "A loop of wire could put the millstone back on the wheel.",
      "Une boucle de fil pourrait relier la meule à la roue.",
    ],
  ],
  chapel: [
    ["Bell tower", "Clocher"],
    [
      "A clapper wrapped in cloth. Something answers under the floor.",
      "Un battant enveloppé de toile. Quelque chose répond sous le sol.",
    ],
  ],
  manor: [
    ["Shuttered house", "Demeure aux volets clos"],
    [
      "Rain has washed the ink off the door. A brass lock holds the archive shut.",
      "La pluie a lavé l’encre sur la porte. Une serrure de laiton protège les archives.",
    ],
  ],
  encounter: [
    ["A fire in the lane", "Un feu sur le chemin"],
    [
      "A traveller holds two tent poles together by hand. ‘Can you spare a splint?’",
      "Une voyageuse retient les arceaux de sa tente à la main. « Tu aurais une attelle ? »",
    ],
  ],
  spring: [
    ["Stone basin", "Vasque de pierre"],
    [
      "The water tastes of cold iron. One flask is still clean.",
      "L’eau a le goût du fer froid. Une gourde est encore propre.",
    ],
  ],
  cottage: [
    ["Abandoned farm", "Ferme abandonnée"],
    [
      "The pantry door sags. A prop would let you reach the jars.",
      "La porte du cellier s’affaisse. Une cale te permettrait de récupérer les bocaux.",
    ],
  ],
  wood: [
    ["Coppice", "Taillis"],
    [
      "Three dry poles lie above the flood mark.",
      "Trois perches sèches reposent au-dessus de la marque de crue.",
    ],
  ],
  vault: [
    ["Buried sound vault", "Chambre d’écoute"],
    [
      "The stones hum when you lean close. Two passages lead below.",
      "Les pierres vibrent contre ta joue. Deux passages descendent sous terre.",
    ],
  ],
  survey: [
    ["Field signs", "Traces"],
    [
      "Mark three different stretches of open ground to learn to read the underground tracks.",
      "Relève les traces sur trois terrains libres pour apprendre à suivre les pistes souterraines.",
    ],
  ],
} as const
export type FieldKind = Exclude<keyof typeof FIELD_SCENES, "survey">
export type DiscoverySite = readonly [number, number, number, FieldKind, string]
export const DISCOVERY_SITES = raw as unknown as readonly DiscoverySite[]
// A named lead is evidence about one address, never an action permission.
export const FIELD_SOURCES: Record<LocationSource, Line> = {
  walk: ["Found on foot", "Découvert à pied"],
  wire: ["On the spool label", "Étiquette de la bobine"],
  lamp: ["By lamplight", "À la lueur de la lampe"],
  ear: ["Following the bells", "À l’oreille, grâce aux cloches"],
  timber: ["A trail of cut branches", "Piste de branches coupées"],
  traveller: ["The traveller’s directions", "Indication de la voyageuse"],
  register: ["Evacuation register", "Registre d’évacuation"],
  tracking: ["Tracks underground", "Pistes souterraines"],
  crew: ["Word from the crew", "Indication de l’équipe"],
  scout: ["Scouting report", "Rapport de reconnaissance"],
}
export const STUDIO_TRACE: Line = [
  "Two ruts lead west. One wheel, apparently, had other plans.",
  "Deux ornières filent à l’ouest. Une des roues avait visiblement d’autres projets.",
]
export const STUDIO_LEADS: Record<number, Line> = {
  21: [
    "A label on the spool reads ‘Garget’. Someone meant to mend the mill.",
    "L’étiquette de la bobine indique « Garget ». Quelqu’un voulait réparer le moulin.",
  ],
  8: [
    "The wheel twitches in time with the Crystal. A lantern hangs from the broken drive.",
    "La roue frémit au rythme du Cristal. Une lampe pend à la courroie rompue.",
  ],
  23: [
    "At Saint-Denis the bell has no rope. Three knocks rise through your boots.",
    "À Saint-Denis, la cloche n’a pas de corde. Trois coups résonnent sous tes bottes.",
  ],
  28: [
    "‘You came from Bresme too?’ A traveller tries to splint a broken tent pole.",
    "« Tu viens aussi de la Bresme ? » Une voyageuse tente de réparer sa tente.",
  ],
  18: [
    "A page from the evacuation register sticks out of a locked drawer.",
    "Une page du registre d’évacuation dépasse d’un tiroir fermé à clé.",
  ],
  38: [
    "You hear the bell beneath a slab. Someone carved the same three strokes into the lintel.",
    "La cloche résonne sous une dalle. Les trois mêmes traits sont gravés sur le linteau.",
  ],
}
export const FIELD_VERBS: Record<DiscoveryVerb, Line> = {
  strip: ["Wind the copper · +2 wire", "Enrouler le cuivre · +2 fils"],
  coppice: ["Gather poles · +3 timber", "Ramasser · +3 bois"],
  draw: ["Drink · −20% exposure, +1 supply", "Boire · −20 % d’exposition, +1 provision"],
  repair: ["Repair · 1 wire → lamp + working mill", "Réparer · 1 fil → lampe et moulin actif"],
  listen: ["Listen · learn bell tones, +1 supply", "Écouter · apprendre le carillon, +1 provision"],
  share: [
    "Give 1 timber · brass key, +5 trust, +2 supplies",
    "Donner 1 bois · clé, +5 confiance, +2 provisions",
  ],
  trade: ["Take the spare key and 1 wire", "Prendre le double de la clé et 1 fil"],
  rescue: ["Brace with 1 timber · +4 supplies", "Caler avec 1 bois · +4 provisions"],
  archive: ["Read the register · +1 memory, Tracking", "Lire le registre · +1 souvenir, Pistage"],
  chart: ["Record these tracks", "Relever les traces"],
  enter: ["Descend into the vault", "Descendre dans la chambre"],
  steps: ["Stone stairs", "Escalier de pierre"],
  channel: ["Drain channel", "Canal d’écoulement"],
  brace: ["Prop the beam · 1 timber", "Étayer la poutre · 1 bois"],
  trace: ["Follow the tracks", "Suivre la piste"],
  sing: ["Answer the three knocks", "Répondre aux trois coups"],
  unwind: ["Try the other passage", "Essayer l’autre passage"],
  bank: ["Keep the voice · +1 memory", "Garder la voix · +1 souvenir"],
  send: ["Broadcast · +6 supplies, +8 trust", "Diffuser · +6 provisions, +8 confiance"],
  return: ["Leave empty-handed", "Sortir les mains vides"],
}
export const FIELD_LOCKS: Record<string, Line> = {
  wire: ["Recover copper from a cart.", "Récupère le cuivre d’une charrette."],
  timber: ["Cut poles at a coppice.", "Ramasse du bois au taillis."],
  ear: ["Listen at a bell tower to learn the call.", "Apprends l’appel au clocher."],
  light: [
    "The Bubble must cover this hex. Grow Bassline or extend a relay.",
    "La Bulle doit couvrir cette case. Accumule des Basses ou place un relais.",
  ],
  key: ["Ask a traveller for the brass key.", "Demande la clé à une voyageuse."],
  skill: [
    "Record tracks in three clear sections or read a manor register.",
    "Relève trois pistes en terrain libre ou lis le registre d’un manoir.",
  ],
}
export const FIELD_ENDS: Partial<Record<DiscoveryVerb, Line>> = {
  strip: [
    "Two coils stowed. The old mills still use this gauge.",
    "Deux bobines rangées. Les vieux moulins emploient encore ce calibre.",
  ],
  coppice: [
    "Three poles cut. Enough for a shelter, a cellar or an underground brace.",
    "Trois perches pour un abri, une cave ou une galerie.",
  ],
  draw: ["You fill the last flask for the Studio.", "Tu remplis la dernière gourde pour le Studio."],
  repair: [
    "The wheel carries a three-beat call. You take the lamp. Find the bell that answers.",
    "La roue lance un appel à trois temps. Lampe en main, trouve la cloche qui répond.",
  ],
  listen: [
    "You know the bell tones. A buried vault answers. A lamp carries the call beyond the Bubble.",
    "Tu connais le carillon. Une chambre enterrée répond. La lampe porte l’appel au-delà de la Bulle.",
  ],
  share: [
    "She sets up camp and hands you a key. ‘Read the names before they fade.’",
    "Elle dresse sa tente et te confie une clé. « Lis les noms avant qu’ils ne s’effacent. »",
  ],
  trade: [
    "You take the spare key and the wire. The traveller packs up in the rain.",
    "Tu prends la clé et le fil. La voyageuse replie sa tente sous la pluie.",
  ],
  rescue: ["Four jars are on their way to the Studio.", "Quatre bocaux partent pour le Studio."],
  archive: [
    "Evacuation routes run down the margin. You can read the marks in the vaults now.",
    "Des itinéraires d’évacuation en marge. Tu peux lire les traces des galeries.",
  ],
  chart: [
    "Tracks recorded. Look for another patch of open ground.",
    "Traces relevées. Cherche un autre terrain libre.",
  ],
  bank: [
    "The voice travels with you into the next tuning. No one else hears this copy.",
    "La voix t’accompagnera au prochain accord. Personne d’autre n’entend cette copie.",
  ],
  send: [
    "The Studio answers. A crew follows the directions on the reel and brings food back.",
    "Le Studio répond. Une équipe suit les indications de la bande et rapporte des vivres.",
  ],
}
export const VAULT_ROOMS: readonly (readonly [Line, Line])[] = [
  [
    ["The split stair", "La bifurcation"],
    [
      "One passage has a broken beam and three supply crates. The other rings like a bell.",
      "Un passage abrite trois caisses sous une poutre brisée. L’autre résonne comme une cloche.",
    ],
  ],
  [
    ["The collapsed store", "La réserve effondrée"],
    [
      "Dust slips from the beam. Prop it up or follow the old tracks to secure three extra supplies.",
      "La poutre s’effrite. Étaye-la ou suis la piste pour emporter trois provisions en plus.",
    ],
  ],
  [
    ["The whisper gallery", "La galerie des murmures"],
    [
      "One knock. Then two. The last note needs your hand on the wall.",
      "Un coup. Puis deux. La dernière note attend ta main sur la paroi.",
    ],
  ],
  [
    ["The master reel", "La bande originale"],
    [
      "A child reads a list of safe houses into a microphone. This is the only copy. Who gets to hear it?",
      "Un enfant lit une liste de refuges au micro. Il n’y a qu’une copie. Qui pourra l’écouter ?",
    ],
  ],
]

// A clue explains why a remote place can be inspected. All conditions
// refer to durable campaign facts. Each target is an existing playable hex.
type Clue = {
  at: readonly [number, number]
  when:
    | { object: "lamp" | "key" }
    | { skill: "ear" | "cartography" }
    | { event: DiscoveryVerb }
    | { stop: number }
    | { story: "arrival" | "crew" }
  text: Line
}
export const HEX_CLUES: readonly Clue[] = [
  {
    at: [6, 0],
    when: { story: "arrival" },
    text: ["Lindquist map · Bresme caves", "Carte des Lindquist · Grottes de la Bresme"],
  },
  {
    at: [3, 2],
    when: { stop: 4 },
    text: ["Copper wire · The second mill", "Fil de cuivre · Le second moulin"],
  },
  {
    at: [2, 3],
    when: { stop: 5 },
    text: ["Orchard rhythm · The hill chapel", "Rythme du verger · Chapelle sur la colline"],
  },
  {
    at: [0, 1],
    when: { object: "lamp" },
    text: ["Lamplight · A spring to the north", "Lueur de la lampe · Une source au nord"],
  },
  {
    at: [-3, 2],
    when: { object: "key" },
    text: ["Brass key · The western manor", "Clé de laiton · Manoir de l’ouest"],
  },
  {
    at: [-1, 1],
    when: { skill: "ear" },
    text: ["Trained ear · A buried vault", "Oreille exercée · Une salle enfouie"],
  },
  {
    at: [2, 4],
    when: { story: "crew" },
    text: ["Marie drew a postmark at Fondettes. One more step south-east to Bel-Air.", "Marie a dessiné un cachet à Fondettes. Encore un pas au sud-est pour Bel-Air."],
  },
  {
    at: [2, 4],
    when: { skill: "cartography" },
    text: ["Three charts · The southern spring", "Trois relevés · La source au sud"],
  },
  {
    at: [3, 3],
    when: { event: "repair" },
    text: ["Mill repaired · The downstream wheel", "Moulin réparé · La roue en aval"],
  },
  {
    at: [-2, 3],
    when: { story: "crew" },
    text: ["Word from Bresme · A stranded traveller", "Nouvelles de la Bresme · Voyageur en détresse"],
  },
]
