import { TOWN_FAMILIES, REHEARSAL, type RehearsalAuthor, type Town } from "@aedventure/add-runtime-client"

/** Resolve the same stable person key in a passage, a lesson and an old receipt. */
export function personName(town: Town, [slot, year]: RehearsalAuthor, fr: boolean) {
  if (!year) return "—"
  const family = TOWN_FAMILIES[slot]
  if (family) return family.names[(year - 1) % family.names.length] + " " + family.family + " · " + year
  const chair = slot - town.notebook.elders.length
  const member = town.band?.members.find((m) => m.id === chair && m.generation === year)
  const name = member ? member.voice.name + " " + member.voice.family :
    (year === 1 && REHEARSAL.founders[chair]) || (fr ? "Musicien " : "Musician ") + (chair + 1)
  return name + " · " + year
}
