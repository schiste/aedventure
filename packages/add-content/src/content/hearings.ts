import rules from "./hearings.json"

type Pair = readonly [string, string]
interface Testimony {
  title: Pair
  lead: Pair
  scene: Pair
  choices: readonly [Pair, Pair]
  aftermath: readonly [Pair, Pair]
}

// Original testimony, never a transcript or a verdict on disputed history.
const stories: Record<string, Testimony> = {
  bresme: {
    title: ["The third shift", "Le troisième quart"],
    lead: ["Hold the first council.", "Réunis le premier conseil."],
    scene: ["A drummer from Marchand’s Deep puts two split sticks on the table. “My brother played both shifts last night. Would you put our names on your relief rota?”", "Une batteuse du refuge Marchand pose deux baguettes fendues. « Mon frère a joué les deux quarts hier soir. Vous nous inscrivez sur votre tour de relève ? »"],
    choices: [["Promise a relief shift", "Promettre une relève"], ["Let the cave set its own hours", "Laisser la grotte choisir ses heures"]],
    aftermath: [["The drummer copies our promise onto a stick. One half stays here.", "Elle grave notre promesse sur une baguette. On en garde une moitié."], ["She leaves a blank rota. Every line has space for two names.", "Elle laisse un tableau vierge. Deux noms tiennent sur chaque ligne."]],
  },
  successor: {
    title: ["The other half", "L’autre moitié"],
    lead: ["Return to council after a Tuning.", "Reviens au conseil après un Accord."],
    scene: ["Our new shift leader finds a splinter in the old register. A visitor from Bresme has its twin. “Which of your promises do I inherit?”", "La nouvelle cheffe de quart trouve une écharde dans le registre. Un visiteur de la Bresme a sa jumelle. « De quelles promesses est-ce que j’hérite ? »"],
    choices: [["Sign for the next shift", "Signer pour le prochain quart"], ["Read the old terms and renegotiate", "Relire les termes et renégocier"]],
    aftermath: [["Two hands sign a fresh line. The old names stay legible.", "Deux mains signent une ligne neuve. Les anciens noms restent lisibles."], ["Bresme sends a shorter rota. Even the apprentices get a night off.", "La Bresme renvoie un tableau allégé. Même les apprentis ont une nuit libre."]],
  },
  twoVoices: {
    title: ["Two voices on one chair", "Deux voix sur une chaise"],
    lead: ["Bring home two recorder episodes.", "Rapporte deux témoignages enregistrés."],
    scene: ["One witness remembers a vote. Another remembers a chair scraping the floor before a single hand went up. The clerk has room for one heading.", "Un témoin se rappelle un vote. Un autre, une chaise raclant le sol avant la première main levée. Le greffier n’a de place que pour un titre."],
    choices: [["Copy both versions", "Copier les deux versions"], ["Mark the date disputed", "Contester la date"]],
    aftermath: [["The copies disagree in exactly seven places. The clerk numbers them.", "Les copies divergent sur sept points. Le greffier les numérote."], ["A question mark goes on the spine. It is the most borrowed volume this week.", "Un point d’interrogation sur la tranche. C’est le livre le plus emprunté de la semaine."]],
  },
  founders: {
    title: ["The Unplugged", "Les Débranchés"],
    lead: ["Sign the family inquiry after three comparisons.", "Signe l’enquête familiale après trois comparaisons."],
    scene: ["A descendant asks whether the people who organised the evacuation also helped create the danger. Our family inquiry establishes who carried equipment. It cannot establish intent. The original archive keeps its seal.", "Une descendante demande si les organisateurs de l’évacuation ont contribué au danger. L’enquête établit qui a transporté le matériel. L’intention reste inconnue. Les scellés restent intacts."],
    choices: [["Read the question in public", "Lire la question en public"], ["Hear the families privately", "Entendre les familles en privé"]],
    aftermath: [["Someone adds a column for witnesses willing to be named.", "On ajoute une colonne pour les témoins qui acceptent de se nommer."], ["Three families leave statements with the clerk. The envelopes stay shut.", "Trois familles confient leur récit au greffier. Les enveloppes restent fermées."]],
  },
  mandate: {
    title: ["Permission to carry", "Permis de transmettre"],
    lead: ["Hear the families and let one shift pass.", "Écoute les familles et laisse passer un quart."],
    scene: ["The relay delegates want a rule for carrying testimony. Only volunteers’ new statements are on the table. Nobody is asking for the sealed originals.", "Les délégués des relais veulent une règle. Seules les nouvelles déclarations volontaires sont en jeu. Personne ne réclame les originaux sous scellés."],
    choices: [["Fund a shared register for allied trade", "Financer un registre commun pour le commerce allié"], ["Keep the register at the Studio", "Garder le registre au Studio"]],
    aftermath: [["Allied traders recognise our copies. The shared mandate survives Tuning.", "Les marchands alliés reconnaissent nos copies. Le mandat survit à l’Accord."], ["Each visitor must hear the account here. The clerk puts a kettle on.", "Chacun devra écouter sur place. Le greffier lance une bouilloire."]],
  },
  water: {
    title: ["The Water War", "La guerre de l’eau"],
    lead: ["Bank the ticket from Quai A at Le Carrefour.", "Rapporte le billet du quai A au Carrefour."],
    scene: ["Two delegations have the same valid fountain hour. The infirmary needs clean bowls. The night porters have walked since dawn. Neither will break the Five Laws on the neutral platform.", "Deux délégations ont droit à la même heure de fontaine. L’infirmerie doit laver ses bols. Les porteurs de nuit marchent depuis l’aube. Sur le quai neutre, les Cinq Lois tiennent encore."],
    choices: [["Supply the porters while the ward fills", "Ravitailler les porteurs pendant le remplissage"], ["Propose alternating buckets", "Proposer un seau chacun"]],
    aftermath: [["A porter signs for the delivery and promises to return the trolley.", "Un porteur signe le reçu et promet de rendre le chariot."], ["A nurse taps out the turns on a dented pail. Both queues start moving.", "Une infirmière bat la mesure sur un seau cabossé. Les deux files avancent."]],
  },
  cassette: {
    title: ["The lost cassette", "La cassette perdue"],
    lead: ["Let the fountain agreement run for a shift.", "Laisse passer un quart après l’accord de la fontaine."],
    scene: ["Back from Le Carrefour, the porter hands over a cassette found under the fountain. The first minute is a list of water debts. Someone has recorded a wedding over the rest.", "De retour du Carrefour, le porteur tend une cassette trouvée sous la fontaine. Une minute de dettes d’eau. Quelqu’un a enregistré un mariage par-dessus le reste."],
    choices: [["Send a copy to both queues", "Envoyer une copie aux deux files"], ["Report the missing minute to the mediator", "Signaler la lacune à la médiatrice"]],
    aftermath: [["The queues agree to strike every name they cannot both identify.", "Les files rayent chaque nom qu’elles ne reconnaissent pas ensemble."], ["The mediator suspends collection. The bride asks for her tape back.", "La médiatrice suspend le recouvrement. La mariée réclame sa cassette."]],
  },
  charter: {
    title: ["The missing article", "L’article manquant"],
    lead: ["Return after the cassette hearing.", "Reviens après l’audition de la cassette."],
    scene: ["Two stations submit different copies of their lost constitution. Both protect the fountain. Only one protects a stranger waiting in line.", "Deux stations présentent deux copies de leur constitution perdue. Les deux protègent la fontaine. Une seule protège l’étranger qui fait la queue."],
    choices: [["Guarantee a visitor’s turn", "Garantir un tour aux visiteurs"], ["Ask a neutral clerk to hold both copies", "Confier les copies à un greffier neutre"]],
    aftermath: [["A traveller drinks before anyone asks for a station.", "Une voyageuse boit avant qu’on lui demande sa station."], ["Both copies go under glass. A porter posts the current rota beside them.", "Les copies passent sous verre. Un porteur affiche le tableau en vigueur à côté."]],
  },
  rehearsal: {
    title: ["Three takes for a needle", "Trois prises pour une aiguille"],
    lead: ["Finish Aiguille and bring back bass, voice and keys from venues.", "Termine Aiguille et rapporte basse, voix et clavier des salles."],
    scene: ["The Guardian’s apprentices line up three venue takes for a trial. One wants the voice first so everyone recognises the singer. The other insists the bass will settle the room.", "Les apprentis du Gardien préparent trois prises pour un essai. L’un veut la voix en premier pour reconnaître la chanteuse. L’autre jure que la basse calmera la salle."],
    choices: [["Open with bass and pay a relief crew", "Ouvrir à la basse et payer une relève"], ["Let the apprentices lead with voice", "Laisser les apprentis ouvrir à la voix"]],
    aftermath: [["The relief crew dances through the changeover. Nobody misses a beat.", "La relève danse pendant la transition. Personne ne perd le tempo."], ["The oldest listener supplies the singer’s nickname. The room votes for an encore.", "La doyenne donne le surnom de la chanteuse. La salle vote pour un rappel."]],
  },
  guardian: {
    title: ["Who holds the spare?", "Qui garde le double ?"],
    lead: ["Wait one shift after rehearsal.", "Attends un quart après la répétition."],
    scene: ["The Studio can elect a local deputy for the practice collection. The official Guardian and the reserve needles are beyond this ballot. A repairer faces a pair of listeners who want rotating custody.", "Le Studio élit un suppléant pour sa collection d’exercice. Ce vote ne touche ni au Gardien officiel ni aux aiguilles de réserve. Une réparatrice affronte deux partisans de la garde tournante."],
    choices: [["Back the repairer’s workshop", "Soutenir l’atelier de la réparatrice"], ["Vote for rotating custody", "Voter pour la garde tournante"]],
    aftermath: [["The repairer wins and signs for the practice case. The first lesson is how to close it.", "La réparatrice gagne et signe le reçu. Première leçon, apprendre à fermer le coffret."], ["The listeners split the term. The key hangs on a spoon so nobody pockets it.", "Les auditeurs se partagent le mandat. La clé pend à une cuillère pour éviter les poches."]],
  },
  mask: {
    title: ["The unmasking", "Derrière le masque"],
    lead: ["Decide whether to share the venue premiere.", "Décide du sort de la première des salles."],
    scene: ["A fan recognises a cough in the Voltage Cathedral story. She offers a name, then admits that half the crowd had the same cold.", "Une fan reconnaît une toux dans le récit de Voltage Cathedral. Elle avance un nom puis admet que la moitié du public avait le même rhume."],
    choices: [["Pay for a blind comparison", "Financer une comparaison à l’aveugle"], ["Keep the alias", "Conserver le pseudonyme"]],
    aftermath: [["Four listeners identify four different people. The alias survives peer review.", "Quatre auditeurs reconnaissent quatre personnes. Le pseudonyme résiste à l’expertise."], ["The fan leaves a list of dates instead. One concert appears twice.", "La fan laisse plutôt une liste de dates. Un concert apparaît deux fois."]],
  },
  album: {
    title: ["The album that never was", "L’album qui n’a jamais existé"],
    lead: ["Revisit the fan’s account after a shift.", "Reviens au récit de la fan après un quart."],
    scene: ["An empty sleeve carries a list of venues where the supposed album was heard. The dates overlap. A child suggests a tour of listening rooms could travel faster than a band.", "Une pochette vide énumère les salles où l’album aurait été entendu. Les dates se chevauchent. Un enfant propose qu’une tournée d’écoutes aille plus vite qu’un groupe."],
    choices: [["Circulate a blank sleeve for witness marks", "Faire circuler une pochette à signer"], ["Catalogue it as an unverified release", "Classer la sortie comme incertaine"]],
    aftermath: [["The sleeve comes back covered in addresses. No one claims to own the record.", "La pochette revient couverte d’adresses. Personne ne prétend avoir le disque."], ["A librarian files the empty sleeve. The index card weighs more than the album.", "La bibliothécaire classe la pochette vide. La fiche pèse plus lourd que l’album."]],
  },
  keepers: {
    title: ["The last humans", "Les derniers humains"],
    lead: ["Return with an animal report and the Beauval key or Doué fossil.", "Rapporte une observation animale et la clé de Beauval ou le fossile de Doué."],
    scene: ["A keeper’s descendant thinks the repeated call in the enclosure is an evacuation order. A tracker hears a feeding signal. Both ask us to keep our distance until the next count.", "Pour une descendante de soigneur, le cri répété dans l’enclos est un ordre d’évacuation. Un pisteur y entend l’heure du repas. Tous deux demandent de rester à distance avant le recensement."],
    choices: [["Supply a listening hide", "Équiper un affût"], ["Leave the enclosure quiet", "Laisser l’enclos au calme"]],
    aftermath: [["The hide logs a second caller after dusk. We leave the translation blank.", "L’affût relève une seconde voix après la tombée du jour. On laisse la traduction en blanc."], ["The tracker draws the boundary in charcoal. A small paw has already signed it.", "Le pisteur trace la limite au charbon. Une petite patte a déjà signé."]],
  },
  customs: {
    title: ["The visiting bowl", "Le bol des visiteurs"],
    lead: ["Answer a neighbour at the Fair.", "Réponds à un voisin à la foire."],
    scene: ["A river household leaves a bowl upside down for travellers who expect privacy. A quarry family turns it over to offer a meal. Our first guest has been waiting politely for three hours.", "Au bord du fleuve, un bol retourné promet la discrétion. À la carrière, on le redresse pour offrir un repas. Notre premier invité attend poliment depuis trois heures."],
    choices: [["Set out both bowls with signs", "Préparer deux bols avec des écriteaux"], ["Ask visitors to choose their welcome", "Laisser les visiteurs choisir l’accueil"]],
    aftermath: [["The signs travel downriver. Someone adds a third bowl for dogs.", "Les écriteaux descendent le fleuve. Quelqu’un ajoute un troisième bol pour les chiens."], ["The guest asks for soup and five minutes alone. The cook calls that a treaty.", "L’invité demande une soupe et cinq minutes seul. Le cuisinier appelle ça un traité."]],
  },
  delegates: {
    title: ["Five letters", "Cinq lettres"],
    lead: ["Hear the visiting families and gain an ally or wait three regional turns.", "Écoute les familles et gagne un allié ou attends trois tours régionaux."],
    scene: ["Five proposals arrive under borrowed names. The Archive wants copies, the Engineers measurements, the Choir a ward, the Resonants a link and the Silent a trial without the Crystal. The seals prove nothing.", "Cinq propositions arrivent sous des noms empruntés. Les Archives veulent des copies, les Ingénieurs des mesures, le Chœur une infirmerie, les Résonants une liaison et les Silencieux un essai sans Cristal. Les cachets ne prouvent rien."],
    choices: [["Host a joint hearing under cover", "Tenir une audience commune à l’abri"], ["Decline exclusive ties", "Refuser les engagements exclusifs"]],
    aftermath: [["All five ask for separate chairs. One person collects the five travel allowances.", "Les cinq demandent des chaises séparées. Une personne touche les cinq indemnités."], ["One courier collects all five refusals.", "Un seul messager ramasse les cinq refus."]],
  },
  network: {
    title: ["A wire between Crystals", "Un fil entre les Cristaux"],
    lead: ["Set a registry policy and answer the five letters.", "Décide du registre et réponds aux cinq lettres."],
    scene: ["A delegate draws a second Crystal at the end of our relay line. We have a working relay and a drawing. The volunteer wants to test the link without ever stepping outside cover.", "Un délégué dessine un second Cristal au bout de la ligne. Nous avons un relais en état et un dessin. La volontaire veut éprouver la liaison sans quitter l’abri."],
    choices: [["Fund a covered signal trial", "Financer un essai sous couverture"], ["Require a second survey", "Exiger un second relevé"]],
    aftermath: [["The reply is our own pulse, delayed. The volunteer marks the distant Crystal unconfirmed.", "La réponse est notre propre pulsation, décalée. La volontaire note « Cristal distant à confirmer »."], ["The new survey finds a return wire. The map keeps its question mark.", "Le relevé trouve un fil de retour. La carte garde son point d’interrogation."]],
  },
  courier: {
    title: ["Five seals, one coat", "Cinq sceaux, un manteau"],
    lead: ["Finish the Carrefour hearings and examine the network claim.", "Termine les audiences du Carrefour et examine la liaison."],
    scene: ["The courier knows the wording of both constitutions. A guard calls him an infiltrator. He unfolds five letters of employment and asks which employer is paying for tonight’s bed.", "Le messager connaît les deux constitutions. Un garde le traite d’infiltré. Il déplie cinq contrats et demande quel employeur paie son lit ce soir."],
    choices: [["Offer shelter and take a statement", "L’héberger et recueillir son récit"], ["Send the evidence to a neutral hearing", "Soumettre les preuves à un arbitre neutre"]],
    aftermath: [["He identifies the copying desk. Several hands worked there.", "Il reconnaît le pupitre de copie. Plusieurs mains y ont travaillé."], ["Le Carrefour confirms that the seals were hired by the hour.", "Le Carrefour confirme que les sceaux se louaient à l’heure."]],
  },
  reckoning: {
    title: ["What we can sign", "Ce que nous pouvons signer"],
    lead: ["Conclude the courier inquiry and the local Guardian ballot.", "Termine l’enquête du messager et le vote local du Gardien."],
    scene: ["Families bring the questions they authorised us to repeat. Some want a public account of who organised the evacuation. Others fear that a list of helpers will be read as a list of culprits.", "Les familles apportent les questions qu’elles nous autorisent à répéter. Certaines veulent nommer les organisateurs de l’évacuation. D’autres craignent qu’une liste d’aides devienne une liste de coupables."],
    choices: [["Print a redacted account with dissent", "Publier un récit expurgé avec les objections"], ["Leave a signed copy for successors", "Laisser une copie signée aux successeurs"]],
    aftermath: [["Every page names its source and marks what remains unknown. The final page is reserved for corrections.", "Chaque page cite sa source et précise les inconnues. La dernière attend les corrections."], ["The register goes to the next council. Its cover says who may open it.", "Le registre passe au prochain conseil. La couverture précise qui peut l’ouvrir."]],
  },
}

export const HEARINGS = rules.map(rule => ({...rule, ...stories[rule.id]}))
