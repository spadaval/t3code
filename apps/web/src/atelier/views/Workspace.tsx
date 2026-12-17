import { useRouter } from "@tanstack/react-router";
import {
  ArrowLeft,
  ChevronRight,
  FolderGit2,
  Inbox,
  Plus,
  RefreshCw,
  Settings2,
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { SidebarInset } from "~/components/ui/sidebar";
import {
  WorkspaceBreadcrumb,
  WorkspaceBreadcrumbItem,
  WorkspaceBreadcrumbSeparator,
} from "~/components/WorkspaceBreadcrumb";
import { WorkspacePageHeader } from "~/components/WorkspacePageHeader";
import { isElectron } from "~/env";
import { workspaceAreaProps } from "~/lib/workspaceFocus";
import { useAtelier, type Repository } from "../context";
import { repoKey } from "../preferences";
import { ProjectHome } from "../home/ProjectHome";
import { Heading, Empty, rowClass } from "../home/parts";
import { MissionPage } from "../mission/MissionPage";
import { openUrl } from "../links";
import { NeedsYou } from "./NeedsYou";
import { Item } from "./Item";
import type { DeskPage } from "./pages";

export function Workspace({ page }: { page: DeskPage }) {
  const {
    desks,
    repositories,
    summaries,
    openSettings,
    openOverview,
    openHome,
    openInbox,
    newConversation,
    error,
    refresh,
  } = useAtelier();
  const router = useRouter();
  // Navigation parameters identify a saved connection. They never authorize a fetch.
  const origin = "desk" in page ? page.desk : undefined;
  const repo =
    "repo" in page
      ? repositories.find((r) => r.desk === origin && r.repo === page.repo)
      : undefined;
  const unavailable = (origin && !desks.includes(origin)) || ("repo" in page && !repo);
  const loading = desks.length > 0 && !summaries.length;
  const current =
    page.view === "overview"
      ? "Projects"
      : page.view === "inbox"
        ? "Needs you"
        : page.view === "project"
          ? page.repo
          : page.view === "item"
            ? "Work item"
            : "Mission";
  return (
    <SidebarInset
      {...workspaceAreaProps("desk", 1)}
      className="h-dvh min-h-0 overflow-hidden overscroll-y-none"
    >
      <WorkspacePageHeader electron={isElectron} className="border-b bg-background">
        <div className="flex min-w-0 flex-1 items-center gap-2 [-webkit-app-region:no-drag]">
          {router.history.canGoBack() && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Go back"
              onClick={() => router.history.back()}
            >
              <ArrowLeft />
            </Button>
          )}
          <WorkspaceBreadcrumb ariaLabel="Desk navigation">
            <WorkspaceBreadcrumbItem>
              <button
                type="button"
                onClick={openOverview}
                className="cursor-pointer hover:text-foreground"
              >
                Desk
              </button>
            </WorkspaceBreadcrumbItem>
            {repo && page.view !== "project" && (
              <>
                <WorkspaceBreadcrumbSeparator className="hidden sm:flex" />
                <WorkspaceBreadcrumbItem className="hidden shrink sm:flex">
                  <button
                    type="button"
                    onClick={() => openHome(repo)}
                    className="cursor-pointer truncate hover:text-foreground"
                  >
                    {repo.repo}
                  </button>
                </WorkspaceBreadcrumbItem>
              </>
            )}
            <WorkspaceBreadcrumbSeparator />
            <WorkspaceBreadcrumbItem current>
              <span className="truncate" title={"id" in page ? page.id : undefined}>
                {current}
              </span>
            </WorkspaceBreadcrumbItem>
          </WorkspaceBreadcrumb>
        </div>
        <div
          className="flex shrink-0 items-center gap-1 [-webkit-app-region:no-drag]"
          data-workspace-titlebar-controls
        >
          {repo && (
            <Button
              variant="outline"
              size="sm"
              aria-label={"New conversation in " + repo.repo}
              onClick={() => newConversation(repo)}
            >
              <Plus />
              <span className="hidden sm:inline">New conversation</span>
            </Button>
          )}
          {page.view !== "inbox" && (
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Needs you"
              onClick={() => openInbox()}
            >
              <Inbox />
            </Button>
          )}
          {(page.view === "overview" || page.view === "inbox" || unavailable) && !!desks.length && (
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Refresh Desk connections"
              onClick={refresh}
            >
              <RefreshCw />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Atelier settings"
            onClick={openSettings}
          >
            <Settings2 />
          </Button>
        </div>
      </WorkspacePageHeader>
      {error && (
        <p role="alert" className="border-b px-5 py-2 text-xs break-words text-warning-foreground">
          Some Desk data may be stale. {error}
        </p>
      )}
      <div className="min-h-0 flex-1">
        {!desks.length ? (
          <Setup />
        ) : loading ? (
          <p role="status" className="p-6 text-sm">
            Connecting to Desk…
          </p>
        ) : unavailable ? (
          <div className="p-6 text-sm">
            <p role="alert">
              Cannot open {"repo" in page ? page.repo : "Desk"} on {origin}. Check the saved origin
              and repository access.
            </p>
            <Button variant="outline" onClick={openSettings}>
              Check connections
            </Button>
          </div>
        ) : page.view === "overview" ? (
          <Overview />
        ) : page.view === "inbox" ? (
          <NeedsYou desk={page.desk} />
        ) : (
          repo && (
            <ProjectPage
              key={JSON.stringify([repo.desk, repo.repo, page.view, "id" in page ? page.id : null])}
              page={page}
              repo={repo}
            />
          )
        )}
      </div>
    </SidebarInset>
  );
}

function ProjectPage({
  page,
  repo,
}: {
  page: Exclude<DeskPage, { view: "overview" | "inbox" }>;
  repo: Repository;
}) {
  const { openRecord, openMission, openThread } = useAtelier();
  const router = useRouter();
  const selectSection = (section: string) =>
    void router.navigate({ to: "/desk", search: { ...page, section }, replace: true });
  const openItem = (id: string) => openRecord(repo.desk, repo.repo, id, "item");
  if (page.view === "project")
    return (
      <ProjectHome
        focus={page.focus}
        selectMission={(focus) =>
          void router.navigate({ to: "/desk", search: { ...page, focus }, replace: true })
        }
        section={page.section}
        selectSection={selectSection}
        desk={repo.desk}
        repo={repo.repo}
        openMission={(id) => openMission(repo.desk, repo.repo, id)}
        openItem={openItem}
      />
    );
  if (page.view === "item") return <Item repo={repo} id={page.id} />;
  return (
    <MissionPage
      section={page.section}
      selectSection={selectSection}
      desk={repo.desk}
      repo={repo.repo}
      id={page.id}
      openThread={openThread}
      openItem={openItem}
      openUrl={openUrl}
    />
  );
}

function Setup() {
  const { openSettings } = useAtelier();
  return (
    <div className="mx-auto flex h-full max-w-md flex-col items-start justify-center gap-3 px-6 pb-12">
      <FolderGit2 className="size-6 text-muted-foreground" />
      <h1 className="text-xl font-semibold">Connect Atelier Desk</h1>
      <p className="text-sm text-muted-foreground">
        Link a Desk to see projects, missions and decisions alongside your conversations. Projects
        without a match keep their usual thread list.
      </p>
      <Button onClick={openSettings}>Open Atelier settings</Button>
    </div>
  );
}

function Overview() {
  const { summaries, openHome, openInbox } = useAtelier();
  return (
    <div className="h-full overflow-y-auto scrollbar-gutter-both">
      <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6 text-sm sm:px-8">
        <h1 className="px-2 text-xl font-semibold tracking-tight">Projects</h1>
        {summaries.map((summary) => (
          <section key={summary.desk}>
            <Heading
              action={
                <Button size="sm" variant="ghost" onClick={() => openInbox(summary.desk)}>
                  <Inbox />
                  {summary.waiting === null ? "Inbox unavailable" : summary.waiting + " waiting"}
                </Button>
              }
            >
              {summary.desk}
            </Heading>
            {summary.repositories.map((repo) => {
              const status = summary.inbox?.repos.find((r) => r.repo === repo.repo);
              const count = status
                ? status.threads.length +
                  status.proposed.length +
                  status.needs_human.reduce((sum, g) => sum + g.items.length, 0)
                : 0;
              return (
                <button
                  type="button"
                  key={repoKey(repo)}
                  className={rowClass + " w-full"}
                  onClick={() => openHome(repo)}
                >
                  <FolderGit2 className="size-4 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{repo.repo}</span>
                  {count > 0 && !status?.error && (
                    <span className="text-xs text-warning-foreground">{count} waiting</span>
                  )}
                  {status?.error && (
                    <span className="text-xs text-warning-foreground" title={status.error}>
                      Unavailable
                    </span>
                  )}
                  <ChevronRight className="size-4 text-muted-foreground" />
                </button>
              );
            })}
            {!summary.repositories.length && (
              <Empty>
                {summary.error ? "No project data available." : "This Desk has no repositories."}
              </Empty>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
