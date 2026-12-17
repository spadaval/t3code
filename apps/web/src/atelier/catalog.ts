import { useEffect, useRef, useState } from "react";
import { deskGet } from "./api";
import type { InboxResponse } from "./desk-api/InboxResponse";
import type { ReposResponse } from "./desk-api/ReposResponse";
import type { Preferences, Repository } from "./preferences";

export interface DeskSummary {
  desk: string;
  repositories: Repository[];
  waiting: number | null;
  error: string;
  checked: Date;
  inbox?: InboxResponse;
}

export async function readDesk(
  desk: string,
  config: Preferences,
  signal: AbortSignal,
  previous?: DeskSummary,
): Promise<DeskSummary> {
  const [catalog, inbox] = await Promise.allSettled([
    deskGet<ReposResponse>(desk, "/api/repos", signal),
    deskGet<InboxResponse>(desk, "/api/inbox", signal),
  ]);
  const errors: string[] = [];
  let repositories = previous?.repositories ?? [];
  let waiting = previous?.waiting ?? null;
  if (catalog.status === "fulfilled") {
    repositories = catalog.value.repos.map(({ name, identity, error }) => {
      if (error) errors.push(name + " · " + error);
      const override = config.repositories.find((r) => r.repo === name);
      return { desk, repo: name, identity, slug: override?.slug ?? name };
    });
  } else errors.push(String(catalog.reason));
  if (inbox.status === "fulfilled") {
    const { t3 } = inbox.value;
    if (!t3.reachable) {
      const last =
        t3.age_seconds === null
          ? "No thread list has been read."
          : "Using a thread list from " + t3.age_seconds + " seconds ago.";
      errors.push("T3 thread poll failed. " + (t3.error ?? "") + " " + last);
    }
    waiting = 0;
    for (const repo of inbox.value.repos) {
      if (repo.error) errors.push(repo.repo + " · " + repo.error);
      waiting +=
        repo.needs_human.reduce((n, group) => n + group.items.length, 0) +
        repo.threads.length +
        repo.proposed.length;
    }
  } else errors.push(String(inbox.reason));
  return {
    desk,
    repositories,
    waiting,
    error: [...new Set(errors)].join(" · "),
    ...(inbox.status === "fulfilled"
      ? { inbox: inbox.value }
      : previous?.inbox
        ? { inbox: previous.inbox }
        : {}),
    checked: new Date(),
  };
}

export function useCatalog(config: Preferences) {
  const reload = useRef<(() => Promise<void>) | null>(null);
  const [state, setState] = useState<{ config: Preferences; desks: DeskSummary[] }>();
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Refresh the Desk list when the tab regains focus and stop polling on unmount.
  useEffect(() => {
    if (!config.urls.length) return;
    const controller = new AbortController();
    const { signal } = controller;
    let timer: ReturnType<typeof setTimeout>;
    let active = false;
    let desks: DeskSummary[] = [];
    async function refresh() {
      if (active || document.hidden) return;
      clearTimeout(timer);
      active = true;
      desks = await Promise.all(
        config.urls.map((desk, i) =>
          readDesk(desk, config, signal, desks[i]).catch((error) => ({
            desk,
            repositories: [],
            waiting: null,
            error: "Read " + desk + " · " + String(error),
            checked: new Date(),
          })),
        ),
      );
      active = false;
      if (signal.aborted) return;
      setState({ config, desks });
      timer = setTimeout(refresh, 60_000);
    }
    document.addEventListener("visibilitychange", refresh, { signal });
    window.addEventListener("focus", refresh, { signal });
    reload.current = refresh;
    void refresh();
    return () => {
      reload.current = null;
      controller.abort();
      clearTimeout(timer);
    };
  }, [config]);
  return {
    summaries: state?.config === config ? state.desks : [],
    refresh: () => void reload.current?.(),
  };
}
