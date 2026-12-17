/**
 * Whether T3 Code's threads could be read. Threads come from the last
 * list read, which is `age_seconds` old.
 */
export type T3State = {
  /**
   * Whether the last poll read T3 Code's thread list.
   */
  reachable: boolean;
  /**
   * The age of the list served; `null` when none has been read.
   */
  age_seconds: number | null;
  /**
   * Why the last poll failed, or that T3 Code is not configured.
   */
  error: string | null;
};
