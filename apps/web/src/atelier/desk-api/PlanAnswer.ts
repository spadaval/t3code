/**
 * A planner's answer to a fix-now finding of a plan review, as the
 * mission's `## Plan responses` holds it (`atelier respond`).
 */
export type PlanAnswer = { kind: "fixed"; commit: string } | { kind: "declined"; reason: string };
