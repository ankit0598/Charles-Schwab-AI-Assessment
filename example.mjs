import { CourseWaitlist } from "./src/course-waitlist.ts";

const completed = new Map([["A", true], ["B", true], ["C", true], ["D", true]]);
const course = new CourseWaitlist(1, completed);
for (const id of completed.keys()) {
  console.log(`enroll ${id}:`, course.enroll(id).status);
}

completed.set("B", false);
console.log("B no longer meets the prerequisite.");
console.log("drop A:", course.drop("A"));
console.log("drop A again:", course.drop("A"));
console.log("offering:", course.snapshot());
