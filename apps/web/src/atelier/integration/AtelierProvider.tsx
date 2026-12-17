import { useLocation, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowUpRight,
  FolderGit2,
  Inbox,
  MessagesSquare,
  PanelsTopLeft,
  RefreshCw,
  Settings2,
  X,
} from "lucide-react";
import { createContext, useContext, useState, type ReactNode } from "react";
import { Button } from "~/components/ui/button";
import { Sheet, SheetPopup, SheetTitle } from "~/components/ui/sheet";
import { toastManager } from "~/components/ui/toast";
import { useThreadProjection } from "~/state/entities";
import { AtelierContext, useAtelier, type Atelier } from "../context";
import { useCatalog, type DeskSummary } from "../catalog";
import {
  defaults,
  parsePreferences,
  preferenceKey,
  repoKey,
  resolveRepository,
  type Preferences,
} from "../preferences";
import { Settings } from "../Settings";
import { Workspace } from "../views/Workspace";
import type { Page } from "../views/pages";
import { mentionIds } from "../chat/references";
import { findThread, useChildren, useProjectContext } from "./host";

type Destination = Page | { type: "overview" } | { type: "settings" };
type Host = ReturnType<typeof useProjectContext>;
const Panel = createContext<{
  show: (page: Destination) => void;
  settings: ReactNode;
  status: string;
} | null>(null);

export function AtelierEntry() {
  const panel = useContext(Panel);
  if (!panel) return null;
  return (
    <button
      type="button"
      onClick={() => panel.show({ type: "overview" })}
      className="flex h-8 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-sm hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
    >
      <PanelsTopLeft size={15} />
      Atelier
      <span className="ml-auto text-xs text-muted-foreground tabular-nums">{panel.status}</span>
    </button>
  );
}

export function AtelierSettings() {
  const panel = useContext(Panel);
  return panel ? (
    <details className="mb-4 border-b pb-3">
      <summary className="cursor-pointer text-sm font-medium">Atelier</summary>
      {panel.settings}
    </details>
  ) : null;
}

function Overview({
  desks,
  host,
  show,
}: {
  desks: DeskSummary[];
  host: Host;
  show: (page: Destination) => void;
}) {
  const { current, openHome, openInbox } = useAtelier();
  return (
    <div className="h-full overflow-y-auto px-5 py-4 text-sm">
      <h3 className="text-xs font-medium text-muted-foreground">Current project</h3>
      {current ? (
        <div className="my-3 flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => openHome(current)}>
            <FolderGit2 />
            {current.repo}
          </Button>
          {host.ref && (
            <Button onClick={() => show({ type: "thread", repo: current })}>
              <MessagesSquare />
              This thread
            </Button>
          )}
        </div>
      ) : (
        <p className="my-3">
          {host.project
            ? host.project.title + " has no unique Desk match."
            : "Select a project to follow its work."}{" "}
          <button className="cursor-pointer underline" onClick={() => show({ type: "settings" })}>
            Manage links
          </button>
        </p>
      )}
      {desks.length === 0 && <p role="status">Connecting to Desk…</p>}
      {desks.map((summary) => (
        <section key={summary.desk} className="mt-5 border-t pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-1 text-xs text-muted-foreground">
            <span className="break-all font-mono">{summary.desk}</span>
            <span>Checked {summary.checked.toLocaleTimeString()}</span>
          </div>
          {summary.error && (
            <p role="alert" className="my-2 break-words text-xs text-destructive">
              Some data may be stale. {summary.error}
            </p>
          )}
          <button
            className="mt-2 flex w-full cursor-pointer items-center gap-2 rounded-md py-2 text-left hover:bg-muted"
            onClick={() => openInbox(summary.desk)}
          >
            <Inbox size={16} /> Inbox{" "}
            <span className="ml-auto text-xs font-medium tabular-nums">
              {summary.waiting === null ? "Unavailable" : summary.waiting + " waiting"}
            </span>
          </button>
          {summary.repositories.map((repo) => (
            <button
              key={repoKey(repo)}
              className="flex w-full cursor-pointer items-center gap-2 rounded-md py-2 text-left hover:bg-muted"
              onClick={() => openHome(repo)}
            >
              <FolderGit2 size={16} />
              <span className="min-w-0 flex-1 truncate">{repo.repo}</span>
              {current && repoKey(repo) === repoKey(current) && (
                <span className="text-xs text-muted-foreground">Current</span>
              )}
              <ArrowUpRight size={14} />
            </button>
          ))}
        </section>
      ))}
    </div>
  );
}

// Subscribe to transcript changes only while This thread is visible.
function Detail({
  page,
  host,
  close,
  back,
}: {
  page: Page;
  host: Host;
  close: () => void;
  back: () => void;
}) {
  const { repositories, references } = useAtelier();
  const ref = page.type === "thread" ? host.ref : null;
  const detail = useThreadProjection(ref);
  const childrenIds = useChildren(ref);
  const messages = detail?.projection.messages;
  const mentioned =
    references && messages
      ? mentionIds(
          messages.filter((m) => m.role === "user" || m.role === "assistant").map((m) => m.text),
          repositories.map((r) => r.slug),
        )
      : [];
  return (
    <Workspace
      page={page}
      threadId={ref?.threadId ?? null}
      childrenIds={childrenIds}
      mentioned={mentioned}
      back={back}
      close={close}
    />
  );
}

function readPreferences() {
  try {
    return { config: parsePreferences(localStorage.getItem(preferenceKey) ?? "{}"), error: "" };
  } catch (error) {
    return { config: defaults, error: "Read Atelier settings failed. " + String(error) };
  }
}

export function AtelierProvider({ children }: { children: ReactNode }) {
  const [{ config, error: loadError }, setConfig] = useState(readPreferences);
  const [error, setError] = useState("");
  const desks = useCatalog(config);
  const host = useProjectContext();
  const navigate = useNavigate();
  const route = useLocation({ select: (l) => l.pathname });
  const [stack, setStack] = useState<Destination[]>([]);
  const page = stack.at(-1);
  const close = () => {
    setStack([]);
    setError("");
  };
  const back = () => {
    setStack((s) => s.slice(0, -1));
    setError("");
  };
  const show = (next: Destination) => {
    setError("");
    setStack((s) => [...s, next]);
  };
  const [lastRoute, setLastRoute] = useState(route);
  if (route !== lastRoute) {
    setLastRoute(route);
    close();
  }
  const repositories = desks.flatMap((d) => d.repositories);
  const current = resolveRepository(config, repositories, host.project);
  const save = (next: Preferences) => {
    localStorage.setItem(preferenceKey, JSON.stringify(next));
    setConfig({ config: next, error: "" });
    if (page) setStack([{ type: next.urls.length ? "overview" : "settings" }]);
  };
  const api: Atelier = {
    current,
    draftRepository: resolveRepository({ ...config, pinnedRepo: null }, repositories, host.project),
    repositories,
    references: config.references,
    desks: config.urls,
    openInbox: (desk) => show({ type: "inbox", desk }),
    openHome: (repo) => show({ type: "home", repo }),
    openMission: (desk, repo, id) => show({ type: "mission", desk, repo, id }),
    openRecord: (desk, repo, id, kind) => show({ type: "record", desk, repo, id, kind }),
    async openThread(id) {
      try {
        const { environmentId, threadId } = findThread(id);
        await navigate({ to: "/$environmentId/$threadId", params: { environmentId, threadId } });
        close();
      } catch (e) {
        const title = "Could not open thread " + id;
        const description = e instanceof Error ? e.message : String(e);
        if (page) setError(title + ". " + description);
        else toastManager.add({ type: "error", title, description });
      }
    },
  };
  const settings = (
    <Settings
      key={JSON.stringify(config)}
      config={config}
      save={save}
      project={host.project}
      repositories={repositories}
    />
  );
  const count = desks.reduce((total, d) => total + (d.waiting ?? 0), 0);
  const status = !config.urls.length
    ? "Set up"
    : desks.some((d) => d.error)
      ? "Check Desk"
      : !desks.length
        ? "…"
        : count
          ? count + " waiting"
          : "";
  const title =
    page?.type === "thread"
      ? "This thread"
      : page?.type === "settings"
        ? "Atelier settings"
        : "Atelier";
  return (
    <AtelierContext value={api}>
      <Panel
        value={{
          settings,
          status,
          show: (next) => show(!config.urls.length ? { type: "settings" } : next),
        }}
      >
        {children}
      </Panel>
      <Sheet
        open={!!page}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <SheetPopup
          side="right"
          showCloseButton={false}
          className={page?.type === "home" || page?.type === "mission" ? "max-w-4xl" : "max-w-xl"}
        >
          <div className="flex h-12 shrink-0 items-center gap-1 border-b px-3">
            {stack.length > 1 && (
              <Button variant="ghost" size="icon" aria-label="Back" onClick={back}>
                <ArrowLeft />
              </Button>
            )}
            <SheetTitle className="mr-auto">{title}</SheetTitle>
            {page?.type === "overview" && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Refresh Desks"
                onClick={() => setConfig((s) => ({ ...s, config: { ...s.config } }))}
              >
                <RefreshCw />
              </Button>
            )}
            {page?.type !== "settings" && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Atelier settings"
                onClick={() => show({ type: "settings" })}
              >
                <Settings2 />
              </Button>
            )}
            {page?.type !== "home" && page?.type !== "mission" && (
              <Button variant="ghost" size="icon" aria-label="Close Atelier" onClick={close}>
                <X />
              </Button>
            )}
          </div>
          {(loadError || error) && (
            <p className="p-3 text-sm text-destructive" role="alert">
              {loadError || error}
            </p>
          )}
          <div className="min-h-0 flex-1 overflow-auto">
            {page?.type === "settings" ? (
              settings
            ) : page?.type === "overview" ? (
              <Overview desks={desks} host={host} show={show} />
            ) : page ? (
              <Detail page={page} host={host} back={back} close={close} />
            ) : null}
          </div>
        </SheetPopup>
      </Sheet>
    </AtelierContext>
  );
}
