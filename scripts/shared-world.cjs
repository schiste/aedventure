// Private, loopback-only host. Node owns the durable transaction. All campaign
// decisions, personal resources and guild rules are resolved in add-core.
const path = require("node:path")
const os = require("node:os")
const fs = require("node:fs")
const { DatabaseSync } = require("node:sqlite")
const { randomBytes, createHash } = require("node:crypto")
const { spawnSync } = require("node:child_process")
const { startStaticAppServer } = require("./app-qa-server.cjs")
const root = path.resolve(__dirname, "..")
const digest = (s) => createHash("sha256").update(s).digest("hex")

async function host({
  file,
  port = 0,
  backup: optionsBackup,
  clock = Date.now,
  binary = path.join(root, "target/debug/world-host"),
}) {
  fs.accessSync(binary, fs.constants.X_OK)
  const db = new DatabaseSync(file)
  db.exec(`PRAGMA journal_mode=WAL;
    PRAGMA synchronous=FULL;
    CREATE TABLE IF NOT EXISTS camp (
      id INTEGER PRIMARY KEY, credential TEXT UNIQUE NOT NULL, revision INTEGER NOT NULL DEFAULT 0,
      last INTEGER, save TEXT, lastRequest TEXT, lastResult TEXT, previous TEXT, disabled INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS network (version INTEGER PRIMARY KEY, data TEXT NOT NULL);
    INSERT OR IGNORE INTO network VALUES(1,'{"members":{},"cargo":[],"reports":[]}');`)
  function resolve(command) {
    const output = spawnSync(binary, [], {
      input: JSON.stringify(command),
      encoding: "utf8",
      timeout: 5000,
      maxBuffer: 16 * 1024 * 1024,
    })
    if (output.error || output.signal) return { status: 503 }
    if (output.status !== 0) return { status: 422 }
    const { guild, ...reply } = JSON.parse(output.stdout)
    return { guild, reply }
  }
  const history = require("./shared-world-journal.cjs").journal(db, resolve)
  try {
    history.verify()
    if (optionsBackup) history.backup(optionsBackup)
  } catch (error) {
    db.close()
    throw error
  }
  function invite() {
    const token = randomBytes(32).toString("base64url")
    db.prepare("INSERT INTO camp(credential) VALUES(?)").run(digest(token))
    return token
  }
  function apply(token, body) {
    if (!token || token.length !== 43) return [401]
    let request
    try {
      request = JSON.parse(body)
    } catch {
      return [400]
    }
    if (
      !request ||
      request.version !== 1 ||
      typeof request.id !== "string" ||
      !/^[a-z0-9-]{8,64}$/i.test(request.id)
    )
      return [400]
    const me = db.prepare("SELECT * FROM camp WHERE credential=? AND disabled=0").get(digest(token))
    if (!me) return [401]
    const key = digest(body)
    if (me.lastRequest === key) return [200, me.lastResult]
    if (history.seen(me.id, request.id)) return [409]
    const command = request.command
    if (command !== "resume" && me.revision !== request.revision) return [409]
    const stamp = clock()
    const previous = me.last ?? stamp
    const now = Math.max(stamp, previous)
    const network = db.prepare("SELECT data FROM network WHERE version=1").get()
    const { guild, reply, status } = resolve({
      player: me.id,
      previous,
      now,
      save: me.save,
      command,
      guild: JSON.parse(network.data),
    })
    if (status) return [status]
    const result = JSON.stringify({ ...reply, revision: me.revision + 1 })
    db.exec("BEGIN IMMEDIATE")
    try {
      history.record(me, request, now, key, result)
      const row = db
        .prepare(
          "UPDATE camp SET revision=revision+1,last=?,previous=save,save=?,lastRequest=?,lastResult=? WHERE id=? AND revision=?",
        )
        .run(now, reply.save, key, result, me.id, me.revision)
      const world = db
        .prepare("UPDATE network SET data=? WHERE version=1 AND data=?")
        .run(JSON.stringify(guild), network.data)
      if (!row.changes || !world.changes) {
        db.exec("ROLLBACK")
        return [409]
      }
      db.exec("COMMIT")
    } catch (e) {
      db.exec("ROLLBACK")
      throw e
    }
    return [200, result]
  }
  const { server, url } = await startStaticAppServer({
    directory: path.join(root, "apps/add-rpg/dist-app"),
    port,
    handle(request, response, pathname) {
      if (pathname !== "/relay") return false
      const send = (status, body = "{}") => {
        response.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" })
        response.end(body)
      }
      if (
        request.method !== "POST" ||
        request.headers.host !== new URL(url).host ||
        (request.headers.origin && request.headers.origin !== url) ||
        request.headers["content-type"] !== "application/json"
      ) {
        send(403)
        return true
      }
      const chunks = []
      let bytes = 0
      request.on("data", (chunk) => {
        bytes += chunk.length
        if (bytes <= 8192) chunks.push(chunk)
      })
      request.on("end", () => {
        if (bytes > 8192) return send(413)
        try {
          const key = request.headers.authorization?.match(/^Bearer ([A-Za-z0-9_-]+)$/)?.[1]
          send(...apply(key, Buffer.concat(chunks).toString("utf8")))
        } catch {
          send(500)
        }
      })
      return true
    },
  })
  server.on("close", () => db.close())
  return {
    server,
    url,
    invite,
    backup: history.backup,
    verify: history.verify,
    disable: (id) => db.prepare("UPDATE camp SET disabled=1 WHERE id=?").run(id),
    reports: () => JSON.parse(db.prepare("SELECT data FROM network WHERE version=1").get().data).reports,
  }
}
module.exports = { host }
if (require.main === module) {
  const dir = path.join(os.homedir(), ".aedventure")
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
  process.umask(0o077)
  host({
    backup: process.env.WORLD_BACKUP,
    file: path.join(dir, "relay.sqlite"),
    port: Number(process.env.PORT || 4178),
  }).then((world) => {
    console.log("Private local campaign", world.url)
    console.log("Keep these invitations private. Each link grants control of one camp.")
    for (let i = 0; i < Number(process.env.INVITES ?? 2); i++)
      console.log(world.url + "/app/?shared#" + world.invite())
    console.log("Reports", world.reports())
    if (process.env.SUSPEND) world.disable(Number(process.env.SUSPEND))
  })
}
