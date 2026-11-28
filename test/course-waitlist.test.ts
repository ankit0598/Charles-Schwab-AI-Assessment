import assert from "node:assert/strict";
import { test } from "node:test";
import { CourseWaitlist } from "../src/course-waitlist.ts";

function fixture(capacity = 1) {
  const completed = new Map<string, boolean>([
    ["A", true], ["B", true], ["C", true], ["D", true], ["X", false],
  ]);
  return { course: new CourseWaitlist(capacity, completed), completed };
}

function expectState(course: CourseWaitlist, capacity: number, enrolled: string[], waitlist: string[]) {
  const actual = course.snapshot();
  assert.deepEqual({ ...actual, enrolled: [...actual.enrolled].sort() }, {
    capacity, availableSeats: capacity - enrolled.length, enrolled: [...enrolled].sort(), waitlist,
  });
}

test("available seats go to eligible learners without admitting the same learner twice", () => {
  const { course } = fixture(2);
  assert.deepEqual(course.enroll("A"), { status: "enrolled" });
  assert.deepEqual(course.enroll("A"), { status: "already_enrolled" });
  expectState(course, 2, ["A"], []);
  assert.deepEqual(course.enroll("B"), { status: "enrolled" });
  expectState(course, 2, ["A", "B"], []);
});

test("a known learner missing Foundations cannot enroll or waitlist", () => {
  const { course } = fixture();
  assert.deepEqual(course.enroll("X"), { status: "prerequisite_not_met" });
  expectState(course, 1, [], []);
  course.enroll("A");
  assert.deepEqual(course.enroll("X"), { status: "prerequisite_not_met" });
  expectState(course, 1, ["A"], []);
});

test("a full offering appends each eligible learner once without reordering duplicates", () => {
  const { course } = fixture();
  course.enroll("A");
  assert.deepEqual(course.enroll("B"), { status: "waitlisted" });
  assert.deepEqual(course.enroll("C"), { status: "waitlisted" });
  assert.deepEqual(course.enroll("B"), { status: "already_waitlisted" });
  assert.deepEqual(course.enroll("A"), { status: "already_enrolled" });
  expectState(course, 1, ["A"], ["B", "C"]);
});

test("FIFO promotion fills exactly one seat with the earliest waiting learner", () => {
  const { course } = fixture();
  for (const id of ["A", "B", "C", "D"]) course.enroll(id);
  assert.deepEqual(course.drop("A"), { status: "dropped", promotedLearnerId: "B" });
  expectState(course, 1, ["B"], ["C", "D"]);
  assert.deepEqual(course.drop("B"), { status: "dropped", promotedLearnerId: "C" });
  expectState(course, 1, ["C"], ["D"]);
});

test("a two-seat drop preserves other enrollments and leaves the unexamined queue alone", () => {
  const { course, completed } = fixture(2);
  completed.set("E", true);
  for (const id of ["A", "B", "D", "C", "E"]) course.enroll(id);
  completed.set("C", false);

  assert.deepEqual(course.drop("A"), { status: "dropped", promotedLearnerId: "D" });
  expectState(course, 2, ["B", "D"], ["C", "E"]);
  assert.deepEqual(course.drop("B"), { status: "dropped", promotedLearnerId: "E" });
  assert.deepEqual(course.drop("B"), { status: "not_enrolled" });
  expectState(course, 2, ["D", "E"], []);
});

test("promotion removes an ineligible head; a recovered learner rejoins at the tail", () => {
  const { course, completed } = fixture();
  for (const id of ["A", "B", "C", "D"]) course.enroll(id);
  completed.set("B", false);
  assert.deepEqual(course.enroll("B"), { status: "already_waitlisted" });
  expectState(course, 1, ["A"], ["B", "C", "D"]);
  assert.deepEqual(course.drop("A"), { status: "dropped", promotedLearnerId: "C" });
  expectState(course, 1, ["C"], ["D"]);
  assert.deepEqual(course.enroll("B"), { status: "prerequisite_not_met" });
  completed.set("B", true);
  assert.deepEqual(course.enroll("B"), { status: "waitlisted" });
  expectState(course, 1, ["C"], ["D", "B"]);
});

test("exhausting an ineligible queue leaves a reusable seat", () => {
  const { course, completed } = fixture();
  for (const id of ["A", "B", "C"]) course.enroll(id);
  completed.set("B", false);
  completed.set("C", false);
  assert.deepEqual(course.drop("A"), { status: "dropped", promotedLearnerId: null });
  expectState(course, 1, [], []);
  assert.deepEqual(course.enroll("D"), { status: "enrolled" });
  expectState(course, 1, ["D"], []);
});

test("invalid inputs, unknown learners and non-enrolled drops preserve the queue", () => {
  const { course } = fixture();
  for (const id of ["A", "B", "C"]) course.enroll(id);
  for (const id of [null, undefined, 7, "", "  ", " A", "A "]) {
    assert.deepEqual(course.enroll(id), { status: "invalid_id" });
    assert.deepEqual(course.drop(id), { status: "invalid_id" });
    expectState(course, 1, ["A"], ["B", "C"]);
  }
  assert.deepEqual(course.enroll("a"), { status: "unknown_learner" });
  assert.deepEqual(course.drop("a"), { status: "unknown_learner" });
  assert.deepEqual(course.drop("B"), { status: "not_enrolled" });
  assert.deepEqual(course.drop("D"), { status: "not_enrolled" });
  expectState(course, 1, ["A"], ["B", "C"]);
});

test("a repeated drop does not promote again; a former enrollee reapplies at the tail", () => {
  const { course } = fixture();
  for (const id of ["A", "B", "C"]) course.enroll(id);
  course.drop("A");
  assert.deepEqual(course.drop("A"), { status: "not_enrolled" });
  expectState(course, 1, ["B"], ["C"]);
  assert.deepEqual(course.enroll("A"), { status: "waitlisted" });
  expectState(course, 1, ["B"], ["C", "A"]);
});

test("eligibility loss does not evict an enrollee or prevent dropping an empty-queue seat", () => {
  const { course, completed } = fixture();
  course.enroll("A");
  completed.set("A", false);
  assert.deepEqual(course.enroll("A"), { status: "already_enrolled" });
  expectState(course, 1, ["A"], []);
  assert.deepEqual(course.drop("A"), { status: "dropped", promotedLearnerId: null });
  expectState(course, 1, [], []);
});

test("rejects capacities that cannot represent a positive whole number of seats", () => {
  for (const capacity of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => fixture(capacity), RangeError);
  }
});
