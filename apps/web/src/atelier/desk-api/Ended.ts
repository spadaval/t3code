/**
 * How a done item ended, where the base's history establishes it (core's
 * `Ending`): its own branch `merged`, `closed` while open, `carried` to the
 * base by another branch's merge, or `unknown`. Done is the recorded result
 * of the work, not a merge and not acceptance.
 */
export type Ended =
  | { how: "merged"; commit: string; branch: string }
  | { how: "closed"; commit: string }
  | { how: "carried"; commit: string; branch: string }
  | { how: "unknown" };
