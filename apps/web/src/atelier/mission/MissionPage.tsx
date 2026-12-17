import { PullRequestGlyph } from "~/components/pullRequest/pullRequestIcons";
import { AlertTriangle, Check, ExternalLink, MessageSquare, User, X } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { HistoryEvent } from "~/atelier/desk-api/HistoryEvent";
import type { HistoryResponse } from "~/atelier/desk-api/HistoryResponse";
import type { ItemPage } from "~/atelier/desk-api/ItemPage";
import type { MissionPage as MissionRead } from "~/atelier/desk-api/MissionPage";
import type { ThreadInfo } from "~/atelier/desk-api/ThreadInfo";
import { useDeskRead, useDeskReads, type DeskAnswer } from "../react/desk";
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
  desk,
  repo,
  id,
  openThread,
  openItem,
  openUrl,
  now: clock = Date.now,
}: MissionPageProps) {
  const now = useNow(clock);
  const [view, setView] = useState<(typeof sections)[number]>("Overview");
  const overview = view === "Overview";
  const read = useDeskRead<MissionRead>(desk, m.paths.mission(repo, id));
  const mission = read.data;
  const ids = mission && overview ? [id, ...mission.items.map((i) => i.id)] : [];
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
            className="min-w-[min(100%,16rem)] flex-1 text-lg font-semibold leading-snug [overflow-wrap:anywhere]"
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
            <ExternalLink /> Open in browser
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
                stale={!!read.error}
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
                    events={events}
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

function Progress({ done, total, word }: { done: number; total: number; word: string }) {
  return (
    <span
      className="h-1 w-full max-w-44 overflow-hidden rounded-full bg-secondary"
      role="img"
      aria-label={`${done} of ${total} ${word}`}
    >
      <span
        className="block h-full rounded-full bg-success"
        style={{ width: total ? `${(done / total) * 100}%` : 0 }}
      />
    </span>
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
  events,
  threads,
  now,
  openItem,
  openThread,
}: {
  mission: MissionRead;
  events: HistoryEvent[];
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
  const work = m.atWork(workers);
  const sentence = m.summary(mission, workers);
  const items = m.counted(mission);
  const merged = m.doneItems(mission, events);
  const notStarted = m.notStarted(mission);
  const outcome = m.section(mission, "Outcome");
  const criteria = m.section(mission, "Success criteria");
  const state = m.pageState(mission);
  const act = (target: m.Target) =>
    target.kind === "item" ? openItem(target.id) : openThread(target.identity);
  return (
    <>
      <div className="flex min-w-0 items-center gap-2.5 px-2 text-muted-foreground text-xs">
        {state === "running" ? (
          <Badge variant="success" data-state="running">
            <span className="size-1.5 rounded-full bg-success" />
            Running
          </Badge>
        ) : (
          <Badge variant="info" data-state={state}>
            {state === "proposed" ? "Proposed" : state === "stopping" ? "Stopping" : "Agreed"}
          </Badge>
        )}
        <Progress done={merged.length} total={items.length} word="done" />
        <span className="shrink-0 tabular-nums">
          {merged.length} of {items.length} done
        </span>
      </div>
      {state === "proposed" && outcome && (
        <div className="px-2 [overflow-wrap:anywhere]">
          <Markdown text={outcome} />
        </div>
      )}
      {state === "stopping" && (
        <p className="px-2 text-xs text-warning-foreground">
          Stop pending{mission.stop_on ? ` on ${mission.stop_on}` : ""}.
        </p>
      )}
      {state !== "proposed" && (
        <p className="max-w-[75ch] px-2 text-pretty text-sm leading-normal" data-summary="">
          {sentence.work}{" "}
          {t3Error ? null : (
            <span className={sentence.needs ? "text-warning-foreground" : undefined}>
              {sentence.warn}
            </span>
          )}
        </p>
      )}
      {m.planNotes(mission).map((note) => (
        <p
          key={note}
          className="max-w-[75ch] px-2 text-muted-foreground text-xs [overflow-wrap:anywhere]"
          data-plan-change=""
        >
          {note}
        </p>
      ))}
      {mission.plan_reviews.length > 0 && (
        <Fold name="Plan reviews" label={mission.plan_reviews.length}>
          {mission.plan_reviews.map((review) => (
            <div key={review.name} className="mb-3 max-w-[75ch] text-xs [overflow-wrap:anywhere]">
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
      {t3Error ? (
        <Note>{`T3 Code's threads could not be read, so threads waiting on you or gone quiet are not shown: ${t3Error}`}</Note>
      ) : null}
      {failed.length ? (
        <Note>{`${failed.length === 1 ? "One thread" : `${failed.length} threads`} could not be read again; what is shown of ${failed.length === 1 ? "it" : "them"} is from the last read that answered: ${failed[0]}`}</Note>
      ) : null}
      <div className="mt-3 grid gap-5">
        {asks.length ? (
          <section data-section="needs-you">
            <Heading warn count={asks.length}>
              Needs you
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
                  <div className="max-w-[75ch] truncate font-medium" title={ask.title}>
                    {ask.title}
                  </div>
                  <div
                    className="max-w-[75ch] truncate text-muted-foreground text-xs"
                    title={ask.line ?? ask.detail}
                  >
                    {ask.detail}
                    {ask.line ? (
                      <>
                        {" "}
                        Last: <span className="font-mono">{ask.line}</span>
                      </>
                    ) : null}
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
        ) : null}
        <section data-section="at-work">
          <Heading count={`${work.length} ${work.length === 1 ? "thread" : "threads"}`}>
            At work
          </Heading>
          {work.length === 0 ? (
            <p className="px-2 text-muted-foreground text-xs">
              No thread is at work on this mission
              {asks.some((a) => a.target.kind === "thread") ? " but those above" : ""}.
            </p>
          ) : null}
          {work.map((w) => (
            <button
              key={w.identity}
              type="button"
              data-row={`thread:${w.identity}`}
              onClick={() => openThread(w.identity)}
              title={`${m.roleWord(w.role)}: ${w.info?.title ?? w.identity}. Open the thread`}
              className="grid h-7 w-full cursor-pointer grid-cols-[6px_minmax(0,14rem)_minmax(0,1fr)_auto] items-center gap-2.5 rounded-md px-2 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset @max-[560px]:grid-cols-[6px_minmax(0,1fr)_auto]"
            >
              <span
                className={`size-1.5 rounded-full ${w.unknown ? "bg-muted-foreground/50" : "bg-success"}`}
                aria-hidden
                data-unknown={w.unknown ? "" : undefined}
              />
              <span className="truncate">{m.workerTitle(w)}</span>
              {w.unknown ? (
                <span className="truncate text-muted-foreground text-xs @max-[560px]:hidden">
                  Not read yet, so whether it is quiet is not known
                </span>
              ) : (
                <span className="truncate font-mono text-muted-foreground text-xs @max-[560px]:hidden">
                  {w.info?.last_line ?? w.info?.title ?? ""}
                </span>
              )}
              <span className="text-muted-foreground text-xs tabular-nums">
                {m.running(w, now) ?? ""}
              </span>
            </button>
          ))}
        </section>
      </div>
      <div className="mt-4">
        <Fold name="Not started" label={notStarted.label}>
          <ItemList
            rows={notStarted.rows.map((row) => ({ row, note: m.startNote(row) }))}
            openItem={openItem}
          />
        </Fold>
        <Fold name="Done" label={merged.length}>
          <ItemList
            rows={merged.map((row) => ({ row, note: m.endNote(row, events, now) }))}
            openItem={openItem}
          />
          {merged.length ? (
            <p className="mt-1 text-muted-foreground text-xs">
              Merge times are read from commit subjects, so they are approximate.
            </p>
          ) : null}
        </Fold>
        <Fold name="Outcome and success criteria" label="">
          <div className="flex flex-col gap-3">
            {outcome ? (
              <Markdown text={outcome} />
            ) : (
              <p className="text-muted-foreground text-xs">The mission's record has no Outcome.</p>
            )}
            {criteria ? (
              <>
                <h3 className="font-medium text-muted-foreground text-xs">Success criteria</h3>
                <Markdown text={criteria} />
              </>
            ) : null}
          </div>
        </Fold>
      </div>
    </>
  );
}

function ItemList({
  rows,
  openItem,
}: {
  rows: { row: { id: string; title: string }; note: string }[];
  openItem(id: string): void;
}) {
  if (!rows.length) return <p className="text-muted-foreground text-xs">None.</p>;
  return (
    <div className="flex max-w-[75ch] flex-col">
      {rows.map(({ row, note }) => (
        <button
          key={row.id}
          type="button"
          data-row={`item:${row.id}`}
          onClick={() => openItem(row.id)}
          title={`${row.id}: open its page`}
          className="grid h-7 cursor-pointer grid-cols-[minmax(0,1fr)_fit-content(60%)] items-center gap-2.5 rounded-md px-2 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
          <span className="truncate">{row.title}</span>
          <span className="truncate text-muted-foreground text-xs" title={note}>
            {note}
          </span>
        </button>
      ))}
    </div>
  );
}

const stageClass: Record<m.Stage, string> = {
  building: "bg-info",
  review: "bg-violet-500",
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
          <p className="text-muted-foreground text-xs">The mission's record has no Result.</p>
        )}
      </div>
      <Heading>Where the time went</Heading>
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
