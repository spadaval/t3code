/**
 * One action, found in one commit.
 */
export type MissionAction = {
  /**
   * The commit's committer time, as RFC 3339 in UTC.
   */
  timestamp: string;
  /**
   * The commit, as Git abbreviates it.
   */
  commit: string;
  /**
   * The mission, or the item of it, the action is on.
   */
  id: string;
  /**
   * Its name as `atelier log` prints it, such as `plan`, `plan-merge` or
   * `merge` (docs/design.md, The log).
   */
  action: string;
  thread: string | null;
  /**
   * What changed, in the parts `atelier log` shows.
   */
  detail: Array<string>;
  /**
   * Each rule its commit passed, as `<rule>: <reason>`.
   */
  skips: Array<string>;
  /**
   * The thread that passed them, where the commit names it.
   */
  skipped_by: string | null;
};
