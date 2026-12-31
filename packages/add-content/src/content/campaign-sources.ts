// Inspection only. The content registry loads this module directly, outside
// the game entry point. Keep the two JSON files as the source for Rust.
import survey from "./horizon-sites.json"
import { ROAD_ITEMS } from "./horizon-treasures"
import { HORIZON_CASES } from "./horizon-investigations"
import { FIELD_TAPES } from "./field-recorder"

const reports = HORIZON_CASES.flatMap(({ name, clues }) =>
  clues.map(({ cell, item, place }, fragment) => ({ case: name, fragment, cell, item, place })),
)

export const HORIZON_ITEMS = survey.map(([cell, id, effect, danger]) => {
  const clues = reports.filter((clue) => clue.cell === cell && clue.item === id)
  if (clues.length !== 1) throw Error("Expected one investigation for " + id)
  const clue = clues[0]
  return {
    id: clue.item,
    name: ROAD_ITEMS[clue.item].name,
    cell: clue.cell,
    place: clue.place,
    investigation: clue.case,
    fragmentIndex: clue.fragment,
    effect,
    effectLabel: ROAD_ITEMS[clue.item].detail,
    danger,
    storySource: "packages/add-content/src/content/horizon-investigations.ts",
    itemSource: "packages/add-content/src/content/horizon-treasures.ts",
  }
})

// Tools name each clip by its rule key. The Rust save still uses the
// zero-based episode position, so leave the underlying array in order.
export const RECORDER_EPISODES = FIELD_TAPES.map(
  ({ key, date, en, fr, terrain, covered, weight, loot }, episode) => ({
    id: "recorder." + key,
    key,
    episode,
    name: [en, fr],
    date,
    terrain,
    covered,
    weight,
    loot,
    storySource: "packages/add-content/src/content/field-recorder.ts",
  }),
)
