// What the mission page shows, worked out from the Desk's reads with no React: the running page's
// sentence, what needs the human, the threads at work and the folded lists; the done page's lanes
// and merged items.
import type { Agent } from "~/atelier/desk-api/Agent";
import type { HistoryEvent } from "~/atelier/desk-api/HistoryEvent";
import type { ItemPage } from "~/atelier/desk-api/ItemPage";
import type { ItemRow } from "~/atelier/desk-api/ItemRow";
import type { MissionPage } from "~/atelier/desk-api/MissionPage";
import type { Role } from "~/atelier/desk-api/Role";
import type { ThreadInfo } from "~/atelier/desk-api/ThreadInfo";

/** A short duration such as 2h 14m, matching Desk. */
export function span(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h}h ${m % 60}m`;
  return `${Math.round(h / 24)}d`;
}

/** A live thread whose `updated_at` has not changed for this long is quiet: This thread's rule (desk/src/pages/ThisThread.tsx). */
const QUIET_MS = 30 * 60 * 1000;
/** T3 Code's statuses for a thread whose run is over, as This thread reads them. */
const ENDED = new Set(["completed", "cancelled", "failed", "interrupted", "rolled_back"]);

const seg = encodeURIComponent;
export const paths = {
  mission: (repo: string, id: string) => `/api/repos/${seg(repo)}/missions/${seg(id)}`,
  activity: (repo: string, id: string) => `/api/repos/${seg(repo)}/missions/${seg(id)}/history`,
  document: (repo: string, path: string, at: string) =>
    `/api/repos/${seg(repo)}/doc?path=${seg(path)}&at=${seg(at)}`,
  item: (repo: string, id: string) => `/api/repos/${seg(repo)}/items/${seg(id)}`,
  history: (repo: string, ids: string[]) =>
    `/api/history?repo=${seg(repo)}&ids=${ids.map(seg).join(",")}`,
  thread: (identity: string) => `/api/thread?id=${seg(identity)}&full=1`,
};

export type PageState = "running" | "agreed" | "done" | "dropped" | "proposed" | "stopping";
export function pageState(page: MissionPage): PageState {
  if (page.mission.state === "proposed") return "proposed";
  if (page.mission.state === "stop_pending") return "stopping";
  if (page.mission.status === "done") return "done";
  if (page.mission.status === "dropped") return "dropped";
  return page.mission.begun ? "running" : "agreed";
}

// The Desk serves these facts from the shared model (desk/src/api/ItemRow.ts).

/** Whether a person's decision is open on an item (`waits_on_human`). */
const waitsOnYou = (i: ItemRow) => i.waits_on_human;
/** The decisions the human owes on an item besides its needs-human label. */
const otherDecisions = (i: ItemRow) =>
  i.decisions.filter((d) => d.by === "human" && d.kind !== "needs-human label");
/** Whether an item is under *Needs you*. */
const asksYou = (i: ItemRow) => waitsOnYou(i) || otherDecisions(i).length > 0;

/** A done item's note: merged and when, only where its own merge is established; closed, carried, or plain done otherwise. */
export function endNote(row: ItemRow, events: HistoryEvent[], now: number): string {
  if (row.ended?.how === "merged") {
    const at = mergedAt(events, row.id);
    return at ? `merged ${ago(at, now)}` : "merged";
  }
  if (row.ended?.how === "closed") return "closed";
  if (row.ended?.how === "carried") return `carried by ${row.ended.branch}`;
  return "done";
}

/** The mission's items that count: every one not dropped. */
export const counted = (page: MissionPage) => page.items.filter((i) => i.status !== "dropped");

/** One thread on the mission: its identity, the role and item it is listed under first, and what T3 Code says of it. */
/**
 * `unknown` is a thread whose full read has no answer yet, or none at all: whether it is quiet
 * cannot be told, so it is neither at work nor said to need nothing. `info` may be the last answer
 * of a read that has since failed.
 */
export type Worker = {
  identity: string;
  role: Role;
  item: ItemRow | null;
  info: ThreadInfo | null;
  waiting: boolean;
  quiet: boolean;
  unknown: boolean;
  changedMs: number | null;
};

/**
 * The identities to read in full: each the Desk names as a thread T3 Code lists (`thread` set),
 * once, so a thread in two roles is one row.
 */
export function listedIdentities(page: MissionPage): string[] {
  return [...new Set(page.threads.filter((a) => a.thread).map((a) => a.identity))];
}

/**
 * The mission's live threads. A thread is live when T3 Code's list, as the mission's read gives it,
 * has it and its run is not over. It is waiting when T3 Code says so, or when its full read says a request of the human,
 * such as an approval, is pending, whatever status T3 Code gives it (a thread stopped on an approval is `running`). It is
 * quiet when its `updated_at` is 30 minutes old or more, whatever the stage of its item: a thread still changing is never quiet.
 */
export function liveWorkers(
  page: MissionPage,
  infos: Map<string, ThreadInfo>,
  now: number,
): Worker[] {
  const seen = new Set<string>();
  const workers: Worker[] = [];
  for (const agent of page.threads) {
    if (!agent.thread || seen.has(agent.identity)) continue;
    seen.add(agent.identity);
    const info = infos.get(agent.identity) ?? null;
    // The mission's own read carries T3 Code's live list, which the Desk polls more often than it
    // refreshes a thread's full answer, and a full answer may be the last one before a failed read.
    // So the list says whether the thread is live and what it is doing; the full answer gives its
    // latest line, times and pending requests. Either saying `waiting` is enough to list it at once.
    const status = agent.thread.status;
    if (ENDED.has(status)) continue;
    const changed = info ? Date.parse(info.updated_at) : NaN;
    const changedMs = Number.isNaN(changed) ? null : now - changed;
    workers.push({
      identity: agent.identity,
      role: agent.role,
      item: page.items.find((i) => i.id === agent.item) ?? null,
      info,
      waiting:
        status === "waiting" || info?.status === "waiting" || (info?.pending_requests ?? 0) > 0,
      quiet: changedMs !== null && changedMs >= QUIET_MS,
      unknown: info === null,
      changedMs,
    });
  }
  return workers;
}

export type Target = { kind: "item"; id: string } | { kind: "thread"; identity: string };
export type Ask = {
  key: string;
  icon: "user" | "alert";
  title: string;
  detail: string;
  line: string | null;
  button: string;
  target: Target;
};

const roleName: Record<Role, string> = {
  lead: "Lead",
  planner: "Planner",
  implementer: "Implementer",
  reviewer: "Reviewer",
  decider: "Decider",
};
export const roleWord = (role: Role) => roleName[role];

/** What a thread is on: its item's title, else the mission's own role. */
export function workerTitle(w: Worker): string {
  return w.item
    ? w.item.title
    : w.role === "lead"
      ? "Leading the mission"
      : w.role === "planner"
        ? "Planning the mission"
        : `${roleWord(w.role)} of the plan`;
}

/**
 * *Needs you*: a row for each open item labelled needs-human, then one for each live thread that is
 * waiting on a person or quiet. A thread both waiting and quiet is one row.
 */
export function asks(page: MissionPage, workers: Worker[]): Ask[] {
  const rows: Ask[] = [];
  for (const item of page.items) {
    if (!asksYou(item)) continue;
    const behind = page.items.filter((i) => i.waiting_on.includes(item.id)).length;
    const why = waitsOnYou(item)
      ? `${item.id} is labelled needs-human.`
      : otherDecisions(item)
          .map((d) => `${capital(d.message)}.`)
          .join(" ");
    rows.push({
      key: `item:${item.id}`,
      icon: "user",
      title: item.title,
      detail: `${why}${behind ? ` ${capital(count(behind, "item waits", "items wait"))} behind it.` : ""}`,
      line: null,
      button: "Open item",
      target: { kind: "item", id: item.id },
    });
  }
  for (const w of workers) {
    if (!w.waiting && !w.quiet) continue;
    const role = roleWord(w.role);
    const age = w.changedMs !== null ? span(w.changedMs) : null;
    const detail = w.waiting
      ? `${role} is waiting on you${w.quiet && age ? `, for ${age}` : ""}.`
      : `${role} has been quiet for ${age}.`;
    rows.push({
      key: `thread:${w.identity}`,
      icon: w.waiting ? "user" : "alert",
      title: workerTitle(w),
      detail,
      line: w.info?.last_line ?? null,
      button: `Open ${role.toLowerCase()}`,
      target: { kind: "thread", identity: w.identity },
    });
  }
  return rows;
}

const words = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
/** `one item`, `3 items`… in words up to ten. */
function count(n: number, one: string, many: string): string {
  return `${n <= 10 ? words[n] : n} ${n === 1 ? one : many}`;
}
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
function list(parts: string[]): string {
  return parts.length <= 1
    ? (parts[0] ?? "")
    : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

/**
 * The page's one sentence: how many items are being built, in review and merging; then what waits
 * on the human and how many threads are quiet, or that nothing needs them. `warn` is the second
 * part, drawn in the warning colour when something needs the human.
 */
export function summary(
  page: MissionPage,
  workers: Worker[],
): { work: string; warn: string; needs: boolean } {
  const items = counted(page);
  const of = (...statuses: string[]) => items.filter((i) => statuses.includes(i.status)).length;
  const building = of("building", "changes_requested");
  const review = of("in_review");
  const conditional = items.filter((i) => i.status === "approved" && i.approval_note).length;
  const merging = of("approved") - conditional;
  const work: string[] = [];
  // The first part names the items; the rest say only how many: "three items are being built and one is merging".
  const part = (n: number, what: string) =>
    work.push(`${work.length ? count(n, "is", "are") : count(n, "item is", "items are")} ${what}`);
  if (building) part(building, "being built");
  if (review) part(review, "in review");
  if (conditional) part(conditional, "approved with open conditions");
  if (merging) part(merging, "merging");
  const workText = work.length
    ? `${capital(list(work))}.`
    : "No item is being built, reviewed or merged.";
  const waitingItems = items.filter(asksYou).length;
  const waitingThreads = workers.filter((w) => w.waiting).length;
  const quiet = workers.filter((w) => w.quiet && !w.waiting);
  const warn: string[] = [];
  if (waitingItems || waitingThreads) {
    const who = list([
      ...(waitingItems ? [count(waitingItems, "item", "items")] : []),
      ...(waitingThreads ? [count(waitingThreads, "thread", "threads")] : []),
    ]);
    warn.push(`${who} ${waitingItems + waitingThreads === 1 ? "waits" : "wait"} on you`);
  }
  if (quiet.length) {
    const longest = Math.max(...quiet.map((w) => w.changedMs ?? 0));
    warn.push(
      quiet.length === 1
        ? `one thread has been quiet for ${span(longest)}`
        : `${count(quiet.length, "thread", "threads")} have been quiet, the longest for ${span(longest)}`,
    );
  }
  // A thread not read cannot be said to need nothing: the sentence says so instead.
  const unknown = workers.filter((w) => w.unknown && !w.waiting).length;
  if (unknown)
    warn.push(`whether ${count(unknown, "thread needs", "threads need")} you is not known yet`);
  return warn.length
    ? { work: workText, warn: `${capital(list(warn))}.`, needs: true }
    : { work: workText, warn: "Nothing needs you.", needs: false };
}

/** Describe each unmerged proposal or amendment using the merge conditions reported by Desk. */
export function planNotes(page: MissionPage): string[] {
  return page.plan_changes.map((s) => {
    const waits: string[] = [];
    if (s.required > s.counted)
      waits.push(count(s.required - s.counted, "more review", "more reviews"));
    if (s.unanswered.length)
      waits.push(count(s.unanswered.length, "answer from its planner", "answers from its planner"));
    // The human's go-ahead, a requirement the human resolves.
    if (s.requirements.some((c) => c.resolver === "human")) waits.push("your go-ahead");
    // Each other requirement still owed, in the model's words: an unreadable go-ahead line, a planner's own review.
    const others = s.requirements
      .filter(
        (c) =>
          ![
            "too few plan reviews",
            "plan finding unanswered",
            "no go-ahead",
            "stale go-ahead",
          ].includes(c.reason ?? ""),
      )
      .map((c) => c.message);
    if (others.length) waits.push(count(others.length, "other requirement", "other requirements"));
    // Where `merge` refuses it whatever its reviews, as on an item's branch, it waits for none.
    const stands = s.refused
      ? "cannot merge from that branch"
      : s.ready
        ? "is ready to merge"
        : waits.length
          ? `waits for ${list(waits)}`
          : "is not ready to merge";
    return `${s.amendment ? "An amendment of its plan" : "Its plan"} on ${s.branch} ${stands}.${others.map((m) => ` ${capital(m)}.`).join("")}`;
  });
}

/** *At work*: each live thread not already under *Needs you*. One not read yet is listed as such, not as working. */
export const atWork = (workers: Worker[]) => workers.filter((w) => !w.waiting && !w.quiet);

/** How long a thread's latest run has gone on. */
export function running(w: Worker, now: number): string | null {
  const started = w.info?.started_at ? Date.parse(w.info.started_at) : NaN;
  return Number.isNaN(started) ? null : span(now - started);
}

/**
 * An unstarted item's note: that it can start, or what it waits on, which is its blockers and, for
 * one the base does not hold yet, the branch that proposes it (`proposal`). Held by neither, it
 * names the human's decisions and the conditions of `start` that do not hold, in core's words.
 */
export function startNote(row: ItemRow): string {
  if (row.needs_human || asksYou(row)) return "needs your decision";
  if (row.startable) return "can start";
  const on = [...row.waiting_on, ...(row.proposal ? [`${row.proposal.branch} to merge`] : [])];
  if (on.length) return `waits on ${on.join(", ")}`;
  const until = [
    ...row.decisions.filter((d) => d.by === "human").map((d) => d.message),
    ...(row.next?.unmet ?? []).map((c) => c.message),
  ];
  return [...new Set(until)].join(" · ") || row.cannot_start.join(" · ") || "not ready to start";
}

/** *Not started*: its open items, those that can start and those that wait. */
export function notStarted(page: MissionPage): { rows: ItemRow[]; label: string } {
  const rows = page.items.filter((i) => i.status === "open");
  const canStart = rows.filter((i) => workAction(page.mission.state, i)?.kind === "start").length;
  const waiting = rows.length - canStart;
  const parts = [
    ...(canStart ? [`${canStart} can start`] : []),
    ...(waiting ? [`${waiting} ${waiting === 1 ? "waits" : "wait"}`] : []),
  ];
  return { rows, label: parts.join(", ") || "none" };
}

/** When the records' history says an ID took a step, oldest first. */
const steps = (events: HistoryEvent[], id: string) =>
  events.filter((e) => e.id === id).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
const mergedAt = (events: HistoryEvent[], id: string) =>
  steps(events, id).findLast((e) => e.kind === "merged")?.at ?? null;
export const closedAt = (events: HistoryEvent[], id: string) =>
  steps(events, id).findLast((e) => e.kind === "closed")?.at ?? null;
/** The plan's merge: the first `merged` step of the mission's own ID. */
export const planMergedAt = (events: HistoryEvent[], id: string) =>
  steps(events, id).find((e) => e.kind === "merged")?.at ?? null;

/** The done items, newest merge first. */
export function doneItems(page: MissionPage, events: HistoryEvent[]): ItemRow[] {
  return page.items
    .filter((i) => i.status === "done")
    .sort((a, b) => (mergedAt(events, b.id) ?? "").localeCompare(mergedAt(events, a.id) ?? ""));
}

export type Stage = "building" | "review" | "conditional" | "merging";
export type Span = { stage: Stage; from: number; to: number };
/** An item's lane: its spans over time, its review rounds, and how long it took from its first step to its merge or its drop. */
export type Lane = {
  item: ItemRow;
  spans: Span[];
  rounds: number;
  took: number | null;
  dropped: boolean;
};

/**
 * An item's lane from its steps: building from `started` (and after a review asking for changes),
 * in review from `submitted`, merging from an approving review, until `merged`. A lane with no step
 * has no spans; one still open at `end` runs to it.
 */
function lane(item: ItemRow, events: HistoryEvent[], end: number): Lane {
  const spans: Span[] = [];
  let open: { stage: Stage; from: number } | null = null;
  const close = (at: number) => {
    if (open && at >= open.from) spans.push({ ...open, to: at });
    open = null;
  };
  let rounds = 0;
  let first: number | null = null;
  let ended: number | null = null;
  let dropped = false;
  for (const e of steps(events, item.id)) {
    const at = Date.parse(e.at);
    if (Number.isNaN(at)) continue;
    if (e.kind === "started") {
      close(at);
      open = { stage: "building", from: at };
      first ??= at;
    } else if (e.kind === "submitted") {
      close(at);
      open = { stage: "review", from: at };
      first ??= at;
    } else if (e.kind === "review") {
      rounds = Math.max(rounds + 1, e.round ?? 0);
      close(at);
      const stage =
        e.verdict === "conditionally approved"
          ? "conditional"
          : e.verdict === "approved"
            ? "merging"
            : "building";
      open = { stage, from: at };
    } else if (e.kind === "merged" || e.kind === "dropped") {
      // A dropped item's work ends when it was dropped, not at the mission's close.
      close(at);
      ended = at;
      dropped = e.kind === "dropped";
    }
  }
  if (ended === null) close(end);
  return {
    item,
    spans,
    rounds,
    took: first !== null && ended !== null ? ended - first : null,
    dropped: dropped || item.status === "dropped",
  };
}

/** The done page's lanes and the span they are drawn over: from the plan's merge to the close. */
export function lanes(
  page: MissionPage,
  events: HistoryEvent[],
  now: number,
): { lanes: Lane[]; from: number; to: number } {
  const id = page.mission.id;
  const closed = closedAt(events, id);
  const end = closed ? Date.parse(closed) : now;
  // Every item, dropped ones too: the time spent on an item later dropped is part of where it went.
  const all = page.items.map((i) => lane(i, events, end));
  const starts = all.flatMap((l) => l.spans.map((s) => s.from));
  const planned = planMergedAt(events, id);
  const from = planned ? Date.parse(planned) : starts.length ? Math.min(...starts) : end;
  const to = Math.max(end, ...all.flatMap((l) => l.spans.map((s) => s.to)));
  return { lanes: all, from, to };
}

/** A merged item on the done page: its review rounds, how long it took, and its pull request where the Desk gives one. */
export type Merged = {
  item: ItemRow;
  rounds: number;
  took: number | null;
  pr: ItemPage["pull_request"];
};
/** The merged items, most review rounds first, then the longest. */
export function retroItems(
  page: MissionPage,
  events: HistoryEvent[],
  pages: Map<string, ItemPage>,
  now: number,
): Merged[] {
  return doneItems(page, events)
    .map((item) => {
      const l = lane(item, events, now);
      return { item, rounds: l.rounds, took: l.took, pr: pages.get(item.id)?.pull_request ?? null };
    })
    .sort((a, b) => b.rounds - a.rounds || (b.took ?? 0) - (a.took ?? 0));
}

/** The thread `L` opens: the lead's, else the planner's. */
export function leadThread(page: MissionPage): Agent | null {
  return (
    page.threads.find((a) => a.role === "lead") ??
    page.threads.find((a) => a.role === "planner") ??
    null
  );
}

/** A section of the mission's record by its heading. */
export const section = (page: MissionPage, heading: string) =>
  page.sections.find((s) => s.heading.toLowerCase() === heading.toLowerCase())?.markdown.trim() ||
  null;

/** `3h ago`, `just now`. */
export function ago(at: string | number, now: number): string {
  const ms = now - (typeof at === "number" ? at : Date.parse(at));
  return ms < 60_000 ? "just now" : `${span(ms)} ago`;
}

export function canStart(row: ItemRow) {
  return (
    row.status === "open" && row.startable && !row.needs_human && !asksYou(row) && !row.proposal
  );
}

export function workAction(state: MissionPage["mission"]["state"], row: ItemRow) {
  if (state !== "open") return null;
  if (canStart(row)) return { kind: "start" } as const;
  if (!row.started) return null;
  const review = row.status === "in_review";
  const identity = review ? row.reviewer : row.holder;
  return identity
    ? ({ kind: "thread", identity, label: review ? "Review" : "Resume" } as const)
    : null;
}

export function groupAgents(agents: Agent[]) {
  const groups = new Map<string | null, Agent[]>();
  for (const agent of agents) {
    const group = groups.get(agent.item);
    if (group) group.push(agent);
    else groups.set(agent.item, [agent]);
  }
  const order: Role[] = ["lead", "planner", "implementer", "reviewer", "decider"];
  for (const group of groups.values()) {
    group.sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role));
  }
  return [...groups.entries()];
}
