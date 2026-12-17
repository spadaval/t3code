import type { RoundReview } from "./RoundReview";

/**
 * The verdicts of a plan's current round of review.
 */
export type RoundMark = { round: number; reviews: Array<RoundReview> };
