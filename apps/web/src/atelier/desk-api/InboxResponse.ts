import type { InboxRepo } from "./InboxRepo";
import type { NewsEvent } from "./NewsEvent";
import type { T3State } from "./T3State";

/**
 * `GET /api/inbox`.
 */
export type InboxResponse = {
  repos: Array<InboxRepo>;
  t3: T3State;
  /**
   * Plans proposed and merged lately, newest first, in every
   * repository.
   */
  news: Array<NewsEvent>;
};
