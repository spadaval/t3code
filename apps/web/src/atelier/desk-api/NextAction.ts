import type { Condition } from "./Condition";

/**
 * The Desk's caller's next action on an item, with the conditions of that
 * action that do not hold (core's `Entry.next`).
 */
export type NextAction = { action: string; command: string; unmet: Array<Condition> };
