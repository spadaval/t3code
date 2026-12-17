import type { DeclinedFinding } from "./DeclinedFinding";
import type { FindingMark } from "./FindingMark";
import type { Condition } from "./Condition";
import type { GoAheadMark } from "./GoAheadMark";
import type { StandingReview } from "./StandingReview";

/**
 * Where the review of one change to a mission's plan stands for its
 * merge, as `atelier merge` judges it: a proposed plan needs two
 * independent verdicts on its first round, an amendment of an agreed
 * plan one, and each needs the planner's answer to every fix-now finding
 * of that round. A later round advises and changes none of it.
 */
export type PlanStanding = {
  /**
   * The ref the change was read from: the branch, or
   * `<remote>/<branch>`.
   */
  branch: string;
  /**
   * Whether it amends an agreed mission, rather than proposes one.
   */
  amendment: boolean;
  /**
   * The round its merge is judged on: a proposal's first, an
   * amendment's own.
   */
  round: number;
  /**
   * That round's reviews, each with whether its verdict counts.
   */
  reviews: Array<StandingReview>;
  /**
   * How many of them count, and how many the merge needs.
   */
  counted: number;
  required: number;
  /**
   * How many of that round's fix-now findings the planner answered
   * `fixed in <commit>`.
   */
  fixed: number;
  /**
   * Those the planner declined, each with the reason.
   */
  declined: Array<DeclinedFinding>;
  /**
   * Those with no answer yet, which hold the merge.
   */
  unanswered: Array<FindingMark>;
  /**
   * What of the plan changed since the first review that counts. It
   * needs no new review.
   */
  changed: Array<string>;
  /**
   * Whether `merge` would find its reviews and answers complete. CI
   * and the merge checks are judged by `merge` alone.
   */
  ready: boolean;
  /**
   * Why `merge` refuses the change where it is, whatever its reviews
   * and answers: it is on an item's branch, which changes no plan.
   * `ready` is then false.
   */
  refused?: string;
  /**
   * The branch's tip the standing was read at: the plan commit a go-ahead
   * given from the page covers (atelier-c63p).
   */
  head: string;
  /**
   * The human's go-ahead, which a plan needs before it merges.
   */
  go_ahead: GoAheadMark;
  /**
   * Each requirement still outstanding, each naming who resolves it; the
   * go-ahead's is the human's decision.
   */
  requirements: Array<Condition>;
};
