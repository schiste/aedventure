import type { EchoScar } from "@aedventure/add-protocol"

type Line = readonly [en: string, fr: string]
type Mark = { name: Line; note: Line; benefit: Line; cost: Line }

// Order and identifiers match EchoScarSystemConfig in the v0 templates.
// The notes are the hero's own. They appear only when studying a choice.
export const ECHO_SCARS: Record<EchoScar, Mark> = {
  echo_scar_deeper_voice: {
    name: ["Deeper Voice", "Voix grave"],
    note: [
      "I said good night. Every bottle in the cellar said it back.",
      "J’ai dit bonne nuit. Toutes les bouteilles de la cave m’ont répondu.",
    ],
    benefit: ["+50% Bassline when I drum", "+50 % de basses à la percussion"],
    cost: ["−20% Harmonics when I play synth", "−20 % d’harmoniques au synthé"],
  },
  echo_scar_tinnitus_bloom: {
    name: ["Tinnitus Bloom", "Acouphènes en fleur"],
    note: [
      "A high note lives in my ear. I wish it would pay rent.",
      "Une note aiguë habite mon oreille. J’aimerais qu’elle paie un loyer.",
    ],
    benefit: ["+5 critical rating", "+5 en critique"],
    cost: ["−5 accuracy", "−5 en précision"],
  },
  echo_scar_metronome_heart: {
    name: ["Metronome Heart", "Cœur métronome"],
    note: [
      "My feet arrive early. The rest of me misses the connection.",
      "Mes pieds arrivent en avance. Le reste de mon corps rate la correspondance.",
    ],
    benefit: [
      "−5% time on surveys, searches and harvests",
      "−5 % de temps pour enquêter, fouiller et récolter",
    ],
    cost: ["+5% skill recovery time", "+5 % de délai entre techniques"],
  },
  echo_scar_filter_sneeze: {
    name: ["Filter Sneeze", "Éternuement du Filtre"],
    note: [
      "I sneezed into my sleeve. It hummed until supper.",
      "J’ai éternué dans ma manche. Elle a bourdonné jusqu’au souper.",
    ],
    benefit: ["−10% wait between supplies outside combat", "−10 % d’attente entre deux soins hors combat"],
    cost: ["+5% protection recovery time at the Studio", "+5 % de temps pour récupérer au Studio"],
  },
  echo_scar_bone_conduction: {
    name: ["Bone Conduction", "Conduction osseuse"],
    note: [
      "I can hear loose tiles through my jaw. They hear me too.",
      "J’entends les dalles descellées par la mâchoire. Elles m’entendent aussi.",
    ],
    benefit: ["+0.01 to my combat advantage", "+0,01 à mon avantage au combat"],
    cost: ["+10% weight for hits to the head", "+10 % de poids pour les coups à la tête"],
  },
  echo_scar_muffled_world: {
    name: ["Muffled World", "Monde assourdi"],
    note: [
      "The drum is across the river now. I can count my pulse by sight.",
      "Le tambour est de l’autre côté du fleuve. Je vois battre mon pouls.",
    ],
    benefit: ["Detailed protection monitor", "Courbe de protection détaillée"],
    cost: ["Softer sound cues", "Signaux sonores atténués"],
  },
  echo_scar_hairline_fracture: {
    name: ["Hairline Fracture", "Fêlure"],
    note: [
      "The repair manual now applies equally well to my coat and me.",
      "Le manuel de réparation convient désormais à mon manteau et à moi.",
    ],
    benefit: ["+1 unit restored by glue", "+1 point réparé par la colle"],
    cost: ["+10% equipment repair cost", "+10 % de coût pour réparer le matériel"],
  },
  echo_scar_echo_laugh: {
    name: ["Echo Laugh", "Rire en écho"],
    note: [
      "I laugh twice. The second laugh is much funnier after a night in a bed.",
      "Je ris deux fois. Le deuxième rire est plus drôle quand on a dormi dans un lit.",
    ],
    benefit: [
      "+5% Vibes while I’m home with a bed for everyone",
      "+5 % d’ambiance au Studio si chacun a un lit",
    ],
    cost: ["−5% Vibes while I’m home and beds run short", "−5 % d’ambiance au Studio s’il manque des lits"],
  },
  echo_scar_glass_teeth: {
    name: ["Glass Teeth", "Dents de verre"],
    note: [
      "My teeth click together before a good shot. I try not to bite down.",
      "Mes dents claquent avant un bon coup. J’évite de serrer la mâchoire.",
    ],
    benefit: ["+5 accuracy", "+5 en précision"],
    cost: ["−5% wound damage dealt", "−5 % de blessures infligées"],
  },
  echo_scar_static_fingers: {
    name: ["Static Fingers", "Doigts électriques"],
    note: [
      "Little packets stick to me. My rings have filed for separation.",
      "Les petits paquets me collent à la peau. Mes bagues demandent le divorce.",
    ],
    benefit: ["+5% chance of finding consumables", "+5 % de chances de trouver des consommables"],
    cost: ["One fewer ring slot", "Une place de moins pour les bagues"],
  },
  echo_scar_pulse_memory: {
    name: ["Pulse Memory", "Mémoire du pouls"],
    note: [
      "My ribs remember the way home. They start packing at breakfast.",
      "Mes côtes connaissent le chemin du retour. Elles font les bagages dès le petit déjeuner.",
    ],
    benefit: ["−2% time on forced returns", "−2 % de temps en retour forcé"],
    cost: ["Forced return threshold 5% lower", "Seuil de retour forcé abaissé de 5 %"],
  },
  echo_scar_low_battery_miracle: {
    name: ["Low Battery Miracle", "Miracle de la pile à plat"],
    note: [
      "An empty battery leaks glue. It has already claimed one pocket.",
      "Une pile vide suinte de la colle. Elle a déjà condamné une poche.",
    ],
    benefit: [
      "+1 glue in trials and on finds if there’s room",
      "+1 colle en épreuve et à la collecte si place disponible",
    ],
    cost: ["One fewer pack slot (minimum 1)", "Une place de moins dans le sac (minimum 1)"],
  },
  echo_scar_rhythm_sickness: {
    name: ["Rhythm Sickness", "Mal du rythme"],
    note: [
      "I tap my heel before I strike. Apparently it carries for miles.",
      "Je bats la mesure du talon avant de frapper. On m’entend à des kilomètres.",
    ],
    benefit: ["+3 critical rating", "+3 en critique"],
    cost: ["+5% chance of a road encounter", "+5 % de risques de rencontre en chemin"],
  },
  echo_scar_salt_and_snow: {
    name: ["Salt and Snow", "Sel et neige"],
    note: [
      "There’s frost along my collar and salt in my boots. The well tastes of both.",
      "Du givre à mon col, du sel dans mes bottes. L’eau du puits a le goût des deux.",
    ],
    benefit: ["+5% endurance outdoors", "+5 % d’autonomie à découvert"],
    cost: ["−5% water I collect", "−5 % d’eau quand je puise"],
  },
  echo_scar_polite_panic: {
    name: ["Polite Panic", "Panique courtoise"],
    note: [
      "I keep saying ‘after you’. One day someone will take me up on it.",
      "Je n’arrête pas de dire « après vous ». Un jour on me prendra au mot.",
    ],
    benefit: ["+6 accuracy when answering a blow", "+6 en précision pour riposter"],
    cost: ["−3 accuracy on every attack", "−3 en précision à chaque attaque"],
  },
}
