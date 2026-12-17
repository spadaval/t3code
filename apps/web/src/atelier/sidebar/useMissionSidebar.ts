import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import * as Schema from "effect/Schema";
import { useLocalStorage } from "~/hooks/useLocalStorage";
import type { SidebarProjectSnapshot } from "~/sidebarProjectGrouping";
import { useAtelier } from "../context";
import type { SidebarResponse } from "../desk-api/SidebarResponse";
import { resolveRepository } from "../preferences";
import { useDeskReads } from "../react/desk";
import { boundThreadIds } from "./model";

const ThreadProjects = Schema.Array(Schema.String);
const path = (desk: string) => desk + "/api/sidebar";

export function useMissionSidebar(
  groups: readonly SidebarProjectSnapshot[],
  threads: readonly EnvironmentThreadShell[],
) {
  const { config, repositories } = useAtelier();
  const [threadProjects, setThreadProjects] = useLocalStorage(
    "atelier:sidebar:threads",
    [],
    ThreadProjects,
  );
  const answers = useDeskReads<SidebarResponse>("", config.urls.map(path), 30_000);
  const linked = groups.flatMap((group) => {
    if (!repositories.length || group.archived) return [];
    const members = group.memberProjects.map((project) => ({
      key: project.environmentId + ":" + project.id,
      identity: project.repositoryIdentity?.canonicalKey ?? null,
    }));
    // Pinning a Desk for the detail view must never remap unrelated sidebar projects.
    const matches = members.map((member) =>
      resolveRepository({ ...config, pinnedRepo: null }, repositories, member),
    );
    const repo = matches[0];
    if (!repo || !matches.every((match) => match === repo)) return [];
    const answer = answers.get(path(repo.desk));
    const data = answer?.data?.repos.find((r) => r.repo === repo.repo);
    const error =
      answer?.error?.message ??
      data?.error ??
      (answer && !data ? "GET " + path(repo.desk) + " did not list " + repo.repo : "");
    const missions = data?.missions ?? [];
    return [
      {
        group,
        repo,
        members,
        missions,
        error,
        loading: !answer,
        showThreads: threadProjects.includes(group.projectKey),
        toggle: () =>
          setThreadProjects((keys) =>
            keys.includes(group.projectKey)
              ? keys.filter((key) => key !== group.projectKey)
              : [...keys, group.projectKey],
          ),
      },
    ];
  });

  const projects = new Map(linked.map((entry) => [entry.group.projectKey, entry]));
  const byMember = new Map<string, Set<string>>();
  for (const entry of linked) {
    if (entry.showThreads || entry.error || !entry.missions.length) continue;
    const bound = boundThreadIds(entry.missions);
    for (const member of entry.members) byMember.set(member.key, bound);
  }
  const titles = new Map<string, string>();
  if (byMember.size) {
    // Desk identities have no environment. Ambiguous links must keep their native rows.
    const seen = new Set<string>();
    for (const thread of threads) {
      if (seen.has(thread.id)) {
        titles.delete(thread.id);
        continue;
      }
      seen.add(thread.id);
      if (byMember.get(thread.environmentId + ":" + thread.projectId)?.has(thread.id)) {
        titles.set(thread.id, thread.title);
      }
    }
  }
  return { linked, projects, titles };
}

export type MissionProject = ReturnType<typeof useMissionSidebar>["linked"][number];
