import type { Status } from "./Status";

export type Blocker = {
  id: string;
  /**
   * `null` when no such item is found.
   */
  status: Status | null;
};
