// One writer, one local world. Every record commits with the personal save,
// its response and the guild. Never journal credentials or the raw HTTP body.
const { isDeepStrictEqual } = require("node:util")
const { createHash } = require("node:crypto")
const hash = (s) => createHash("sha256").update(s).digest("hex")
const windowSize = 64
function journal(db, resolve) {
  db.exec(`CREATE TABLE IF NOT EXISTS checkpoint(
    id INTEGER PRIMARY KEY CHECK(id=1), snapshot TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS decisions(
      seq INTEGER PRIMARY KEY, player INTEGER NOT NULL, revision INTEGER NOT NULL,
      nonce TEXT NOT NULL, stamp INTEGER NOT NULL, fingerprint TEXT NOT NULL,
      command TEXT NOT NULL, receipt TEXT NOT NULL, UNIQUE(player,nonce));`)
  const camps = () =>
    db.prepare("SELECT id,revision,last,save,previous,lastRequest,lastResult FROM camp ORDER BY id").all()
  const network = () => JSON.parse(db.prepare("SELECT data FROM network WHERE version=1").get().data)
  const checkpoint = () => db.prepare("SELECT snapshot FROM checkpoint WHERE id=1").get()
  const count = () => db.prepare("SELECT COUNT(*) AS n FROM decisions").get().n
  function fail() {
    throw new Error("Relay replay mismatch. Admissions paused. Restore a verified world backup.")
  }
  function verify() {
    const anchor = checkpoint()
    if (!anchor) {
      if (count()) fail()
      return 0
    }
    const state = JSON.parse(anchor.snapshot)
    const members = new Map(state.camps.map((c) => [c.id, c]))
    const log = db.prepare("SELECT * FROM decisions ORDER BY seq").all()
    for (const entry of log) {
      const id = entry.player
      const old = members.get(id) ?? { id, revision: 0, save: null, last: null }
      if (old.revision !== entry.revision || (old.last ?? 0) > entry.stamp) fail()
      const next = resolve({
        player: id,
        previous: old.last ?? entry.stamp,
        now: entry.stamp,
        command: JSON.parse(entry.command),
        save: old.save,
        guild: state.guild,
      })
      if (next.status) fail()
      const reply = JSON.stringify({ ...next.reply, revision: old.revision + 1 })
      if (hash(reply) !== entry.receipt) fail()
      state.guild = next.guild
      members.set(id, {
        id,
        revision: old.revision + 1,
        last: entry.stamp,
        save: next.reply.save,
        previous: old.save,
        lastRequest: entry.fingerprint,
        lastResult: reply,
      })
    }
    if (!isDeepStrictEqual(state.guild, network())) fail()
    for (const row of camps()) {
      const match = members.get(row.id)
      // An invitation after the checkpoint can still be unused.
      if (!match) {
        if (
          row.revision !== 0 ||
          row.last !== null ||
          row.save !== null ||
          row.lastResult !== null ||
          row.lastRequest !== null ||
          row.previous !== null
        )
          fail()
      } else if (!isDeepStrictEqual({ ...row }, match)) fail()
      members.delete(row.id)
    }
    if (members.size) fail()
    return log.length
  }
  return {
    verify,
    seen: (id, nonce) => !!db.prepare("SELECT 1 FROM decisions WHERE player=? AND nonce=?").get(id, nonce),
    // Called after BEGIN IMMEDIATE and before changing either game projection.
    record(me, request, now, key, result) {
      if (!checkpoint() || count() >= windowSize) {
        const snapshot = JSON.stringify({ camps: camps(), guild: network() })
        db.prepare("INSERT OR REPLACE INTO checkpoint VALUES(1,?)").run(snapshot)
        db.exec("DELETE FROM decisions")
      }
      db.prepare(
        "INSERT INTO decisions(player,revision,nonce,stamp,fingerprint,command,receipt) VALUES(?,?,?,?,?,?,?)",
      ).run(me.id, me.revision, request.id, now, key, JSON.stringify(request.command), hash(result))
    },
    backup(file) {
      verify()
      db.prepare("VACUUM INTO ?").run(file)
    },
  }
}
module.exports = { journal }
