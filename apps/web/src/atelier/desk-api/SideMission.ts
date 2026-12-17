import type { SideItem } from "./SideItem";
import type { SideState } from "./SideState";
import type { SideThread } from "./SideThread";

export type SideMission = {
  id: string;
  title: string;
  state: SideState;
  /**
   * Its items that are done, and all of them.
   */
  done: number;
  total: number;
  /**
   * What waits on the human in it: its waiting items, and the threads
   * at work on it that T3 Code shows waiting.
   */
  waiting: number;
  /**
   * The threads on the mission itself: its lead, planners and plan
   * reviewers.
   */
  threads: Array<SideThread>;
  items: Array<SideItem>;
};
