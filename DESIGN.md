# One-offering waitlist: design

## Boundary and data

`CourseWaitlist` owns enrollment for **one offering**. Its constructor takes a
positive safe-integer capacity (otherwise `RangeError`) and a trusted, in-memory
`ReadonlyMap<string, boolean>` of learner records. A key is a known learner ID;
its value says whether the learner has completed **Foundations**. `false`
means known but ineligible, not unknown. The caller owns those records and
can update completion **between** commands; learners do not self-report it
in an enrollment request. No prerequisite editor or policy engine is needed.

IDs are case-sensitive, nonempty strings with no leading or trailing
whitespace. Invalid IDs are rejected, not silently normalized. A learner may
hold only one *active* place, but may apply again after leaving.

| Operation | Contract |
| --- | --- |
| `enroll(id)` | Malformed ID: `invalid_id`. Return `already_enrolled` or `already_waitlisted` for an existing place without changing it. Otherwise return `unknown_learner` for no record or `prerequisite_not_met` for incomplete Foundations. Admit an eligible learner (`enrolled`) if a seat is free; otherwise append them (`waitlisted`). |
| `drop(id)` | Malformed ID: `invalid_id`. Without an enrollment, return `unknown_learner` for no record or `not_enrolled` for a known learner, even one who is waiting. Do not cancel their queue entry. On success return `{ status: "dropped", promotedLearnerId: idOrNull }` after processing promotion. |
| `snapshot()` | Return `capacity`, `availableSeats`, `enrolled` IDs and FIFO `waitlist` IDs. Arrays are detached copies; callers cannot mutate the offering through them. Only waitlist order has scheduling significance. |

Other than a successful drop, commands return `{ status }`. Invalid requests,
denials and duplicates do not mutate enrollment or the queue.

## Promotion and invariants

A successful drop removes exactly one enrollment and scans from the front.
**Remove** each examined learner who no longer qualifies; do not retain them
or move them to the back. Promote the first learner who still qualifies, then
stop without touching the rest of the queue. An exhausted queue leaves the
seat open. A removed learner can reapply at their new arrival position.
Prerequisite changes do not evict already-enrolled learners or trigger a
background sweep.

- Use a set of enrolled IDs and an insertion-ordered set of waiting IDs.
  At all command boundaries these sets are disjoint, with no duplicates.
- `0 <= enrolled.size <= capacity`; free seats are always
  `capacity - enrolled.size`, not a separately updated counter.
- A nonempty queue implies a full offering: a newly opened seat is offered to
  the queue before another enrollment can claim it. Ties are resolved by
  command execution order, not by timestamps.

**Worked example (capacity 1):** A enrolls, then B, C and D wait in that order.
If A drops, B is promoted and `[C, D]` remain. If B loses Foundations *before*
the drop, C is promoted and `[D]` remains. A repeated drop by A changes nothing.

## Execution and limits

Each command is synchronous on one JavaScript thread, operating on ordinary
in-memory collections with no I/O, callbacks or `await` between release and
promotion. There is no shared persistence or concurrent request handler in
this fallback; a promise-based race test would not exercise locking. Lookups
and insertions use sets/maps; promotion scans only the entries it consumes.
The worst case is a linear scan if everyone waiting has become ineligible.

There is no durability across restarts, cross-process coordination, or durable
request ID for distinguishing an old drop retry from a new enrollment cycle.
If this boundary is moved to multiple writers, enrollment and drop/promotion
must share a transaction or offering-level lock. No such infrastructure,
HTTP API, frontend, catalog or waitlist-cancellation feature is part of this slice.
