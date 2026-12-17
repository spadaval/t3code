import type { ItemRow } from "./ItemRow";

export type NeedsHuman = {
  mission: string | null;
  mission_title: string | null;
  items: Array<ItemRow>;
};
