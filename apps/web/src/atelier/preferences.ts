export type Repository = { desk: string; repo: string; identity: string | null; slug: string };
type Override = { repo: string; slug?: string; repositoryKeys?: string[] };
export type Preferences = {
  urls: string[];
  repositories: Override[];
  references: boolean;
  mappings: Record<string, string>;
  pinnedRepo: string | null;
};
export const defaults: Preferences = {
  urls: [],
  repositories: [],
  references: true,
  mappings: {},
  pinnedRepo: null,
};
export const preferenceKey = "atelier:frontend:v1";

export function parseUrls(values: string[]): string[] {
  return Array.from(
    new Set(
      values.map((value) => {
        const url = new URL(value);
        if (
          !/^https?:$/.test(url.protocol) ||
          url.username ||
          url.password ||
          url.search ||
          url.hash ||
          url.pathname !== "/"
        ) {
          throw new Error(
            "Enter a Desk origin such as https://desk.example.org without credentials, a path or query.",
          );
        }
        if (url.origin === globalThis.location?.origin) {
          throw new Error("Desk must have a different origin from this app (" + url.origin + ").");
        }
        return url.origin;
      }),
    ),
  );
}

// Import data only. Never retain launcher settings, environment values or executable overrides.
export function parsePreferences(source: string): Preferences {
  const config = JSON.parse(source);
  const desk = config.desk ?? config;
  const settings = config.settings ?? config;
  const urls = parseUrls(desk.urls ?? (desk.baseUrl ? [desk.baseUrl] : []));
  const repositories: Override[] = (desk.repositories ?? []).map((entry: Override) => {
    if (
      typeof entry.repo !== "string" ||
      (entry.slug !== undefined && typeof entry.slug !== "string") ||
      (entry.repositoryKeys !== undefined &&
        (!Array.isArray(entry.repositoryKeys) ||
          !entry.repositoryKeys.every((key) => typeof key === "string")))
    )
      throw new Error("Invalid Desk repository override");
    return {
      repo: entry.repo,
      slug: entry.slug ?? entry.repo,
      repositoryKeys: entry.repositoryKeys ?? [],
    };
  });
  const mappings = settings.mappings ?? {};
  if (
    typeof mappings !== "object" ||
    Array.isArray(mappings) ||
    !Object.values(mappings).every((v) => typeof v === "string")
  )
    throw new Error("Project mappings must contain repository names or Desk links.");
  const pinnedRepo = settings.followProject === true ? null : (settings.pinnedRepo ?? null);
  if (pinnedRepo !== null && typeof pinnedRepo !== "string")
    throw new Error("Expected a pinned repository link.");
  return { urls, repositories, references: settings.references !== false, mappings, pinnedRepo };
}
export const repoKey = (r: Repository) => r.desk + "/r/" + encodeURIComponent(r.repo);
export function resolveRepository(
  config: Preferences,
  repos: Repository[],
  project: { key: string; identity: string | null } | null,
) {
  const find = (value: string) =>
    repos.find((r) => repoKey(r) === value || (config.urls.length === 1 && r.repo === value)) ??
    null;
  if (config.pinnedRepo !== null) return find(config.pinnedRepo);
  if (!project) return null;
  if (Object.hasOwn(config.mappings, project.key)) return find(config.mappings[project.key]!);
  if (!project.identity) return null;
  const candidates = repos.filter(
    (r) =>
      r.identity === project.identity ||
      config.repositories.some(
        (override) =>
          override.repo === r.repo && override.repositoryKeys?.includes(project.identity!),
      ),
  );
  return candidates.length === 1 ? candidates[0]! : null;
}
