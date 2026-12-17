import type { FindingRow } from "./FindingRow";
import type { Verdict } from "./Verdict";

/**
 * A review of an item, or of a mission's plan.
 */
export type Review = {
  name: string;
  round: number;
  commit: string;
  reviewers: Array<string>;
  model: string | null;
  verdict: Verdict | null;
  created_at: string;
  findings: Array<FindingRow>;
  /**
   * Plan paths changed since review, or branch paths changed since the
   * item's effective approval, excluding clean base merges and its own
   * records. Null when inapplicable or the comparison is unavailable.
   */
  changed_since: Array<string> | null;
  /**
   * Paths without a clean merge baseline in an item comparison.
   */
  comparison_conflicts?: Array<string>;
  /**
   * Why the approving item review could not be compared.
   */
  comparison_error?: string;
};
