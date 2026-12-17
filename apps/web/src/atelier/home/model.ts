// What the project home shows, worked out from the Desk's reads with no React: which missions and
// loose items go under Now, Next and Later, the order of a mission's items and who holds each.
import type { Agent } from "~/atelier/desk-api/Agent";
import type { ItemRow } from "~/atelier/desk-api/ItemRow";
import type { MissionRow } from "~/atelier/desk-api/MissionRow";
import type { Status } from "~/atelier/desk-api/Status";

const seg = encodeURIComponent;
export const paths = {
  missions: (repo: string) => `/api/repos/${seg(repo)}/missions`,
  launch: (repo: string) => `/api/launch?repo=${seg(repo)}`,
  roadmap: (repo: string) => `/api/roadmap?repo=${seg(repo)}`,
  week: (repo: string) => `/api/history?repo=${seg(repo)}&days=7`,
  mission: (repo: string, id: string) => `/api/repos/${seg(repo)}/missions/${seg(id)}`,
};

export type LaneName = "now" | "next" | "later";
export type Lane = {
  name: LaneName;
  title: string;
  hint: string;
  missions: MissionRow[];
  loose: ItemRow[];
  count: number;
};

type Lanes = [now: Lane, next: Lane, later: Lane];

const URGENCY: ItemRow["priority"][] = ["critical", "high", "medium", "low"];

/** The open items among those in no mission, the most urgent first, then by ID (desk/src/lib/group.ts, openByPriority). */
const openByPriority = (items: ItemRow[]) =>
  items
    .filter((i) => i.status === "open")
    .sort(
      (a, b) => URGENCY.indexOf(a.priority) - URGENCY.indexOf(b.priority) || (a.id < b.id ? -1 : 1),
    );

/**
 * Now: agreed missions begun, and started items in no mission. Next: agreed missions with nothing
 * started, and open items in no mission, as one list by priority and then ID. Later: proposed
 * plans. A pending stop remains visible until it is published.
 */
export function lanes(missions: MissionRow[], loose: ItemRow[]): Lanes {
  const open = missions.filter((m) => m.state === "open");
  const lane = (
    name: LaneName,
    title: string,
    hint: string,
    ms: MissionRow[],
    items: ItemRow[],
  ): Lane => ({ name, title, hint, missions: ms, loose: items, count: ms.length + items.length });
  return [
    lane(
      "now",
      "Now",
      "work in progress",
      missions.filter((m) => (m.state === "open" && m.begun) || m.state === "stop_pending"),
      loose.filter((i) => i.started),
    ),
    lane(
      "next",
      "Next",
      "upcoming missions or open items",
      open.filter((m) => !m.begun),
      openByPriority(loose),
    ),
    lane(
      "later",
      "Later",
      "proposed plans",
      missions.filter((m) => m.state === "proposed"),
      [],
    ),
  ];
}

/** Whether a mission's row shows its items at first: each under Now, and those under Next when nothing is under way and at most two are next. */
export function startsOpen(lane: LaneName, all: Lanes): boolean {
  if (lane === "now") return true;
  if (lane === "later") return false;
  const [now, next] = all;
  return now.missions.length === 0 && next.missions.length <= 2;
}

/** How many of a lane's loose items show before "Show N more". */
export const LOOSE_SHOWN = 8;

/** A mission's items, open work first in the order of the lifecycle, finished ones last. */
const ORDER: Status[] = [
  "building",
  "in_review",
  "changes_requested",
  "approved",
  "open",
  "done",
  "dropped",
];
export const sortItems = (items: ItemRow[]) =>
  [...items].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));

/** `in review`: a status as words. */
export const statusWord = (status: Status, note?: string) =>
  [status.replaceAll("_", " "), note].filter(Boolean).join(", ");

/** A thread's name: its title when T3 Code lists it, else the end of its identity (desk/src/components/Glance.tsx, who). */
function who(agent: Agent | undefined, identity: string): string {
  if (agent?.thread) return agent.thread.title;
  const tail = identity.split(/%3A|:/).at(-1) ?? identity;
  return `thread …${tail.slice(-6)}`;
}

/** Who holds an open item, as its row names it: its reviewer while in review, else its holder; nobody for a finished one. */
export function holderLine(row: ItemRow, agents: Agent[]): string | null {
  if (row.status === "done" || row.status === "dropped") return null;
  const name = (identity: string) =>
    who(
      agents.find((a) => a.identity === identity && a.thread) ??
        agents.find((a) => a.identity === identity),
      identity,
    );
  if (row.status === "in_review") return row.reviewer ? `review: ${name(row.reviewer)}` : null;
  return row.holder ? name(row.holder) : null;
}

/** `blocked by atelier-x (building)`: the blockers an item still waits on, or null. */
export function blockedLine(row: ItemRow): string | null {
  const open = row.blockers.filter((b) => row.waiting_on.includes(b.id));
  if (open.length === 0) return null;
  return `blocked by ${open.map((b) => `${b.id} (${b.status ? statusWord(b.status) : "not found"})`).join(", ")}`;
}
