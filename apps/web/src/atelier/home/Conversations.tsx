import { filterSearchableThreads } from "@t3tools/client-runtime/state/thread-search";
import { MessageSquare } from "lucide-react";
import { useState } from "react";
import { Button } from "~/components/ui/button";
import { useProjects, useVisibleThreadShells } from "~/state/entities";
import { useAtelier, type Repository } from "../context";
import type { SidebarResponse } from "../desk-api/SidebarResponse";
import { matchingProjects } from "../integration/projects";
import { ago } from "../mission/model";
import { useDeskRead } from "../react/desk";
import { boundThreadIds } from "../sidebar/model";
import { Empty, Heading, ReadNotice, rowClass } from "./parts";

export function Conversations({ repo, now }: { repo: Repository; now: number }) {
  const { config, repositories, openThread, openSettings } = useAtelier();
  const projects = matchingProjects(useProjects(), repo, config, repositories);
  const shells = useVisibleThreadShells();
  const sidebar = useDeskRead<SidebarResponse>(repo.desk, "/api/sidebar", 30_000);
  const project = sidebar.data?.repos.find((r) => r.repo === repo.repo);
  const bound = boundThreadIds(project?.missions ?? []);
  const [all, setAll] = useState(false);
  const threads = filterSearchableThreads(shells)
    .filter(
      (thread) =>
        !bound.has(thread.id) &&
        projects.some((p) => p.environmentId === thread.environmentId && p.id === thread.projectId),
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <section>
      <Heading>Project conversations</Heading>
      <ReadNotice read={sidebar} />
      {!projects.length ? (
        <div className="px-2 text-xs text-muted-foreground">
          Link a T3 project to {repo.repo} to see its conversations.{" "}
          <Button variant="ghost" size="xs" onClick={openSettings}>
            Manage links
          </Button>
        </div>
      ) : project?.error || !project ? (
        <Empty>
          {project?.error ??
            (sidebar.loading
              ? "Reading mission links…"
              : `No mission links available for ${repo.repo}.`)}
        </Empty>
      ) : (
        <>
          <Empty>
            {threads.length
              ? "Outside active missions"
              : "No conversations outside active missions."}
          </Empty>
          {(all ? threads : threads.slice(0, 6)).map((thread) => (
            <button
              type="button"
              className={`${rowClass} w-full`}
              key={thread.environmentId + ":" + thread.id}
              onClick={() => openThread(thread.id)}
            >
              <MessageSquare className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate" title={thread.title}>
                {thread.title}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {ago(thread.updatedAt, now)}
              </span>
            </button>
          ))}
          {threads.length > 6 && (
            <Button size="xs" variant="ghost-muted" onClick={() => setAll(!all)}>
              {all ? "Show fewer" : `Show all ${threads.length}`}
            </Button>
          )}
        </>
      )}
    </section>
  );
}
