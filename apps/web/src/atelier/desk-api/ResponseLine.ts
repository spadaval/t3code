export type ResponseLine =
  | { kind: "fixed"; finding: string; commit: string }
  | { kind: "rebutted"; finding: string; fact: string }
  | { kind: "not_built"; finding: string; reason: string };
