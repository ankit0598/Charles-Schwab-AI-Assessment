# AI prompt and use record

The user supplied the assessment and approved the plan. The AI assistant
proposed the design, wrote the implementation, tests and documentation, and
ran the checks below. These are observed execution results, **not** a claim
that the candidate independently wrote the tests or signed off on the code.
All examples use synthetic learner IDs.

## Prompts

**P1, planning:** The user opened with "plan this first in detailed i wanted
to create angular application." The accompanying brief is reproduced below
with line wrapping normalized.

<details>
<summary>Assessment included in P1</summary>

**Focused AI-Assisted Engineering Assessment: Course Waitlist**

**Objective**  
Complete one bounded course-registration feature with AI used as an engineering assistant. Demonstrate clear task decomposition, thoughtful review of AI output, and independent verification. This exercise is about a reliable service slice, not a complete registration platform.

**Problem Statement**  
Implement enrollment, dropping, and FIFO waitlist promotion for one course offering in the provided starter project. A learner may enroll only once. When the course is full, eligible learners join the waitlist. If a seat opens, promote the earliest eligible learner. Use the starter's data model; if none is provided, a small service or command-line prototype with an in-memory store is sufficient.

State the prerequisite and waitlist assumptions. In particular, define whether an ineligible learner is skipped or remains waiting, and apply that policy consistently.

**Acceptance Criteria**
1. Enrollment succeeds when capacity remains and the learner satisfies the stated prerequisite rule.
2. When full, an eligible learner joins the waitlist once; duplicate enrollment requests do not create duplicate records.
3. Dropping an enrolled learner opens a seat and promotes the earliest eligible waitlisted learner according to the documented eligibility policy.
4. An ineligible learner is not enrolled or promoted. The documented policy for skipping or retaining that learner is applied consistently.
5. Invalid requests and duplicate drops return clear results without corrupting enrollment, capacity, or waitlist state.
6. Tests cover available capacity, full capacity, duplicate requests, FIFO promotion, prerequisite failure, and invalid or repeated drops. If the starter uses concurrent requests, preserve its transaction or locking pattern and add a focused concurrency test where practical.
7. Use AI for at least one engineering activity. Record the prompts used, relevant AI response or summary, whether each suggestion was accepted, edited, or rejected, and how the resulting work was verified.

**Scope Boundaries**  
Implement only one offering's enrollment, drop, and waitlist-promotion slice; do not build the full registration product.

Do not add a frontend, course catalog, payments, identity integrations, multi-term registration, deployment, or a new database unless the starter project requires it.
Do not implement separate greenfield, brownfield, and ambiguous scenarios. Work in the supplied starter; otherwise use the minimal service or CLI fallback described above.
State the prerequisite and waitlist assumptions; do not build a configurable policy engine.

**Deliverables**  
Runnable code for the scoped feature and focused automated tests.
A design specification describing the service boundary, relevant data/API design, enrollment and capacity invariants, waitlist-promotion rule, concurrency or persistence approach, and key assumptions or tradeoffs. Keep it proportionate to this bounded feature.
An AI prompt and use record containing the prompts used, relevant response excerpts or summaries, how suggestions were accepted, edited, or rejected, and the files or decisions they informed. Include verification evidence for AI-assisted changes.
Brief setup and run instructions, including the commands used to execute the tests.
A concise summary of limitations or follow-up risks discovered within scope.

**Candidate Expectations**  
Start by understanding the supplied project and its existing interfaces, persistence, and test conventions. If no starter is supplied, use the minimal service or CLI fallback; do not build a frontend.
State the prerequisite and waitlist assumptions, including what happens when an ineligible learner reaches the front of the queue.
Use AI for at least one engineering activity, but independently review and verify any AI-generated suggestion before relying on it. Be candid about what AI contributed and what you changed or rejected.
Do not include credentials, secrets, or unnecessary sensitive data in prompts or submitted prompt records.
Prioritize correct capacity and queue behavior, focused tests, understandable changes, and evidence of independent review over feature count or extra infrastructure.
Submit the implementation and all listed deliverables together so the work can be run and reviewed.

</details>

**P2, implementation (verbatim):** "ok lets build this complete solution without missing anything."

## What was used and changed

| Prompt | AI response or suggestion | Disposition and reason | Files / verification |
| --- | --- | --- | --- |
| P1 | Use a headless service rather than scaffolding Angular. Store only one offering in memory. | **Accepted** in the approved plan. The workspace inspection found no starter (including hidden entries); the brief explicitly forbids adding a frontend here. | [Design](./DESIGN.md), [setup](./README.md); the demo runs without a browser or server. |
| P1 | Check Foundations at enrollment and again on promotion. Remove ineligible learners when reached. Repeated requests preserve position. | **Accepted.** This prevents an ineligible head from blocking a seat; learners not yet examined keep their place. | [Service](./src/course-waitlist.ts) and [tests](./test/course-waitlist.test.ts), including the all-ineligible queue and later reapplication. |
| P1/P2 | Use worked examples and compare the entire state after commands. | **Edited during AI implementation.** Compare enrolled IDs without requiring a particular ordering, but compare the queue in exact order. Add a two-seat trace with nonalphabetical arrivals and an ineligible learner behind the first eligible one; a one-seat FIFO example alone cannot prove that other enrollments survive. | [Tests](./test/course-waitlist.test.ts); the focused two-seat case and full suite passed. |
| P1/P2 | Deliberately reverse FIFO to verify the test catches the regression. | **Accepted with an edit:** mutate only the generated JavaScript, not the source. Rebuild to discard it. | Focused failure and recovery below. No mutated file is part of the submission. |

## Executed verification

Run on Windows with Node **26.13.1** and npm **11.20.0**. The following
observations came from commands, not from asking a model whether the code works.

| Check | Command / observation |
| --- | --- |
| Tests first | `node --test test/course-waitlist.test.ts` failed with `ERR_MODULE_NOT_FOUND` before the service existed. This confirms test discovery, not behavioral correctness. |
| Clean install and strict build | `npm ci` installed the locked dependencies; `npm run build` exited 0. |
| Verify the FIFO assertion | After building, changed the iteration in `dist/src/course-waitlist.js` from `this.#waiting` to `[...this.#waiting].reverse()`. Ran `node --test --test-name-pattern "FIFO promotion fills" dist/test/course-waitlist.test.js` **without rebuilding**. It exited 1: expected promoted learner **B**, actual **D**. |
| Restore and retest | `npm test` regenerated JavaScript from the original source: **11 passed, 0 failed**. Repeating the focused FIFO command then gave **1 passed, 0 failed**. |
| Check the public API outside the tests | `npm run demo` returned `dropped` with promoted learner C, then `not_enrolled` on A's retry. Final state: capacity 1, available 0, enrolled `[C]`, waiting `[D]`. |

## Submission scope and follow-up checks

| Follow-up prompt (summary) | Suggestion and disposition | Verification |
| --- | --- | --- |
| Rebuild the UI and separate admin and learner views. | **Excluded from this submission.** An optional local demo was explored; the assessment requires the headless service, not a frontend. | The submitted package and its run instructions have no frontend dependency. |
| Verify the acceptance criteria and identify adjustments before submission. | **Accepted:** verify the service independently of the optional demo and run the actual submission package. | In a clean extraction, `npm ci`, `npm test` (11 passed), and `npm run demo` succeeded. The packaged service and test files matched the workspace copies byte-for-byte. |
| Commit the work needed for the GitHub submission. | **Accepted:** include the service, tests, example, setup, design, and AI record as source files rather than uploading an archive. | From the submission directory, `node --test test/course-waitlist.test.ts` passed all 11 tests. `node example.mjs` ended with C enrolled, D waiting, and no open seats. |

**Candidate review:** No independent human prediction or verification result
was supplied. Before submitting, choose a new sequence, write down the expected
roster, queue and return values *before* running it, and compare them against
the public service. Record the command, observed outcome and any change you
made here. The automated checks above are evidence for review, not a substitute
for this personal step.
