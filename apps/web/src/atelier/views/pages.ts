import type { Repository } from "../context";

export type Page =
  | { type: "home"; repo: Repository }
  | { type: "mission"; desk: string; repo: string; id: string }
  | { type: "thread"; repo: Repository }
  | { type: "record"; desk: string; repo: string; id: string; kind: "item" | "mission" }
  | { type: "inbox"; desk: string };
