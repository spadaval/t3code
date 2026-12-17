import type { Verdict } from "./Verdict";

export type RoundReview = {
  name: string;
  reviewer: string | null;
  model: string | null;
  /**
   * `null` while the review is not finished.
   */
  verdict: Verdict | null;
};
