import studio from "./studio.webp"
import caves from "./bresme.webp"
import loft from "./loft.webp"

// Original AI-assisted paintings for Chapter I, 2:1 full bleed. The text,
// map, interaction targets and field effects are separate live layers.
export const ART = {
  studio: {
    src: studio,
    alt: [
      "A luminous Crystal rises between the limestone buildings of Studio Echo at dusk.",
      "Un Cristal lumineux se dresse entre les bâtiments en tuffeau du Studio au crépuscule.",
    ],
  },
  bresme: {
    src: caves,
    alt: [
      "The Hero crosses a bridge towards lanterns in the limestone caves.",
      "Le héros traverse une passerelle vers les lanternes des grottes de tuffeau.",
    ],
  },
  council: {
    src: loft,
    alt: [
      "Five residents debate the fate of a brass key in the hayloft.",
      "Cinq habitants débattent du sort d’une clé de laiton au grenier.",
    ],
  },
} as const
