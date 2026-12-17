import {
  ChevronDown,
  ChevronRight,
  Circle,
  CircleCheck,
  CircleDot,
  CircleX,
  Eye,
  GitCommitHorizontal,
  MessageSquare,
  Play,
  RotateCcw,
  ShieldCheck,
  Target,
} from "lucide-react";
import { useState } from "react";
import type { HistoryResponse } from "~/atelier/desk-api/HistoryResponse";
import type { ItemRow } from "~/atelier/desk-api/ItemRow";
import type { LaunchResponse } from "~/atelier/desk-api/LaunchResponse";
import type { MissionPage } from "~/atelier/desk-api/MissionPage";
import type { MissionRow } from "~/atelier/desk-api/MissionRow";
import type { MissionsResponse } from "~/atelier/desk-api/MissionsResponse";
import type { RoadmapResponse } from "~/atelier/desk-api/RoadmapResponse";
import type { Status } from "~/atelier/desk-api/Status";
import type { StatusCount } from "~/atelier/desk-api/StatusCount";
import { useAtelier } from "../context";
import { ago, span } from "../mission/model";
import { useDeskRead } from "../react/desk";
import { Button } from "~/components/ui/button";
import { Conversations } from "./Conversations";
import { Empty, Heading, ReadNotice, rowClass, Sections } from "./parts";
import * as h from "./model";

export type ProjectHomeProps = {
  desk: string;
  repo: string;
  openMission(id: string, proposed: boolean): void;
  openItem(id: string): void;
  now?: () => number;
};

const sections = ["Desk", "Roadmap", "History", "Activity"] as const;

export function ProjectHome(props: ProjectHomeProps) {
  const { desk, repo } = props;
  const [view, setView] = useState<(typeof sections)[number]>("Desk");
  const history = view === "History";
  const read = useDeskRead<MissionsResponse>(
    desk,
    h.paths.missions(repo) + (history ? "?done=true" : ""),
    30_000,
  );
  const rows = read.data?.missions ?? [];
  const now = (props.now ?? Date.now)();
  const fetched = read.data?.fetched;
  return (
    <div
      className="@container h-full min-h-0 overflow-y-auto scrollbar-gutter-both text-sm text-foreground"
      data-project-home={view}
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-5 px-6 py-5 @max-[560px]:px-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Sections label="Project views" options={sections} value={view} select={setView} />
          {fetched?.at && (
            <span className="px-2 text-xs text-muted-foreground" title={fetched.at}>
              Fetched {ago(fetched.at, now)}
            </span>
          )}
        </div>
        <ReadNotice read={read} />
        {fetched?.error && (
          <p role="alert" className="break-words px-2 text-xs text-destructive-foreground">
            Fetch {repo} · {fetched.error}
          </p>
        )}
        {view === "Desk" && (
          <Desk {...props} rows={rows} nowMs={now} missionsLoaded={!!read.data} />
        )}
        {view === "Roadmap" && <Roadmap {...props} rows={rows} />}
        {history && (
          <section>
            <Heading count={rows.length}>Finished missions</Heading>
            {rows.map((mission) => (
              <MissionLine key={mission.id} {...props} mission={mission} />
            ))}
            {read.data && !rows.length && <Empty>No finished missions.</Empty>}
          </section>
        )}
        {view === "Activity" && <Activity {...props} rows={rows} nowMs={now} />}
        {read.loading && <Empty>Reading missions…</Empty>}
      </div>
    </div>
  );
}

type ProjectRead = ProjectHomeProps & { rows: MissionRow[]; nowMs: number };

function Desk(props: ProjectRead & { missionsLoaded: boolean }) {
  const { repo, desk, openMission, openItem, rows, nowMs } = props;
  const { repositories, startWork, openThread, openInbox } = useAtelier();
  const repository = repositories.find((r) => r.desk === desk && r.repo === repo);
  const launch = useDeskRead<LaunchResponse>(desk, h.paths.launch(repo), 30_000);
  const data = launch.data;
  const active = rows.filter((m) => m.state === "open" || m.state === "stop_pending");
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <ReadNotice read={launch} />
      {launch.loading && <Empty>Reading current work…</Empty>}
      {data && data.waiting > 0 && (
        <section>
          <Heading
            warn
            count={data.waiting}
            action={
              <Button size="xs" variant="ghost-muted" onClick={() => openInbox(desk)}>
                Open inbox
              </Button>
            }
          >
            Needs you
          </Heading>
          {props.missionsLoaded &&
            data.waiting_items.map((item) => {
              const plan = rows.some((m) => m.id === item.id && m.state === "proposed");
              return (
                <button
                  type="button"
                  className={`${rowClass} w-full`}
                  key={item.id}
                  onClick={() => (plan ? openMission(item.id, true) : openItem(item.id))}
                >
                  <Eye className="size-3.5 shrink-0 text-warning-foreground" />
                  <span className="min-w-0 flex-1 truncate" title={item.title}>
                    {item.title}
                  </span>
                  <span className="shrink-0 text-xs text-warning-foreground">
                    {plan ? "Review plan" : "Review item"}
                  </span>
                </button>
              );
            })}
          {data.threads_waiting.map((thread) => (
            <button
              type="button"
              className={`${rowClass} w-full`}
              key={thread.identity}
              onClick={() => openThread(thread.identity)}
            >
              <MessageSquare className="size-3.5 shrink-0 text-warning-foreground" />
              <span className="min-w-0 flex-1 truncate">{thread.title}</span>
              <span className="text-xs text-warning-foreground">Reply</span>
            </button>
          ))}
        </section>
      )}
      {active.length > 0 && (
        <section>
          <Heading count={active.length}>Active missions</Heading>
          {active.map((mission) => (
            <MissionLine key={mission.id} {...props} mission={mission} />
          ))}
        </section>
      )}
      <div className="grid gap-6 @min-[860px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="@container flex min-w-0 flex-col gap-6">
          {data && (
            <section>
              <Heading count={data.in_motion.length}>In progress</Heading>
              {!data.in_motion.length && <Empty>No items in progress.</Empty>}
              {(expanded ? data.in_motion : data.in_motion.slice(0, 5)).map((item) => {
                const holder = item.holder;
                return (
                  <div key={item.id} className="flex items-center gap-2">
                    <button
                      type="button"
                      className={`${rowClass} flex-1`}
                      onClick={() => openItem(item.id)}
                    >
                      <CircleDot className="size-3.5 shrink-0 text-info-foreground" />
                      <span className="min-w-0">
                        <span className="line-clamp-2 [overflow-wrap:anywhere]" title={item.title}>
                          {item.title}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {item.stage}
                          {item.age_seconds !== null && ` · ${span(item.age_seconds * 1000)} ago`}
                          {holder?.title && ` · ${holder.title}`}
                        </span>
                      </span>
                    </button>
                    {holder && (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => openThread(holder.identity)}
                      >
                        {item.stage.startsWith("in review") ? "Review" : "Resume"}
                      </Button>
                    )}
                  </div>
                );
              })}
              {data.in_motion.length > 5 && (
                <Button variant="ghost-muted" size="xs" onClick={() => setExpanded(!expanded)}>
                  {expanded ? "Show fewer" : `Show all ${data.in_motion.length}`}
                </Button>
              )}
            </section>
          )}
          {data && (
            <section>
              <Heading>Next up</Heading>
              {!data.ready.length && <Empty>No items ready to start.</Empty>}
              {data.ready.map((item) => (
                <div key={item.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    className={`${rowClass} flex-1`}
                    onClick={() => openItem(item.id)}
                  >
                    <Priority priority={item.priority} />
                    <span
                      className="min-w-0 line-clamp-2 [overflow-wrap:anywhere]"
                      title={item.title}
                    >
                      {item.title}
                    </span>
                  </button>
                  {repository && !launch.error && (
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => startWork(repository, item.id)}
                    >
                      <Play /> Start
                    </Button>
                  )}
                </div>
              ))}
            </section>
          )}
        </div>
        <div className="@container flex min-w-0 flex-col gap-6">
          {repository && <Conversations repo={repository} now={nowMs} />}
        </div>
      </div>
    </>
  );
}

function Roadmap(props: ProjectHomeProps & { rows: MissionRow[] }) {
  const { desk, repo, rows, openItem } = props;
  const roadmap = useDeskRead<RoadmapResponse>(desk, h.paths.roadmap(repo));
  const all = h.lanes(rows, roadmap.data?.loose ?? []);
  return (
    <>
      <ReadNotice read={roadmap} />
      {all.map((lane) => (
        <section key={lane.name} data-lane={lane.name}>
          <Heading count={lane.count}>{lane.title}</Heading>
          {lane.missions.map((mission) => (
            <MissionLine
              key={mission.id}
              {...props}
              mission={mission}
              startOpen={h.startsOpen(lane.name, all)}
            />
          ))}
          <LooseItems rows={lane.loose} openItem={openItem} />
          {!lane.count && roadmap.data && <Empty>No {lane.hint}.</Empty>}
        </section>
      ))}
    </>
  );
}

function Activity({ repo, desk, rows, openMission, openItem, nowMs }: ProjectRead) {
  const history = useDeskRead<HistoryResponse>(desk, h.paths.week(repo), 60_000);
  const [limit, setLimit] = useState(30);
  const events = history.data?.events ?? [];
  return (
    <section>
      <Heading count={events.length}>Last seven days</Heading>
      <ReadNotice read={history} />
      {history.loading && <Empty>Reading activity…</Empty>}
      {history.data && !events.length && <Empty>No recent activity.</Empty>}
      {events.slice(0, limit).map((event) => (
        <button
          type="button"
          className={`${rowClass} w-full`}
          key={event.commit + event.id}
          disabled={!event.record}
          onClick={() =>
            event.record === "mission"
              ? openMission(
                  event.id,
                  rows.some((r) => r.id === event.id && r.state === "proposed"),
                )
              : openItem(event.id)
          }
        >
          <GitCommitHorizontal className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate" title={event.subject}>
            {event.subject}
          </span>
          <time
            className="shrink-0 text-xs text-muted-foreground"
            dateTime={event.at}
            title={event.at}
          >
            {ago(event.at, nowMs)}
          </time>
        </button>
      ))}
      {events.length > limit && (
        <Button size="xs" variant="ghost-muted" onClick={() => setLimit(limit + 30)}>
          Show more
        </Button>
      )}
    </section>
  );
}

/** Where work stands, as one glyph, as the Desk draws it (desk/src/components/ui.tsx, StatusGlyph). */
const GLYPHS: Record<Status, [typeof Circle, string]> = {
  open: [Circle, "text-muted-foreground"],
  building: [CircleDot, "text-info-foreground"],
  in_review: [Eye, "text-violet-500"],
  changes_requested: [RotateCcw, "text-destructive-foreground"],
  approved: [ShieldCheck, "text-success-foreground"],
  done: [CircleCheck, "text-success-foreground"],
  dropped: [CircleX, "text-muted-foreground/60"],
};
function Glyph({ status }: { status: Status }) {
  const [Icon, tone] = GLYPHS[status];
  return <Icon className={`size-3.5 shrink-0 ${tone}`} aria-label={h.statusWord(status)} />;
}

/** A mission's items per status, as one bar, in the Desk's order and status colours. */
const BAR: Record<Status, string> = {
  open: "bg-muted-foreground/40",
  building: "bg-info",
  in_review: "bg-violet-500",
  changes_requested: "bg-destructive",
  approved: "bg-success/60",
  done: "bg-success",
  dropped: "bg-muted-foreground/20",
};
function ScopeBar({ counts }: { counts: StatusCount[] }) {
  const label = counts.length
    ? counts.map((c) => `${c.count} ${h.statusWord(c.status)}`).join(", ")
    : "No items";
  return (
    <span
      className="flex h-1.5 w-full gap-px overflow-hidden rounded-full bg-secondary"
      role="img"
      aria-label={label}
      title={label}
    >
      {counts.map((c) => (
        <i key={c.status} className={BAR[c.status]} style={{ flex: c.count }} />
      ))}
    </span>
  );
}

const lineFocus =
  "rounded-md outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";
function MissionLine({
  desk,
  repo,
  mission: m,
  startOpen = false,
  openMission,
  openItem,
}: {
  desk: string;
  repo: string;
  mission: MissionRow;
  startOpen?: boolean;
  openMission(id: string, proposed: boolean): void;
  openItem(id: string): void;
}) {
  const [open, setOpen] = useState(startOpen);
  const total = m.counts.reduce((n, c) => n + c.count, 0);
  const done = m.counts.filter((c) => c.status === "done").reduce((n, c) => n + c.count, 0);
  const proposed = m.state === "proposed";
  const status = {
    proposed: "Proposed",
    open: m.begun ? "In progress" : "Agreed",
    stopped: "Stopped",
    stop_pending: "Stopping",
    done: "Done",
  }[m.state];
  return (
    <div data-mission-row={m.id} data-open={open ? "" : undefined}>
      <div className="grid grid-cols-[22px_16px_minmax(0,1fr)_auto_7rem_3rem] items-center gap-2 rounded-md py-1 pr-2 pl-1 hover:bg-accent/50 @max-[720px]:grid-cols-[22px_16px_minmax(0,1fr)_auto_3rem] @max-[480px]:grid-cols-[22px_16px_minmax(0,1fr)_3rem]">
        <button
          type="button"
          data-action="fold"
          aria-expanded={open}
          aria-label={`${open ? "Hide" : "Show"} items for ${m.title}`}
          onClick={() => setOpen(!open)}
          className="grid size-[22px] cursor-pointer place-items-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
        </button>
        <Target
          className={`size-3.5 ${m.in_progress ? "text-info-foreground" : proposed ? "text-warning-foreground" : "text-muted-foreground"}`}
          aria-hidden
        />
        <button
          type="button"
          data-action="mission"
          onClick={() => openMission(m.id, proposed)}
          title={`${m.id} · ${m.title}`}
          className={`flex min-w-0 cursor-pointer flex-col gap-0.5 px-1 py-1 text-left ${lineFocus}`}
        >
          <span className="line-clamp-2 font-medium [overflow-wrap:anywhere]">{m.title}</span>
          <span className="max-w-full truncate text-muted-foreground text-xs">
            <span className="font-mono">{m.id}</span> · {status}
          </span>
        </button>
        <span className="@max-[480px]:hidden">
          {m.waiting.length > 0 ? (
            <span className="whitespace-nowrap text-warning-foreground text-xs">
              {m.waiting.length} need you
            </span>
          ) : null}
        </span>
        <span className="@max-[720px]:hidden">
          <ScopeBar counts={m.counts} />
        </span>
        <span className="text-right font-mono text-muted-foreground text-xs tabular-nums">
          {done}/{total}
        </span>
      </div>
      {open ? <MissionItems desk={desk} repo={repo} id={m.id} openItem={openItem} /> : null}
    </div>
  );
}

/** A mission's items, read when it is folded open, each with who holds it. */
function MissionItems({
  desk,
  repo,
  id,
  openItem,
}: {
  desk: string;
  repo: string;
  id: string;
  openItem(id: string): void;
}) {
  const page = useDeskRead<MissionPage>(desk, h.paths.mission(repo, id));
  const pad = "pb-2 pl-[2.6rem] @max-[560px]:pl-6";
  const { items, threads } = page.data ?? { items: [], threads: [] };
  return (
    <div className={`flex flex-col ${pad}`} data-items={id}>
      <ReadNotice read={page} />
      {page.loading && <Empty>Reading items…</Empty>}
      {page.data && !items.length && <Empty>No items yet.</Empty>}
      {h.sortItems(items).map((row) => (
        <ItemLine
          key={row.id}
          row={row}
          holder={h.holderLine(row, threads)}
          stage
          openItem={openItem}
        />
      ))}
    </div>
  );
}

/** An item's priority as three bars, the Desk's (desk/src/components/ui.tsx, Priority): one for low, three for high, three in the warning colour for critical. */
const LEVELS: Record<ItemRow["priority"], number> = { low: 1, medium: 2, high: 3, critical: 3 };
function Priority({ priority }: { priority: ItemRow["priority"] }) {
  const level = LEVELS[priority];
  const on = priority === "critical" ? "bg-warning-foreground" : "bg-foreground/70";
  return (
    <span
      className="inline-flex h-3 items-end gap-[1.5px]"
      title={`${priority} priority`}
      role="img"
      aria-label={`${priority} priority`}
      data-priority={priority}
    >
      {[1, 2, 3].map((n) => (
        <i
          key={n}
          className={`w-[3px] rounded-[1px] ${n <= level ? on : "bg-border"}`}
          style={{ height: 4 + n * 2.6 }}
        />
      ))}
    </span>
  );
}

function ItemLine({
  row,
  holder,
  stage = true,
  priority,
  openItem,
}: {
  row: ItemRow;
  holder: string | null;
  stage?: boolean;
  priority?: boolean;
  openItem(id: string): void;
}) {
  const blocked = h.blockedLine(row);
  return (
    <button
      type="button"
      data-item-row={row.id}
      onClick={() => openItem(row.id)}
      title={`${row.id} · ${row.title}`}
      className={`grid min-h-8 w-full cursor-pointer grid-cols-[14px_auto_minmax(0,1fr)_auto] items-center gap-2 px-1.5 py-0.5 text-left ${lineFocus}`}
    >
      <Glyph status={row.status} />
      <span className="max-w-32 truncate font-mono text-muted-foreground text-xs @max-[480px]:max-w-20">
        {row.id}
      </span>
      <span className="truncate">{row.title}</span>
      <span className="flex min-w-0 max-w-60 items-center gap-2.5 whitespace-nowrap @max-[560px]:max-w-24 text-muted-foreground text-xs">
        {blocked ? (
          <span className="text-destructive-foreground @max-[728px]:hidden">{blocked}</span>
        ) : null}
        {holder ? (
          <span className="max-w-56 truncate text-foreground/80 @max-[560px]:hidden" data-holder="">
            {holder}
          </span>
        ) : null}
        {row.needs_human ? (
          <span className="text-warning-foreground @max-[560px]:hidden">Needs you</span>
        ) : null}
        {stage ? (
          <span className="truncate">{h.statusWord(row.status, row.approval_note)}</span>
        ) : null}
        {priority ? <Priority priority={row.priority} /> : null}
      </span>
    </button>
  );
}

function LooseItems({ rows, openItem }: { rows: ItemRow[]; openItem(id: string): void }) {
  const [all, setAll] = useState(false);
  if (rows.length === 0) return null;
  const shown = all ? rows : rows.slice(0, h.LOOSE_SHOWN);
  return (
    <div className="flex flex-col pt-1.5 pb-2" data-loose="">
      <div className="px-1.5 py-1 font-semibold text-muted-foreground text-xs">In no mission</div>
      {shown.map((row) => (
        <ItemLine
          key={row.id}
          row={row}
          holder={null}
          stage={row.started}
          priority
          openItem={openItem}
        />
      ))}
      {rows.length > shown.length ? (
        <button
          type="button"
          onClick={() => setAll(true)}
          className={`cursor-pointer self-start px-1.5 py-0.5 text-muted-foreground text-xs ${lineFocus}`}
        >
          Show {rows.length - shown.length} more
        </button>
      ) : null}
    </div>
  );
}
