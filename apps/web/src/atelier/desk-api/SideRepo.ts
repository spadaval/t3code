import type { SideMission } from "./SideMission";

export type SideRepo = {
  repo: string;
  missions: Array<SideMission>;
  /**
   * Why the repository could not be read; absent when it could.
   */
  error?: string;
};
