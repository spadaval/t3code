import type { InMotion } from "./InMotion";
import type { LaunchReady } from "./LaunchReady";
import type { WaitingRecord } from "./WaitingRecord";
import type { WaitingThread } from "./WaitingThread";

/**
 * `GET /api/launch?repo=`: what can start now in one repository, what
 * waits on the human there, and what is in motion, for a host's project
 * strip.
 */
export type LaunchResponse = {
  /**
   * Up to five open items that can start now and need no human.
   */
  ready: Array<LaunchReady>;
  /**
   * How many things wait on the human: needs-human items, proposed
   * plans and waiting threads.
   */
  waiting: number;
  /**
   * The live threads that hold work here and wait on a person.
   */
  threads_waiting: Array<WaitingThread>;
  /**
   * The top three things waiting on the human: proposed plans first,
   * then needs-human items by priority.
   */
  waiting_items: Array<WaitingRecord>;
  /**
   * Every started item, those with a live thread first, then the most
   * recently moved.
   */
  in_motion: Array<InMotion>;
};
