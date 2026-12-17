import type { HoldKind } from "./HoldKind";
import type { RecordStatus } from "./RecordStatus";
import type { Role } from "./Role";

/**
 * One record that names the identity, and in which role.
 */
export type Tie = {
  repo: string;
  kind: HoldKind;
  id: string;
  title: string;
  status: RecordStatus;
  role: Role;
  /**
   * Whether the identity works on the record now: the last implementer
   * of a started item; the holder of a review of an item's or a plan's
   * open round; the lead or a planner of a mission not done or dropped.
   */
  current: boolean;
};
