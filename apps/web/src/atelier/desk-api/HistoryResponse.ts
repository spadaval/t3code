import type { HistoryEvent } from "./HistoryEvent";

/**
 * `GET /api/history?repo=&days=&ids=`: the records' steps, read from
 * commit subjects, newest first.
 */
export type HistoryResponse = { repo: string; events: Array<HistoryEvent> };
