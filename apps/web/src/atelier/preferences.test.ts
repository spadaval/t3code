import { expect, it } from "vite-plus/test";
import { defaults, parsePreferences, parseUrls, repoKey, resolveRepository } from "./preferences";

const a = { desk: "https://first", identity: "host/org/project", slug: "p", repo: "project" };
const b = { ...a, desk: "https://second" };
const project = { key: "dev:project", identity: a.identity };
it("binds by identity, refuses ambiguous clones and honors explicit unlink and qualified pins", () => {
  const settings = { ...defaults, urls: [a.desk, b.desk] };
  expect(resolveRepository(settings, [a], project)).toEqual(a);
  expect(resolveRepository(settings, [a, b], project)).toBeNull();
  expect(
    resolveRepository({ ...settings, mappings: { [project.key]: "" } }, [a], project),
  ).toBeNull();
  expect(
    resolveRepository({ ...settings, mappings: { [project.key]: repoKey(b) } }, [a, b], project),
  ).toEqual(b);
  expect(resolveRepository({ ...settings, pinnedRepo: repoKey(b) }, [a], project)).toBeNull();
  expect(resolveRepository({ ...settings, pinnedRepo: a.repo }, [a, b], project)).toBeNull();
});
it("imports only Desk data, normalizes origins, and preserves legacy aliases", () => {
  const settings = parsePreferences(
    JSON.stringify({
      appEnv: { password: "private" },
      desk: {
        baseUrl: a.desk + "/",
        repositories: [{ repo: a.repo, repositoryKeys: ["other"], slug: "alias" }],
      },
      settings: { autoUpdate: true, references: false },
    }),
  );
  expect(settings.urls).toEqual([a.desk]);
  expect(settings.references).toBe(false);
  expect(JSON.stringify(settings)).not.toMatch(/private|autoUpdate/);
  expect(resolveRepository(settings, [a], { ...project, identity: "other" })).toEqual(a);
  for (const bad of [
    "http://x:y@example.org",
    "javascript:alert(1)",
    "https://example.org?secret=1",
    "https://example.org/subpath",
  ]) {
    expect(() => parseUrls([bad])).toThrow();
  }
});
