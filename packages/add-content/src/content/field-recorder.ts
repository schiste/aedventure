import rules from "./recorder.json"

// Dates belong to the surviving printouts. The voice on the recorder is
// the traveller’s, over sound in the present. See docs/expedition-recorder.md.
const voices: Record<string, [string, string, string, string, string]> = {
  reed: [
    "06.2026",
    "Six encores",
    "Six encores",
    "A concertina of rust. I open the paper. One daughter, woken six times by one accordion. Her father counted. In the margin he’s started counting again.",
    "Un accordéon de rouille. Je déplie le papier. Une petite, réveillée six fois par un accordéon. Son père a compté. Dans la marge, il avait repris les bâtons.",
  ],
  bedtime: [
    "04.2027",
    "Opening hours",
    "Heures d’ouverture",
    "I read a plea for quiet hours to mean something. A bird takes the floor. The meeting is adjourned until the bird is quite finished.",
    "Je lis à voix haute une demande de vraies heures de silence. Un oiseau prend la parole. La séance est suspendue jusqu’à ce que l’oiseau ait fini.",
  ],
  prize: [
    "10.2033",
    "Stockholm calling",
    "Stockholm à l’appareil",
    "Someone proposed a Nobel Quiet Prize. The thread ends in a strip of staples. On tape, they sound exactly like applause.",
    "Quelqu’un proposait un prix Nobel du silence. Le fil s’achève sur une rangée d’agrafes. À la réécoute, ça fait un tonnerre d’applaudissements.",
  ],
  spore: [
    "08.2033",
    "Page 48",
    "Page 48",
    "All 47 pages of SporeMom’s mushroom manual, as sent to every cache. The back cover has grown a soft, entirely unauthorised appendix.",
    "Les 47 pages du manuel de champignons de SporeMom, envoyé à chaque dépôt. Sur la couverture a poussé une annexe duveteuse absolument pas prévue.",
  ],
  clinic: [
    "01.2033",
    "Waiting room",
    "Salle d’attente",
    "VetDad, a vet, offered to help. In the first-aid tin is a drawing of a patient. Somebody crossed out two of its legs to save on stationery.",
    "VetDad, vétérinaire, proposait son aide. Dans la trousse, un croquis du patient. Pour économiser le papier, on lui a barré deux pattes.",
  ],
  crank: [
    "03.2033",
    "By hand",
    "À la main",
    "GeneratorGuy sent out a plan for hand power. Two black thumbprints on the handle. I turn mine and hear a third person breathing. Me, apparently.",
    "GeneratorGuy diffusait le plan d’une dynamo. Deux empreintes noires sur le manche. Je tourne le mien, j’entends une troisième personne souffler. Moi, apparemment.",
  ],
  antenna: [
    "11.2026",
    "First mention",
    "Première mention",
    "On a printout someone has circled the word satellite. There’s a ring of cold coffee round it too. I put my ear to the sky. Nothing. I try the other ear.",
    "Sur le papier, quelqu’un a entouré le mot satellite. Une tasse de café aussi. Je tends l’oreille au ciel. Rien. J’essaie l’autre.",
  ],
  figures: [
    "08.2027",
    "Small change",
    "La monnaie",
    "340 satellites. 1.8 billion dollars. A reply suggests the money could be raised. I check both pockets. A button, a washer and a very small dead beetle.",
    "340 satellites. 1,8 milliard de dollars. Une réponse propose de réunir la somme. Je vide mes poches. Un bouton, une rondelle et un tout petit scarabée mort.",
  ],
  picnic: [
    "06.2032",
    "Anonymous",
    "Anonyme",
    "A receipt for €15,000 of supplies. No name. If they were wrong, at least they’d have camping gear. I zip up the tent. It still works.",
    "Un reçu pour 15 000 € de provisions. Aucun nom. En cas d’erreur, ils auraient du matériel de camping. Je ferme la tente. La fermeture marche encore.",
  ],
  supper: [
    "09.2032",
    "Field canteen",
    "La popote",
    "Spain, Germany, Czech Republic. DrumCircleDad brought military logistics. I tap the countries on three mess tins. Same dent in all three.",
    "Espagne, Allemagne, Tchéquie. DrumCircleDad apportait la logistique militaire. Je tape les trois pays sur trois gamelles. Même bosse sur les trois.",
  ],
  grit: [
    "02.2032",
    "In passing",
    "En passant",
    "QuietDad_FR’s cave advice is awfully precise. On the back, a scale drawing of a boot scraper. I scrape one boot for the record.",
    "Les conseils de QuietDad_FR sur les grottes sont drôlement précis. Au dos, le dessin à l’échelle d’un gratte-pieds. Je gratte un pied pour les archives.",
  ],
  june: [
    "06.2034",
    "21 June",
    "21 juin",
    "Last Fête de la Musique, says the paper. Enjoy it. I let the tape run for a full minute. Wind in the grass, my own feet. Another pair stops when I do.",
    "Dernière Fête de la musique, dit le papier. Profitez-en. Je laisse défiler une minute entière. Le vent dans l’herbe, mes pas. D’autres pas s’arrêtent en même temps.",
  ],
}
export const FIELD_TAPES = rules.map((r) => {
  const [date, en, fr, read, lit] = voices[r.key]!
  return { ...r, date, en, fr, read, lit }
})
