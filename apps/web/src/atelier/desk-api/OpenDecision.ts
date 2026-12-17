/**
 * A decision someone owes before the item can move (core's `OpenDecision`).
 */
export type OpenDecision = {
  by: "human" | "lead" | "reviewer";
  kind: string;
  finding?: string;
  message: string;
};
