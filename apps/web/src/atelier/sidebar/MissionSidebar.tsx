import { useLocation } from "@tanstack/react-router";
import {
  ChevronDown,
  FolderGit2,
  Ellipsis,
  ListChecks,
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
import { Menu, MenuTrigger, MenuPopup, MenuCheckboxItem } from "~/components/ui/menu";
import { roleWord } from "../mission/model";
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
  index,
}: {
  index?: number;
  thread: SideThread;
  titles: Titles;
  parent: string;
}) {
  const { openThread } = useAtelier();
  const navigate = useSidebarNavigation();
  const { identity, role } = thread;
  const name = titles.get(identity);
  const label =
    role === "lead"
      ? "Talk to lead"
      : role === "implementer"
        ? "Implementation"
        : role === "reviewer"
          ? "Review"
          : roleWord(role);
  return (
    <button
      type="button"
      className={cn(row, muted)}
      title={[roleWord(role), name, identity].filter(Boolean).join(" · ")}
      data-sidebar-row={parent + ":" + role + ":" + identity}
      data-sidebar-parent={parent}
      onClick={() => navigate(() => openThread(identity))}
    >
      <MessageSquare size={12} className="shrink-0" />
      <span className="shrink-0">
        {label}
        {!name && index ? " " + index : ""}
      </span>
      {name && role !== "lead" && <span className="truncate text-sidebar-foreground">{name}</span>}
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
  const [allRoles, setAllRoles] = useState(false);
  const id = parent + ":" + mission.id;
  const current = currentItems(mission.items).slice(0, 3);
  const lead = mission.threads.find((t) => t.role === "lead");
  const others = [
    ...new Map(
      [...mission.threads, ...mission.items.flatMap((item) => item.threads)]
        .filter((t) => t.identity !== lead?.identity)
        .map((t) => [t.identity, t]),
    ).values(),
  ];
  const total = mission.total - mission.items.filter((item) => item.status === "dropped").length;
  const progress = mission.done + " of " + total + " done";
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
          <span
            className={cn("flex items-center gap-1.5 text-[11px] tabular-nums flex-wrap", muted)}
          >
            <span className="h-1 w-10 shrink-0 overflow-hidden rounded-full bg-sidebar-border">
              <span
                className="block h-full rounded-full bg-success"
                style={{ width: (total ? (100 * mission.done) / total : 0) + "%" }}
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
        <div className="ml-2.5 mb-1 border-l border-sidebar-border pl-2">
          {lead && <RoleThread thread={lead} titles={titles} parent={id} />}
          {current.map((item) => {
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
                  <span className="line-clamp-2 py-1">{item.title}</span>
                  <span className="sr-only">{item.status.replaceAll("_", " ")}</span>
                </button>
              </div>
            );
          })}
          {mission.items.length > current.length && (
            <button
              type="button"
              className={cn(row, muted)}
              data-sidebar-row={id + ":items"}
              data-sidebar-parent={id}
              onClick={() => navigate(() => openMission(repo.desk, repo.repo, mission.id, "Work"))}
            >
              <ListChecks size={13} /> View work list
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
              Conversations ({others.length})
            </button>
          )}
          {allRoles &&
            others
              .slice(0, 4)
              .map((thread, i) => (
                <RoleThread
                  key={thread.role + thread.identity}
                  thread={thread}
                  titles={titles}
                  parent={id + ":roles"}
                  index={i + 1}
                />
              ))}
          {allRoles && others.length > 4 && (
            <button
              type="button"
              className={cn(row, muted)}
              data-sidebar-row={id + ":more"}
              data-sidebar-parent={id + ":roles"}
              onClick={() =>
                navigate(() => openMission(repo.desk, repo.repo, mission.id, "Conversations"))
              }
            >
              Browse conversations
            </button>
          )}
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
        <Menu>
          <MenuTrigger
            className={cn(button, "size-7 shrink-0 justify-center", muted)}
            aria-label={"Desk options for " + group.displayName}
            title="Desk options"
            data-sidebar-row={id + ":mode"}
            data-sidebar-parent={id}
          >
            <Ellipsis size={16} />
          </MenuTrigger>
          <MenuPopup align="end" width="content">
            <MenuCheckboxItem
              checked={!showThreads}
              onCheckedChange={toggle}
              closeOnClick
              variant="switch"
            >
              Group conversations by mission
            </MenuCheckboxItem>
          </MenuPopup>
        </Menu>
      </div>
      {!showThreads && (
        <div className="ml-1.5">
          {error ? (
            <details className="px-2 text-xs text-warning-foreground">
              <summary className="cursor-pointer">Missions unavailable · showing threads</summary>
              <p className="my-1 break-words">{error}</p>
            </details>
          ) : loading ? (
            <p className={cn("px-2 py-1 text-xs", muted)}>Loading missions…</p>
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
