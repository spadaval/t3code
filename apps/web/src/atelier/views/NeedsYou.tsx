import { ArrowUpRight, CircleHelp, FileText, MessageSquare, CheckCheck } from "lucide-react";
import { useAtelier } from "../context";
import { Empty, Heading, rowClass } from "../home/parts";
import { openUrl } from "../links";

export function NeedsYou({ desk }: { desk: string | undefined }) {
  const { summaries, openThread, openMission, openRecord } = useAtelier();
  return (
    <div className="h-full overflow-y-auto scrollbar-gutter-both">
      <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6 text-sm sm:px-8">
        <h1 className="px-2 text-xl font-semibold tracking-tight">Needs you</h1>
        {summaries
          .filter((d) => !desk || d.desk === desk)
          .map((summary) => {
            const { desk: origin, inbox } = summary;
            return (
              <section key={origin} className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2 px-2 text-xs text-muted-foreground">
                  <span className="truncate" title={origin}>
                    {summaries.length > 1 && origin + " · "}Checked{" "}
                    {summary.checked.toLocaleTimeString()}
                  </span>
                  <button
                    type="button"
                    className="flex shrink-0 cursor-pointer items-center gap-1 hover:text-foreground"
                    onClick={() => void openUrl(origin + "/inbox")}
                  >
                    Open in browser <ArrowUpRight className="size-3" />
                  </button>
                </div>
                {!inbox && <Empty>Inbox unavailable. Check the connection above.</Empty>}
                {inbox && !summary.error && summary.waiting === 0 && (
                  <div className="flex items-center gap-2 px-2 py-3">
                    <CheckCheck className="size-4 text-success-foreground" />
                    Nothing needs your attention.
                  </div>
                )}
                {inbox?.repos.map((group) => {
                  const { repo } = group;
                  if (!group.needs_human.length && !group.threads.length && !group.proposed.length)
                    return null;
                  return (
                    <section key={repo}>
                      <Heading>{repo}</Heading>
                      {group.proposed.map((m) => (
                        <button
                          type="button"
                          key={m.id}
                          className={rowClass + " w-full"}
                          onClick={() => openMission(origin, repo, m.id)}
                        >
                          <FileText className="size-4 shrink-0 text-muted-foreground" />
                          <span className="flex-1">{m.title}</span>
                          <span className="text-xs text-muted-foreground">Review plan</span>
                        </button>
                      ))}
                      {group.needs_human.map((g) => (
                        <div key={g.mission ?? "standalone"}>
                          {g.mission && (
                            <button
                              type="button"
                              className="cursor-pointer px-2 pt-2 text-xs font-medium text-muted-foreground hover:underline"
                              onClick={() => openMission(origin, repo, g.mission!)}
                            >
                              {g.mission_title ?? g.mission}
                            </button>
                          )}
                          {g.items.map((item) => (
                            <button
                              type="button"
                              key={item.id}
                              className={rowClass + " w-full"}
                              onClick={() => openRecord(origin, repo, item.id, "item")}
                            >
                              <CircleHelp className="size-4 shrink-0 text-warning-foreground" />
                              <span className="min-w-0 flex-1">
                                {item.title}
                                {item.decisions
                                  .filter((d) => d.by === "human")
                                  .map((d) => (
                                    <span
                                      key={d.message}
                                      className="block text-xs text-muted-foreground"
                                    >
                                      {d.message}
                                    </span>
                                  ))}
                              </span>
                              <span title={item.id} className="text-xs text-muted-foreground">
                                Decide
                              </span>
                            </button>
                          ))}
                        </div>
                      ))}
                      {group.threads.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          className={rowClass + " w-full"}
                          onClick={() => openThread(t.id)}
                        >
                          <MessageSquare className="size-4 shrink-0 text-warning-foreground" />
                          <span className="flex-1">{t.title || "Untitled conversation"}</span>
                          <span className="text-xs text-muted-foreground">Reply</span>
                        </button>
                      ))}
                    </section>
                  );
                })}
                {!!inbox?.news.length && (
                  <details className="border-t pt-3">
                    <summary className="cursor-pointer px-2 text-muted-foreground">
                      Recent plans ({inbox.news.length})
                    </summary>
                    {inbox.news.map((n) => (
                      <button
                        type="button"
                        key={n.repo + n.mission + n.at}
                        className={rowClass + " w-full"}
                        onClick={() => openMission(origin, n.repo, n.mission)}
                      >
                        <span className="min-w-0 flex-1 truncate">{n.title}</span>
                        <span className="text-xs text-muted-foreground">
                          {n.repo} · {n.kind}
                        </span>
                      </button>
                    ))}
                  </details>
                )}
              </section>
            );
          })}
      </div>
    </div>
  );
}
