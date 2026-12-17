import type { Agent } from "./Agent";
import type { DoneWhen } from "./DoneWhen";
import type { FetchMark } from "./FetchMark";
import type { ItemRow } from "./ItemRow";
import type { PrMark } from "./PrMark";
import type { Question } from "./Question";
import type { ReadFrom } from "./ReadFrom";
import type { ReadyMark } from "./ReadyMark";
import type { ResponseLine } from "./ResponseLine";
import type { Review } from "./Review";
import type { T3State } from "./T3State";

/**
 * `GET /api/repos/{repo}/items/{id}`.
 */
export type ItemPage = {
  commit: string;
  row: ItemRow;
  mission: string | null;
  blocked_by: Array<string>;
  implementers: Array<string>;
  ready: ReadyMark | null;
  trivial: string | null;
  caused_by: string | null;
  created_at: string;
  read_from: ReadFrom;
  body: string;
  goal: string | null;
  scope: string | null;
  report: string | null;
  done_when: Array<DoneWhen>;
  /**
   * Its Decisions section, from before `escalate` was removed.
   */
  decisions: Array<Question>;
  responses: Array<ResponseLine>;
  reviews: Array<Review>;
  /**
   * For a done item, its deferred findings nobody has settled, by name.
   */
  unsettled: Array<string>;
  /**
   * Its implementers, the reviewers of its reviews and the deciders of
   * its answers.
   */
  threads: Array<Agent>;
  t3: T3State;
  fetched: FetchMark;
  /**
   * The pull request of its branch, where the forge's last list has
   * one; `null` for an item with no branch or none found.
   */
  pull_request: PrMark | null;
  /**
   * Whether the Desk can record the human's answer from the page: the item
   * waits on them and the Desk can publish to the forge (atelier-r56m).
   */
  can_answer: boolean;
};
