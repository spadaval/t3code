import type { Now } from "./Now";
import type { Outcome } from "./Outcome";
import type { PlanAnswer } from "./PlanAnswer";
import type { Recommendation } from "./Recommendation";
import type { Settlement } from "./Settlement";

export type FindingRow = {
  name: string;
  title: string;
  recommendation: Recommendation;
  was: string | null;
  now: Now | null;
  decided: Outcome | null;
  settlement: Settlement | null;
  text: string | null;
  /**
   * A fix-now finding nothing has closed: no later round, no fix its
   * merge accepted, and, in a plan review, no answer of the planner's.
   */
  open: boolean;
  /**
   * The fix commit accepted at merge under a conditional approval.
   */
  discharged_in?: string;
  /**
   * In a plan review, the planner's answer to it, which closes it.
   */
  answer?: PlanAnswer;
  deferred: boolean;
};
