import type { ItemRow } from "./ItemRow";

/**
 * `GET /api/roadmap?repo=`: the items in no mission, for the project
 * home's Now, Next and Later.
 */
export type RoadmapResponse = {
  repo: string;
  /**
   * Every item in no mission that is not done or dropped.
   */
  loose: Array<ItemRow>;
};
