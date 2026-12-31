import world from "./frontier-world.json"
import accounts from "./frontier-accounts.json"
export const FRONTIER_ACCOUNTS = accounts
export const FRONTIER_WORLD = world

// The Five Silences are historic. The player rehearses their failure modes
// today against the yard's copies, on their own schedule.
export const SILENCE_DRILLS = [
  [
    "3 AS · motor failure, 47 minutes. The cranked player takes over.",
    "3 AS · panne du moteur, 47 minutes. La manivelle prend le relais.",
  ],
  [
    "67 AS · a needle falls during maintenance. The change took 12 minutes.",
    "67 AS · une aiguille tombe pendant l’entretien. Le changement a pris 12 minutes.",
  ],
  [
    "134 AS · flooded wires cut the speakers for eight minutes. The Bouches carried the line.",
    "134 AS · les fils inondés ont coupé les enceintes pendant huit minutes. Les Bouches ont pris le relais.",
  ],
  [
    "201 AS · the player falls. Three minutes later the scratched disc still plays.",
    "201 AS · le tourne-disque tombe. Trois minutes plus tard, le disque rayé joue encore.",
  ],
  [
    "278 AS · every speaker fails. The Bouches hold the room for 58 minutes.",
    "278 AS · toutes les enceintes lâchent. Les Bouches tiennent la salle pendant 58 minutes.",
  ],
] as const
export const FRONTIER_INCIDENTS = world.incidents.map(rule => rule.text)
