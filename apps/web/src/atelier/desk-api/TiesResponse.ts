import type { Tie } from "./Tie";

/**
 * `GET /api/ties?thread=<identity>`: every record that names a thread
 * identity, in every repository served.
 */
export type TiesResponse = {
  /**
   * The identity asked about, whole.
   */
  thread: string;
  ties: Array<Tie>;
};
