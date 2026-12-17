import type { Blocker } from "./Blocker";
import type { BranchMark } from "./BranchMark";
import type { Ended } from "./Ended";
import type { NextAction } from "./NextAction";
import type { OpenDecision } from "./OpenDecision";
import type { Priority } from "./Priority";
import type { Proposal } from "./Proposal";
import type { Status } from "./Status";

/**
 * An item in a mission, in the inbox, or at the top of its own page.
 */
export type ItemRow = {
  id: string;
  title: string;
  status: Status;
  /**
   * What an approved item still needs to discharge its conditions.
   */
  approval_note?: string;
  priority: Priority;
  labels: Array<string>;
  needs_human: boolean;
  startable: boolean;
  blockers: Array<Blocker>;
  /**
   * Its blockers that are not done.
   */
  waiting_on: Array<string>;
  holder: string | null;
  /**
   * Who holds this round's review, while it is in review.
   */
  reviewer: string | null;
  /**
   * For an open item, why it cannot start now.
   */
  cannot_start: Array<string>;
  /**
   * For a started item, what its holder's next action still lacks.
   */
  needs: Array<string>;
  branch: BranchMark | null;
  report_written: boolean;
  dropped: string | null;
  approved_at: string | null;
  /**
   * Someone holds it and has not finished (core's `isStarted`).
   */
  started: boolean;
  /**
   * A person's decision is open on it: labelled needs-human and not
   * finished (core's `Entry.waitsOnHuman`).
   */
  waits_on_human: boolean;
  /**
   * For a done item, how it ended (core's `Entry.ended`); null for any
   * other status.
   */
  ended: Ended | null;
  /**
   * The Desk's caller's next action on it, with its unmet conditions; null
   * when none is recommended, as while a person's decision is open.
   */
  next: NextAction | null;
  /**
   * The decisions owed on it, by whom (core's `Entry.decisions`).
   */
  decisions: Array<OpenDecision>;
  /**
   * For an item the base does not hold yet, the branch that proposes it
   * and why it cannot start until that branch merges.
   */
  proposal: Proposal | null;
};
