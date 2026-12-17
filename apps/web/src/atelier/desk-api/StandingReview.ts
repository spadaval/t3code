import type { Verdict } from "./Verdict";

/**
 * A review of the round a plan change's merge is judged on.
 */
export type StandingReview = {
  name: string;
  reviewer: string | null;
  verdict: Verdict | null;
  /**
   * Why its verdict does not count toward the merge; `null` when it
   * does.
   */
  not_counted: string | null;
};
