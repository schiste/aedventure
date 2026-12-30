// The physical finds are proposals. The oral register is grounded in
// lore/worldbuilding/{companies_and_products,fashion}, the Studio inventory,
// and the defensive behaviours in lore/creatures/species.
import type { PieceSlot } from "@aedventure/add-protocol"
export const FIELD_EQUIPMENT: Record<PieceSlot, readonly [string, string, string, string]> = {
  head: [
    "Intercom cups",
    "Casque d’intercom",
    "One ear still asks for the manager. +1 accuracy, +1 ring of sight.",
    "Une oreille réclame encore le responsable. +1 précision, +1 anneau de vue.",
  ],
  shoulders: [
    "Bardiya pauldrons",
    "Épaulières Bardiya",
    "Waraqabadi folded twelve times. The warranty expired in 2032. The paper didn’t.",
    "Douze plis de Waraqabadi. La garantie a expiré en 2032. Le papier tient.",
  ],
  body: [
    "Lindquist breastplate",
    "Plastron Lindquist",
    "The family crest came off a combine. It says KEEP CLEAR in the sacred tongue.",
    "Le blason familial vient d’une moissonneuse. Il signifie GARDER SES DISTANCES en langue sacrée.",
  ],
  arms: [
    "Fader guards",
    "Gantelets de mixage",
    "Two faders, three points of accuracy. I have finally mastered volume.",
    "Deux curseurs, trois points de précision. Je maîtrise enfin le volume.",
  ],
  belt: [
    "Stagehand’s belt",
    "Ceinture de régie",
    "The pouch says ESSENTIAL. It contains a single mint. +2% critical chance.",
    "La poche « ESSENTIEL » contient une pastille à la menthe. +2 % de critique.",
  ],
  necklace: [
    "Piezo pendant",
    "Pendentif piézo",
    "Tap twice to startle a whole nest. Two charges of Chord per encounter.",
    "Deux tapotements font sursauter tout un nid. Deux Accords par rencontre.",
  ],
  ring: [
    "Jack collar",
    "Bague de jack",
    "Sized for a quarter-inch plug. I wore it anyway. +1 accuracy and +1% critical chance.",
    "Prévue pour une fiche de 6,35 mm. Ça me va. +1 précision et +1 % de critique.",
  ],
  legs: [
    "Sunday clogs",
    "Sabots du dimanche",
    "The formal rubber shoes survived the end of the world. My dignity did not. +2 accuracy.",
    "Les sabots de cérémonie ont survécu à la fin du monde. Ma dignité a eu moins de chance. +2 précision.",
  ],
}
export const CACHE_GUARDS = {
  warren: {
    title: ["Lapin Rouge", "Lapin Rouge"],
    story: [
      "A paw the size of my fist. Behind it, three very small noses. I seem to be standing in the nursery.",
      "Une patte grosse comme mon poing. Derrière, trois petits museaux. Je crois que je suis dans la chambre des enfants.",
    ],
    threat: [
      "A kick every 5 s can cause a major wound and add 1% Viral Load.",
      "Un coup toutes les 5 s peut causer une blessure grave et ajouter 1 % de charge virale.",
    ],
    reward: ["Sunday clogs", "Sabots du dimanche"],
  },
  nest: {
    title: ["Ratroach cache", "Réserve des rats-blattes"],
    story: [
      "Two ratroaches guard the grain. One is keeping very still. The other has taken my measure and appears to be doing the sums.",
      "Deux rats-blattes gardent le grain. L’un fait le mort. L’autre m’a toisé et semble faire ses comptes.",
    ],
    threat: [
      "A bite every 4 s can cause a light wound and add 2% Viral Load.",
      "Une morsure toutes les 4 s peut causer une blessure légère et ajouter 2 % de charge virale.",
    ],
    reward: ["Piezo pendant", "Pendentif piézo"],
  },
} as const
