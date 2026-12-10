import test from 'node:test'
import assert from 'node:assert/strict'
import { pool } from '../utils/db.mjs'

process.env.EMAIL_MS = '0'
const { start, stopWorker } = await import('../server7.mjs')

let app, base

const api = (path, opts = {}) => fetch(base + path, opts)

const send = (method, path, body, cookie) =>
  api(path, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(cookie ? { cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const signUp = async (name) => {
  const email = `${name}${Date.now()}@x.dev`
  await send('POST', '/auth/register', { email, password: 'p' })
  const res = await send('POST', '/auth/login', { email, password: 'p' })
  return res.headers.getSetCookie()[0].split(';')[0]
}

const jobRow = (id) => pool.query('SELECT status, attempts FROM jobs WHERE id = $1', [id]).then((r) => r.rows[0])

const stale = (attempts) =>
  pool
    .query(
      `INSERT INTO jobs (type, payload, status, started_at, attempts)
  VALUES ('export_notes', $1, 'running', now() - interval '1 minute', $2) RETURNING id`,
      [JSON.stringify({ userId: 1 }), attempts],
    )
    .then((r) => r.rows[0].id)

const until = async (id, status) => {
  for (let i = 0; i < 80; i++) {
    const row = await jobRow(id)
    if (row.status === status) return row
    await new Promise((r) => setTimeout(r, 100))
  }
  return jobRow(id)
}

test('a handler that throws answers 500 - and the server is still there', async () => {
  app = await start(0)
  base = `http://localhost:${app.address().port}`
  const cookie = await signUp('net')

  const odd = await api('/notes/99999999999999999999', { headers: { cookie } })
  assert.equal(odd.status, 500)
  assert.equal((await odd.json()).error.code, 'INTERNAL')

  const anon = await api('/notes/99999999999999999999', { method: 'DELETE' })
  assert.equal(anon.status, 401)

  assert.equal((await api('/health')).status, 200)
})

test('PUT and DELETE /notes/:id belong to the woner', async () => {
  const owner = await signUp('owner')
  const stranger = await signUp('stranger')
  const id = 100000 + (Date.now() % 100000)
  const path = `/notes/${id}`

  const created = await send('PUT', path, { title: 'mine' }, owner)
  assert.equal(created.status, 201)
  assert.ok(created.headers.get('location'))

  const again = await send('PUT', path, { title: 'still mine' }, owner)
  assert.equal(again.status, 200)

  const asOwner = { method: 'DELETE', headers: { cookie: owner } }
  const asStranger = { method: 'DELETE', headers: { cookie: stranger } }

  assert.equal((await send('PUT', path, { title: 'hijack' })).status, 401)
  assert.equal((await api(path, { method: 'DELETE' })).status, 401)

  // a stranger, fully logged in
  assert.equal((await send('PUT', path, { title: 'hijack' }, stranger)).status, 403)
  assert.equal((await api(path, asStranger)).status, 403)
  const mine = await api(path, { headers: { cookie: owner } })
  assert.equal((await mine.json()).title, 'still mine')

  // the CHECK constraint is a 400, the same as POST (L06)
  const tooLong = await send('PUT', path, { title: 'x'.repeat(300) }, owner)
  assert.equal(tooLong.status, 400)

  assert.equal((await api(path, asOwner)).status, 204)
  assert.equal((await api(path, asOwner)).status, 404)
})

test('POST /exports answers 202; the job finishes; strangers get 403', async () => {
  const owner = await signUp('jobs')
  const stranger = await signUp('jobs2')

  assert.equal((await send('POST', '/exports', {})).status, 401)
  const res = await send('POST', '/exports', {}, owner)
  assert.equal(res.status, 202)
  const location = res.headers.get('location')
  assert.ok(location)

  assert.equal((await api(location, { headers: { cookie: stranger } })).status, 403)
  const done = await until(location.split('/').pop(), 'done')

  assert.equal(done.status, 'done')
  assert.equal(done.attempts, 1)
})

test('an abandoned job is picked up again; one out of attempts is given up', async () => {
  const done = await until(await stale(0), 'done')
  assert.equal(done.status, 'done')
  assert.equal(done.attempts, 1)

  const failed = await until(await stale(3), 'failed')
  assert.equal(failed.status, 'failed')
  assert.equal(failed.attempts, 4)
})

test.after(async () => {
  await stopWorker()
  app?.closeAllConnections()
  await app?.close()
  await pool.end()
})
