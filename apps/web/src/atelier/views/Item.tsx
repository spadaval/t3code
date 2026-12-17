import {
  ArrowUpRight,
  Check,
  Circle,
  MessageSquare,
  Play,
  Square,
  CheckSquare,
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { useAtelier, type Repository } from "../context";
import type { ItemPage } from "../desk-api/ItemPage";
import { canStart, roleWord } from "../mission/model";
import { Markdown } from "../mission/markdown";
import { useDeskRead } from "../react/desk";
import { Empty, Heading, rowClass } from "../home/parts";
import { openUrl } from "../links";
import { repoKey } from "../preferences";

export function Item({ repo, id }: { repo: Repository; id: string }) {
  const { openMission, openThread, startWork, openRecord } = useAtelier();
  const { data, error, readAt } = useDeskRead<ItemPage>(
    repo.desk,
    "/api/repos/" + encodeURIComponent(repo.repo) + "/items/" + encodeURIComponent(id),
  );
  const url = repoKey(repo) + "/item/" + encodeURIComponent(id);
  const row = data?.row;
  const holder = row?.status === "in_review" ? row.reviewer : row?.holder;
  const review = row?.status === "in_review";
  const pr = data?.pull_request;
  return (
    <div className="h-full overflow-y-auto scrollbar-gutter-both">
      <div className="mx-auto flex max-w-4xl flex-col gap-5 px-4 py-6 text-sm sm:px-8">
        {error && (
          <p className="px-2 text-xs text-destructive-foreground" role="alert">
            {error.message} {readAt && "Showing data from " + readAt.toLocaleTimeString() + "."}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3 px-2 text-xs text-muted-foreground">
          {data?.mission && (
            <button
              type="button"
              className="cursor-pointer hover:underline"
              title={data.mission}
              onClick={() => openMission(repo.desk, repo.repo, data.mission!)}
            >
              Parent mission
            </button>
          )}
          {row && (
            <span className="flex items-center gap-1.5 capitalize">
              {row.status === "done" ? (
                <Check className="size-3.5 text-success-foreground" />
              ) : (
                <Circle className="size-3" />
              )}
              {row.status.replaceAll("_", " ")}
            </span>
          )}
          <button
            type="button"
            className="ml-auto flex cursor-pointer items-center gap-1 hover:text-foreground"
            onClick={() => void openUrl(url)}
          >
            Open in browser
            <ArrowUpRight className="size-3" />
          </button>
        </div>
        {!data || !row ? (
          !error && <p role="status">Loading {id}…</p>
        ) : (
          <>
            <header className="px-2">
              <h1 className="text-xl leading-snug font-semibold tracking-tight">{row.title}</h1>

              <div className="mt-3 flex flex-wrap gap-2">
                {canStart(row) && (
                  <Button size="sm" disabled={!!error} onClick={() => startWork(repo, id)}>
                    <Play />
                    Start work
                  </Button>
                )}
                {holder && row.status !== "done" && row.status !== "dropped" && (
                  <Button size="sm" onClick={() => openThread(holder)}>
                    <MessageSquare />
                    {review ? "Open review" : "Resume implementation"}
                  </Button>
                )}
                {pr && (
                  <Button size="sm" variant="outline" onClick={() => void openUrl(pr.url)}>
                    PR #{pr.number} · {pr.state}
                    <ArrowUpRight />
                  </Button>
                )}
              </div>
            </header>
            {row.dropped && <p className="px-2 text-muted-foreground">{row.dropped}</p>}
            {(row.decisions.length > 0 || data.decisions.length > 0 || row.waits_on_human) && (
              <section>
                <Heading warn>Decisions</Heading>
                {row.decisions.map((d) => (
                  <p key={d.kind + d.message} className="px-2 py-1">
                    {d.message}
                  </p>
                ))}
                {data.decisions.map((q) => (
                  <div key={q.question} className="px-2 py-1">
                    <p>{q.question}</p>
                    {q.answer && (
                      <p className="text-muted-foreground">
                        {q.answer.by} · {q.answer.text}
                      </p>
                    )}
                  </div>
                ))}
                {data.can_answer && (
                  <Button size="sm" variant="outline" onClick={() => void openUrl(url)}>
                    Answer in Desk
                    <ArrowUpRight />
                  </Button>
                )}
              </section>
            )}
            {row.next?.unmet.length || row.waiting_on.length || row.cannot_start.length ? (
              <section>
                <Heading warn>Blockers</Heading>
                {row.next?.unmet.map((c) => (
                  <p key={c.kind + c.message} className="px-2 py-1 text-muted-foreground">
                    {c.message} {c.reason}
                  </p>
                ))}
                {row.cannot_start.map((reason) => (
                  <p key={reason} className="px-2 text-muted-foreground">
                    {reason}
                  </p>
                ))}
                {row.waiting_on.map((dependency) => (
                  <button
                    key={dependency}
                    type="button"
                    className={rowClass}
                    onClick={() => openRecord(repo.desk, repo.repo, dependency, "item")}
                  >
                    Waiting on {dependency}
                    <ArrowUpRight className="size-3" />
                  </button>
                ))}
              </section>
            ) : null}
            {data.goal && (
              <section>
                <Heading>Goal</Heading>
                <div className="px-2">
                  {data.goal.length > 280 ? (
                    <details className="group">
                      <summary className="cursor-pointer text-sm leading-relaxed">
                        <span className="group-open:hidden">
                          {data.goal.slice(0, 220).replace(/\s+\S*$/, "")}…
                        </span>{" "}
                        <span className="text-muted-foreground group-open:hidden">Read goal</span>
                        <span className="hidden text-muted-foreground group-open:inline">
                          Collapse goal
                        </span>
                      </summary>
                      <div className="mt-2">
                        <Markdown text={data.goal} />
                      </div>
                    </details>
                  ) : (
                    <Markdown text={data.goal} />
                  )}
                </div>
              </section>
            )}
            {data.done_when.length > 0 && (
              <details className="border-t px-2 pt-3">
                <summary className="cursor-pointer font-medium">
                  Acceptance criteria{" "}
                  <span className="ml-2 text-xs text-muted-foreground">
                    {data.done_when.filter((d) => d.ticked).length} of {data.done_when.length}{" "}
                    complete
                  </span>
                </summary>
                {data.done_when.map((d) => (
                  <div key={d.text} className="flex items-start gap-2 px-2 py-1">
                    {d.ticked ? (
                      <CheckSquare
                        aria-label="Done"
                        className="mt-1 size-3.5 shrink-0 text-success-foreground"
                      />
                    ) : (
                      <Square
                        aria-label="Open"
                        className="mt-1 size-3.5 shrink-0 text-muted-foreground"
                      />
                    )}
                    {d.text}
                  </div>
                ))}
              </details>
            )}
            {data.report && (
              <details className="border-t px-2 pt-3">
                <summary className="cursor-pointer font-medium mb-2">Implementation report</summary>
                <div className="px-2">
                  <Markdown text={data.report} />
                </div>
              </details>
            )}
            {(data.threads.length > 0 || !data.t3.reachable) && (
              <section>
                <Heading count={data.threads.length}>Conversations</Heading>
                {!data.t3.reachable && (
                  <Empty>{data.t3.error || "Desk could not refresh the T3 thread list."}</Empty>
                )}
                {!data.threads.length && <Empty>No conversations assigned.</Empty>}
                {data.threads.map((t) => (
                  <button
                    type="button"
                    key={t.identity + ":" + t.role}
                    title={t.identity}
                    className={rowClass + " w-full"}
                    onClick={() => openThread(t.identity)}
                  >
                    <MessageSquare className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate">
                      {t.thread?.title || roleWord(t.role) + " conversation"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {t.thread ? roleWord(t.role) + " · " + t.thread.status : "Open"}
                    </span>
                  </button>
                ))}
              </section>
            )}
            {!!data.reviews.length && (
              <section>
                <Heading count={data.reviews.length}>Reviews</Heading>
                {data.reviews.map((r) => (
                  <details key={r.name} className="px-2 py-1.5">
                    <summary className="cursor-pointer">
                      Round {r.round} · {r.verdict ?? "Pending"} · {r.findings.length} findings
                    </summary>
                    {r.findings.map((f) => (
                      <div className="my-3 border-l pl-4" key={f.name}>
                        <p className="mb-1 font-medium">{f.title}</p>
                        {f.text && <Markdown text={f.text} />}
                      </div>
                    ))}
                  </details>
                ))}
              </section>
            )}
            <details className="px-2">
              <summary className="mb-3 cursor-pointer font-medium">Full item record</summary>
              <p className="mb-2 text-xs text-muted-foreground">
                {id} · {row.priority} priority · {data.read_from} at {data.commit.slice(0, 10)}
              </p>
              {row.next && (
                <div className="mb-4 text-sm">
                  <p className="font-medium capitalize">{row.next.action}</p>
                  <code className="wrap-anywhere text-xs">{row.next.command}</code>
                </div>
              )}
              <Markdown text={data.body} />
            </details>
          </>
        )}
      </div>
    </div>
  );
}
