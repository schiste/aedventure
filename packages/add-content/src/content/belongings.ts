import { LOST_ITEMS } from "./remnants"
import { ROAD_ITEMS } from "./horizon-treasures"
import { CAVE_ITEMS } from "./depths-relics"
import { TOWN_KEEPSAKES } from "./town-keepsakes"

// The studio printed in French. Only the annotations and the reader's descriptions are translated.
export const LEAFLET = {
  band: "Voltage Cathedral",
  author: ["Kaylee Jo Lindquist’s notes", "Notes de Kaylee Jo Lindquist"],
  rumour: ["10/14 ??", "10/14 ??"],
  source: ["according to the forum!", "d’après le forum !"],
  tent: ["tent here!", "tente ici !"],
  plan: ["Fly across the Atlantic.", "Traverser l’Atlantique."],
  alibi: ["Bump into them by accident.", "Les croiser par hasard."],
  autograph: ["their autographs!", "leurs autographes !"],
  diary: [
    "Kaylee wanted both halves of her favourite electro duo to sign here. We worship them as twin gods. I wonder if the discount still stands.",
    "Kaylee voulait les autographes de son duo électro préféré. On en a fait des dieux jumeaux. Je me demande si la réduction tient toujours.",
  ],
  description: [
    "Kaylee’s Studio Echo flyer. Her favourite electro duo, Voltage Cathedral, might be recording on October 14. She has drawn a tent by the fence and saved the signature line for both of them.",
    "Le dépliant du Studio Echo annoté par Kaylee. Son duo électro préféré, Voltage Cathedral, enregistrerait le 14 octobre. Elle a dessiné sa tente près de la clôture et réservé la ligne de signature aux deux artistes.",
  ],
} as const

export const MAP_ID = "item.lindquist_map"
export const BELONGINGS = {
  [MAP_ID]: {
    name: ["Old map", "Vieille carte"],
    detail: ["Kaylee Jo’s annotated Studio Echo flyer", "Le dépliant du Studio Echo annoté par Kaylee Jo"],
  },
  "item.yard_trial": {
    name: ["Yard trial disc", "Disque d’essai de la cour"],
    detail: ["One Studio pressing. The ford is on the first side, the hand crank on the second.", "Un seul disque pressé au Studio. Le gué sur la première face, la manivelle sur la seconde."],
  },
  "item.wire_tag": {
    name: ["Wire tag", "Étiquette du fil"],
    detail: [
      "Taken from the copper wire under the floorboard.",
      "Détachée du fil de cuivre sous le parquet.",
    ],
    inscription: ["DO NOT FOLLOW", "NE PAS SUIVRE"],
    note: [
      "I found it by following the wire. I seem to be a natural.",
      "Je l’ai trouvée en suivant le fil. J’ai un don.",
    ],
  },
  ...CAVE_ITEMS,
  ...ROAD_ITEMS,
  "item.fair_book":{
    name:["The Sunday register","Le registre du dimanche"],
    detail:["Our answers to the neighbours’ requests. New ones arrive in Residents & workshops.","Nos réponses aux demandes du quartier. Les prochaines t’attendent dans Habitants et ateliers."],
  },
  "item.field_recorder": {
    name: ["Pocket recorder","Magnétophone de poche"],
    detail: ["Wind the dynamo and replay each find in Bag → Hero → Field recordings.","Remonte la dynamo et relis tes trouvailles dans Sac → Héros → Prises de son."],
  },
  ...LOST_ITEMS,
  "item.brass_spring": {
    name: ["Brass spring", "Ressort de laiton"],
    detail: ["Taken from a snare below Beauval’s north gate.", "Récupéré sur un piège sous la porte nord de Beauval."],
    inscription: ["WILDLIFE SAFETY", "SÉCURITÉ ANIMALE"],
    note: ["The animal left without thanking me. Wild, as advertised.", "La bête est partie sans me remercier. Sauvage, comme promis."],
  },
  "item.bane_plate": {
    name: ["Shed armour", "Plaque de mue"],
    detail: ["A loose plate from Dweller Bane’s back. It trembles near guarded sites.", "Une plaque perdue par le Fléau des Habitants. Elle frémit près des lieux gardés."],
    inscription: ["Property of Storage B", "Propriété de la réserve B"],
    note: ["I gave him a crumb. He gave me part of his back. We appear to be engaged.", "J’ai donné une miette. Il m’a donné un bout de son dos. Nous voilà fiancés, je crois."]
  },
  ...TOWN_KEEPSAKES,
  "item.mill_lamp": {
    name: ["Mill lamp", "Lampe du moulin"],
    detail: [
      "Recovered at the mill. Lights the way into the vault.",
      "Trouvée au moulin. Éclaire le chemin de la crypte.",
    ],
  },
  "item.spare_key": {
    name: ["Spare key", "Double de la clé"],
    detail: [
      "The traveller’s spare. Opens the manor archive.",
      "Le double du voyageur. Ouvre les archives du manoir.",
    ],
  },
  "item.wire": {
    name: ["Copper wire", "Fil de cuivre"],
    detail: [
      "Salvaged from carts. Used to repair a mill.",
      "Récupéré sur les charrettes. Sert à réparer un moulin.",
    ],
  },
  "item.timber": {
    name: ["Timber", "Bois"],
    detail: [
      "Cut from a coppice. Useful for repairs and rescues.",
      "Coupé dans les taillis. Utile pour réparer et porter secours.",
    ],
  },
} as const
export type Belonging = keyof typeof BELONGINGS
