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
function connect(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("aedventure.chapter1.revisions", 1)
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
async function access(key: string, rotate?: (old: Shelf) => Shelf) {
  const db = await connect()
  try {
    return await new Promise<Shelf>((resolve, reject) => {
      const tx = db.transaction(table, rotate ? "readwrite" : "readonly")
      const store = tx.objectStore(table)
      const req = store.get(key)
      let result: Shelf
      req.onsuccess = () => {
        result = clean(req.result)
        if (rotate) {
          result = clean(rotate(result))
          store.put(result, key)
        }
      }
      tx.oncomplete = () => resolve(result)
      tx.onabort = () => reject(tx.error ?? Error("History storage unavailable"))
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
