import type { GoAheadState } from "./GoAheadState";

/**
 * The human's go-ahead on a plan change: where it stands, the plan
 * sections it must cover, and the one that covers them.
 */
export type GoAheadMark = {
  state: GoAheadState;
  covers: Array<string>;
  covering: {
    from: string;
    commit: string;
    relayed_by: string | null;
    at: string;
    direction: string;
  } | null;
};
