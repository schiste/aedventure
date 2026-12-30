import type { ShiftTerms } from "@aedventure/add-protocol"

type Copy = [en: string, fr: string]

// A local adaptation of draft Hook 3. Nobody in pre-Silence France wrote
// these minutes. Record the actual complainant on the first crowded night.
export const EMPTY_CHAIR: {
  title: Copy
  incident: Copy
  plans: Record<ShiftTerms["plan"], { label: Copy; beats: [Copy, Copy, Copy] }>
} = {
  title: ["The drum has a bed", "Le tambour a un lit"],
  incident: [
    "has left a drum in the last bunk with the blanket tucked up to its chin. At roll call somebody answers for it. We have never had such punctual percussion.",
    "a bordé le tambour dans le dernier lit. À l’appel, quelqu’un répond pour lui. On n’a jamais eu de percussion aussi ponctuelle.",
  ],
  plans: {
    tales: {
      label: ["Eat together by the fire", "Manger ensemble au feu"],
      beats: [
        [
          "We pass a bowl round. You have to tell a story to get the ladle. The ladle gets a childhood, two husbands and a limp.",
          "On fait tourner un bol. Pour avoir la louche, il faut raconter une histoire. La louche a déjà une enfance, deux maris et une jambe de bois.",
        ],
        [
          "The quietest drummer knows a story from before the roof fell in. Halfway through, I realise it’s about our roof.",
          "Le batteur le plus discret raconte une histoire d’avant l’effondrement du toit. À mi-chemin, je comprends que c’est le nôtre.",
        ],
        [
          "We let the last story run over. The next shift arrives with bowls, very quietly, so as not to spoil the ending.",
          "On laisse déborder la dernière histoire. La relève arrive avec ses bols, sur la pointe des pieds, pour entendre la fin.",
        ],
      ],
    },
    salvage: {
      label: ["Strip the dressing room", "Démonter la loge"],
      beats: [
        [
          "We find twelve hooks labelled ARTIST, one nail labelled TECHNICIAN and a wall of unpaid invoices holding up the mirror.",
          "Douze patères ARTISTE, un clou TECHNICIEN et tout un mur de factures impayées qui fait tenir la glace.",
        ],
        [
          "The plywood comes away in one piece. On the back is a pencil mark at my height, signed by a child three centuries ago.",
          "Le contreplaqué vient d’un bloc. Au dos, un trait de crayon à ma taille, signé par une gamine il y a trois siècles.",
        ],
        [
          "We save the strip with the pencil mark. Anybody who sleeps here can add their name, even if they’ve finished growing.",
          "On garde la latte au trait de crayon. Quiconque dort ici peut y ajouter son nom, même après sa poussée de croissance.",
        ],
      ],
    },
    rota: {
      label: ["Swap at the half hour", "Se relayer à la demie"],
      beats: [
        [
          "The rota says whoever is snoring keeps time. We try it once. Nobody can play in seventeen.",
          "Le tableau dit que celui qui ronfle donne la mesure. On essaie. Personne ne sait jouer en dix-sept temps.",
        ],
        [
          "The two shifts meet in the doorway and hand over a warm pair of gloves. By morning we have learnt to knock.",
          "Les deux quarts se croisent sur le seuil et se passent des gants encore chauds. Au matin on a appris à frapper.",
        ],
        [
          "Someone draws a pillow beside each name. For the first time, when the bell rings, I know exactly whom I’m letting sleep.",
          "Quelqu’un dessine un oreiller à côté de chaque nom. Pour la première fois, à la cloche, je sais exactement qui je laisse dormir.",
        ],
      ],
    },
  },
}
