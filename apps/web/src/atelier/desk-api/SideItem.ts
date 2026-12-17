import type { SideThread } from "./SideThread";
import type { Status } from "./Status";

export type SideItem = {
  id: string;
  title: string;
  status: Status;
  /**
   * Its implementers and reviewers.
   */
  threads: Array<SideThread>;
};
