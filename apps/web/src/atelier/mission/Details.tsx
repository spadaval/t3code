import {
  ChevronDown,
  ChevronRight,
  FileText,
  GitCommitHorizontal,
  MessageSquare,
  Play,
} from "lucide-react";
import { useState } from "react";
import { Button } from "~/components/ui/button";
import { useVisibleThreadShells } from "~/state/entities";
import { useAtelier } from "../context";
import type { DocResponse } from "../desk-api/DocResponse";
import type { MissionHistoryResponse } from "../desk-api/MissionHistoryResponse";
import type { MissionPage } from "../desk-api/MissionPage";
import { holderLine, sortItems, statusWord } from "../home/model";
import { Empty, Heading, ReadNotice, rowClass } from "../home/parts";
import { useDeskRead } from "../react/desk";
import { Markdown } from "./markdown";
import { groupAgents, paths, roleWord, startNote, workAction } from "./model";

type Props = { mission: MissionPage; desk: string; repo: string };

export function Work({
  mission,
  desk,
  repo,
  openItem,
  stale,
}: Props & {
  openItem(id: string): void;
  stale: boolean;
}) {
  const { openThread, startWork, repositories } = useAtelier();
  const repository = repositories.find((r) => r.repo === repo && r.desk === desk);
  const items = sortItems(mission.items);
  const ready = (row: MissionPage["items"][number]) =>
    workAction(mission.mission.state, row)?.kind === "start";
  const groups = [
    { name: "In progress", rows: items.filter((row) => row.started) },
    {
      name: "Ready to start",
      rows: items.filter((row) => ready(row)),
    },
    {
      name: "Waiting",
      rows: items.filter((row) => row.status === "open" && !ready(row)),
    },
    {
      name: "Finished",
      rows: items.filter((row) => row.status === "done" || row.status === "dropped"),
    },
  ];
  if (!items.length) return <Empty>No items in this mission.</Empty>;
  return groups.map(
    ({ name, rows }) =>
      rows.length > 0 && (
        <section key={name}>
          <Heading count={rows.length}>{name}</Heading>
          {rows.map((row) => {
            const action = workAction(mission.mission.state, row);
            const note =
              row.status === "open"
                ? startNote(row)
                : [statusWord(row.status, row.approval_note), holderLine(row, mission.threads)]
                    .filter(Boolean)
                    .join(" · ");
            return (
              <div key={row.id} className="flex min-w-0 items-center gap-2">
                <button
                  className={`${rowClass} flex-1`}
                  type="button"
                  onClick={() => openItem(row.id)}
                >
                  <span className="min-w-0">
                    <span className="line-clamp-2 [overflow-wrap:anywhere]" title={row.title}>
                      {row.title}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground" title={note}>
                      <span className="font-mono">{row.id}</span> · {note}
                    </span>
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
          })}
        </section>
      ),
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
  return groups.map(([item, agents]) => {
    const row = mission.items.find((i) => i.id === item);
    return (
      <section key={item ?? "mission"}>
        <Heading count={agents.length}>{item ? (row?.title ?? item) : "Mission team"}</Heading>
        {agents.map(({ role, thread, identity }) => (
          <button
            key={role + identity}
            type="button"
            onClick={() => openThread(identity)}
            className={`${rowClass} w-full`}
            title={identity}
          >
            <MessageSquare className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="w-22 shrink-0 text-xs text-muted-foreground">{roleWord(role)}</span>
            <span className="min-w-0 flex-1 truncate">
              {thread?.title ?? titles.get(identity) ?? identity}
            </span>
            {thread && <span className="text-xs text-muted-foreground">{thread.status}</span>}
          </button>
        ))}
      </section>
    );
  });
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
      {mission.sections.map(({ heading, markdown }) => (
        <section key={heading}>
          <Heading>{heading}</Heading>
          <div className="px-2 [overflow-wrap:anywhere]">
            <Markdown text={markdown} />
          </div>
        </section>
      ))}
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
}: Props & { openItem(id: string): void }) {
  const read = useDeskRead<MissionHistoryResponse>(
    desk,
    paths.activity(repo, mission.mission.id),
    60_000,
  );
  const [limit, setLimit] = useState(30);
  const actions = read.data?.actions ?? [];
  return (
    <section>
      <Heading count={actions.length}>Mission activity</Heading>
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
              <span className="font-medium">{entry.action}</span>{" "}
              {entry.id === mission.mission.id ? (
                <span className="font-mono text-xs">{entry.id}</span>
              ) : (
                <button
                  type="button"
                  className="cursor-pointer font-mono text-xs underline-offset-2 hover:underline"
                  onClick={() => openItem(entry.id)}
                >
                  {entry.id}
                </button>
              )}
              <p className="text-xs text-muted-foreground">{entry.detail.join(" · ")}</p>
              {entry.skips.length > 0 && (
                <p className="text-xs text-warning-foreground">{entry.skips.join(" · ")}</p>
              )}
            </div>
            <time
              dateTime={entry.timestamp}
              title={entry.commit}
              className="text-right text-xs text-muted-foreground tabular-nums"
            >
              {new Date(entry.timestamp).toLocaleString()}
            </time>
          </div>
        ))}
      {actions.length > limit && (
        <Button size="xs" variant="ghost-muted" onClick={() => setLimit(limit + 30)}>
          Show more
        </Button>
      )}
    </section>
  );
}
