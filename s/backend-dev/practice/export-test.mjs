// lesson 11 step 6: 202 + status endpoint
const BASE = `http://localhost:${process.env.PORT ?? 3322}`
let cookie = ""

async function step(name, fn, useCookie = true) {
  const res = await fn(useCookie)
  const sc = res.headers.get("set-cookie")
  if (sc) cookie = sc.split(";")[0]
  const text = res.status === 204 ? "" : await res.text()
  const loc = res.headers.get("location") ?? ""
  console.log(`${name.padEnd(18)} ${res.status}  ${loc.padEnd(10)} ${text.slice(0, 70)}`)
  return { res, text }
}

const post = (path, data) => (useCookie) => fetch(BASE + path, {
  method: "POST",
  headers: { "content-type": "application/json", ...(useCookie && cookie && { cookie }) },
  body: data ? JSON.stringify(data) : undefined,
})

const get = (path) => () => fetch(BASE + path, { headers: { cookie } })

const email = `exp-${Date.now()}@test.dev`
// true no-auth: no cookie exists yet
await step("exports no auth", post("/exports"), false)
await step("register", post("/auth/register", { email, password: "secret123" }))
await step("login", post("/auth/login", { email, password: "secret123" }))
const { res: created } = await step("POST /exports", post("/exports"))
const loc = created.headers.get("location")

// poll until done (handler sleeps 1s, worker polls every 500ms)
for (let i = 0; i < 10; i++) {
  const { text } = await step(`GET ${loc} #${i + 1}`, get(loc))
  const job = JSON.parse(text)
  if (job.status !== "pending" && job.status !== "running") break
  await new Promise(r => setTimeout(r, 500))
}

// 403: second user asks for first user's job
const email2 = `exp2-${Date.now()}@test.dev`
await step("register 2nd", post("/auth/register", { email: email2, password: "secret123" }))
await step("login 2nd", post("/auth/login", { email: email2, password: "secret123" }))
await step("other user's job", get(loc))
