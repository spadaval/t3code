import type { FetchMark } from "./FetchMark";
import type { ItemRow } from "./ItemRow";
import type { MotionItem } from "./MotionItem";
import type { MotionMission } from "./MotionMission";

export type MotionRepo = {
  repo: string;
  commit: string | null;
  error: string | null;
  fetched: FetchMark;
  /**
   * Each started item, its record read from its branch.
   */
  items: Array<MotionItem>;
  /**
   * Each agreed mission with a started item.
   */
  missions: Array<MotionMission>;
  /**
   * Up to five open items that can start now, highest priority first.
   */
  ready: Array<ItemRow>;
};
