import type { Agent } from "./Agent";
import type { Status } from "./Status";

export type MotionItem = {
  id: string;
  title: string;
  status: Status;
  /**
   * What an approved item still needs to discharge its conditions.
   */
  approval_note?: string;
  mission: string | null;
  /**
   * The ref its record was read from.
   */
  branch: string | null;
  /**
   * The thread that holds it, with its live thread where T3 Code lists
   * one.
   */
  holder: Agent | null;
  /**
   * Who holds its review, while it is in review.
   */
  reviewer: Agent | null;
  /**
   * When its branch last had a commit, as RFC 3339.
   */
  changed_at: string | null;
};
