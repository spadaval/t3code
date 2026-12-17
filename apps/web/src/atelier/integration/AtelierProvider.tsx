import { scopeProjectRef } from "@t3tools/client-runtime/environment";
import type { EnvironmentProject } from "@t3tools/client-runtime/state/shell";
import { useNavigate } from "@tanstack/react-router";
import { createContext, useContext, useState, type ReactNode } from "react";
import { useComposerDraftStore } from "~/composerDraftStore";
import { SettingsSection } from "~/components/settings/settingsLayout";
import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "~/components/ui/dialog";
import { toastManager } from "~/components/ui/toast";
import { useNewThreadHandler } from "~/hooks/useHandleNewThread";
import { readProjects } from "~/state/entities";
import { useCatalog } from "../catalog";
import { startPrompt } from "../chat/draft";
import { AtelierContext, type Atelier, type Repository } from "../context";
import {
  defaults,
  parsePreferences,
  preferenceKey,
  resolveRepository,
  type Preferences,
} from "../preferences";
import { Settings } from "../Settings";
import type { DeskPage } from "../views/pages";
import { findThread, useProjectContext } from "./host";
import { matchingProjects } from "./projects";

const SettingsContext = createContext<ReactNode>(null);

export function AtelierSettings() {
  const settings = useContext(SettingsContext);
  return settings ? (
    <SettingsSection id="atelier" title="Atelier Desk">
      {settings}
    </SettingsSection>
  ) : null;
}

function readPreferences() {
  try {
    return { config: parsePreferences(localStorage.getItem(preferenceKey) ?? "{}"), error: "" };
  } catch (error) {
    return { config: defaults, error: "Read Atelier settings failed. " + String(error) };
  }
}

function failure(title: string, cause: unknown) {
  toastManager.add({
    type: "error",
    title,
    description: cause instanceof Error ? cause.message : String(cause),
  });
}

export function AtelierProvider({ children }: { children: ReactNode }) {
  const [{ config, error: loadError }, setConfig] = useState(readPreferences);
  const { summaries, refresh } = useCatalog(config);
  const host = useProjectContext();
  const navigate = useNavigate();
  const createDraft = useNewThreadHandler();
  const [choice, setChoice] = useState<{
    repo: Repository;
    id?: string;
    projects: EnvironmentProject[];
  } | null>(null);
  const repositories = summaries.flatMap((d) => d.repositories);
  const show = (search: DeskPage) => {
    void navigate({ to: "/desk", search }).catch((e) => failure("Could not open Desk", e));
  };
  const save = (next: Preferences) => {
    localStorage.setItem(preferenceKey, JSON.stringify(next));
    setConfig({ config: next, error: "" });
  };
  const openSettings = () => {
    void navigate({ to: "/settings/general" }).catch((e) =>
      failure("Could not open Atelier settings", e),
    );
  };
  async function draft(repo: Repository, id?: string, selected?: EnvironmentProject) {
    const title = id ? "Could not prepare " + id : "Could not open a conversation in " + repo.repo;
    try {
      const matches = matchingProjects(readProjects(), repo, config, repositories).filter(
        (p) => p.archivedAt == null,
      );
      const project = selected
        ? matches.find((p) => p.environmentId === selected.environmentId && p.id === selected.id)
        : matches.length === 1
          ? matches[0]
          : undefined;
      if (!project && !selected && matches.length > 1) {
        setChoice({ repo, projects: matches, ...(id ? { id } : {}) });
        return;
      }
      if (!project)
        return failure(
          title,
          "No connected T3 project matches " +
            repo.repo +
            " on " +
            repo.desk +
            ". Open the project and check its link in Settings → General → Atelier Desk.",
        );
      const prompt = id ? startPrompt(id) : undefined;
      if (prompt === null)
        return failure(
          title,
          "Cannot create a start command for item " +
            id +
            ". Open the item in Desk and check its ID.",
        );
      const result = await createDraft(
        scopeProjectRef(project.environmentId, project.id),
        prompt ? { prompt } : {},
      );
      if (!result)
        return failure(
          title,
          "T3 could not create a draft in " +
            project.workspaceRoot +
            ". Check the project connection and try again.",
        );
      if (
        prompt &&
        useComposerDraftStore.getState().getComposerDraft(result.draftId)?.prompt !== prompt
      ) {
        toastManager.add({
          type: "info",
          title: "Existing draft kept",
          description:
            "Your draft was left intact. Choose " +
            id +
            " under Ready to start to add the start instructions.",
        });
      }
    } catch (e) {
      failure(title, e);
    }
  }
  const error = [loadError, ...summaries.map((d) => d.error)].filter(Boolean).join(" · ");
  const api: Atelier = {
    config,
    repositories,
    summaries,
    error,
    refresh,
    current: resolveRepository(config, repositories, host.project),
    draftRepository: resolveRepository({ ...config, pinnedRepo: null }, repositories, host.project),
    references: config.references,
    desks: config.urls,
    waiting:
      summaries.length && !error ? summaries.reduce((n, d) => n + (d.waiting ?? 0), 0) : null,
    openSettings,
    openOverview: () => show({ view: "overview" }),
    openInbox: (desk) => show(desk ? { view: "inbox", desk } : { view: "inbox" }),
    openHome: ({ desk, repo }) => show({ view: "project", desk, repo }),
    openMission: (desk, repo, id, section) =>
      show({ view: "mission", desk, repo, id, ...(section ? { section } : {}) }),
    openRecord: (desk, repo, id, kind) => show({ view: kind, desk, repo, id }),
    newConversation: (repo) => void draft(repo),
    startWork: (repo, id) => void draft(repo, id),
    async openThread(id) {
      try {
        const { environmentId, threadId } = findThread(id);
        await navigate({ to: "/$environmentId/$threadId", params: { environmentId, threadId } });
      } catch (e) {
        failure("Could not open thread " + id, e);
      }
    },
  };
  return (
    <AtelierContext value={api}>
      <SettingsContext
        value={
          <Settings
            config={config}
            save={save}
            project={host.project}
            repositories={repositories}
          />
        }
      >
        {children}
      </SettingsContext>
      {choice && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setChoice(null);
          }}
        >
          <DialogPopup>
            <DialogHeader>
              <DialogTitle>Choose a workspace for {choice.id ?? choice.repo.repo}</DialogTitle>
              <DialogDescription>
                More than one T3 project is linked to this repository.
              </DialogDescription>
            </DialogHeader>
            {choice.projects.map((p) => (
              <button
                type="button"
                key={p.environmentId + ":" + p.id}
                className="flex w-full cursor-pointer flex-col rounded-md px-3 py-2 text-left text-sm hover:bg-accent"
                onClick={() => {
                  setChoice(null);
                  void draft(choice.repo, choice.id, p);
                }}
              >
                {p.title}
                <span className="break-all text-xs text-muted-foreground">
                  {p.workspaceRoot} · {p.environmentId}
                </span>
              </button>
            ))}
          </DialogPopup>
        </Dialog>
      )}
    </AtelierContext>
  );
}
