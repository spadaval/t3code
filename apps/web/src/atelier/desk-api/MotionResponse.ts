import type { MotionRepo } from "./MotionRepo";
import type { T3State } from "./T3State";

/**
 * `GET /api/motion`: work in motion in every repository.
 */
export type MotionResponse = { repos: Array<MotionRepo>; t3: T3State };
