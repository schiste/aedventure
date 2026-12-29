// Only a spare from the existing Salle Piaf bench can earn the vinyl bounty.
// A sewing needle appears in the exercise, never on a record.
export const AIGUILLE = {
  title: ["Operation Aiguille", "Opération Aiguille"],
  evidence: [
    ["item.manifest", ["Le Havre · Cargo manifest", "Le Havre · Manifeste de cargaison"]],
    ["item.needle_book", ["Bayeux · Needle book", "Bayeux · Carnet d’aiguilles"]],
    ["item.needle_gauge", ["Common Yard · Stylus gauge", "Cour commune · Gabarit de pointe"]],
  ] as const,
  story: [
    "Six crates of record needles, says the manifest. A thread from the Bayeux book slips right through the eye of my sample. The Studio gauge has no such hole.",
    "Six caisses de pointes pour platines, dit le manifeste. Le fil du carnet de Bayeux passe par le chas de mon échantillon. Le gabarit du Studio n’a pas de chas.",
  ],
  mistake: [
    "The Guardian returns my claim with a button sewn to it. No rations. I take a second look.",
    "Le Gardien me renvoie ma demande avec un bouton cousu dessus. Pas de rations. Je regarde de plus près.",
  ],
  checked: [
    "I mark the crate SEWING. The Guardian offers me a choice. The seven spares stay locked away.",
    "J’écris COUTURE. Les sept pointes restent au coffre. Le Gardien me laisse le choix.",
  ],
  lesson: [
    "I cut a model from card and thread the needle through it. Twelve apprentices practise changing a stylus. Only the cardboard needs a doctor.",
    "Je découpe une maquette et j’y passe l’aiguille. Douze apprentis s’exercent à changer une pointe. Seul le carton réclame un médecin.",
  ],
  promised: [
    "I owe the Guardian a working stylus. Under Salle Piaf I must seek the gold mark, pledge the spare and bank the haul. Keeping it or retreating leaves the promise open.",
    "Sous la salle Piaf, je dois chercher la marque d’or, promettre la pointe et rapporter le butin. Si je la garde ou me retire, la promesse tient toujours.",
  ],
  delivered: [
    "The Guardian signs my receipt. The stylus goes to the repair bench. The manifest goes to the sewing circle, who stamp it twice.",
    "Le Gardien signe le reçu. La pointe va à l’atelier. Le manifeste va au cercle de couture qui le tamponne deux fois.",
  ],
  protection: [
    "Salle Piaf · +1 guard and hazard protection",
    "Salle Piaf · +1 en parade et contre les pièges",
  ],
  bonus: ["Salle Piaf · +1 memory at each future gate", "Salle Piaf · +1 souvenir par porte à l’avenir"],
  pledge: [
    "Return a spare for up to 7 supplies as usual. The receipt adds 1 memory at each future Piaf gate.",
    "Une vraie pointe vaut jusqu’à 7 vivres. Puis +1 souvenir par porte de la salle Piaf.",
  ],
  spare: [
    "A real spare! I can keep it for now. Delivering it rules out the lesson forever, even after retuning.",
    "Une vraie pointe ! Je peux la garder. Si je la livre, je renonce à la leçon pour de bon, même après réaccordage.",
  ],
  final: ["Delivery is final. No lesson.", "Livraison définitive. Plus de leçon."],
} as const
