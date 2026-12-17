import type { MissionState } from "./MissionState";
import type { MissionStatus } from "./MissionStatus";
import type { StatusCount } from "./StatusCount";

export type MissionRow = {
  id: string;
  title: string;
  /**
   * As its record that counts stores it.
   */
  status: MissionStatus;
  /**
   * Where it stands, as the human is shown it.
   */
  state: MissionState;
  labels: Array<string>;
  lead: string | null;
  created_at: string;
  in_progress: boolean;
  /**
   * Its items per status, in the order of the lifecycle; a status with
   * none is left out.
   */
  counts: Array<StatusCount>;
  /**
   * Its open items labelled needs-human.
   */
  waiting: Array<string>;
  /**
   * The ref its record was read from: a branch, or `<remote>/<branch>`;
   * `null` for the base.
   */
  branch: string | null;
  /**
   * Its work has begun: an item of it, not proposed elsewhere, is started
   * or done (core's `MissionSummary.begun`).
   */
  begun: boolean;
};
