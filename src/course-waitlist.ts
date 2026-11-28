type InvalidRequest = "invalid_id" | "unknown_learner";

export type EnrollResult = {
  readonly status: InvalidRequest | "prerequisite_not_met" | "already_enrolled"
    | "already_waitlisted" | "enrolled" | "waitlisted";
};

export type DropResult =
  | { readonly status: InvalidRequest | "not_enrolled" }
  | { readonly status: "dropped"; readonly promotedLearnerId: string | null };

export interface OfferingSnapshot {
  readonly capacity: number;
  readonly availableSeats: number;
  readonly enrolled: readonly string[];
  readonly waitlist: readonly string[];
}

function isLearnerId(id: unknown): id is string {
  return typeof id === "string" && id.length > 0 && id === id.trim();
}

export class CourseWaitlist {
  readonly #capacity: number;
  readonly #completedFoundations: ReadonlyMap<string, boolean>;
  readonly #enrolled = new Set<string>();
  readonly #waiting = new Set<string>();

  constructor(capacity: number, completedFoundations: ReadonlyMap<string, boolean>) {
    if (!Number.isSafeInteger(capacity) || capacity < 1) {
      throw new RangeError("Capacity must be a positive safe integer.");
    }
    this.#capacity = capacity;
    this.#completedFoundations = completedFoundations;
  }

  enroll(id: unknown): EnrollResult {
    if (!isLearnerId(id)) return { status: "invalid_id" };
    if (this.#enrolled.has(id)) return { status: "already_enrolled" };
    if (this.#waiting.has(id)) return { status: "already_waitlisted" };

    const completed = this.#completedFoundations.get(id);
    if (completed === undefined) return { status: "unknown_learner" };
    if (!completed) return { status: "prerequisite_not_met" };

    if (this.#enrolled.size < this.#capacity) {
      this.#enrolled.add(id);
      return { status: "enrolled" };
    }
    this.#waiting.add(id);
    return { status: "waitlisted" };
  }

  drop(id: unknown): DropResult {
    if (!isLearnerId(id)) return { status: "invalid_id" };
    if (!this.#enrolled.delete(id)) {
      return { status: this.#completedFoundations.has(id) ? "not_enrolled" : "unknown_learner" };
    }

    // Set iteration is arrival order. Only consume entries reached for this seat.
    for (const waitingId of this.#waiting) {
      this.#waiting.delete(waitingId);
      if (this.#completedFoundations.get(waitingId) === true) {
        this.#enrolled.add(waitingId);
        return { status: "dropped", promotedLearnerId: waitingId };
      }
    }
    return { status: "dropped", promotedLearnerId: null };
  }

  snapshot(): OfferingSnapshot {
    return {
      capacity: this.#capacity,
      availableSeats: this.#capacity - this.#enrolled.size,
      enrolled: [...this.#enrolled],
      waitlist: [...this.#waiting],
    };
  }
}
