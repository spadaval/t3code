import type { EnvironmentProject } from "@t3tools/client-runtime/state/shell";
import { repoKey, resolveRepository, type Preferences, type Repository } from "../preferences";

export function matchingProjects(
  projects: readonly EnvironmentProject[],
  repo: Repository,
  config: Preferences,
  repositories: Repository[],
) {
  // A pinned reading preference never chooses the workspace in which an agent runs.
  const unpinned = { ...config, pinnedRepo: null };
  return projects.filter((project) => {
    const match = resolveRepository(unpinned, repositories, {
      key: project.environmentId + ":" + project.id,
      identity: project.repositoryIdentity?.canonicalKey ?? null,
    });
    return match && repoKey(match) === repoKey(repo);
  });
}
