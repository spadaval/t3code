/**
 * A pull request on the forge, as `gh pr list` gives it.
 */
export type PrMark = {
  number: number;
  url: string;
  /**
   * `OPEN`, `CLOSED` or `MERGED`.
   */
  state: string;
};
