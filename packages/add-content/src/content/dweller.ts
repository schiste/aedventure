// lore/creatures/unique/dweller_bane.md, “First Encounter Design”.
// The old skin is found in the yard. The resident keeps his own.
export const TENANT_STORY = {
  title:["Storage B · Dweller Bane","Réserve B · Le Fléau des Habitants"],
  art:["An elderly ratroach asleep against an amplifier","Un vieux rat-cafard assoupi contre un ampli"],
  prompt:[
    "I found the previous tenant under the mixing desk. Blind. Deaf. Armoured. His lease appears to be older than my religion.",
    "Sous la console, j’ai trouvé le locataire précédent. Aveugle. Sourd. Cuirassé. Son bail a l’air plus ancien que ma religion.",
  ],
  watch:["Watch his whiskers · +1 note","Observer ses moustaches · +1 note"],
  warning:["I could stamp the boards to drive him back. Every five seconds he can bite. One wound and 1% Viral Load per bite, three at most.","Je peux le repousser en tapant du pied. Il peut mordre toutes les cinq secondes. Une blessure et 1 % de charge virale par morsure, trois au plus."],
  tap:["Stamp the floor","Frapper le sol"],
  hit:["He backs up.","Il recule."],
  miss:["I missed the floor. An achievement.","J’ai raté le sol. Un exploit."],
  driven:["Three beats. He moves his bed a good five centimetres. I’m counting this as a territorial victory.","Trois coups. Il décale son lit de cinq bons centimètres. Je revendique cette victoire territoriale."],
  challenge:["Challenge him · 3 beats","Le défier · 3 coups"],
  rounds:[
    ["", ""],
    ["Teeth incoming. Last chance to move the boot.","Les dents arrivent. Dernière chance de retirer ma botte."],
    ["His whiskers point straight at my ankle.","Ses moustaches pointent droit vers ma cheville."],
    ["He is turning round. This may take a while.","Il se retourne. On en a pour un moment."],
  ],
  counter:["Boot raised. He bites the lace instead.","Botte levée. Il mord le lacet."],
  dodge:["Lift the boot","Lever le pied"],
  yield:["Back away","Reculer"],
  neighbours:["He feels every footfall through the boards. I’ll tread lightly. We have agreed that he owns the amplifier.","Chaque pas lui parvient par le parquet. Je marcherai doucement. On a convenu que l’ampli était à lui."],
  tradition:["The newest residents walk on tiptoe here. Nobody remembers who started it. +3 trust.","Les nouveaux passent sur la pointe des pieds. On a oublié qui a commencé. +3 confiance."],
  kitchen:["I lost a fight to a blind pensioner. He has moved into the pantry. I have been asked to knock.","J’ai perdu un duel contre un retraité aveugle. Il occupe désormais le garde-manger. Je dois frapper avant d’entrer."],
  peace:["He accepts my surrender. In the name of peace, I have ceded the east slipper.","Il accepte ma reddition. Au nom de la paix, j’ai cédé la pantoufle orientale."],
  food:["Leave a crumb · −1 village supply","Laisser une miette · −1 provision du village"],
  gift:["He left a plate of shed armour in my slipper. It shivers near guarded places.","Il a laissé une plaque de sa mue dans ma pantoufle. Elle frémit près des lieux gardés."],
  dress:["Dress the bite · −1 village supply","Soigner la morsure · −1 provision du village"],
  wounded:["Bite wounds","Morsures"],
} as const
