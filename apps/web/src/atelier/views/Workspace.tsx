import { ExternalLink } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "~/components/ui/button";
import { toastManager } from "~/components/ui/toast";
import { useHtmlRenderTheme } from "~/hooks/useHtmlRenderTheme";
import { ensureLocalApi } from "~/localApi";
import { useAtelier } from "../context";
import { ProjectHome } from "../home/ProjectHome";
import { MissionPage } from "../mission/MissionPage";
import { ThisThread } from "../thread/ThisThread";
import type { Page } from "./pages";

async function openUrl(href: string) {
  try {
    const url = new URL(href);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
      throw new Error("Expected an HTTP or HTTPS link without embedded credentials.");
    }
    await ensureLocalApi().shell.openExternal(url.href);
  } catch (error) {
    toastManager.add({
      type: "error",
      title: "Could not open the Atelier link",
      description: error instanceof Error ? error.message : String(error),
    });
  }
}

// The Desk owns its action forms. The host exchanges only theme and navigation messages.
function DeskFrame({ desk, path, close }: { desk: string; path: string; close: () => void }) {
  const { openThread } = useAtelier();
  const frame = useRef<HTMLIFrameElement>(null);
  const [state, setState] = useState<"waiting" | "ready" | "delayed">("waiting");
  const [route, setRoute] = useState(path);
  const [title, setTitle] = useState("Atelier Desk");
  const origin = new URL(desk).origin;
  const { appearance, variables } = useHtmlRenderTheme();
  const theme = JSON.stringify({
    type: "host:theme",
    scheme: appearance,
    font: variables["--font-sans"],
    colors: {
      background: variables["--background"],
      foreground: variables["--foreground"],
      surface: variables["--card"],
      border: variables["--border"],
      muted: variables["--muted-foreground"],
      accent: variables["--primary"],
    },
  });
  const sendTheme = () => frame.current?.contentWindow?.postMessage(JSON.parse(theme), origin);
  const receive = useEffectEvent((event: MessageEvent) => {
    const child = frame.current?.contentWindow;
    if (!child || event.source !== child || event.origin !== origin) return;
    const message = event.data;
    if (message?.type === "desk:ready" && message.version === 1) {
      setState("ready");
      frame.current?.focus();
    } else if (
      message?.type === "desk:open-thread" &&
      typeof message.thread === "string" &&
      message.thread
    ) {
      openThread(message.thread);
    } else if (message?.type === "desk:key" && message.key === "Escape") {
      close();
    } else if (
      message?.type === "desk:navigated" &&
      typeof message.path === "string" &&
      message.path.startsWith("/")
    ) {
      if (new URL(desk + message.path).origin !== origin) return;
      setRoute(message.path);
      if (typeof message.title === "string" && message.title) setTitle(message.title);
    }
  });

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Listen for navigation from the mounted Desk frame and release the readiness timer.
  useEffect(() => {
    window.addEventListener("message", receive);
    const timeout = setTimeout(() => setState((s) => (s === "waiting" ? "delayed" : s)), 10_000);
    return () => {
      clearTimeout(timeout);
      window.removeEventListener("message", receive);
    };
  }, []);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Keep the Desk frame in sync with the host theme.
  useEffect(() => {
    if (state === "ready") frame.current?.contentWindow?.postMessage(JSON.parse(theme), origin);
  }, [state, theme, origin]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 border-b px-3 py-1 text-xs text-muted-foreground">
        <span className="min-w-0 flex-1 truncate" title={title}>
          {title}
        </span>
        <Button size="xs" variant="ghost-muted" onClick={() => void openUrl(desk + route)}>
          <ExternalLink /> Open in browser
        </Button>
      </div>
      {state === "delayed" && (
        <p role="status" className="px-3 py-2 text-xs text-warning-foreground">
          No reply from {desk}/embed{path}. Check connectivity and allow this app in the Desk's
          embed_origins.
        </p>
      )}
      <iframe
        ref={frame}
        src={desk + "/embed" + path}
        title={title}
        className="min-h-0 w-full flex-1 border-0"
        // oxlint-disable-next-line react/iframe-missing-sandbox -- Desk requires its own origin for messaging and is always cross-origin.
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="no-referrer"
        onLoad={sendTheme}
      />
    </div>
  );
}

interface WorkspaceProps {
  page: Page;
  back: () => void;
  close: () => void;
  childrenIds: string[];
  mentioned: string[];
  threadId: string | null;
}

export function Workspace({ page, close, childrenIds, mentioned, threadId }: WorkspaceProps) {
  const { openRecord, openMission, openInbox, openThread } = useAtelier();
  switch (page.type) {
    case "record":
    case "inbox": {
      const path =
        page.type === "inbox"
          ? "/inbox"
          : `/r/${encodeURIComponent(page.repo)}/${page.kind}/${encodeURIComponent(page.id)}`;
      return <DeskFrame key={page.desk + path} desk={page.desk} path={path} close={close} />;
    }
    case "mission":
      return (
        <MissionPage
          key={JSON.stringify([page.desk, page.repo, page.id])}
          desk={page.desk}
          repo={page.repo}
          id={page.id}
          onClose={close}
          openThread={openThread}
          openItem={(id) => openRecord(page.desk, page.repo, id, "item")}
          openUrl={openUrl}
        />
      );
    case "thread":
    case "home": {
      const { desk, repo } = page.repo;
      const mission = (repository: string, id: string, proposed: boolean) =>
        proposed ? openRecord(desk, repository, id, "mission") : openMission(desk, repository, id);
      if (page.type === "home") {
        return (
          <ProjectHome
            key={JSON.stringify([desk, repo])}
            desk={desk}
            repo={repo}
            onClose={close}
            openMission={(id, proposed) => mission(repo, id, proposed)}
            openItem={(id) => openRecord(desk, repo, id, "item")}
          />
        );
      }
      if (!threadId)
        return (
          <p className="p-4 text-sm text-muted-foreground">Select a thread to see its work.</p>
        );
      return (
        <ThisThread
          key={JSON.stringify([desk, repo, threadId])}
          desk={desk}
          repository={repo}
          thread={threadId}
          childIds={childrenIds}
          mentioned={mentioned}
          openItem={(repository, id) => openRecord(desk, repository, id, "item")}
          openMission={mission}
          openInbox={() => openInbox(desk)}
          openThread={openThread}
          openUrl={openUrl}
        />
      );
    }
  }
}
