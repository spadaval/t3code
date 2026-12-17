import type { MotionHolder } from "./MotionHolder";

export type InMotion = {
  id: string;
  title: string;
  /**
   * `building`, `in review <round>`, `changes requested` or `approved`
   * with the open-condition note when present.
   * The round counts the item's submits in the last 60 days of commit
   * subjects.
   */
  stage: string;
  /**
   * Seconds since its latest step in the commit subjects, else since its
   * branch's last commit.
   */
  age_seconds: number | null;
  /**
   * Its reviewer while it is in review, else its implementer.
   */
  holder: MotionHolder | null;
  /**
   * Whether its holder is a live thread in T3 Code.
   */
  live: boolean;
};
