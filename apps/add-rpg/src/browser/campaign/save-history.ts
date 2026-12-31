import { HISTORY, OLD_HISTORY, oldKey } from "./storage"

// The current manual save remains a single atomic localStorage write.
// History has its own budget. Blob-sized snapshots must never push a fast
// autosave out of storage. Each named slot owns a bounded transaction.
type Shelf = { previous: string[]; verified: string[] }
const table = "manual"
const bounded = (values: unknown[], max: number) =>
  [
    ...new Set(
      values.filter((v): v is string => typeof v === "string" && v.length > 0 && v.length <= 3 * 1024 * 1024),
    ),
  ].slice(0, max)
const clean = (value?: Partial<Shelf>): Shelf => ({
  previous: bounded(Array.isArray(value?.previous) ? value!.previous : [], 3),
  verified: bounded(Array.isArray(value?.verified) ? value!.verified : [], 2),
})
function connect(name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1)
    let abandoned = false
    const stop = () => {
      abandoned = true
      reject(Error("History unavailable"))
    }
    req.onupgradeneeded = () => {
      req.result.createObjectStore(table)
    }
    req.onblocked = req.onerror = stop
    req.onsuccess = () => {
      const db = req.result
      if (abandoned) {
        db.close()
        return
      }
      db.onversionchange = () => db.close()
      resolve(db)
    }
  })
}
async function readShelf(db: IDBDatabase, key: string): Promise<Shelf | undefined> {
  const tx = db.transaction(table, "readonly")
  const request = tx.objectStore(table).get(key)
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(request.result)
    tx.onabort = () => reject(tx.error ?? Error("History read failed"))
  })
}

// Consult the former history on the first read only. Preserve both the
// verification flags and the backup order. Leave the old database untouched.
async function previousShelf(key: string) {
  const previous = oldKey(key)
  if (!previous) return
  if (indexedDB.databases && !(await indexedDB.databases()).some((db) => db.name === OLD_HISTORY)) return
  const old = await connect(OLD_HISTORY)
  try {
    return await readShelf(old, previous)
  } finally {
    old.close()
  }
}

async function access(key: string, rotate?: (old: Shelf) => Shelf) {
  const db = await connect(HISTORY)
  try {
    const history = await readShelf(db, key)
    if (history && !rotate) return clean(history)
    const previous = history ? undefined : await previousShelf(key)
    if (!rotate && !previous) return clean()
    return await new Promise<Shelf>((resolve, reject) => {
      const tx = db.transaction(table, "readwrite")
      const store = tx.objectStore(table)
      const req = store.get(key)
      let result: Shelf
      req.onsuccess = () => {
        // Re-read inside the write transaction so a migration cannot
        // overwrite another tab's more recent save.
        result = clean(req.result ?? previous)
        if (rotate) result = clean(rotate(result))
        if (rotate || req.result === undefined) store.put(result, key)
      }
      tx.oncomplete = () => resolve(result)
      tx.onabort = () => {
        if (previous && !rotate) resolve(clean(previous))
        else reject(tx.error ?? Error("History storage unavailable"))
      }
    })
  } finally {
    db.close()
  }
}

// Verified copies outlive failed / unreadable overwrites. Do not mask an
// import failure by silently selecting a different game for the player.
export async function rotate(key: string, previous: string | null, checked: string | null) {
  return access(key, (old) => ({
    previous: previous == null ? old.previous : [previous, ...old.previous],
    verified: checked == null ? old.verified : [checked, ...old.verified],
  }))
}
export async function revisions(key: string) {
  const shelf = await access(key)
  return [...new Set([...shelf.verified, ...shelf.previous])].map((raw) => ({
    raw,
    verified: shelf.verified.includes(raw),
    backup: shelf.previous.includes(raw),
  }))
}
