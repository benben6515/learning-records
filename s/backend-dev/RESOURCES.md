# Backend Dev (Node + TypeScript) Resources

## Knowledge

- [Course: Full Stack Open (University of Helsinki)](https://fullstackopen.com/en/)
  Free, university-grade, regularly updated. Part 3 (server with NodeJS & Express), Part 4 (testing, user administration), later parts cover TypeScript, CI/CD. Use as: the spine course — read parts alongside our lessons for systematic depth.
- [Official: Node.js Learn guides](https://nodejs.org/en/learn)
  Primary source from the runtime itself — event loop, streams, HTTP servers, ES modules. Use for: anything about how Node actually works.
- [Official: Node.js API docs — `http` module](https://nodejs.org/api/http.html)
  Canonical reference for `createServer`, `IncomingMessage`, `ServerResponse`. Use for: exact behaviour of the objects inside the server callback.
- [Guide: The Node.js Event Loop, Timers, and process.nextTick (official)](https://nodejs.org/learn/asynchronous-work/event-loop-timers-and-nexttick)
  Canonical word on loop phases, microtasks, `setImmediate` vs `nextTick`. Use for: event-loop ordering questions beyond the basics.
- [Talk: "What the heck is the event loop anyway?" — Philip Roberts, JSConf EU](https://www.youtube.com/watch?v=8aGhZQkoFbQ)
  The classic 26-minute visual explainer (call stack / queue / loop, live-demoed). Use for: making the model click — same loop in Node and the browser.
- [Reference: MDN — HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP)
  The canonical HTTP reference (messages, methods, status codes, headers). Start with [An overview of HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview). Use for: every HTTP question, ever.
- [Curriculum: The Odin Project — NodeJS course](https://www.theodinproject.com/paths/full-stack-javascript/courses/nodejs)
  Free, open-source, project-driven. Use as: an alternative source of exercises and a second explanation when a concept doesn't click.
- [Map: roadmap.sh — Backend Developer](https://roadmap.sh/backend)
  Community-maintained topic map. Use for: orientation ("where am I?"), never as a lesson source.
- [Docs: Express](https://expressjs.com/)
  The framework we'll dissect and eventually adopt. Use for: checking what Express adds on top of raw Node (routing, middleware, res.json…).
- [Docs: The Twelve-Factor App — Config (III)](https://12factor.net/config)
  The classic statement of why config lives in the environment, not the code. Use for: the principle behind L09's env-var rule; the other eleven factors map onto lessons already lived.
- [Docs: Render — Deploy a Node/Express service](https://render.com/docs/deploy-node-express-app)
  The capstone's deployment target (free tier: web service + Postgres). Use for: dashboard mechanics, health check path, env vars, free-tier limits (30-day free PG expiry, 15-min sleep).
- [Docs: Fly.io](https://fly.io/docs/)
  The pay-as-you-go alternative (credit card required, no free tier since 2024-10). Use for: when the learner outgrows free tiers or wants CLI-first deploys.
- [Docs: pg-boss](https://pgboss.io/)
  Postgres-backed job queue for Node — the L11 hand-built design, packaged (SKIP LOCKED claiming, retries, expiry, cron). Use for: graduating from the hand-built queue without leaving Postgres.
- [Docs: BullMQ](https://docs.bullmq.io/)
  Redis-backed queue for Node. Use for: the two-processes / high-throughput graduation path; the vocabulary (queues, jobs, workers, retries) matches L11.
- [Official: Node.js API docs — `process`](https://nodejs.org/api/process.html#event-unhandledrejection)
  The runtime's own word on `unhandledRejection` and `--unhandled-rejections` (default `throw`): an unowned rejection is raised as an uncaught exception. Use for: every "why did my process just exit" question (L12's error net and worker faults).
- [Official: Node.js API docs — `http` server shutdown](https://nodejs.org/api/http.html#serverclosecallback)
  `server.close()`, `closeIdleConnections()`, `closeAllConnections()`. Use for: graceful shutdown (L12's deploy signal).
- [Docs: node-postgres — Pool events](https://node-postgres.com/apis/pool)
  The pool's `error` event for idle clients, and why it needs a listener. Use for: any `pg.Pool` setup (L12's database-restart fault).
- [Docs: Render — Zero-downtime deploys](https://render.com/docs/zero-downtime-deploys)
  How a deploy replaces a process: `SIGTERM`, then a shutdown delay (default 30 s), then `SIGKILL`. Use for: deploy-time shutdown behavior on Render.
- [Docs: Cloud Run — Container contract](https://cloud.google.com/run/docs/container-contract)
  Port binding, CPU allocation, and the `SIGTERM` → 10 s → `SIGKILL` sequence. Use for: the Cloud Run deployment path.
- [Reference: MDN — Cross-Origin Resource Sharing (CORS)](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
  The same-origin policy, the preflight, and which requests are "simple". Use for: every "Failed to fetch" in a browser (L13).
- [Reference: MDN — Set-Cookie, the SameSite attribute](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie)
  The three SameSite values and what each stops. Use for: deciding whether a frontend and an API share a site.
- [Guide: OWASP — Blocking Brute Force Attacks](https://owasp.org/www-community/controls/Blocking_Brute_Force_Attacks)
  Per-account and per-address counters, lockouts and their trade-offs. Use for: the upgrade path from L13's single per-email limit.

## Wisdom (Communities)

- [r/node](https://www.reddit.com/r/node/)
  Active, moderately-well-moderated Node community. Use for: API-design sanity checks, library picking, "is this production-grade?" questions.
- [Node.js community channels (official)](https://nodejs.org/en/get-involved/)
  Gateway to the OpenJS Foundation Slack, GitHub discussions, and events. Use for: core-level questions and staying current on the runtime.
- [The Odin Project Discord](https://discord.gg/theodinproject) (linked from their site)
  Large beginner-friendly full-stack community with code-review channels. Use for: project feedback from humans.

## Gaps

- PostgreSQL deep resources (schema design, indexes, transactions) — partially filled by L06 (pg docs, postgres-first-aid); deeper index/EXPLAIN material when queries get slow.
- Auth deep-dive (OWASP Authentication Cheat Sheet, session vs JWT essays) — add at the auth unit.
- ~~Deployment target for the capstone~~ — decided 2026-10: Render free tier (no card, free PG + web service); Fly.io PAYG documented as alternative; VPS (systemd + Caddy) stays open as an optional lesson.
- TypeScript-backend-specific resources (tsconfig for servers, tsx/node --strip-types workflows) — verify current best practice when the TypeScript-port lesson ships.
- HTTP hardening (body-size limits, request timeouts, rate limiting, CORS with cookie sessions) — CORS, rate limiting and the body limit shipped in L13; request timeouts are still open, and the OWASP sheet above is the reference for real rate limiting.
