export type MotionHolder = {
  identity: string;
  /**
   * Its title in T3 Code, live or ended; `null` where T3 Code does not
   * know it.
   */
  title: string | null;
};
