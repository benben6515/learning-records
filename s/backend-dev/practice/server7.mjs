import { randomBytes, scrypt as _scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { createServer } from 'node:http'
import { q, pool } from './utils/db.mjs'
import { readBody, json, parseJson, fail } from './utils/index.mjs'
import { pathToFileURL } from 'node:url'

const PORT = process.env.PORT ?? 3322
const SECURE = process.env.NODE_ENV === "production" ? "; Secure" : ""

// lesson 11 queue
const sleep = (ms) => new Promise(res => setTimeout(res, ms))

// async function sendWelcomeEmail(email) {
//   await sleep(2000)
//   console.log(`welcome email sent to ${email}`)
// }

const handlers = {
  welcome_email: async (payload) => {
    await sleep(2000)
    console.log(`welcome to ${payload.email}`)
  },
  export_notes: async (payload) => {
    await sleep(1000)
    console.log(`notes exported for user ${payload.userId}`)
  }
}

async function tick() {
  const {rows} = await pool.query(`
    UPDATE jobs SET status = 'running', started_at = now()
    WHERE id = (
      SELECT id FROM jobs WHERE status = 'pending'
      ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED
    )
    RETURNING *`)
  return rows?.[0] ?? null
}

async function runWorker(name = "w1") {
  // Note: same as `while(true)`
  for (;;) {
    const job = await tick()
    if (!job) {
      await sleep(500)
      continue
    }
    console.log(`${name} claimed job #${job.id} (${job.type})`)
    try {
      await handlers[job.type](job.payload)
      await pool.query("UPDATE jobs SET status = 'done', finished_at = now() WHERE id = $1", [job.id])
    } catch (err) {
      console.error(err)
      await pool.query("UPDATE jobs SET status = 'failed', finished_at = now() WHERE id = $1", [job.id])
    }
  }
}
runWorker()

async function postExport(req, res) {
  const me = await getUser(req)
  if (!me) return fail(res, 401, "UNAUTHENTICATED", "log in first")
  const { rows } = await pool.query(
    "INSERT INTO jobs (type, payload) VALUES ('export_notes', $1) RETURNING id",
    [JSON.stringify({userId: me.id})]
  )
  return json(res, 200, {id: rows[0].id, status: "pending" },
    { location: `/jobs/${rows[0].id}` })
}

async function getJobById(req, res, p) {
  const me = await getUser(req)
  if (!me) return fail(res, 401, "UNAUTHENTICATED", "log in first")
  const { rows } = await pool.query("SELECT * FROM jobs WHERE id = $1", [Number(p.id)])
  const job = rows[0]
  if (!job) return fail(res, 404, "NOT_FOUND", "no such job")
  if (job.payload.userId !== me.id ) return fail(res, 403, "FORBIDDEN", "not your job")
  return json(res, 200, job)
}

// lesson 11 queue end


// ----- auth -----
const scrypt = promisify(_scrypt)

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex")
  const hash = (await scrypt(password, salt, 64)).toString("hex")
  return `${salt}:${hash}`

}

async function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(":")
  const test = await scrypt(password, salt, 64)
  return timingSafeEqual(Buffer.from(hash, "hex"), test)
}


function getSid(req) {
  return (req.headers.cookie || "").split("; ").find(c => c.startsWith("sid="))?.slice(4);
}

class SessionCache {
  map = new Map()
  #TTL = 60_000

  constructor() {
    setInterval(() => this.#checkCache(), 3000).unref()
  }

  #checkCache() {
    if (this.map.size > 1000) {
      const oldest = this.map.keys().next().value
      this.delete(oldest)
    }
    for (const key of this.map.keys()) {
      const item = this.map.get(key)
      if (item.expires < Date.now()) this.map.delete(key)
    }
  }
  get(id) {
    const item = this.map.get(id) || null
    if (item && item.expires < Date.now()) return null
    return item
  }
  set(id, values) {
    this.map.set(id, { ...values, expires: Date.now() + this.#TTL })
    return true
  }
  delete(id) {
    this.map.delete(id)
    return true
  }
}

const sessionCache = new SessionCache()

async function logCallbackTime(callback) {
  const t0 = performance.now()
  const result = await callback()
  const diff = (performance.now() - t0).toFixed(2)
  console.log(`gerUser: ${diff}ms`)
  return result
}

async function getUser(req) {
  return logCallbackTime(async () => {
    const sid = getSid(req)
    if (!sid) return null
    const me = sessionCache.get(sid)?.user ?? null
    if (me) return me
    const { rows } = await pool.query(`
    SELECT u.id, u.email FROM sessions s
    JOIN users u ON u.id = s.user_id
    where s.sid = $1 AND s.expires_at > now()
    `, [sid])
    const user = rows[0] ?? null
    sessionCache.set(sid, { user })
    return rows[0] ?? null
  })
}


async function register(req, res) {
  const body = parseJson(await readBody(req))
  if (body === null) return fail(res, 400, "BAD_JSON", "body is not valid JSON")
  if (!body?.email || !body?.password) return fail(res, 400, "VALIDATION", "email and password are required")
  try {
    const u = (await pool.query(
      "INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email",
      [body.email, await hashPassword(body.password)]
    )).rows[0];
    await pool.query(
      "INSERT INTO jobs (type, payload) VALUES ('welcome_email', $1)",
      [JSON.stringify({email: u.email})]
    )
    // await sendWelcomeEmail(u.email)
    return json(res, 201, u)
  } catch (err) {
    if (err.code === "23505") return fail(res, 409, "EMAIL_TAKEN", "this email")
    throw err
  }
}

async function login(req, res) {
  const body = parseJson(await readBody(req))
  if (body === null || !body?.email || !body?.password) return fail(res, 400, "VALIDATION", "email and password are required")
  const { rows } = await pool.query("SELECT * FROM users WHERE email = $1", [body?.email])
  const user = rows[0]
  if (!user || !(await verifyPassword(body.password, user.password_hash))) {
    return fail(res, 401, "BAD_CREDENTIALS", "invalid email or password")
  }
  const sid = randomBytes(32).toString("hex")
  await pool.query("INSERT INTO sessions (sid, user_id) VALUES ($1, $2)", [sid, user.id])
  return json(res, 200, { id: user.id, email: user.email }, {
    "set-cookie": `sid=${sid}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${SECURE}`,
  })
}

async function authMe(req, res) {
  const me = await getUser(req)
  if (!me) return fail(res, 401, "UNAUTHENTICATED", "log in first")
  json(res, 200, me)
}

async function logout(req, res) {
  const sid = getSid(req)
  if (sid) {
    await pool.query("DELETE FROM sessions WHERE sid = $1", [sid])
    sessionCache.delete(sid)
  }
  return json(res, 204, undefined, { "set-cookie": "sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0" })
}

// ----- auth end -----

const getNotes = async (req, res) => {
  const me = await getUser(req)
  if (!me) return fail(res, 401, "UNAUTHENTICATED", "log in first")
  const userId = me.id
  return json(res, 200, await q.listByUserId(userId))
}

async function getNoteById(req, res, p) {
  const me = await getUser(req)
  if (!me) return fail(res, 401, "UNAUTHENTICATED", "log in first")
  const note = await q.get(Number(p.id))
  if (!note) return fail(res, 404, "NOT_FOUND", "note not found")
  if (note.user_id !== me.id) return fail(res, 403, "FORBIDDEN", "not your note")
  return json(res, 200, note)
}

async function postNote(req, res) {
  const me = await getUser(req)
  if (!me) return fail(res, 401, "UNAUTHENTICATED", "log in first")
  const note = parseJson(await readBody(req))
  if (note === null) return fail(res, 400, "BAD_JSON", "body is not json")
  if (!note?.title) return fail(res, 400, "VALIDATION", "title is required")
  try {
    const created = await q.insert(note.title, me.id)
    return json(res, 201, created, { location: `/notes/${created.id}` })
  } catch (error) {
    console.error(error)
    if (error.code === '23514') return fail(res, 400, "VALIDATION", "title must be 1-200 chars")
    throw error
  }
}

async function putNoteById(req, res, p) {
  const id = Number(p.id)
  const note = parseJson(await readBody(req))
  if (note === null) return fail(res, 400, "bad json", "body is not valid JSON")
  if (!note.title) return fail(res, 400, "validation", "title is required")
  const existed = await q.has(id)
  await q.upsert(id, note.title)
  return json(res, existed ? 200 : 201, note, { location: `/notes/${id}` })
}

async function deleteNoteById(_req, res, p) {
  if ((await q.del(Number(p.id))).rowCount === 0)
    return fail(res, 404, "NOT_FOUND", "note not found")
  json(res, 204)
}

async function checkHealth(_req, res) {
  try {
    await pool.query("SELECT 1")
    return json(res, 200, { ok: true })
  } catch (error) {
    return fail(res, 503, "UNHEALTHY", "database unreachable")
  }
}

const routes = [
  // auth
  { method: "POST", pattern: "/auth/register", handler: register },
  { method: "POST", pattern: "/auth/login", handler: login },
  { method: "GET", pattern: "/auth/me", handler: authMe },
  { method: "POST", pattern: "/auth/logout", handler: logout },
  // note
  { method: "GET", pattern: "/notes", handler: getNotes },
  { method: "POST", pattern: "/notes", handler: postNote },
  { method: "GET", pattern: "/notes/:id", handler: getNoteById },
  { method: "PUT", pattern: "/notes/:id", handler: putNoteById },
  { method: "DELETE", pattern: "/notes/:id", handler: deleteNoteById },
  // health
  { method: "GET", pattern: "/health", handler: checkHealth },
  // job
  { method: "POST", pattern: "/exports", handler: postExport },
  { method: "GET", pattern: "/jobs/:id", handler: getJobById },
]

const toRegex = (pattern) => new RegExp("^" + pattern.replace(/:(\w+)/g, "(?<$1>\\d+)") + "/?$")

const compiled = routes.map(r => ({ ...r, regex: toRegex(r.pattern) }))

const app = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost")
  console.log(`${req.method} ${pathname}`)

  try {
    const allowed = new Set()
    for (const route of compiled) {
      const match = route.regex.exec(pathname)
      if (!match) continue
      allowed.add(route.method)
      if (req.method !== route.method) continue
      return route.handler(req, res, match.groups ?? {})
    }
    if (allowed.size) {
      const allow = [...allowed].sort().join(", ")
      return fail(res, 405, "METHOD_NOT_ALLOWED", `allowed: ${allow}`)
    }
    return fail(res, 404, "NOT_FOUND", "no such path")
  } catch (err) {
    console.error(err)
    return fail(res, 500, "INTERNAL", "internal error")
  }
})

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  app.listen(PORT, () => {
    console.log('server is running')
  })
}

export function start(port = PORT) {
  return new Promise(resolve => app.listen(port, () => resolve(app)))
}
