import type { Hold } from "./Hold";
import type { PullRequest } from "./PullRequest";

/**
 * One of T3 Code's live, unsettled threads.
 */
export type LiveThread = {
  /**
   * T3 Code's `threadId`, the identity records hold.
   */
  id: string;
  title: string;
  status: string;
  provider: string;
  model: string;
  parent: string | null;
  pull_requests: Array<PullRequest>;
  link: string | null;
  updated_at: string;
  /**
   * What its identity holds in the records of every repository served.
   */
  holds: Array<Hold>;
};
