import type { BresmeStop, DepthsSubject } from "@aedventure/add-protocol"

type Pair = readonly [string, string]
type Duty = {
  name: string
  role: Pair
  subject: DepthsSubject
  place: Pair
  ask: Pair
  quiet: Pair
  action: Pair
  service: Pair
}
// Original residents, each attached to one peaceful scene. They refer to
// existing speaker shifts and species. The Vinyl Guardian remains unnamed.
export const BRESME_DUTIES: Record<BresmeStop, Duty> = {
  threshold: {
    name: "Perrine",
    role: ["Gate guard", "Garde du seuil"],
    place: ["The split passage", "Les deux passages"],
    subject: "hare",
    ask: [
      "“Quiet feet, Lindquist. Something’s stamping in the seed beds up-shaft. Mark their boundary before my relief walks into it.”",
      "« Pas légers, Lindquist. Ça tape dans les semis, là-haut. Trace leur limite avant que ma relève ne marche dessus. »",
    ],
    quiet: [
      "“You gave us the safe edge of the warren. Take the watch lamp. Point it away from dinner.”",
      "« On sait où finit le terrier. Prends la lampe du guet. Évite d’éclairer le dîner. »",
    ],
    action: [
      "“The seeds are safe. I’ve put the lamp on your belt. I’d salute, but the rabbits would take it personally.”",
      "« Les semences sont sauves. Lampe à la ceinture. Je te saluerais bien, mais les lapins le prendraient mal. »",
    ],
    service: ["+1 light radius", "+1 de portée de lumière"],
  },
  cistern: {
    name: "Gabin",
    role: ["Mushroom grower", "Champignonniste"],
    place: ["The cistern", "La citerne"],
    subject: "chitin",
    ask: [
      "“Twelve degrees. Perfect damp. Yet somebody’s eating my tins. Look for a moult by the beds and leave them a way out.”",
      "« Douze degrés. Humidité parfaite. Et on me mange mes boîtes. Cherche une mue près des couches et laisse-leur une issue. »",
    ],
    quiet: [
      "“Chitin. I thought as much. I’ve lined your sleeves with the last dry sacks. They’ll eat those too, eventually.”",
      "« De la chitine. Je m’en doutais. J’ai doublé tes manches avec mes derniers sacs secs. Ils finiront par les manger aussi. »",
    ],
    action: [
      "“A round hole in a biscuit tin. Looks like a medal. I stitched it to your sleeve.”",
      "« Un trou rond dans une boîte à biscuits. On dirait une médaille. Je l’ai cousue à ta manche. »",
    ],
    service: ["+1 block on traps and guards", "+1 protection, pièges et parades"],
  },
  gallery: {
    name: "Luce",
    role: ["Relief Disciple", "Disciple de relève"],
    place: ["The shift change", "La relève"],
    subject: "bouche",
    ask: [
      "“Seven speakers. Eight hours on duty. If a needle gives out, how do I call the Bouches? The manual only says ‘quickly’.”",
      "« Sept haut-parleurs. Huit heures de garde. Si une aiguille lâche, comment j’appelle les Bouche ? Le manuel dit juste “vite”. »",
    ],
    quiet: [
      "“I’ve sewn your signals into my cuff. Take a tonic. You’ll have to teach the next shift.”",
      "« J’ai brodé tes signaux sur ma manche. Prends un tonique. Il va falloir former la relève. »",
    ],
    action: [
      "“Eleven seconds? That baby only gave me six. I’m packing you a tonic for next time.”",
      "« Onze secondes ? Le bébé ne m’en a accordé que six. Je te glisse un tonique pour la prochaine fois. »",
    ],
    service: ["+1 tonic on entry", "+1 tonique à l’entrée"],
  },
  archive: {
    name: "Aubin",
    role: ["Bell keeper", "Sonneur"],
    place: ["The archive", "Les archives"],
    subject: "guardian",
    ask: [
      "“My third bell and the Guardian’s third shift disagree by one sneeze. Bring me the duty roster before the next ring.”",
      "« Entre ma troisième cloche et la troisième garde, il y a un éternuement d’écart. Rapporte-moi les horaires du gardien avant la prochaine sonnerie. »",
    ],
    quiet: [
      "“You found the missing beat. I’ll ring it when you reach the gate.”",
      "« Tu as trouvé le temps perdu. Je le sonnerai à ton arrivée à la porte. »",
    ],
    action: [
      "“The Guardian wrote ‘promising’. I’m having that cast in bronze. Listen for it at the gate.”",
      "« Le gardien a écrit “prometteur”. Je fais couler ça dans le bronze. Tends l’oreille à la porte. »",
    ],
    service: ["+1 memory at each gate", "+1 souvenir à chaque porte"],
  },
}
