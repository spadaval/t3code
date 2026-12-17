import type { FetchMark } from "./FetchMark";
import type { MissionRow } from "./MissionRow";

/**
 * `GET /api/repos/{repo}/missions`.
 */
export type MissionsResponse = {
  /**
   * The base's tip it was read at.
   */
  commit: string;
  missions: Array<MissionRow>;
  /**
   * The open items in no mission (finished ones with `?done=true`).
   */
  loose: number;
  fetched: FetchMark;
};
