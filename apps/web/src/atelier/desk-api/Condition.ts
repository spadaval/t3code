import type { Resolver } from "./Resolver";

/**
 * A condition that does not hold (core's `Condition`): its kind, who
 * resolves it, whether it is a decision rather than work, and core's words.
 */
export type Condition = {
  kind: string;
  resolver: Resolver;
  decision: boolean;
  message: string;
  /**
   * Why an operation refuses, for a `refused` condition (core's `Reason`).
   */
  reason?: string;
};
