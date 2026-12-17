import type { ScopedThreadRef } from "@t3tools/contracts";
import { ArrowUpRight, Settings2 } from "lucide-react";
import { Button } from "~/components/ui/button";
import { SharedTooltipTrigger } from "~/components/ui/shared-tooltip";
import { useThreadProjection } from "~/state/entities";
import { mentionIds } from "../chat/references";
import { useAtelier } from "../context";
import { useChildren, useThreadProject } from "../integration/host";
import { openUrl } from "../links";
import { resolveRepository, type Repository } from "../preferences";
import { ThisThread } from "../thread/ThisThread";

export default function DeskPanel({ threadRef }: { threadRef: ScopedThreadRef }) {
  const { config, repositories, waiting, error, openSettings, openHome, openOverview } =
    useAtelier();
  const project = useThreadProject(threadRef);
  const repository = resolveRepository(config, repositories, project);
  const loading = config.urls.length > 0 && waiting === null && !error;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-1.5">
        <Button
          size="xs"
          variant="ghost-muted"
          className="min-w-0 shrink"
          onClick={repository ? () => openHome(repository) : openOverview}
        >
          <span className="truncate">{repository?.repo ?? "Desk"}</span>
          <ArrowUpRight />
        </Button>
        <SharedTooltipTrigger
          label="Atelier settings"
          render={
            <Button
              size="icon-xs"
              variant="ghost-muted"
              aria-label="Atelier settings"
              onClick={openSettings}
            />
          }
        >
          <Settings2 />
        </SharedTooltipTrigger>
      </div>
      {error && (
        <p
          role="alert"
          className="max-h-32 overflow-auto px-4 py-2 text-xs wrap-anywhere text-destructive"
        >
          {error}
        </p>
      )}
      {repository ? (
        <ThreadWork threadRef={threadRef} repository={repository} />
      ) : loading ? (
        <p role="status" className="p-4 text-sm text-muted-foreground">
          Connecting to Desk…
        </p>
      ) : (
        <div className="flex flex-col items-start gap-3 overflow-auto p-4 text-sm">
          <p className="wrap-anywhere text-muted-foreground">
            {!config.urls.length
              ? "Connect a Desk to see work for this thread."
              : config.pinnedRepo
                ? "The pinned repository is unavailable. Check its Desk connection or choose another repository."
                : `Choose a Desk repository for ${project?.title ?? "this project"} to see work for this thread.`}
          </p>
          <Button size="sm" variant="outline" onClick={openSettings}>
            {config.urls.length ? "Manage project links" : "Set up Desk"}
          </Button>
        </div>
      )}
    </div>
  );
}

function ThreadWork({
  threadRef,
  repository,
}: {
  threadRef: ScopedThreadRef;
  repository: Repository;
}) {
  const { desk, repo } = repository;
  const { references, repositories, openRecord, openMission, openInbox, openThread } = useAtelier();
  const messages = useThreadProjection(references ? threadRef : null)?.projection.messages;
  const children = useChildren(threadRef);
  const mentioned = messages
    ? mentionIds(
        messages.filter((m) => m.role === "user" || m.role === "assistant").map((m) => m.text),
        repositories.filter((r) => r.desk === desk).map((r) => r.slug),
      )
    : [];
  return (
    <ThisThread
      key={JSON.stringify([desk, repo, threadRef.threadId])}
      desk={desk}
      repository={repo}
      thread={threadRef.threadId}
      childIds={children}
      mentioned={mentioned}
      openItem={(name, id) => openRecord(desk, name, id, "item")}
      openMission={(name, id, proposed) =>
        proposed ? openRecord(desk, name, id, "mission") : openMission(desk, name, id)
      }
      openInbox={() => openInbox(desk)}
      openThread={openThread}
      openUrl={openUrl}
    />
  );
}
