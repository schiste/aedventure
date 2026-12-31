// Proposed Chapter I scenes. The keys are validated against the Rust protocol.
// Outcomes, scene selection and availability belong to the simulation.
import type { CampaignKey, CampaignScene, CampaignSnapshot } from "@aedventure/add-protocol"

type Copy = [english: string, french: string]
interface Scene {
  title: Copy
  text: Copy
  place: "studio" | "bresme"
  voice: "low" | "call" | "danger" | "answer"
}

export const CAMPAIGN_SCENES: Record<CampaignScene, Scene> = {
  arrival: {
    title: ["Wake the Studio", "Réveiller le Studio"],
    text: [
      "You tap twice on the old floorboards. After 311 years of Silence, the Crystal taps back.",
      "Tu frappes deux coups sur le parquet. Après 311 ans de Silence, le Cristal répond.",
    ],
    place: "studio",
    voice: "low",
  },
  reply: {
    title: ["A signal from Bresme", "Un signal de la Bresme"],
    text: [
      "A drum answers from the caves. Two survivors can cross three exposed hexes. A fourth hour in the Silence would kill them.",
      "Un tambour répond des grottes. Deux survivants peuvent franchir trois cases à découvert. Une quatrième heure dans le Silence leur serait fatale.",
    ],
    place: "studio",
    voice: "call",
  },
  departure: {
    title: ["The road back", "Le chemin du retour"],
    text: [
      "The new drummer and singer take up the rhythm. Between beats, you hear a third voice from the caves.",
      "Le tambour et la chanteuse prennent le relais. Entre les temps, une troisième voix monte des grottes.",
    ],
    place: "studio",
    voice: "call",
  },
  threshold: {
    title: ["The split passage", "Deux passages"],
    text: [
      "A handrail leads to the cistern. Below it, claw marks score the limestone. The lit path reaches the archive safely. Only the lower tunnels hold the buried reels.",
      "Une rampe mène à la citerne. Des griffes ont rayé le tuffeau. Le passage éclairé mène sans danger aux archives. Les bobines enfouies se trouvent en contrebas.",
    ],
    place: "bresme",
    voice: "low",
  },
  cistern: {
    title: ["Rain in a bottle", "La pluie en bouteille"],
    text: [
      "The bottles along the wall are labelled by year. A child has drawn a cloud on one. Inside, a sliver of recorded rain.",
      "Les bouteilles sont classées par année. Un enfant a dessiné un nuage sur l’une d’elles. Elle renferme quelques secondes de pluie.",
    ],
    place: "bresme",
    voice: "call",
  },
  gallery: {
    title: ["The shift change", "La relève"],
    text: [
      "A drum rota covers the wall. Every fourth name is in the same handwriting. Someone worked three centuries of double shifts. Or inherited a good pen.",
      "Le tableau de service des tambours couvre le mur. Tous les quatre noms, la même écriture. Trois siècles de doubles gardes. Ou un bon stylo en héritage.",
    ],
    place: "bresme",
    voice: "low",
  },
  fight: {
    title: ["Teeth in the dark", "Des crocs dans le noir"],
    text: [
      "A giant rat nests in the reels. Each strike costs a turn. Spend Chorus to hit harder, or let the fight play out. Time stops for combat while you’re away.",
      "Un rat géant niche dans les bobines. Chaque coup prend un tour. Dépense du Chœur pour frapper plus fort ou laisse faire. Le combat attendra ton retour.",
    ],
    place: "bresme",
    voice: "danger",
  },
  archive: {
    title: ["Track 01 · Room tone", "Piste 01 · Ambiance"],
    text: [
      "A chair scrapes. Someone laughs. A voice says, “Leave this running. They’ll want to know what a room sounded like.” Who gets the only copy?",
      "Une chaise racle le sol. Un rire. « Laisse tourner. Ils voudront savoir quel bruit faisait une pièce. » À qui confier l’unique copie ?",
    ],
    place: "bresme",
    voice: "answer",
  },
  council: {
    title: ["An extra key", "Une clé de plus"],
    text: [
      "With the hayloft repaired, two new voices join the Studio. They ask to carry a copy of the reel to a shelter of their own. The singer quietly places a spare key on the table.",
      "Le grenier réparé, deux voix rejoignent le Studio. Elles demandent à emporter une copie de la bande dans leur propre refuge. La choriste pose un double des clés sur la table.",
    ],
    place: "studio",
    voice: "call",
  },
  home: {
    title: ["The First Resonance", "La première résonance"],
    text: [
      "The first thing you copy is the sound of that chair. For once, nobody complains about the noise.",
      "Tu copies d’abord le grincement de la chaise. Pour une fois, personne ne se plaint du bruit.",
    ],
    place: "studio",
    voice: "answer",
  },
  retreat: {
    title: ["Back in the light", "De retour à la lumière"],
    text: [
      "You leave the reels behind. The Studio keeps a beat for you all the way home. The handrail will still be there tomorrow.",
      "Tu laisses les bobines. Le Studio bat la mesure jusqu’à ton retour. La rampe sera toujours là demain.",
    ],
    place: "studio",
    voice: "low",
  },
}

export const CAMPAIGN_ACTIONS: Record<CampaignKey, Copy> = {
  loft: ["Open the hayloft", "Ouvrir le grenier"],
  stay: ["Share the Studio", "Partager le Studio"],
  charter: ["Grant independence", "Accorder l’indépendance"],
  seize: ["Confiscate the key", "Confisquer la clé"],
  begin: ["Begin", "Commencer"],
  play: ["Beat the drum", "Battre du tambour"],
  restore: ["Restore Studio Echo", "Restaurer le Studio"],
  recruit: ["Call the survivors", "Appeler les survivants"],
  choir: ["Return to Bassline", "Revenir aux Basses"],
  overtone: ["Switch to Harmonics", "Passer aux Harmoniques"],
  flywheel: ["Fit the flywheel", "Installer le volant"],
  storage: ["Expand storage", "Agrandir les réserves"],
  polish: ["Polish the Crystal", "Polir le Cristal"],
  watch: ["Keep watch", "Veille"],
  gather: ["Gather", "Collecte"],
  patrol: ["Send patrols", "Patrouilles"],
  reserveMore: ["+10", "+10"],
  reserveLess: ["−10", "−10"],
  travel: ["Follow the signal", "Suivre le signal"],
  cross: ["Take the lit path", "Passage éclairé"],
  descend: ["Enter the lower tunnels", "Galeries profondes"],
  listen: ["Listen and remember", "Écouter et retenir"],
  salvage: ["Recover the recording", "Sauver l’enregistrement"],
  return: ["Withdraw without cargo", "Rentrer sans butin"],
  strike: ["Strike", "Frapper"],
  echo: ["Echo strike", "Frappe d’écho"],
  auto: ["Auto combat", "Combat auto"],
  manual: ["Take control", "Reprendre la main"],
  share: ["Broadcast to the valley", "Diffuser dans la vallée"],
  keep: ["Keep a private archive", "Garder une archive privée"],
  tune: ["Plan a Tuning", "Préparer un accord"],
  repeat: ["Return to the caves", "Retourner aux grottes"],
}

// Modern commune centroids are context, never overrides of the fictional hex grid.
// Nominatim, © OpenStreetMap contributors (ODbL), 2026-12-26. Wikidata IDs
// verified via the two linked French Wikipedia entries.
export const TOURAINE = [
  { name: "Pernay", lat: 47.4436697, lon: 0.4991485, relation: 77131, wikidata: "Q1170939" },
  { name: "Saint-Étienne-de-Chigny", lat: 47.3831216, lon: 0.526444, relation: 76313, wikidata: "Q1157580" },
] as const

// The text accounts for prior decisions without writing any simulation state.
export function campaignHints(
  c: CampaignSnapshot,
  text: (en: string, fr: string) => string,
): Partial<Record<CampaignKey, string>> {
  return {
    loft: text("Two new residents · unlock a council vote", "Deux habitants de plus · ouvrir le conseil"),
    stay: text(
      "Keep both workers. No offshoot or faction bonus this cycle.",
      "Garder les deux postes. Aucune scission ni bonus de faction ce cycle.",
    ),
    charter: text(
      "Two leave as allies. +1 storage level across cycles (max 4).",
      "Deux départs alliés. +1 niveau de stockage permanent (max. 4).",
    ),
    seize: text(
      "Two rebel and leave. Deep combat gains 15 HP and 4 extra memories this cycle.",
      "Deux départs rebelles. En profondeur, +15 PV ennemis et 4 souvenirs de plus ce cycle.",
    ),
    restore: text("Unlock passive resonance", "Débloque la résonance passive"),
    recruit: text("Two survivors · 6s walk", "Deux survivants · 6 s de marche"),
    cross: text("Safe · 1 room · no buried reels", "Sûr · 1 salle · sans bobines enfouies"),
    descend:
      c.decision === "seize"
        ? text(
            "Rebellion · +15 enemy HP · risk wounds and cargo for +8",
            "Rébellion · +15 PV ennemis · blessures et butin en jeu pour +8",
          )
        : text(
            "3 rooms · combat, wounds and lost cargo · +4 on victory",
            "3 salles · combat, blessures, perte du butin · +4 en cas de victoire",
          ),
    listen: text("+1 memory in your pack", "+1 souvenir à rapporter"),
    salvage: text("+3 memories in your pack", "+3 souvenirs à rapporter"),
    echo: text("+5 damage this turn", "+5 dégâts ce tour"),
    share: text("+2 field polish · shared history", "+2 en polissage · histoire commune"),
    keep: text("+1 memory · restricted history", "+1 souvenir · accès réservé"),
    tune: text("Shelter everyone before the field falls", "Mettre tout le monde à l’abri avant la coupure"),
    choir: text("Move one worker to the drum", "Réaffecter une personne au tambour"),
    overtone: text("Trade drum output for field efficiency", "Moins de Basses, une Bulle plus efficace"),
    flywheel: text("Raise production and unlock orders", "Augmenter la production et débloquer les ordres"),
    storage: text("Store 60 more Bassline", "Stocker 60 Basses supplémentaires"),
    polish: text("+2% base field conversion", "+2 % de conversion de base"),
  }
}

export function campaignNotes(c: CampaignSnapshot, text: (en: string, fr: string) => string): string[] {
  if (c.scene === "arrival" && c.cooldown <= 0)
    return [
      text(
        "Bassline builds on its own. Play for +4 now.",
        "Les Basses montent seules. Joue pour gagner 4 de plus.",
      ),
    ]
  if (c.scene === "threshold" && c.lastChoice)
    return [
      c.lastChoice === "keep"
        ? text(
            "Someone has scratched a keyhole into the archive door.",
            "Une serrure a été gravée sur la porte des archives.",
          )
        : text(
            "A child hums your broadcast on the steps.",
            "Un enfant fredonne ton émission sur les marches.",
          ),
    ]
  if (c.scene !== "home") return []
  const ending =
    c.lastChoice === "keep"
      ? text("The reel stays under lock and key.", "La bobine reste sous clé.")
      : text("Everyone gets a turn at the microphone.", "Chacun aura son tour au micro.")
  const notes = [
    text("Campaign complete", "Chapitre terminé") +
      " · +" +
      c.lastHaul +
      " " +
      (c.lastHaul === 1
        ? text("memory banked", "souvenir conservé")
        : text("memories banked", "souvenirs conservés")) +
      ". " +
      ending,
  ]
  if (c.decision)
    notes.push(
      {
        seize: text(
          "Two voices broke away. The lower galleries are contested.",
          "Deux voix ont fait sécession. Les galeries sont disputées.",
        ),
        charter: text(
          "A new settlement answers your call. Its stores are open to you.",
          "Un nouveau village répond. Ses réserves te sont ouvertes.",
        ),
        stay: text(
          "Five people now share the Studio. The keys hang by the door.",
          "Vous êtes cinq au Studio. Les clés sont près de la porte.",
        ),
      }[c.decision],
    )
  return notes
}
