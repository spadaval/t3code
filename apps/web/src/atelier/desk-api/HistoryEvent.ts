import type { EventKind } from "./EventKind";
import type { HoldKind } from "./HoldKind";

/**
 * One step in the records' history, as a commit's subject names it.
 */
export type HistoryEvent = {
  commit: string;
  /**
   * The commit's committer time, as RFC 3339.
   */
  at: string;
  kind: EventKind;
  id: string;
  /**
   * Whether the repository holds the ID as an item or a mission; `null`
   * where it holds neither.
   */
  record: HoldKind | null;
  /**
   * The record's title, where the repository holds the ID.
   */
  title: string | null;
  /**
   * A review's round, for `plan_review` and `review`.
   */
  round: number | null;
  /**
   * A review's verdict as the subject words it, such as `approved` or
   * `changes requested`.
   */
  verdict: string | null;
  subject: string;
};
