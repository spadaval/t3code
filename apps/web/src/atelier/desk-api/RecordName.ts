import type { HoldKind } from "./HoldKind";
import type { RecordStatus } from "./RecordStatus";

/**
 * `GET /api/records/{id}`: what an ID names, in the first repository
 * served that holds it.
 */
export type RecordName = {
  repo: string;
  kind: HoldKind;
  id: string;
  title: string;
  status: RecordStatus;
};
