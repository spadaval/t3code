import type { FetchMark } from "./FetchMark";
import type { LiveThread } from "./LiveThread";
import type { MissionRow } from "./MissionRow";
import type { NeedsHuman } from "./NeedsHuman";

export type InboxRepo = {
  repo: string;
  commit: string | null;
  error: string | null;
  /**
   * As `list --needs-human` groups them: by mission, then those in none.
   */
  needs_human: Array<NeedsHuman>;
  /**
   * Plans under review, which they may stop.
   */
  proposed: Array<MissionRow>;
  fetched: FetchMark;
  /**
   * T3 Code's live threads waiting on a person that hold something in
   * this repository's records, with only those holds.
   */
  threads: Array<LiveThread>;
};
