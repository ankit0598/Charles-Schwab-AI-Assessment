# Course waitlist

A headless TypeScript service for one course offering. Learners who have
completed **Foundations** can enroll or, if all seats are taken, join the FIFO
waitlist. Dropping a seat promotes the earliest learner who still qualifies.
An ineligible learner is removed when reached and can reapply later.

## Run it

Use Node.js **22.18 or newer** with npm. From this directory:

```sh
npm ci
npm run build
npm test
npm run demo
```

`npm test` builds and type-checks the service and tests before running Node's
built-in test runner. `npm run demo` runs the [worked example](./example.mjs).
It enrolls A, queues B/C/D, then revokes B's prerequisite. Dropping A promotes
C; dropping A again returns `not_enrolled`. The final roster is `[C]`, the
waitlist is `[D]`, and there are zero available seats.

## Review the submission

- [Service](./src/course-waitlist.ts): `enroll(id)`, `drop(id)` and `snapshot()`.
- [Acceptance tests](./test/course-waitlist.test.ts): capacity, duplicate
  requests, FIFO order, eligibility changes, invalid IDs and repeated drops.
- [Design and tradeoffs](./DESIGN.md): result contract, invariants, prerequisite
  rule, and which queue entries are removed during promotion.
- [AI use and verification](./AI-USAGE.md): prompts, decisions, test results
  and evidence that the suite detects reversed promotion order.

No starter was present, so this uses the assessment's in-memory fallback.
There is no Angular frontend, database, network listener or deployment step.
State lasts for the lifetime of one service instance; it is not shared across
processes and will not survive a restart.
