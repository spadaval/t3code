import {
  ChevronDown,
  ChevronRight,
  FileText,
  GitCommitHorizontal,
  MessageSquare,
  Play,
  CircleDot,
  CheckCircle2,
  Clock,
  Circle,
  Search,
} from "lucide-react";
import { useState } from "react";
import { Button } from "~/components/ui/button";
import { useVisibleThreadShells } from "~/state/entities";
import { useAtelier } from "../context";
import type { DocResponse } from "../desk-api/DocResponse";
import type { MissionHistoryResponse } from "../desk-api/MissionHistoryResponse";
import type { MissionPage } from "../desk-api/MissionPage";
import { sortItems, statusWord } from "../home/model";
import { Empty, Heading, ReadNotice, rowClass } from "../home/parts";
import { useDeskRead } from "../react/desk";
import { Markdown } from "./markdown";
import { ago, groupAgents, paths, roleWord, startNote, workAction } from "./model";

type Props = { mission: MissionPage; desk: string; repo: string };

export function Work({
  mission,
  desk,
  repo,
  openItem,
  stale,
  preview = false,
  showAll,
}: Props & {
  openItem(id: string): void;
  stale: boolean;
  preview?: boolean;
  showAll?(): void;
}) {
  const { openThread, startWork, repositories } = useAtelier();
  const repository = repositories.find((r) => r.repo === repo && r.desk === desk);
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const items = sortItems(mission.items).filter(
    (row) => !search || (row.title + " " + row.id).toLowerCase().includes(search),
  );
  const ready = (row: MissionPage["items"][number]) =>
    workAction(mission.mission.state, row)?.kind === "start";
  const groups = [
    {
      name: "In progress",
      icon: CircleDot,
      tone: "text-info-foreground",
      rows: items.filter((i) => i.started),
    },
    {
      name: "Ready to start",
      icon: Circle,
      tone: "text-muted-foreground",
      rows: items.filter(ready),
    },
    {
      name: "Waiting",
      icon: Clock,
      tone: "text-muted-foreground",
      rows: items.filter((i) => i.status === "open" && !ready(i)),
    },
    {
      name: "Finished",
      icon: CheckCircle2,
      tone: "text-success-foreground",
      rows: items.filter((i) => i.status === "done" || i.status === "dropped"),
    },
  ];
  if (!mission.items.length) return <Empty>No work items yet.</Empty>;
  return (
    <>
      {!preview && (
        <label className="mx-2 flex items-center gap-2 rounded-md border bg-background px-3 py-2 focus-within:ring-2 focus-within:ring-inset focus-within:ring-ring">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            type="search"
            aria-label="Find work items"
            className="min-w-0 flex-1 outline-none"
            placeholder="Find work by title or ID"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      )}
      {!items.length && <Empty>No matching work items.</Empty>}
      {groups.map(({ name, icon: Icon, tone, rows }, index) => {
        if (!rows.length || (preview && index > 1)) return null;
        const lines = (preview ? rows.slice(0, 3) : rows).map((row) => {
          const action = workAction(mission.mission.state, row);
          const note =
            index === 2
              ? startNote(row)
              : index === 1 || row.status === "done"
                ? null
                : statusWord(row.status, row.approval_note);
          return (
            <div key={row.id} className="flex min-w-0 items-center gap-2 py-0.5">
              <button
                type="button"
                className={rowClass + " flex-1"}
                onClick={() => openItem(row.id)}
                title={row.id + " · " + row.title}
              >
                <Icon className={"size-3.5 shrink-0 " + tone} />
                <span className="min-w-0">
                  <span className="line-clamp-2 [overflow-wrap:anywhere]">{row.title}</span>
                  {note && (
                    <span
                      className="block truncate text-xs text-muted-foreground first-letter:uppercase"
                      title={note}
                    >
                      {note}
                    </span>
                  )}
                </span>
              </button>
              {action?.kind === "start" && repository && !stale && (
                <Button size="xs" variant="outline" onClick={() => startWork(repository, row.id)}>
                  <Play />
                  Start
                </Button>
              )}
              {action?.kind === "thread" && (
                <Button size="xs" variant="outline" onClick={() => openThread(action.identity)}>
                  {action.label}
                </Button>
              )}
              {row.status === "in_review" && !action && (
                <Button size="xs" variant="outline" onClick={() => openItem(row.id)}>
                  Review
                </Button>
              )}
            </div>
          );
        });
        return index > 1 && !search ? (
          <details key={name} className="group border-t pt-2">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-2 py-2 font-medium">
              <ChevronRight className="size-4 group-open:rotate-90" />
              {name}
              <span className="text-xs text-muted-foreground">{rows.length}</span>
            </summary>
            {lines}
          </details>
        ) : (
          <section key={name}>
            <Heading count={rows.length}>{name}</Heading>
            {lines}
          </section>
        );
      })}
      {preview && showAll && (
        <Button size="sm" className="self-start" variant="ghost-muted" onClick={showAll}>
          View work list <ChevronRight />
        </Button>
      )}
    </>
  );
}

export function MissionConversations({
  mission,
  openThread,
}: {
  mission: MissionPage;
  openThread(id: string): void;
}) {
  const titles = new Map<string, string>(
    useVisibleThreadShells().map((thread) => [thread.id, thread.title]),
  );
  const groups = groupAgents(mission.threads);
  if (!groups.length) return <Empty>No conversations linked to this mission.</Empty>;
  const finished = new Set(
    mission.items.filter((i) => i.status === "done" || i.status === "dropped").map((i) => i.id),
  );
  const current = groups.filter(([id]) => !id || !finished.has(id));
  const past = groups.filter(([id]) => id && finished.has(id));
  function conversations([item, agents]: (typeof groups)[number]) {
    const row = mission.items.find((i) => i.id === item);
    return (
      <section key={item ?? "mission"}>
        <Heading count={agents.length}>{item ? (row?.title ?? item) : "Mission team"}</Heading>
        {agents.map(({ role, thread, identity }, index) => {
          const title = thread?.title || titles.get(identity);
          const review = !item && mission.plan_reviews.find((r) => r.reviewers.includes(identity));
          const peers = agents.filter((a) => a.role === role);
          const number = agents.slice(0, index + 1).filter((a) => a.role === role).length;
          const label = roleWord(role) + (peers.length > 1 ? " " + number : "");
          return (
            <button
              key={role + identity}
              type="button"
              onClick={() => openThread(identity)}
              className={`${rowClass} w-full`}
              title={identity}
            >
              <MessageSquare className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate">{title || label}</span>
              {review && (
                <span className="text-xs text-muted-foreground">
                  Round {review.round} · {review.verdict ?? "Pending"}
                </span>
              )}
              {title && <span className="text-xs text-muted-foreground">{roleWord(role)}</span>}
              {thread && <span className="text-xs text-muted-foreground">{thread.status}</span>}
              <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
            </button>
          );
        })}
      </section>
    );
  }
  return (
    <>
      {current.map(conversations)}
      {!!past.length && (
        <details className="border-t pt-3">
          <summary className="cursor-pointer px-2 font-medium">
            Finished work ({past.length})
          </summary>
          <div className="mt-4 flex flex-col gap-4">{past.map(conversations)}</div>
        </details>
      )}
    </>
  );
}

export function Documents({ mission, desk, repo }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <section>
        <Heading count={mission.documents.length}>Documents</Heading>
        {!mission.documents.length && <Empty>No supporting documents.</Empty>}
        {mission.documents.map(({ title, path }) => (
          <div key={path}>
            <button
              type="button"
              className={`${rowClass} w-full`}
              onClick={() => setOpen(open === path ? null : path)}
              aria-expanded={open === path}
            >
              {open === path ? (
                <ChevronDown className="size-3.5 shrink-0" />
              ) : (
                <ChevronRight className="size-3.5 shrink-0" />
              )}
              <FileText className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0">
                <span className="block truncate">{title}</span>
                <span
                  className="block truncate font-mono text-xs text-muted-foreground"
                  title={path}
                >
                  {path}
                </span>
              </span>
            </button>
            {open === path && (
              <DocumentBody desk={desk} path={paths.document(repo, path, mission.read_at)} />
            )}
          </div>
        ))}
      </section>
      {!!mission.sections.length && (
        <section>
          <Heading>Mission brief</Heading>
          {mission.sections.map(({ heading, markdown }) => (
            <details key={heading} className="group border-b border-border/60">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-2 py-3 font-medium">
                <ChevronRight className="size-4 text-muted-foreground group-open:rotate-90" />
                {heading}
              </summary>
              <div className="pb-5 pl-8">
                <Markdown text={markdown} />
              </div>
            </details>
          ))}
        </section>
      )}
    </>
  );
}

function DocumentBody({ desk, path }: { desk: string; path: string }) {
  const read = useDeskRead<DocResponse>(desk, path, 300_000);
  return (
    <div className="mb-4 ms-4 border-s px-5 py-3 [overflow-wrap:anywhere]">
      <ReadNotice read={read} />
      {read.loading && <Empty>Reading document…</Empty>}
      {read.data && <Markdown text={read.data.markdown} />}
    </div>
  );
}

export function MissionActivity({
  mission,
  desk,
  repo,
  openItem,
  compact = false,
}: Props & { openItem(id: string): void; compact?: boolean }) {
  const read = useDeskRead<MissionHistoryResponse>(
    desk,
    paths.activity(repo, mission.mission.id),
    60_000,
  );
  const [limit, setLimit] = useState(compact ? 3 : 30);
  const now = read.readAt?.getTime() ?? 0;
  const actions = read.data?.actions ?? [];
  return (
    <section>
      <Heading>{compact ? "Recent activity" : "Mission activity"}</Heading>
      <ReadNotice read={read} />
      {read.loading && <Empty>Reading activity…</Empty>}
      {read.data?.passed_over.map((entry) => (
        <p
          key={entry.commit + entry.path}
          role="alert"
          className="px-2 text-xs text-warning-foreground [overflow-wrap:anywhere]"
        >
          Skipped {entry.path} at {entry.commit} · {entry.problem}
        </p>
      ))}
      {read.data && !actions.length && <Empty>No activity recorded.</Empty>}
      {actions
        .slice(-limit)
        .reverse()
        .map((entry) => (
          <div
            className="flex items-start gap-2 px-2 py-2"
            key={entry.commit + entry.id + entry.action}
          >
            <GitCommitHorizontal className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
              <span className="font-medium capitalize">{entry.action.replaceAll("-", " ")}</span>{" "}
              {entry.id === mission.mission.id && (
                <span className="text-muted-foreground">Mission plan</span>
              )}
              {entry.id !== mission.mission.id && (
                <button
                  type="button"
                  className="cursor-pointer text-left text-muted-foreground hover:text-foreground hover:underline"
                  title={entry.id}
                  onClick={() => openItem(entry.id)}
                >
                  {mission.items.find((item) => item.id === entry.id)?.title ?? entry.id}
                </button>
              )}
              {!compact && !!entry.detail.length && (
                <details className="mt-1 text-xs text-muted-foreground">
                  <summary className="cursor-pointer">Details</summary>
                  {entry.detail.join(" · ")}
                </details>
              )}
              {!compact && entry.skips.length > 0 && (
                <p className="text-xs text-warning-foreground">{entry.skips.join(" · ")}</p>
              )}
            </div>
            <time
              dateTime={entry.timestamp}
              title={entry.timestamp + " · " + entry.commit}
              className="shrink-0 text-right text-xs text-muted-foreground tabular-nums"
            >
              {ago(entry.timestamp, now)}
            </time>
          </div>
        ))}
      {!compact && actions.length > limit && (
        <Button size="xs" variant="ghost-muted" onClick={() => setLimit(limit + 30)}>
          Show more
        </Button>
      )}
    </section>
  );
}
