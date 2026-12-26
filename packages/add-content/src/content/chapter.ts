// Proposed Chapter I scenes. The keys are validated against the Rust protocol.
// Outcomes, scene selection and availability belong to the simulation.
import type { ChapterAction, ChapterScene, ChapterSnapshot } from "@aedventure/add-protocol"

type Copy = [english: string, french: string]
interface Scene {
  title: Copy
  text: Copy
  place: "studio" | "bresme"
  voice: "low" | "call" | "danger" | "answer"
}

export const CHAPTER_SCENES: Record<ChapterScene, Scene> = {
  arrival: {
    title: ["Wake the Studio", "Réveiller le Studio"],
    text: [
      "Three hundred and eleven years after the Silence, the floorboards still remember a beat. You set down your pack and tap twice. The Crystal taps back.",
      "Trois cent onze ans après le Silence, le parquet se souvient du rythme. Tu poses ton sac et frappes deux coups. Le Cristal te répond.",
    ],
    place: "studio",
    voice: "low",
  },
  reply: {
    title: ["Two more hands", "Deux paires de mains"],
    text: [
      "A pair of survivors wait at the edge of the light. One carries a snare. The other has a voice like a kettle coming to the boil. You have never heard anything so beautiful.",
      "Deux personnes attendent au bord de la lumière. Une caisse claire, une voix de bouilloire. Tu n’as jamais rien entendu d’aussi beau.",
    ],
    place: "studio",
    voice: "call",
  },
  departure: {
    title: ["Six hexes east", "Six cases à l’est"],
    text: [
      "There’s a gap in the rhythm. Someone at the caves is answering between beats. Let the Bubble reach its first ring. The crew can keep time while you follow the signal.",
      "Quelqu’un aux grottes répond entre les temps. Attends que la Bulle atteigne le premier anneau. L’équipe tiendra le rythme pendant ton absence.",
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

export const CHAPTER_ACTIONS: Record<ChapterAction, Copy> = {
  loft: ["Open the hayloft", "Ouvrir le grenier"],
  stay: ["Share the Studio", "Partager le Studio"],
  charter: ["Grant independence", "Accorder l’indépendance"],
  seize: ["Confiscate the key", "Confisquer la clé"],
  begin: ["Begin", "Commencer"],
  play: ["Play a phrase", "Jouer une phrase"],
  restore: ["Restore Studio Echo", "Restaurer le Studio"],
  recruit: ["Welcome the survivors", "Accueillir les survivants"],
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
  tune: ["Retune the settlement", "Réaccorder le village"],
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
export function chapterHints(
  c: ChapterSnapshot,
  text: (en: string, fr: string) => string,
): Partial<Record<ChapterAction, string>> {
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
    recruit: text("Adds a drummer and singer", "Un batteur et une voix"),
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
    tune: text("Restart with your Hero and memories", "Repartir avec le héros et ses souvenirs"),
    choir: text("Move one worker to the drum", "Réaffecter une personne au tambour"),
    overtone: text("Trade drum output for field efficiency", "Moins de Basses, une Bulle plus efficace"),
    flywheel: text("Raise production and unlock orders", "Augmenter la production et débloquer les ordres"),
    storage: text("Store 60 more Bassline", "Stocker 60 Basses supplémentaires"),
    polish: text("+2% base field conversion", "+2 % de conversion de base"),
  }
}

export function chapterNotes(c: ChapterSnapshot, text: (en: string, fr: string) => string): string[] {
  if (c.scene === "arrival")
    return [
      text(
        "Bassline builds on its own. Play a phrase to earn an extra 4 now.",
        "Les Basses s’accumulent seules. Joue une phrase pour en gagner 4 de plus.",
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
    text("Chapter complete", "Chapitre terminé") +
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
