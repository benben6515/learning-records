# L11 drill complete; L12 capstone shipped; L11 text corrected

User completed the L11 drill (commit `fd35f04`, 2026-11-24). **L12 shipped (2026-11-26, EN+TW; reference `production-first-aid` EN+TW).** Lesson 11 was corrected the same day: it had promised a durability that its own worker did not deliver.

**L11 drill — evidence in the working tree:**
- `utils/migrations/0005_jobs.sql`: the jobs table as the lesson's skeleton (IDENTITY id, JSONB payload, CHECK lifecycle).
- `server7.mjs`: in-process worker — `tick()` claims with `FOR UPDATE SKIP LOCKED`, a `handlers` map, a 500 ms idle poll; `register` enqueues `welcome_email`; `POST /exports`; `GET /jobs/:id` with 401/403/404.
- `export-test.mjs`: walks the contract by hand — no-auth 401, export, poll to `done`, stranger 403.
- Not evidenced: both stretch items (a second worker; one transaction for the two INSERTs).

**Review of that code — every finding reproduced on a scratch copy before it went into a lesson:**
1. **One request kills the server.** The dispatch line reads `return route.handler(...)` — no `await` — in every server file since server3. L03's listing had the `await`; the word never reached the practice code. Handlers are `async`, so a rejection never reaches the error net. `curl -X DELETE /notes/99999999999999999999` with no cookie: `curl: (52) Empty reply from server`, exit code 1.
2. **PUT and DELETE have no guard.** No session check, no ownership check; their error codes never matched the L04 contract (`"validation"`). Same root as L08's finding: surface with no test.
3. **A database restart kills the server.** No `pool.on("error")`, and the worker's `tick()` sits outside any `try`. Reproduced with `docker restart` on a throwaway container: `throw er; // Unhandled 'error' event`, exit code 1.
4. **A job killed while `running` is orphaned.** Still `running` 16 s after restart — and forever, by construction: the claim only looks for `pending`.
5. **`npm test` was red.** 5 of 8 passing with the dev server off: the worker's unhandled rejection after `pool.end()` in teardown, plus `export-test.mjs` and `flow-test.mjs`, which match Node's `*-test.mjs` pattern and call the dev server.
6. **Contract drift.** `POST /exports` answered `200`; `register` left a ghost account when the job INSERT failed — on the unmodified build the process dies (finding 1); with the error net fixed it answers `500`, then `409` on retry.
7. **Measured and left open.** A 64 MB request body took the process from ~60 MB to ~330 MB — `readBody` has no limit.

**Corrections to Lesson 11** (lessons and reference cards, EN+TW): a restart rescues `pending` rows, not `running` ones; the hand-built worker retries "by hand", not "yes"; the awaited email adds ~4 s to the integration test (two registrations reach it), not ~6 s. The worker listing itself is unchanged — a callout now names both of its faults and points to L12.

**How L12 was built.** Each fix was written in a scratch copy of `practice/` against a scratch database, then probed before and after. After: the odd request answers `500` and the process survives; strangers get `401`/`403`; a database restart is survivable (`503` during, `200` after, queue resumes); `kill -9` mid-job → `done` on attempt 2, about 11 s after boot; `SIGTERM` mid-job → the job finishes, exit code 0 in about a second; 9 of 9 tests green in about 4 s. No practice file was modified.

**Outstanding:** the L12 drill (the learner's to run); public deployment; three lessons left open on purpose — a TypeScript port of server7, the middleware refactor, and "your API meets a browser" (CORS, rate limits, body limits).

**L13 shipped (2026-11-26, EN+TW; reference `browser-first-aid` EN+TW).** Authored before the L12 drill was run, so it starts from the finished L12 server and says so. Each observation was made in a real Chromium against a scratch copy before it was written down: the CORS refusal and the withheld `401`, the preflight `OPTIONS` request and its headers, the same-site/cross-site cookie boundary, the thirty unanswered passwords, the 64 MB body. The fixes were built in the same scratch copy: 12 of 12 tests green in about 4 s; `413` in about 8 ms with memory flat.
