import type { MissionStatus } from "./MissionStatus";
import type { Status } from "./Status";

/**
 * A record's status as it stores it: an item's, or a mission's.
 */
export type RecordStatus = Status | MissionStatus;
