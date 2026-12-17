import { useLocation } from "@tanstack/react-router";
import {
  ChevronDown,
  FolderGit2,
  Inbox,
  MessageSquare,
  PanelsTopLeft,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import { useSidebarMobile } from "~/components/ui/sidebar";
import { cn } from "~/lib/utils";
import { useAtelier, type Repository } from "../context";
import type { SideMission } from "../desk-api/SideMission";
import type { SideThread } from "../desk-api/SideThread";
import { deskSearch } from "../views/pages";
import { shortName } from "../thread/model";
import { currentItems } from "./model";
import type { MissionProject } from "./useMissionSidebar";

const button =
  "flex min-w-0 cursor-pointer items-center gap-1.5 rounded-(--control-radius) text-left aria-[current=page]:bg-sidebar-row-active hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";
const row = button + " min-h-7 w-full px-1.5 text-xs";
const muted = "text-sidebar-muted-foreground";

function useDeskPage() {
  return useLocation({
    select: (location) => (location.pathname === "/desk" ? deskSearch(location.search) : null),
  });
}

function useSidebarNavigation() {
  const { isMobile, setOpenMobile } = useSidebarMobile();
  return (open: () => void) => {
    if (isMobile) setOpenMobile(false);
    open();
  };
}

export function AtelierHeader() {
  const { desks, openSettings, openInbox, openOverview, waiting, error } = useAtelier();
  const navigate = useSidebarNavigation();
  const page = useDeskPage();
  if (!desks.length) {
    return (
      <button
        type="button"
        onClick={() => navigate(openSettings)}
        className={cn(button, "h-8 px-2 text-sm", muted)}
      >
        <PanelsTopLeft size={15} /> Set up Atelier
      </button>
    );
  }
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        className={cn(button, "h-8 flex-1 px-2 text-sm font-medium")}
        aria-current={page?.view === "inbox" ? "page" : undefined}
        onClick={() => navigate(openInbox)}
      >
        <Inbox size={16} /> Needs you
        <span
          className={cn(
            "ml-auto text-xs tabular-nums",
            waiting ? "text-warning-foreground" : muted,
          )}
        >
          {waiting ?? "…"}
        </span>
      </button>
      <button
        type="button"
        aria-label="Atelier overview"
        aria-current={page?.view === "overview" ? "page" : undefined}
        title={error || "Atelier overview"}
        className={cn(button, "h-8 px-2 text-xs", error ? "text-warning-foreground" : muted)}
        onClick={() => navigate(openOverview)}
      >
        {error ? <TriangleAlert size={14} /> : <PanelsTopLeft size={14} />} Atelier
      </button>
    </div>
  );
}

type Titles = ReadonlyMap<string, string>;

function RoleThread({
  thread,
  titles,
  parent,
}: {
  thread: SideThread;
  titles: Titles;
  parent: string;
}) {
  const { openThread } = useAtelier();
  const navigate = useSidebarNavigation();
  const { identity, role } = thread;
  const name = titles.get(identity) || shortName(identity);
  return (
    <button
      type="button"
      className={cn(row, muted)}
      title={role + " · " + name + " · " + identity}
      data-sidebar-row={parent + ":" + role + ":" + identity}
      data-sidebar-parent={parent}
      onClick={() => navigate(() => openThread(identity))}
    >
      <MessageSquare size={12} className="shrink-0" />
      <span className="capitalize">{role}</span>
      <span className="truncate text-sidebar-foreground">{name}</span>
    </button>
  );
}

function Mission({
  mission,
  repo,
  titles,
  parent,
  initiallyOpen,
}: {
  mission: SideMission;
  repo: Repository;
  titles: Titles;
  parent: string;
  initiallyOpen: boolean;
}) {
  const { openMission, openRecord } = useAtelier();
  const navigate = useSidebarNavigation();
  const page = useDeskPage();
  const selected =
    page && "id" in page && page.desk === repo.desk && page.repo === repo.repo ? page.id : null;
  const [expanded, setExpanded] = useState(initiallyOpen);
  const [allItems, setAllItems] = useState(false);
  const [allRoles, setAllRoles] = useState(false);
  const id = parent + ":" + mission.id;
  const current = currentItems(mission.items).slice(0, 3);
  const lead = mission.threads.find((t) => t.role === "lead");
  const others = mission.threads.filter((t) => t !== lead);
  const progress = mission.done + "/" + mission.total;
  return (
    <div>
      <div className="flex items-start">
        <button
          type="button"
          className={cn(button, "h-7 w-5 shrink-0 justify-center", muted)}
          data-sidebar-row={id}
          data-sidebar-parent={parent}
          aria-expanded={expanded}
          aria-label={(expanded ? "Collapse " : "Expand ") + mission.title}
          onClick={() => setExpanded(!expanded)}
        >
          <ChevronDown size={13} className={cn(!expanded && "-rotate-90")} />
        </button>
        <button
          type="button"
          className={cn(button, "flex-1 flex-col items-stretch gap-1 px-1.5 py-1")}
          aria-current={selected === mission.id ? "page" : undefined}
          data-sidebar-row={id + ":open"}
          data-sidebar-parent={id}
          title={mission.id + " · " + mission.title}
          onClick={() => navigate(() => openMission(repo.desk, repo.repo, mission.id))}
        >
          <span className="line-clamp-2 text-[13px] font-medium leading-[18px]">
            {mission.title}
          </span>
          <span className={cn("flex items-center gap-2 text-2xs tabular-nums", muted)}>
            <span className="h-1 w-12 shrink-0 overflow-hidden rounded-full bg-sidebar-border">
              <span
                className="block h-full rounded-full bg-info"
                style={{ width: (mission.total ? (100 * mission.done) / mission.total : 0) + "%" }}
              />
            </span>
            {progress}
            {mission.waiting > 0 ? (
              <span className="text-warning-foreground">{mission.waiting} waiting</span>
            ) : (
              mission.state !== "in_progress" && <span className="capitalize">{mission.state}</span>
            )}
          </span>
        </button>
      </div>
      {expanded && (
        <div className="ml-2.5 border-l border-sidebar-border pl-2">
          {lead && <RoleThread thread={lead} titles={titles} parent={id} />}
          {(allItems ? mission.items : current).map((item) => {
            const itemId = id + ":" + item.id;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  className={row}
                  aria-current={selected === item.id ? "page" : undefined}
                  data-sidebar-row={itemId}
                  data-sidebar-parent={id}
                  title={item.id + " · " + item.title + " · " + item.status.replaceAll("_", " ")}
                  onClick={() => navigate(() => openRecord(repo.desk, repo.repo, item.id, "item"))}
                >
                  <span
                    className={cn(
                      "size-1.5 shrink-0 rounded-full",
                      item.status === "in_review" || item.status === "changes_requested"
                        ? "bg-warning"
                        : item.status === "building"
                          ? "bg-info"
                          : "bg-sidebar-muted-foreground/60",
                    )}
                  />
                  <span className="truncate">{item.title}</span>
                  <span className="sr-only">{item.status.replaceAll("_", " ")}</span>
                </button>
                <div className="ml-3">
                  {item.threads.map((thread) => (
                    <RoleThread
                      key={thread.role + thread.identity}
                      thread={thread}
                      titles={titles}
                      parent={itemId}
                    />
                  ))}
                </div>
              </div>
            );
          })}
          {mission.items.length > current.length && (
            <button
              type="button"
              className={cn(row, muted)}
              aria-expanded={allItems}
              data-sidebar-row={id + ":items"}
              data-sidebar-parent={id}
              onClick={() => setAllItems(!allItems)}
            >
              <ChevronDown size={12} className={cn(!allItems && "-rotate-90")} />
              {allItems ? "Show current work" : "All items (" + mission.items.length + ")"}
            </button>
          )}
          {others.length > 0 && (
            <button
              type="button"
              className={cn(row, muted)}
              aria-expanded={allRoles}
              data-sidebar-row={id + ":roles"}
              data-sidebar-parent={id}
              onClick={() => setAllRoles(!allRoles)}
            >
              <ChevronDown size={12} className={cn(!allRoles && "-rotate-90")} />
              {lead ? "More role threads" : "Role threads"} ({others.length})
            </button>
          )}
          {allRoles &&
            others.map((thread) => (
              <RoleThread
                key={thread.role + thread.identity}
                thread={thread}
                titles={titles}
                parent={id + ":roles"}
              />
            ))}
        </div>
      )}
    </div>
  );
}

export function MissionSidebar({
  project,
  titles,
  folderRow,
}: {
  project: MissionProject;
  titles: Titles;
  folderRow?: string;
}) {
  const { openHome } = useAtelier();
  const navigate = useSidebarNavigation();
  const { repo, group, missions, showThreads, toggle, error, loading } = project;
  const id = "atelier:" + group.projectKey;
  const page = useDeskPage();
  return (
    <li className="mb-1 list-none border-b border-sidebar-border/60 pb-1 text-sidebar-foreground">
      <div className="flex items-center gap-1">
        <button
          type="button"
          data-sidebar-row={id}
          data-sidebar-parent={folderRow}
          aria-current={
            page?.view === "project" && page.desk === repo.desk && page.repo === repo.repo
              ? "page"
              : undefined
          }
          className={cn(button, "h-8 flex-1 px-2 text-sm font-medium")}
          title={"Open " + repo.repo + " in Desk · " + repo.desk}
          onClick={() => navigate(() => openHome(repo))}
        >
          <FolderGit2 size={15} className="shrink-0" />
          <span className="truncate">{folderRow ? "Desk" : group.displayName}</span>
          {!folderRow && <span className={cn("text-2xs font-normal", muted)}>Desk</span>}
        </button>
        <button
          type="button"
          className={cn(button, "h-7 shrink-0 px-1.5 text-xs", muted)}
          data-sidebar-row={id + ":mode"}
          data-sidebar-parent={id}
          title={(showThreads ? "Show missions in " : "Show all threads in ") + group.displayName}
          onClick={toggle}
        >
          {showThreads ? "Show missions" : "All threads"}
        </button>
      </div>
      {!showThreads && (
        <div className="ml-1.5">
          {error ? (
            <details className="px-2 text-xs text-warning-foreground">
              <summary className="cursor-pointer">Missions unavailable · showing threads</summary>
              <p className="my-1 break-words">{error}</p>
            </details>
          ) : loading || !missions.length ? (
            <p className={cn("px-2 py-1 text-xs", muted)}>
              {loading ? "Loading missions…" : "No open missions"}
            </p>
          ) : (
            missions.map((mission, i) => (
              <Mission
                key={mission.id}
                repo={repo}
                mission={mission}
                titles={titles}
                parent={id}
                initiallyOpen={i === 0 || mission.waiting > 0}
              />
            ))
          )}
        </div>
      )}
    </li>
  );
}
