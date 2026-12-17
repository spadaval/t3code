export type Settlement =
  | { kind: "taken"; item: string; by: string }
  | { kind: "dropped"; by: string; reason: string };
