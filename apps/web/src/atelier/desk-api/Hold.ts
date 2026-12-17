import type { HoldKind } from "./HoldKind";
import type { Role } from "./Role";

export type Hold = { repo: string; kind: HoldKind; id: string; role: Role };
