import type { FetchMark } from "./FetchMark";
import type { MissionAction } from "./MissionAction";
import type { PassedOverVersion } from "./PassedOverVersion";

/**
 * `GET /api/repos/{repo}/missions/{id}/history`: the actions on a mission
 * and its items, as `atelier log <id>` finds them in the records.
 */
export type MissionHistoryResponse = {
  /**
   * The base's tip it was read at.
   */
  commit: string;
  /**
   * Oldest first.
   */
  actions: Array<MissionAction>;
  /**
   * The versions of those records that do not read, which the history
   * passed over.
   */
  passed_over: Array<PassedOverVersion>;
  fetched: FetchMark;
};
