// A campaign survives any number of stories. Its primary key and history are
// independent of the current narrative, location and opening sequence.
export const SLOT = "aedventure.game.save"
export const FALLBACK = SLOT + ".previous"
export const HISTORY = "aedventure.game.revisions"
export const OLD_HISTORY = "aedventure.chapter1.revisions" // legacy-wire
const OLD_SLOT = "aedventure.chapter1.grotto" // legacy-wire
const OLD_PREFS = "aedventure.chapter." // legacy-wire
const OLD_FIELD = "chapter" // legacy-wire

export function oldKey(key: string) {
  if (key === SLOT || key.startsWith(SLOT + ".")) return OLD_SLOT + key.slice(SLOT.length)
  if (key.startsWith("aedventure.game.")) return OLD_PREFS + key.slice("aedventure.game.".length)
}

// Copy on first use. Never delete earlier saves or overwrite an existing
// destination, even if its contents are blank or invalid. A full disk must
// still let the player open and export the original for recovery.
export function readGameKey(key: string, store = localStorage): string | null {
  const current = store.getItem(key)
  if (current !== null) return current
  const old = oldKey(key)
  if (!old) return null
  const data = store.getItem(old)
  if (data !== null) {
    try {
      store.setItem(key, data)
    } catch {
      // The next actual save reports storage failure through the usual UI.
    }
  }
  return data
}

// The worker owns schema migration. This check also accepts older portable
// files without reserializing the player's payload in JavaScript.
export function hasCampaignPayload(payload: string): boolean {
  const state = JSON.parse(payload)
  return !!(state?.campaign ?? state?.[OLD_FIELD])
}
