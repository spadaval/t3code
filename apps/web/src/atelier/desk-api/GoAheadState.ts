/**
 * Where the human's go-ahead on a plan stands (core's `GoAheadState`):
 * `covered` by one, `missing`, `stale` when each one given covers an earlier
 * version of the plan, `unchecked` where it was not read against Git, `not
 * needed` where the change touches no section a go-ahead covers, and
 * `earlier rule` for a plan agreed before go-aheads were recorded.
 */
export type GoAheadState =
  | "covered"
  | "missing"
  | "stale"
  | "unchecked"
  | "not needed"
  | "earlier rule";
