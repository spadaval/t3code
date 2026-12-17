/**
 * What a commit subject says happened.
 */
export type EventKind =
  | "planned"
  | "plan_review"
  | "started"
  | "submitted"
  | "review"
  | "merged"
  | "readied"
  | "closed"
  | "dropped"
  | "led";
