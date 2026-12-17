import type { NewsKind } from "./NewsKind";

/**
 * A plan proposed, or merged, as the Desk saw it on its fetch timer.
 */
export type NewsEvent = {
  repo: string;
  mission: string;
  title: string;
  kind: NewsKind;
  /**
   * When the Desk saw it.
   */
  at: string;
  /**
   * The mission's page.
   */
  link: string;
};
