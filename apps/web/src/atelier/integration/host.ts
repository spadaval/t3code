import { useAtomValue } from "@effect/atom-react";
import { Atom } from "effect/reactivity";
import { appAtomRegistry } from "~/rpc/atomRegistry";
import { useShownThreadRouteTarget } from "~/hooks/useShownThreadRouteTarget";
import { useComposerDraftStore } from "~/composerDraftStore";
import { useProject, useThreadWorkspace } from "~/state/entities";
import { environmentSummaries } from "~/state/presentation";
import { environmentSnapshotAtom } from "~/state/shell";

export function useProjectContext() {
  const { shownTarget } = useShownThreadRouteTarget();
  const ref = shownTarget?.kind === "server" ? shownTarget.threadRef : null;
  const workspace = useThreadWorkspace(ref);
  const draft = useComposerDraftStore((s) =>
    shownTarget?.kind === "draft" ? s.getDraftSession(shownTarget.draftId) : null,
  );
  const project = useProject(
    ref && workspace ? { environmentId: ref.environmentId, projectId: workspace.projectId } : draft,
  );
  return {
    ref,
    project: project
      ? {
          key: project.environmentId + ":" + project.id,
          title: project.title,
          identity: project.repositoryIdentity?.canonicalKey ?? null,
        }
      : null,
  };
}

const threads = Atom.make((get) =>
  get(environmentSummaries.connectedEnvironmentIdsAtom).flatMap((environmentId) =>
    (get(environmentSnapshotAtom(environmentId))?.threads ?? []).map((thread) => ({
      environmentId,
      threadId: thread.id,
      parent: thread.lineage.parentThreadId,
      delegated: thread.delegatedFrom,
    })),
  ),
);

export function findThread(id: string) {
  const matches = appAtomRegistry.get(threads).filter((t) => t.threadId === id);
  if (matches.length !== 1)
    throw new Error(
      matches.length
        ? "Thread " + id + " matches multiple connected environments."
        : "Thread " + id + " was not found. Connect its environment and try again.",
    );
  return matches[0]!;
}

export function useChildren(ref: ReturnType<typeof useProjectContext>["ref"]) {
  return useAtomValue(threads, (list) =>
    !ref
      ? []
      : list
          .filter(
            (t) =>
              (t.environmentId === ref.environmentId && t.parent === ref.threadId) ||
              (t.delegated?.environmentId === ref.environmentId &&
                t.delegated.threadId === ref.threadId),
          )
          .map((t) => t.threadId),
  );
}
