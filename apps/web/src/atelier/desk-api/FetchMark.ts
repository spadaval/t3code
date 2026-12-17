/**
 * When the Desk last fetched a repository's remote, so a page can say how
 * fresh what it read from remote-tracking branches is.
 */
export type FetchMark = {
  /**
   * The remote fetched: the forge's, else `origin`; `null` when the
   * repository has neither, and nothing is fetched.
   */
  remote: string | null;
  /**
   * When it was last fetched, by the Desk or anything else, from the
   * clone's `FETCH_HEAD`; `null` when never.
   */
  at: string | null;
  /**
   * Why the Desk's last fetch failed.
   */
  error: string | null;
  /**
   * How often the Desk fetches, in seconds; `0` when it does not.
   */
  every_seconds: number;
};
