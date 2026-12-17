import type { Agent } from "./Agent";
import type { Document } from "./Document";
import type { FetchMark } from "./FetchMark";
import type { ItemRow } from "./ItemRow";
import type { MissionRow } from "./MissionRow";
import type { PlanStanding } from "./PlanStanding";
import type { PrMark } from "./PrMark";
import type { Review } from "./Review";
import type { RoundMark } from "./RoundMark";
import type { Section } from "./Section";
import type { T3State } from "./T3State";

/**
 * `GET /api/repos/{repo}/missions/{id}`.
 */
export type MissionPage = {
  commit: string;
  mission: MissionRow;
  /**
   * Why, Outcome, Success criteria, Scope, Authority and Result, those
   * it has.
   */
  sections: Array<Section>;
  dropped: string | null;
  /**
   * The commit its record and documents were read at: the base's tip,
   * or the tip of the branch it was read from.
   */
  read_at: string;
  /**
   * For a proposed plan, or one stopped on its branch, the pull request
   * of its branch, where there is one.
   */
  pull_request: PrMark | null;
  /**
   * The verdicts of its plan's current round, where it has reviews.
   */
  round: RoundMark | null;
  /**
   * For a stop not yet published, the branch that holds it.
   */
  stop_on: string | null;
  /**
   * Whether the Desk can stop it from this page: where the Desk can
   * publish to the forge, a proposed plan whose branch the forge has, or an
   * agreed mission.
   */
  can_stop: boolean;
  /**
   * For an open mission, the commands that stop it, run in a checkout
   * of the repository (atelier-yclc moves this into the Desk).
   */
  stop_commands: Array<string>;
  documents: Array<Document>;
  items: Array<ItemRow>;
  plan_reviews: Array<Review>;
  /**
   * Each unmerged change to its plan, with where its review stands for
   * the merge: the branch that proposes it, or, once it is agreed, each
   * branch that amends it.
   */
  plan_changes: Array<PlanStanding>;
  /**
   * Its lead, the reviewers of its plan reviews, and every agent of
   * each of its items, naming the item.
   */
  threads: Array<Agent>;
  t3: T3State;
  fetched: FetchMark;
  /**
   * Whether the Desk can record the human's go-ahead for this proposed plan
   * from the page: it can publish to the forge, and the plan's branch is
   * there (atelier-c63p).
   */
  can_authorize: boolean;
};
