/**
 * A version of a record that does not read.
 */
export type PassedOverVersion = {
  timestamp: string;
  commit: string;
  id: string;
  path: string;
  problem: string;
};
