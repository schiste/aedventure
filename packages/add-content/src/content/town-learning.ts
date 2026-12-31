import population from "./population.json"
import catalog from "./practices.json"

// Keep the label projection light. Importing the complete settlement and
// workshop registry here would pull it into the map's first person label.
const names: Record<string, [string,string]> = {
  garden:["Roof garden","Potager"], yard:["Salvage yard","Recyclerie"],
  forge:["Forge","Forge"], depot:["Supply depot","Dépôt"],
  school:["School","École"], belfry:["Belfry","Beffroi"],
}
const methods=catalog.methods.map(({id,bit,title,work,performance,quarry}) => {
  const effects=(language:0|1) => Object.entries(work)
    .map(([job,value]) => names[job][language]+" +"+value).join(" · ")
  return {id,bit,title:[title[0],title[1]] as const, effect:[effects(0),effects(1)] as const,
    performance: !!performance, quarry: quarry ?? 0}
})
const {rationEvery,adultAfter}=catalog.inheritance
const {takes}=catalog.culture

export const REHEARSAL = {
  surveyCapacity: population.surveyCapacity,
  exchange: methods.find(m => m.id === catalog.lessons.exchange)!,
  invitation: [
    "At Bresme, every underground class starts with a headcount. Trade Staggered turns for their way of calling the roll.",
    "À Bresme, chaque cours souterrain commence par l’appel. Échange la Relève décalée contre leur façon de compter les présents.",
  ],
  response: [
    "“We counted seventeen pupils. Sixteen came out. The echo had enrolled again.”",
    "« On a compté dix-sept élèves. Seize sont sortis. L’écho s’était encore inscrit. »",
  ],
  founders: ["Solène Lindquist", "Basile Lindquist", "Anouk Lindquist", "Cyprien Lindquist"],
  visit: [
    "“We left a beat empty. The wall answered for us.” The pupil calls it Soft return. The crier still credits the hat.",
    "« On a laissé un temps vide. Le mur a répondu. » L’élève appelle ça la Reprise douce. Le crieur remercie toujours le chapeau.",
  ],
  family: [
    `Two siblings grow up with relatives in Bresme. Both carers must be home and fed. Send 1 food above the reserve every ${rationEvery} paid shifts. Apprentices can succeed their carers at ${adultAfter} shifts.`,
    `Deux enfants grandissent chez leurs proches à Bresme. Les deux adultes doivent être présents et nourris. Envoie une ration au-delà de la réserve tous les ${rationEvery} quarts payés. Relève après ${adultAfter} quarts.`,
  ],
  ensemble: [
    `A shared method lets you practise together. Specialists succeed more often. Combine different skills for ${takes} good takes to try an invention. A gardener might find a use for the heat of a forge.`,
    `Une méthode commune permet de travailler ensemble. Les spécialistes réussissent plus souvent. Mêlez vos savoirs sur ${takes} essais réussis pour tenter une invention. Au potager, la chaleur de la forge peut servir.`,
  ],
  legend: [
    "“The day Nève wore blue, the west wall went quiet. The council fined the hat.” The crier and the inscription at the well both cite the same witness.",
    "« Le jour où Nève a mis du bleu, le mur ouest s’est tu. Le conseil a verbalisé le chapeau. » Le crieur et la plaque du puits citent le même témoin.",
  ],
  claims: {
    unsure: ["Uncertain", "Je ne sais pas"],
    hat: ["The red hat helps", "Le rouge aide"],
    clasp: ["The brass clasp helps", "Le laiton aide"],
  },
  trials: [
    ["Blue · wood", "Bleu · bois"],
    ["Blue · brass", "Bleu · laiton"],
    ["Red · wood", "Rouge · bois"],
    ["Red · brass", "Rouge · laiton"],
  ],
  methods,
  correspondence: methods.find(m => m.id === catalog.lessons.correspondence)!,
  outbound: methods.find(m => m.id === catalog.lessons.outbound)!,
  inheritance: catalog.inheritance,
  culture: catalog.culture,
} as const

// New testimony. No line settles the origin of the Crystal network.
export const RELAY_LETTERS = [
  [
    ["The receiver printed our reply before we asked the question. The clerk has filed both under Tuesday, pending an investigation into Tuesday.",
     "Le récepteur a imprimé notre réponse avant la question. Le greffier a classé les deux à mardi, en attendant les conclusions de l’enquête sur mardi."],
    ["The pilot tone reaches a buried seam before the loudspeaker. We can follow it with a hammer.",
     "Le signal témoin rejoint une veine enfouie avant le haut-parleur. On peut le suivre au marteau."],
    ["The operator changes the paper roll on night shifts. She taps the spanner twice before a test. Our reply starts with two taps.",
     "L’opératrice change le rouleau la nuit. Elle frappe deux coups de clé avant un essai. Notre réponse commence par deux coups."],
  ],
  [
    ["A courier carries two badges, each claiming the other is forged. One bears the seal of a council across the river.",
     "Un messager porte deux badges. Chacun accuse l’autre de contrefaçon. L’un porte le sceau de un conseil de l’autre rive."],
    ["Both stamps use grit from the same cutting. The tunnel crosses our border twice.",
     "Les deux tampons contiennent le même sable. La galerie traverse deux fois notre frontière."],
    ["Two sisters share the night route and a coat. The second badge belongs to the coat, according to payroll.",
     "Deux sœurs se partagent la tournée de nuit et un manteau. D’après le service de la paie, le second badge appartient au manteau."],
  ],
  [
    ["A crate labelled ‘Unplugged’ hums when we disconnect it. Someone has added ‘We did try.’",
     "Une caisse marquée « Unplugged » bourdonne quand on la débranche. Quelqu’un a écrit « On a essayé. »"],
    ["The crate goes quiet when lifted from the rail. The rail runs back towards Studio Echo.",
     "Soulevée du rail, la caisse se tait. Le rail repart en direction de Studio Echo."],
    ["A retired technician taught our neighbours to tune by touch. She asks for recordings from the other side of the valley.",
     "Une ancienne technicienne a appris à nos voisins à accorder au toucher. Elle demande les enregistrements de l’autre versant."],
  ],
] as const
