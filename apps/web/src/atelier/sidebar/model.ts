import type { SideMission } from "../desk-api/SideMission";
import type { SideItem } from "../desk-api/SideItem";

export function boundThreadIds(missions: readonly SideMission[]) {
  const ids = new Set<string>();
  for (const mission of missions) {
    for (const thread of mission.threads) ids.add(thread.identity);
    for (const item of mission.items) {
      for (const thread of item.threads) ids.add(thread.identity);
    }
  }
  return ids;
}

export function currentItems(items: readonly SideItem[]) {
  return items.filter(
    (item) =>
      item.status !== "done" &&
      item.status !== "dropped" &&
      (item.status !== "open" || item.threads.length > 0),
  );
}
