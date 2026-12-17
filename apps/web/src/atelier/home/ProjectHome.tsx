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
  ArrowUpRight,
  MessageCircle,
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
import { Work, MissionActivity } from "../mission/Details";
import { Progress } from "./Progress";
import { ago, asksYou, span, leadThread, section as missionSection } from "../mission/model";
import { useDeskRead } from "../react/desk";
import { Button } from "~/components/ui/button";
import { Conversations } from "./Conversations";
import { Empty, Heading, ReadNotice, rowClass, Sections } from "./parts";
import * as h from "./model";

export type ProjectHomeProps = {
  focus?: string | undefined;
  selectMission?(id: string): void;
  section?: string | undefined;
  selectSection?(section: string): void;
  desk: string;
  repo: string;
  openMission(id: string, proposed: boolean): void;
  openItem(id: string): void;
  now?: () => number;
};

const sections = ["Missions", "Work queue", "Roadmap", "History", "Activity"] as const;

export function ProjectHome(props: ProjectHomeProps) {
  const { desk, repo, section, selectSection } = props;
  const [localView, setLocalView] = useState<(typeof sections)[number]>("Missions");
  const view = sections.find((option) => option === section) ?? localView;
  const setView = selectSection ?? setLocalView;
  const history = view === "History";
  const [localChoice, chooseLocal] = useState<string | null>(null);
  const choice = props.focus ?? localChoice;
  const choose = props.selectMission ?? chooseLocal;
  const read = useDeskRead<MissionsResponse>(
    desk,
    h.paths.missions(repo) + (history ? "?done=true" : ""),
    30_000,
  );
  const rows = read.data?.missions ?? [];
  const now = (props.now ?? Date.now)();
  const fetched = read.data?.fetched;
  const attention = rows.filter(
    (r) => r.waiting.length || r.state === "proposed" || r.state === "stop_pending",
  );
  const other = rows.filter((r) => !attention.includes(r));
  const current =
    rows.find((r) => r.id === choice) ?? attention[0] ?? other.find((r) => r.begun) ?? other[0];
  return (
    <div
      className="@container h-full min-h-0 overflow-y-auto scrollbar-gutter-both text-sm text-foreground"
      data-project-home={view}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-6 py-5 @max-[560px]:px-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="min-w-0 truncate px-2 text-xl font-semibold tracking-tight">{repo}</h1>
          {fetched?.at && (
            <span
              className="px-2 text-xs text-muted-foreground"
              title={"Last repository fetch · " + fetched.at}
            >
              Fetched {ago(fetched.at, now)}
            </span>
          )}
        </div>
        <Sections label="Project views" options={sections} value={view} select={setView} />
        <ReadNotice read={read} />
        {fetched?.error && (
          <p role="alert" className="break-words px-2 text-xs text-destructive-foreground">
            Fetch {repo} · {fetched.error}
          </p>
        )}
        {view === "Missions" && current && (
          <div className="grid min-w-0 gap-6 @min-[820px]:grid-cols-[minmax(14rem,28%)_minmax(0,1fr)]">
            {rows.length > 1 && (
              <select
                aria-label="Select mission"
                className="w-full min-w-0 rounded-md border bg-background px-2 py-2 text-sm @min-[820px]:hidden"
                value={current.id}
                onChange={(e) => choose(e.target.value)}
              >
                {rows.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            )}
            <div className="hidden min-w-0 flex-col gap-5 @min-[820px]:flex @min-[820px]:border-r @min-[820px]:pr-4">
              {[
                { name: "Needs you", missions: attention },
                { name: "Active missions", missions: other.filter((m) => m.begun) },
                { name: "Upcoming", missions: other.filter((m) => !m.begun) },
              ].map(
                ({ name, missions }) =>
                  missions.length > 0 && (
                    <section key={name}>
                      <Heading count={missions.length} warn={name === "Needs you"}>
                        {name}
                      </Heading>
                      {missions.map((m) => {
                        const total = m.counts.reduce(
                          (n, c) => (c.status === "dropped" ? n : n + c.count),
                          0,
                        );
                        const done = m.counts.find((c) => c.status === "done")?.count ?? 0;
                        return (
                          <button
                            type="button"
                            aria-pressed={m.id === current.id}
                            key={m.id}
                            title={m.title}
                            onClick={() => choose(m.id)}
                            className="my-1 flex w-full min-w-0 cursor-pointer flex-col gap-2 rounded-md border border-transparent px-3 py-3 text-left hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring aria-pressed:border-border aria-pressed:bg-muted"
                          >
                            <span className="line-clamp-3 font-medium leading-snug [overflow-wrap:anywhere]">
                              {m.title}
                            </span>
                            <span className="flex w-full items-center gap-2 text-xs tabular-nums text-muted-foreground">
                              {m.state === "proposed" ? (
                                "Review plan"
                              ) : m.state === "stop_pending" ? (
                                "Stop pending"
                              ) : m.waiting.length ? (
                                m.waiting.length + " waiting"
                              ) : total ? (
                                <>
                                  <span className="h-1.5 max-w-28 flex-1 overflow-hidden rounded-full bg-muted-foreground/20">
                                    <span
                                      className="block h-full bg-success"
                                      style={{ width: (done / total) * 100 + "%" }}
                                    />
                                  </span>
                                  {done}/{total}
                                </>
                              ) : (
                                "No work items"
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </section>
                  ),
              )}
              <RecentMissions
                desk={desk}
                repo={repo}
                openMission={props.openMission}
                history={() => setView("History")}
              />
            </div>
            <MissionFocus key={current.id} {...props} selected={current} />
          </div>
        )}
        {view === "Missions" && !current && !!read.data && (
          <Empty>No open missions. Showing the project work queue.</Empty>
        )}
        {(view === "Work queue" || (view === "Missions" && !current && !!read.data)) && (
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

function RecentMissions({
  desk,
  repo,
  openMission,
  history,
}: Pick<ProjectHomeProps, "desk" | "repo" | "openMission"> & { history(): void }) {
  const read = useDeskRead<MissionsResponse>(desk, h.paths.missions(repo) + "?done=true", 120_000);
  const rows = read.data?.missions ?? [];
  if (!read.error && !rows.length) return null;
  return (
    <section>
      <Heading
        action={
          <Button variant="ghost-muted" size="xs" onClick={history}>
            See history
            <ChevronRight />
          </Button>
        }
      >
        Finished
      </Heading>
      <ReadNotice read={read} />
      {rows.slice(0, 4).map((m) => (
        <button
          key={m.id}
          type="button"
          title={m.title}
          className={rowClass + " w-full text-muted-foreground hover:text-foreground"}
          onClick={() => openMission(m.id, false)}
        >
          {m.state === "stopped" ? (
            <CircleX aria-label="Stopped" className="size-3.5 shrink-0" />
          ) : (
            <CircleCheck aria-label="Completed" className="size-3.5 shrink-0" />
          )}
          <span className="line-clamp-2 text-[13px]">{m.title}</span>
        </button>
      ))}
    </section>
  );
}

function MissionFocus({
  desk,
  repo,
  selected,
  openItem,
  openMission,
}: ProjectHomeProps & { selected: MissionRow }) {
  const read = useDeskRead<MissionPage>(desk, h.paths.mission(repo, selected.id), 30_000);
  const mission = read.data;
  const { openThread, openMission: showMission } = useAtelier();
  const lead = mission && leadThread(mission);
  const needs = mission?.items.filter(asksYou) ?? [];
  const outcome = mission && missionSection(mission, "Outcome");
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-col items-start gap-3 px-2">
        <h2 className="text-lg leading-snug font-semibold text-balance [overflow-wrap:anywhere]">
          {selected.title}
        </h2>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => openMission(selected.id, selected.state === "proposed")}
          >
            {selected.state === "proposed" ? "Review plan" : "Open mission"}
            <ArrowUpRight />
          </Button>
          {lead && (
            <Button variant="ghost" size="sm" onClick={() => openThread(lead.identity)}>
              <MessageCircle />
              Talk to {lead.role}
            </Button>
          )}
        </div>
      </header>
      <ReadNotice read={read} />
      {read.loading && <Empty>Loading mission…</Empty>}
      {mission && (
        <>
          {mission.fetched.error && (
            <p role="alert" className="px-2 text-xs text-warning-foreground">
              {mission.fetched.error}
            </p>
          )}
          {selected.state === "proposed" && outcome && (
            <p className="line-clamp-3 max-w-[70ch] px-2 text-muted-foreground">{outcome}</p>
          )}
          <Progress mission={mission} />
          {!!needs.length && (
            <section>
              <Heading warn count={needs.length}>
                Decisions
              </Heading>
              {needs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={rowClass + " w-full"}
                  onClick={() => openItem(item.id)}
                >
                  {item.title}
                  <ChevronRight className="ml-auto size-4 shrink-0" />
                </button>
              ))}
            </section>
          )}
          <Work
            mission={mission}
            desk={desk}
            repo={repo}
            openItem={openItem}
            stale={!!read.error || !!mission.fetched.error}
            preview
            showAll={() => showMission(desk, repo, selected.id, "Work")}
          />
          <MissionActivity compact mission={mission} desk={desk} repo={repo} openItem={openItem} />
        </>
      )}
    </div>
  );
}

function Desk(props: ProjectRead & { missionsLoaded: boolean }) {
  const { repo, desk, openMission, openItem, rows, nowMs } = props;
  const { repositories, startWork, openThread, openInbox } = useAtelier();
  const repository = repositories.find((r) => r.desk === desk && r.repo === repo);
  const launch = useDeskRead<LaunchResponse>(desk, h.paths.launch(repo), 30_000);
  const data = launch.data;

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
              <Heading>Ready to start</Heading>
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
  in_review: [Eye, "text-warning-foreground"],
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
  in_review: "bg-warning",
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
  const total = m.counts.reduce((n, c) => (c.status === "dropped" ? n : n + c.count), 0);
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
          <span className="max-w-full truncate text-muted-foreground text-xs">{status}</span>
        </button>
        <span className="@max-[480px]:hidden">
          {m.waiting.length > 0 ? (
            <span className="whitespace-nowrap text-warning-foreground text-xs">
              {m.waiting.length} need you
            </span>
          ) : null}
        </span>
        <span className="@max-[720px]:hidden">
          <ScopeBar counts={m.counts.filter((c) => c.status !== "dropped")} />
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
  const [showAll, setShowAll] = useState(false);
  const pad = "pb-2 pl-[2.6rem] @max-[560px]:pl-6";
  const { items, threads } = page.data ?? { items: [], threads: [] };
  const sorted = h.sortItems(items);
  const visible = showAll ? sorted : sorted.slice(0, 5);
  return (
    <div className={`flex min-w-0 flex-col ${pad}`} data-items={id}>
      <ReadNotice read={page} />
      {page.loading && <Empty>Reading items…</Empty>}
      {page.data && !items.length && <Empty>No items yet.</Empty>}
      {visible.map((row) => (
        <ItemLine
          key={row.id}
          row={row}
          holder={h.holderLine(row, threads)}
          stage
          openItem={openItem}
        />
      ))}
      {sorted.length > 5 && (
        <Button
          className="mt-1 self-start"
          size="xs"
          variant="ghost-muted"
          aria-expanded={showAll}
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? "Show fewer" : `Show ${sorted.length - 5} more`}
        </Button>
      )}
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
  const blocked = row.waiting_on.length;
  const waiting = asksYou(row);
  const label = waiting
    ? "Needs you"
    : blocked
      ? `Waiting on ${blocked}`
      : row.startable && row.status === "open"
        ? "Ready"
        : stage
          ? h.statusWord(row.status, row.approval_note)
          : null;
  return (
    <button
      type="button"
      data-item-row={row.id}
      onClick={() => openItem(row.id)}
      title={[row.id, row.title, h.blockedLine(row), holder].filter(Boolean).join(" · ")}
      className={`grid min-h-8 w-full cursor-pointer grid-cols-[14px_minmax(0,1fr)_auto] items-center gap-2 px-1.5 py-1.5 text-left ${lineFocus}`}
    >
      <Glyph status={row.status} />
      <span className="line-clamp-2 wrap-anywhere">{row.title}</span>
      <span className="flex min-w-0 max-w-60 items-center gap-2.5 whitespace-nowrap @max-[560px]:max-w-24 text-muted-foreground text-xs">
        {label && (
          <span
            className={
              waiting ? "truncate text-warning-foreground" : "truncate first-letter:uppercase"
            }
          >
            {label}
          </span>
        )}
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
      <div className="px-1.5 py-1 font-semibold text-muted-foreground text-xs">Standalone work</div>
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
