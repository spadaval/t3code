import type { Role } from "./Role";
import type { ThreadMark } from "./ThreadMark";

/**
 * An identity a record names, in one role, and the live thread it is
 * when T3 Code lists it as one.
 */
export type Agent = {
  /**
   * Whole, as the record holds it.
   */
  identity: string;
  role: Role;
  /**
   * On a mission's page, the item it is on; `null` for the mission's
   * own lead and plan reviewers, and on an item's page.
   */
  item: string | null;
  /**
   * `null` when the identity is no live thread of T3 Code's, or T3
   * Code has not been reached: then the page shows the identity as
   * text.
   */
  thread: ThreadMark | null;
};
