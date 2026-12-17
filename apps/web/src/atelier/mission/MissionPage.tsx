import { PullRequestGlyph } from "~/components/pullRequest/pullRequestIcons";
import { AlertTriangle, Check, ExternalLink, MessageSquare, User, X } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { HistoryEvent } from "~/atelier/desk-api/HistoryEvent";
import type { HistoryResponse } from "~/atelier/desk-api/HistoryResponse";
import type { ItemPage } from "~/atelier/desk-api/ItemPage";
import type { MissionPage as MissionRead } from "~/atelier/desk-api/MissionPage";
import type { ThreadInfo } from "~/atelier/desk-api/ThreadInfo";
import { useDeskRead, useDeskReads, type DeskAnswer } from "../react/desk";
import { Progress } from "../home/Progress";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { CollapsibleSectionHeader } from "~/components/ui/collapsible-section-header";
import { Heading, ReadNotice, Sections } from "../home/parts";
import { Work, Documents, MissionActivity, MissionConversations } from "./Details";
import { Kbd } from "~/components/ui/kbd";
import { Markdown } from "./markdown";
import * as m from "./model";

export type MissionPageProps = {
  /** The Desk, as `desk.urls` names it, and the mission's repository and ID there. */
  section?: string | undefined;
  selectSection?(section: string): void;
  desk: string;
  repo: string;
  id: string;
  openThread(identity: string): void;
  openItem(id: string): void;
  /** Opens a pull request on the forge. */
  openUrl(url: string): void;
  /** The clock; a fixture gives a fixed one. */
  now?: () => number;
};

/** The clock, read again every 30 seconds so ages move between reads. */
function useNow(clock: () => number): number {
  const [now, setNow] = useState(clock);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Refresh relative timestamps as the clock advances.
  useEffect(() => {
    const timer = setInterval(() => setNow(clock()), 30_000);
    return () => clearInterval(timer);
  }, [clock]);
  return now;
}

const sections = ["Overview", "Work", "Conversations", "Documents", "Activity"] as const;

export function MissionPage({
  section,
  selectSection,
  desk,
  repo,
  id,
  openThread,
  openItem,
  openUrl,
  now: clock = Date.now,
}: MissionPageProps) {
  const now = useNow(clock);
  const [localView, setLocalView] = useState<(typeof sections)[number]>("Overview");
  const view = sections.find((option) => option === section) ?? localView;
  const setView = selectSection ?? setLocalView;
  const overview = view === "Overview";
  const read = useDeskRead<MissionRead>(desk, m.paths.mission(repo, id));
  const mission = read.data;
  const ids =
    mission && overview && ["done", "dropped"].includes(mission.mission.status)
      ? [id, ...mission.items.map((i) => i.id)]
      : [];
  const history = useDeskReads<HistoryResponse>(
    desk,
    ids.length ? [m.paths.history(repo, ids)] : [],
    30_000,
  );
  const historyAnswer = [...history.values()][0];
  const events = historyAnswer?.data?.events ?? [];
  const historyError = historyAnswer?.error ?? null;
  const state = mission ? m.pageState(mission) : null;
  const finished = state === "done" || state === "dropped";
  // A finished mission's threads are about something else now; only its merged items' pages are read, for their pull requests.
  const threadIds = mission && overview && !finished ? m.listedIdentities(mission) : [];
  const threadReads = useDeskReads<ThreadInfo>(desk, threadIds.map(m.paths.thread));
  const itemIds =
    mission && overview && finished
      ? mission.items.filter((i) => i.status === "done").map((i) => i.id)
      : [];
  const itemReads = useDeskReads<ItemPage>(
    desk,
    itemIds.map((item) => m.paths.item(repo, item)),
    60_000,
  );

  const root = useRef<HTMLDivElement>(null);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Focus the newly mounted mission panel for keyboard navigation.
  useEffect(() => root.current?.focus({ preventScroll: true }), []);
  const lead = mission ? m.leadThread(mission) : null;
  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement;
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      target.closest("input, textarea, [contenteditable]")
    )
      return;
    if ((event.key === "l" || event.key === "L") && lead) {
      event.preventDefault();
      openThread(lead.identity);
    }
  };

  const title = mission?.mission.title ?? id;
  return (
    <div
      ref={root}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      data-mission-page={state ?? "loading"}
      className="@container h-full min-h-0 overflow-y-auto scrollbar-gutter-both text-foreground outline-none"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-5 text-sm @max-[560px]:px-3">
        <header className="flex min-w-0 flex-wrap items-center gap-3 px-2">
          <h1
            className="min-w-[min(100%,24rem)] flex-1 text-xl font-semibold tracking-tight leading-snug [overflow-wrap:anywhere]"
            title={`${id}: ${title}`}
          >
            {title}
          </h1>
          {lead ? (
            <Button
              size="xs"
              variant="default"
              onClick={() => openThread(lead.identity)}
              data-action="lead"
              title={`Open the ${lead.role}'s thread`}
            >
              <MessageSquare />
              {lead.role === "lead" ? "Talk to lead" : "Talk to planner"}
              <Kbd>L</Kbd>
            </Button>
          ) : null}
          <Button
            size="xs"
            variant="ghost-muted"
            onClick={() =>
              openUrl(`${desk}/r/${encodeURIComponent(repo)}/mission/${encodeURIComponent(id)}`)
            }
          >
            <ExternalLink /> {mission?.can_authorize ? "Approve in Desk" : "Open in browser"}
          </Button>
        </header>
        <Sections label="Mission views" options={sections} value={view} select={setView} />
        <ReadNotice read={read} />
        {read.loading && <p className="px-2 text-muted-foreground">Reading the mission…</p>}
        {mission && (
          <>
            {overview && mission.pull_request && (
              <div className="px-2">
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => openUrl(mission.pull_request!.url)}
                >
                  <PullRequestGlyph.pullRequest /> Plan #{mission.pull_request.number} ·{" "}
                  {mission.pull_request.state.toLowerCase()}
                </Button>
              </div>
            )}
            {mission.fetched.error && (
              <Note>
                Fetch {repo} · {mission.fetched.error}
              </Note>
            )}
            {view === "Work" && (
              <Work
                mission={mission}
                desk={desk}
                repo={repo}
                openItem={openItem}
                stale={!!read.error || !!mission.fetched.error}
              />
            )}
            {view === "Conversations" && (
              <MissionConversations mission={mission} openThread={openThread} />
            )}
            {view === "Documents" && <Documents mission={mission} desk={desk} repo={repo} />}
            {view === "Activity" && (
              <MissionActivity mission={mission} desk={desk} repo={repo} openItem={openItem} />
            )}
            {overview && (
              <div className="flex flex-col gap-2">
                {historyError && <Note>{historyError.message}</Note>}
                {finished ? (
                  <Retro
                    mission={mission}
                    events={events}
                    pages={itemReads}
                    repo={repo}
                    now={now}
                    openItem={openItem}
                    openUrl={openUrl}
                  />
                ) : (
                  <Running
                    mission={mission}
                    desk={desk}
                    repo={repo}
                    stale={!!read.error || !!mission.fetched.error}
                    showWork={() => setView("Work")}
                    threads={threadReads}
                    now={now}
                    openItem={openItem}
                    openThread={openThread}
                  />
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p
      className="max-w-[75ch] px-2 text-destructive-foreground text-xs [overflow-wrap:anywhere]"
      data-note=""
    >
      {children}
    </p>
  );
}

/** A section folded to one line that opens in place. */
function Fold({ name, label, children }: { name: string; label: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section data-fold={name}>
      <CollapsibleSectionHeader
        expanded={open}
        onClick={() => setOpen(!open)}
        accessory={<span className="shrink-0 font-normal tabular-nums">{label}</span>}
      >
        {name}
      </CollapsibleSectionHeader>
      {open ? <div className="px-2 pt-1 pb-3">{children}</div> : null}
    </section>
  );
}

function Running({
  mission,
  desk,
  repo,
  stale,
  showWork,
  threads,
  now,
  openItem,
  openThread,
}: {
  mission: MissionRead;
  desk: string;
  repo: string;
  stale: boolean;
  showWork(): void;
  threads: Map<string, DeskAnswer<ThreadInfo>>;
  now: number;
  openItem(id: string): void;
  openThread(identity: string): void;
}) {
  // Each listed thread's last answer, kept through a failed read, by the identity it was asked for.
  const infos = new Map<string, ThreadInfo>();
  const failed: string[] = [];
  for (const identity of m.listedIdentities(mission)) {
    const answer = threads.get(m.paths.thread(identity));
    if (answer?.data) infos.set(identity, answer.data);
    if (answer?.error) failed.push(`${m.paths.thread(identity)}: ${answer.error.message}`);
  }
  // T3 Code's threads are the Desk's to read; a mission whose threads could not be read is never said to need nothing.
  const t3Error = mission.t3.reachable
    ? null
    : (mission.t3.error ?? "the Desk has not read T3 Code's threads");
  const workers = m.liveWorkers(mission, infos, now);
  const asks = m.asks(mission, workers);
  const active = workers.filter((w) => !w.quiet && !w.waiting && !w.unknown);
  const planNotes = m.planNotes(mission);
  const outcome = m.section(mission, "Outcome");
  const criteria = m.section(mission, "Success criteria");
  const state = m.pageState(mission);
  const act = (target: m.Target) =>
    target.kind === "item" ? openItem(target.id) : openThread(target.identity);
  return (
    <>
      <div className="flex min-w-0 flex-col gap-5 pt-1">
        {state !== "running" && (
          <div className="px-2 text-sm font-medium">
            {state === "stopping"
              ? "Stop pending"
              : state === "proposed"
                ? "Plan awaiting review"
                : "Plan agreed"}
            {mission.stop_on && (
              <span className="ml-2 text-xs text-muted-foreground">{mission.stop_on}</span>
            )}
          </div>
        )}
        <Progress mission={mission} />
        {t3Error && <Note>Conversation status unavailable · {t3Error}</Note>}
        {!!failed.length && (
          <details className="px-2 text-xs text-warning-foreground">
            <summary className="cursor-pointer">
              Could not refresh {failed.length} conversations
            </summary>
            {failed.map((message) => (
              <p className="wrap-anywhere" key={message}>
                {message}
              </p>
            ))}
          </details>
        )}
        {!!asks.length && (
          <section data-section="needs-you">
            <Heading warn count={asks.length}>
              Needs attention
            </Heading>
            {asks.map((ask) => (
              <div
                key={ask.key}
                data-row={ask.key}
                className="grid grid-cols-[14px_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-1 border-border px-2 py-2 [&+&]:border-t @max-[560px]:grid-cols-[14px_minmax(0,1fr)]"
              >
                {ask.icon === "user" ? (
                  <User className="size-3.5 text-warning-foreground" aria-hidden />
                ) : (
                  <AlertTriangle className="size-3.5 text-warning-foreground" aria-hidden />
                )}
                <div className="min-w-0">
                  <div className="line-clamp-2 max-w-[75ch] font-medium" title={ask.title}>
                    {ask.title}
                  </div>
                  <div
                    className="line-clamp-2 max-w-[75ch] text-muted-foreground text-xs"
                    title={ask.line ?? ask.detail}
                  >
                    {ask.detail}
                  </div>
                </div>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => act(ask.target)}
                  className="@max-[560px]:col-start-2 @max-[560px]:justify-self-start"
                >
                  {ask.button}
                </Button>
              </div>
            ))}
          </section>
        )}
        {state === "proposed" && outcome && (
          <div className="px-2">
            <Markdown text={outcome} />
          </div>
        )}
        {planNotes.length > 0 && (
          <section>
            <Heading>Plan status</Heading>
            {planNotes.map((note) => (
              <p key={note} className="max-w-[70ch] px-2 text-sm wrap-anywhere">
                {note}
              </p>
            ))}
          </section>
        )}
        <div className="grid min-w-0 gap-6 @min-[780px]:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-5">
            <Work
              mission={mission}
              desk={desk}
              repo={repo}
              openItem={openItem}
              stale={stale}
              preview
              showAll={showWork}
            />
          </div>
          <aside className="flex min-w-0 flex-col gap-4">
            {active.length > 0 && (
              <section>
                <Heading count={active.length}>Working now</Heading>
                {active.map((w) => (
                  <button
                    type="button"
                    key={w.identity}
                    title={w.info?.last_line ?? w.identity}
                    onClick={() => openThread(w.identity)}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-left hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <span className="size-1.5 shrink-0 rounded-full bg-success" />
                    <span className="min-w-0 flex-1 truncate">
                      {w.info?.title || m.workerTitle(w)}
                    </span>
                    <span className="text-xs text-muted-foreground">{m.running(w, now)}</span>
                  </button>
                ))}
              </section>
            )}
            {state !== "proposed" && outcome && (
              <Fold name="Outcome" label="">
                <Markdown text={outcome} />
              </Fold>
            )}
            {criteria && (
              <Fold name="Success criteria" label="">
                <Markdown text={criteria} />
              </Fold>
            )}
            {mission.plan_reviews.length > 0 && (
              <Fold name="Plan reviews" label={mission.plan_reviews.length}>
                {mission.plan_reviews.map((review) => (
                  <div
                    key={review.name}
                    className="mb-3 max-w-[75ch] text-xs [overflow-wrap:anywhere]"
                  >
                    <p className="font-medium">
                      Round {review.round} · {review.verdict ?? "No verdict"} · {review.name}
                    </p>
                    {review.findings.map((finding) => (
                      <details key={finding.name} className="mt-1 text-muted-foreground">
                        <summary className="cursor-pointer">
                          {finding.open && <span className="text-warning-foreground">Open · </span>}
                          {finding.title}
                        </summary>
                        {finding.text && <Markdown text={finding.text} />}
                        {finding.answer && (
                          <p>
                            {finding.answer.kind === "fixed"
                              ? `Fixed in ${finding.answer.commit}`
                              : `Declined · ${finding.answer.reason}`}
                          </p>
                        )}
                      </details>
                    ))}
                  </div>
                ))}
              </Fold>
            )}
          </aside>
        </div>
      </div>
    </>
  );
}

const stageClass: Record<m.Stage, string> = {
  building: "bg-info",
  review: "bg-primary",
  conditional: "bg-warning",
  merging: "bg-success",
};
const stageName: Record<m.Stage, string> = {
  building: "Building",
  review: "In review",
  conditional: "Conditionally approved",
  merging: "Approved, merging",
};
const rounds = (n: number) => `${n} ${n === 1 ? "round" : "rounds"}`;

function Retro({
  mission,
  events,
  pages,
  repo,
  now,
  openItem,
  openUrl,
}: {
  mission: MissionRead;
  events: HistoryEvent[];
  pages: Map<string, DeskAnswer<ItemPage>>;
  repo: string;
  now: number;
  openItem(id: string): void;
  openUrl(url: string): void;
}) {
  const read = new Map<string, ItemPage>();
  for (const item of mission.items) {
    const answer = pages.get(m.paths.item(repo, item.id));
    if (answer?.data) read.set(item.id, answer.data);
  }
  const items = m.counted(mission);
  const merged = m.retroItems(mission, events, read, now);
  const closed = m.closedAt(events, mission.mission.id);
  const planned = m.planMergedAt(events, mission.mission.id);
  const drawn = m.lanes(mission, events, now);
  const result = m.section(mission, "Result");
  const dropped = mission.mission.status === "dropped";
  const when = closed
    ? ` ${dropped ? "Dropped" : "Closed"} ${m.ago(closed, now)}${planned ? `, ${m.span(Date.parse(closed) - Date.parse(planned))} after the plan merged` : ""}.`
    : "";
  return (
    <>
      <div className="flex min-w-0 items-center gap-2.5 px-2 text-muted-foreground text-xs">
        <Badge variant="secondary" data-state={dropped ? "dropped" : "done"}>
          {dropped ? <X /> : <Check />}
          {dropped ? "Dropped" : "Done"}
        </Badge>
        <span className="min-w-0 truncate" data-closed="">
          {merged.length} of {items.length} done.{when}
        </span>
      </div>
      <Heading>Result</Heading>
      <div className="px-2 [overflow-wrap:anywhere]" data-section="result">
        {result ? (
          <Markdown text={result} />
        ) : (
          <p className="text-muted-foreground text-xs">No result recorded.</p>
        )}
      </div>
      <Heading>Timeline</Heading>
      <section className="px-2" data-section="lanes">
        {drawn.lanes.length === 0 ? (
          <p className="text-muted-foreground text-xs">It had no items.</p>
        ) : null}
        {drawn.lanes.length ? (
          <>
            <div className="mb-2 flex flex-wrap gap-x-3.5 gap-y-1 text-muted-foreground text-xs">
              {(Object.keys(stageName) as m.Stage[]).map((stage) => (
                <span key={stage} className="inline-flex items-center gap-1.5" data-legend={stage}>
                  <i className={`size-2.5 rounded-sm ${stageClass[stage]}`} />
                  {stageName[stage]}
                </span>
              ))}
            </div>
            {drawn.lanes.map((lane) => (
              <Lane key={lane.item.id} lane={lane} from={drawn.from} to={drawn.to} />
            ))}
            <div className="mt-1 grid grid-cols-[minmax(0,12rem)_minmax(0,1fr)_7rem] gap-2.5 text-muted-foreground text-xs @max-[560px]:grid-cols-[6rem_minmax(0,1fr)]">
              <span />
              <div className="flex justify-between border-border border-t pt-0.5">
                <span>{planned ? "plan merged" : "first step"}</span>
                <span>{m.span(drawn.to - drawn.from)}</span>
                <span>{closed ? (dropped ? "dropped" : "closed") : "now"}</span>
              </div>
            </div>
            <p className="mt-1 max-w-[75ch] text-muted-foreground text-xs">
              The lanes are read from commit subjects, so their times are approximate.
            </p>
          </>
        ) : null}
      </section>
      <Heading
        count={merged.length > 1 ? `${merged.length}, most review rounds first` : merged.length}
      >
        Done
      </Heading>
      <section className="flex max-w-[75ch] flex-col" data-section="merged">
        {[...pages.values()].map(
          (page) => page.error && <ReadNotice key={page.error.message} read={page} />,
        )}
        {merged.map(({ item, rounds: n, took, pr }) => (
          <button
            key={item.id}
            type="button"
            data-row={`item:${item.id}`}
            onClick={() => (pr ? openUrl(pr.url) : openItem(item.id))}
            title={
              pr
                ? `${item.id}: open pull request #${pr.number} on the forge`
                : `${item.id}: its pull request is not known; open its page`
            }
            className="grid h-7 cursor-pointer grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-2.5 rounded-md px-2 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <span
              className="inline-flex items-center gap-1 text-muted-foreground text-xs"
              data-pr={pr ? pr.number : "unknown"}
            >
              <PullRequestGlyph.pullRequest className="size-3" aria-hidden />
              {pr ? `#${pr.number}` : "not known"}
            </span>
            <span className="truncate">{item.title}</span>
            <span className="text-muted-foreground text-xs tabular-nums">
              {rounds(n)}
              {took !== null ? ` · ${m.span(took)}` : ""}
            </span>
          </button>
        ))}
        {merged.length === 0 ? (
          <p className="px-2 text-muted-foreground text-xs">No item of it is done.</p>
        ) : null}
      </section>
    </>
  );
}

function Lane({ lane, from, to }: { lane: m.Lane; from: number; to: number }) {
  const width = Math.max(1, to - from);
  const pct = (at: number) => `${(Math.max(0, Math.min(width, at - from)) / width) * 100}%`;
  return (
    <div
      data-lane={lane.item.id}
      className="grid h-6 grid-cols-[minmax(0,12rem)_minmax(0,1fr)_7rem] items-center gap-2.5 @max-[560px]:grid-cols-[6rem_minmax(0,1fr)]"
    >
      <span className="truncate text-xs" title={`${lane.item.id}: ${lane.item.title}`}>
        {lane.item.title}
      </span>
      <div className="relative h-2.5">
        {lane.spans.map((s) => (
          <i
            key={s.stage + ":" + s.from + ":" + s.to}
            data-span={s.stage}
            title={`${stageName[s.stage]} ${m.span(s.to - s.from)}`}
            className={`absolute top-0 h-full min-w-[3px] rounded-sm ${stageClass[s.stage]}`}
            style={{ left: pct(s.from), width: `calc(${pct(s.to)} - ${pct(s.from)})` }}
          />
        ))}
      </div>
      <span className="truncate text-right text-muted-foreground text-xs tabular-nums @max-[560px]:hidden">
        {lane.spans.length
          ? `${lane.dropped ? "dropped · " : ""}${rounds(lane.rounds)}${lane.took !== null ? ` · ${m.span(lane.took)}` : ""}`
          : lane.dropped
            ? "dropped"
            : "no step recorded"}
      </span>
    </div>
  );
}
